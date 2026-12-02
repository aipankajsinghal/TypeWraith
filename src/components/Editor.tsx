import { EditorSelection } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AiRequest } from '../ai/types';
import type { GhostPhase } from '../ai/ghost-text';
import { AiSession, buildAiRequest, type AiRunPayload } from '../ai/session';
import { registerDefaultHandlers } from '../commands/handlers';
import { listDirectives, directiveEntryAt, type DirectiveEntry } from '../commands/directives';
import { formatCombo, resolveBindings } from '../commands/keymap';
import { CommandRegistry, type Preferences } from '../commands/registry';
import { createEditor, type EditorStatus } from '../editor/cm-setup';
import { applyIntent, buildContext } from '../editor/command-adapter';
import { setGhostEffect } from '../editor/decorations/ghost-text';
import {
  docVersionField,
  setFocusEffect,
  setOverwriteEffect,
  setTypewriterEffect,
} from '../editor/state';
import { downloadText } from '../export/download';
import { exportMarkdown, exportPlaintext, exportSource } from '../export/markdown';
import { AutosaveSession } from '../storage/autosave-session';
import { clearDraft, saveDraft } from '../storage/autosave';
import type { DocumentRecord, SessionDraftRecord } from '../storage/db';
import { commitDocument, createDocument, DocumentConflictError } from '../storage/documents';
import { storageErrorMessage } from '../storage/persist';
import { createSnapshot } from '../storage/snapshots';
import ExportBar, { type ExportKind } from './ExportBar';
import DirectiveOutline from './DirectiveOutline';
import DirectiveRunBar from './DirectiveRunBar';
import GhostDiff from './GhostDiff';
import HelpOverlay from './HelpOverlay';
import PrefixMenu, { type PrefixMenuOption } from './PrefixMenu';
import PreviewModal from './PreviewModal';
import PrintPreview from './PrintPreview';
import SnakeOverlay from './SnakeOverlay';
import StatusBar from './StatusBar';

export interface EditorProps {
  document: DocumentRecord;
  preferences: Preferences;
  dirty: boolean;
  recoveredDraft?: SessionDraftRecord;
  onPreferencesChange: (partial: Partial<Preferences>) => void;
  onSaved: (document: DocumentRecord, stillDirty: boolean) => void;
  onSaveDone: () => void;
  onQuit: () => void;
}

export default function Editor({
  document: docRecord,
  preferences,
  dirty,
  recoveredDraft,
  onPreferencesChange,
  onSaved,
  onSaveDone,
  onQuit,
}: EditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const prefsRef = useRef<Preferences>(preferences);
  const dirtyRef = useRef(dirty);
  const committedRevRef = useRef(docRecord.committedRev);
  const initialContentRef = useRef(docRecord.content);
  const [prefs, setPrefs] = useState<Preferences>(preferences);
  const [status, setStatus] = useState<EditorStatus>({
    line: 1,
    column: 1,
    mode: preferences.keyboardMode,
    overwrite: preferences.overwrite,
    length: docRecord.content.length,
    focus: preferences.focusMode,
    typewriter: preferences.typewriterMode,
  });
  const [approval, setApproval] = useState<{ request: AiRequest; send: () => void } | null>(null);
  const approvalRef = useRef<HTMLDialogElement>(null);
  const [aiState, setAiState] = useState<GhostPhase>('idle');
  const [ghostCard, setGhostCard] = useState<{
    original: string;
    suggestion: string;
    type: 'replace' | 'insert';
  } | null>(null);
  const [previewText, setPreviewText] = useState<string | null>(null);
  const [printText, setPrintText] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [snakeOpen, setSnakeOpen] = useState(false);
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [outlineText, setOutlineText] = useState(docRecord.content);
  const outlineOpenRef = useRef(false);
  const outlineEntries = useMemo(() => listDirectives(outlineText), [outlineText]);
  const [activeDirective, setActiveDirective] = useState<DirectiveEntry | null>(null);
  const runDirectiveRef = useRef<() => void>(() => {});
  const [menu, setMenu] = useState<{ prefix: string; options: PrefixMenuOption[] } | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    prefsRef.current = prefs;
  }, [prefs]);

  useEffect(() => {
    if (approval) approvalRef.current?.showModal();
  }, [approval]);

  const applyPreferences = useCallback(
    (partial: Partial<Preferences>) => {
      const updated = { ...prefsRef.current, ...partial };
      prefsRef.current = updated;
      setPrefs(updated);
      onPreferencesChange(partial);
      setStatus((current) => ({
        ...current,
        overwrite: updated.overwrite,
        mode: updated.keyboardMode,
        focus: updated.focusMode,
        typewriter: updated.typewriterMode,
      }));
      viewRef.current?.dispatch({
        effects: [
          setOverwriteEffect.of(updated.overwrite),
          setFocusEffect.of(updated.focusMode),
          setTypewriterEffect.of(updated.typewriterMode),
        ],
      });
    },
    [onPreferencesChange],
  );

  const toggleOutline = useCallback(() => {
    setOutlineOpen((current) => {
      const next = !current;
      outlineOpenRef.current = next;
      if (next) setOutlineText(viewRef.current?.state.doc.toString() ?? '');
      return next;
    });
  }, []);

  const closeOutline = useCallback(() => {
    outlineOpenRef.current = false;
    setOutlineOpen(false);
  }, []);

  const jumpTo = useCallback((position: number) => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({ selection: { anchor: position }, scrollIntoView: true });
    view.focus();
  }, []);

  const refreshDirective = useCallback(() => {
    const view = viewRef.current;
    if (!view) {
      setActiveDirective(null);
      return;
    }

    const position = view.state.selection.main.from;
    const line = view.state.doc.lineAt(position);
    if (!line.text.startsWith('.')) {
      let number = line.number - 1;
      while (number >= 1 && view.state.doc.line(number).text.trim() === '') number -= 1;
      if (number < 1 || !view.state.doc.line(number).text.startsWith('.')) {
        setActiveDirective(null);
        return;
      }
    }

    setActiveDirective(directiveEntryAt(view.state.doc.toString(), position));
  }, []);

  useEffect(() => {
    if (!hostRef.current) return;

    const registry = registerDefaultHandlers(new CommandRegistry());
    const sessionId = crypto.randomUUID();
    let saving = false;
    let discarding = false;
    let outlineTimer: ReturnType<typeof setTimeout> | null = null;

    const autosave = new AutosaveSession({
      docId: docRecord.id,
      text: () => viewRef.current?.state.doc.toString() ?? '',
      baseRev: () => committedRevRef.current,
      saveDraft: (id, text, rev) => saveDraft(id, text, rev, Date.now(), sessionId),
      createSnapshot,
      onError: (error) => setMessage(storageErrorMessage(error)),
    });

    // A scheduled edit means unsaved work; the flag drives the quit prompt.
    const scheduleDraft = (): void => {
      dirtyRef.current = true;
      autosave.scheduleDraft();
    };

    // IndexedDB writes cannot be awaited while the page is being torn down, but
    // starting one here is far better than losing the last few seconds of work.
    const flushDraft = (): void => {
      if (!dirtyRef.current || discarding) return;
      void autosave.flushDraft();
    };

    const onPageHide = (): void => flushDraft();
    const onVisibility = (): void => {
      if (document.visibilityState === 'hidden') flushDraft();
    };

    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibility);

    const optionsFor = (combos: string[]): PrefixMenuOption[] => {
      const mode = prefsRef.current.keyboardMode;
      return resolveBindings(mode)
        .filter(
          (binding) =>
            binding.combos.length > combos.length &&
            combos.every((combo, index) => binding.combos[index] === combo),
        )
        .map((binding) => ({
          combo: formatCombo(binding.combos[combos.length] ?? ''),
          label: binding.description,
        }));
    };

    const ai = new AiSession({
      docText: () => viewRef.current?.state.doc.toString() ?? '',
      docVersion: () => viewRef.current?.state.field(docVersionField) ?? 0,
      setGhost: (decoration) => {
        viewRef.current?.dispatch({ effects: setGhostEffect.of(decoration) });
      },
      applyChange: (change, caret) => {
        viewRef.current?.dispatch({
          changes: [change],
          selection: EditorSelection.single(caret),
          userEvent: 'ai.accept',
        });
      },
      emit: (state) => {
        setAiState(state.phase);
        setGhostCard(state.card);
        if (state.message !== null) setMessage(state.message);
      },
    });

    const saveDocument = async (after?: () => void): Promise<void> => {
      const view = viewRef.current;
      if (!view || saving || discarding) return;
      saving = true;
      const generation = view.state.field(docVersionField);
      const content = view.state.doc.toString();
      autosave.cancelPendingDraft();
      try {
        const updated = await commitDocument(
          docRecord.id,
          content,
          Date.now(),
          committedRevRef.current,
          sessionId,
          recoveredDraft,
        );
        committedRevRef.current = updated.committedRev;
        const stillDirty = view.state.field(docVersionField) !== generation;
        dirtyRef.current = stillDirty;
        onSaved(updated, stillDirty);
        if (stillDirty) {
          await autosave.flushDraft();
          setMessage('Saved earlier version. Newer edits still need saving.');
        } else {
          autosave.cancelPendingDraft();
          setMessage('Saved');
          after?.();
        }
      } catch (error) {
        dirtyRef.current = true;
        await autosave.flushDraft();
        if (!(error instanceof DocumentConflictError)) {
          setMessage(storageErrorMessage(error));
          return;
        }
        setMessage('Document changed elsewhere. Your edits are still open.');
        if (
          !window.confirm(
            'This document changed elsewhere. Save your current edits as a separate copy?',
          )
        )
          return;
        const copyGeneration = view.state.field(docVersionField);
        try {
          const copy = await createDocument(
            view.state.doc.toString(),
            `Recovered — ${docRecord.title}`,
          );
          if (view.state.field(docVersionField) === copyGeneration) {
            autosave.cancelPendingDraft();
            dirtyRef.current = false;
            await clearDraft(docRecord.id, sessionId);
            if (view.state.field(docVersionField) === copyGeneration) {
              setMessage('Saved a separate copy.');
              onSaved(copy, false);
              after?.();
              return;
            }
            await autosave.flushDraft();
          }
          setMessage('Saved a separate copy. Newer edits are still open.');
        } catch (copyError) {
          setMessage(storageErrorMessage(copyError));
        }
      } finally {
        saving = false;
      }
    };

    const hooks = {
      get prefs() {
        return prefsRef.current;
      },
      pageSize: 30,
      onPreferences: applyPreferences,
      onEffect: (effect: string, payload?: unknown) => {
        if (effect === 'ai-run') {
          if (import.meta.env.MODE === 'rollback') {
            setMessage('AI is disabled in this recovery build.');
            return;
          }
          const run = payload as AiRunPayload;
          const view = viewRef.current;
          if (!view) return;
          const generation = view.state.field(docVersionField);
          setApproval({
            request: buildAiRequest(run),
            send: () => {
              view.focus();
              if (view.state.field(docVersionField) === generation) ai.start(run);
              else setMessage('The document changed. Review the AI request again.');
            },
          });
        } else if (effect === 'ghost-accept') {
          const undo = resolveBindings(prefsRef.current.keyboardMode).find(
            ({ id }) => id === 'undo',
          );
          ai.accept(undo?.combos.map(formatCombo).join(' '));
        } else if (effect === 'ghost-reject') {
          ai.reject();
        } else if (effect === 'save') {
          void saveDocument();
        } else if (effect === 'save-and-exit') {
          void saveDocument(onSaveDone);
        } else if (effect === 'quit') {
          if (saving || discarding) return;
          if (
            !dirtyRef.current ||
            window.confirm('Discard uncommitted changes since the last save?')
          ) {
            discarding = true;
            autosave.cancelPendingDraft();
            const view = viewRef.current;
            const generation = view?.state.field(docVersionField);
            void clearDraft(docRecord.id, sessionId)
              .then(() => {
                if (view?.state.field(docVersionField) === generation) onQuit();
                else void autosave.flushDraft();
              })
              .catch((error: unknown) => {
                setMessage(storageErrorMessage(error));
                void autosave.flushDraft();
              })
              .finally(() => {
                discarding = false;
              });
          } else {
            setMessage('Quit cancelled');
          }
        } else if (effect === 'export') {
          setMessage('Export requested');
        } else if (effect === 'help') {
          setHelpOpen(true);
        } else if (effect === 'outline-toggle') {
          toggleOutline();
        } else if (effect === 'notice') {
          setMessage(typeof payload === 'string' ? payload : String(payload));
        } else if (effect === 'break') {
          setSnakeOpen(true);
        }
      },
    };

    runDirectiveRef.current = () => {
      const view = viewRef.current;
      if (!view) return;
      view.focus();
      void registry
        .run('aiRun', buildContext(view, hooks))
        .then((intent) => applyIntent(view, intent, hooks));
    };

    const handle = createEditor({
      parent: hostRef.current,
      registry,
      initialText: initialContentRef.current,
      hooks,
      onStatus: (next) => {
        setStatus(next);
        refreshDirective();
      },
      onDocChanged: (view) => {
        scheduleDraft();
        if (outlineOpenRef.current) {
          if (outlineTimer) clearTimeout(outlineTimer);
          outlineTimer = setTimeout(() => {
            setOutlineText(view.state.doc.toString());
          }, 150);
        }
        ai.invalidateIfStale(view.state.field(docVersionField));
      },
      onPrefixMenu: (prefix, combos) => setMenu({ prefix, options: optionsFor(combos) }),
      onPrefixHide: () => setMenu(null),
    });

    viewRef.current = handle.view;
    refreshDirective();
    handle.view.dispatch({
      effects: [
        setOverwriteEffect.of(prefsRef.current.overwrite),
        setFocusEffect.of(prefsRef.current.focusMode),
        setTypewriterEffect.of(prefsRef.current.typewriterMode),
      ],
    });
    autosave.startSnapshots();

    return () => {
      ai.dispose();
      autosave.dispose();
      if (outlineTimer) clearTimeout(outlineTimer);
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibility);
      runDirectiveRef.current = () => {};
      viewRef.current = null;
      handle.destroy();
    };
  }, [
    applyPreferences,
    docRecord.id,
    docRecord.title,
    recoveredDraft,
    onQuit,
    onSaveDone,
    onSaved,
    refreshDirective,
    toggleOutline,
  ]);

  const handleExport = (kind: ExportKind): void => {
    const text = viewRef.current?.state.doc.toString() ?? '';
    if (kind === 'markdown') downloadText('typewraith.md', exportMarkdown(text), 'text/markdown');
    if (kind === 'plaintext') downloadText('typewraith.txt', exportPlaintext(text));
    if (kind === 'source') downloadText('typewraith-source.txt', exportSource(text));
    setMessage(`Exported ${kind}`);
  };

  const handlePreview = (): void => {
    setPreviewText(viewRef.current?.state.doc.toString() ?? '');
  };

  const handlePrint = (): void => {
    setPrintText(viewRef.current?.state.doc.toString() ?? '');
  };

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <ExportBar
        onExport={handleExport}
        onPreview={handlePreview}
        onPrint={handlePrint}
        onHelp={() => setHelpOpen(true)}
        focus={prefs.focusMode}
        typewriter={prefs.typewriterMode}
        onToggleFocus={() => applyPreferences({ focusMode: !prefs.focusMode })}
        onToggleTypewriter={() => applyPreferences({ typewriterMode: !prefs.typewriterMode })}
        outline={outlineOpen}
        onToggleOutline={toggleOutline}
      />
      <StatusBar status={status} fileName={docRecord.title} aiState={aiState} message={message} />
      {import.meta.env.MODE !== 'rollback' ? (
        <DirectiveRunBar
          entry={activeDirective}
          aiState={aiState}
          onRun={() => runDirectiveRef.current()}
        />
      ) : null}
      <div className="flex min-h-0 flex-1">
        <div ref={hostRef} className="min-h-0 flex-1 overflow-hidden" data-testid="editor" />
        {outlineOpen ? (
          <DirectiveOutline entries={outlineEntries} onJump={jumpTo} onClose={closeOutline} />
        ) : null}
      </div>
      {ghostCard && ['requested', 'streaming', 'ready'].includes(aiState) ? (
        <GhostDiff
          original={ghostCard.original}
          suggestion={ghostCard.suggestion}
          type={ghostCard.type}
          streaming={aiState === 'requested' || aiState === 'streaming'}
        />
      ) : null}
      {approval ? (
        <dialog
          ref={approvalRef}
          aria-labelledby="ai-review-heading"
          className="m-auto max-h-[90vh] w-[min(42rem,94vw)] overflow-auto border border-(--fg) bg-(--bg) p-5 text-(--fg) backdrop:bg-black/80"
          onCancel={() => setApproval(null)}
        >
          <h2 id="ai-review-heading" className="text-lg">
            Review text to send to AI
          </h2>
          <p className="my-2 text-sm">
            The AI gateway sends the text below to Cloudflare Workers AI on the hosted service.
          </p>
          <p className="text-sm">Instruction</p>
          <pre className="mb-2 whitespace-pre-wrap break-words">{approval.request.instruction}</pre>
          {approval.request.words !== undefined ? (
            <p className="text-sm">Requested words: {approval.request.words}</p>
          ) : null}
          <p className="text-sm">Text</p>
          <pre
            data-testid="ai-outgoing-text"
            className="max-h-64 overflow-auto whitespace-pre-wrap break-words border border-(--dim) p-2"
            tabIndex={0}
          >
            {approval.request.text}
          </pre>
          <div className="mt-4 flex gap-3">
            <button type="button" className="border px-3 py-1" onClick={() => setApproval(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="border px-3 py-1"
              onClick={() => {
                approvalRef.current?.close();
                setApproval(null);
                approval.send();
              }}
            >
              Send to AI
            </button>
          </div>
        </dialog>
      ) : null}
      {menu ? <PrefixMenu prefix={menu.prefix} options={menu.options} /> : null}
      {previewText !== null ? (
        <PreviewModal text={previewText} onClose={() => setPreviewText(null)} />
      ) : null}
      {printText !== null ? (
        <PrintPreview text={printText} onClose={() => setPrintText(null)} />
      ) : null}
      {helpOpen ? (
        <HelpOverlay mode={prefs.keyboardMode} onClose={() => setHelpOpen(false)} />
      ) : null}
      {snakeOpen ? <SnakeOverlay onClose={() => setSnakeOpen(false)} /> : null}
    </div>
  );
}
