import { EditorSelection } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { streamAi } from '../ai/client';
import { GhostController, type GhostPhase, type GhostRequest } from '../ai/ghost-text';
import type { AiRunPayload } from '../commands/handlers/ai';
import { registerDefaultHandlers } from '../commands/handlers';
import { listDirectives } from '../commands/directives';
import { formatCombo, resolveBindings } from '../commands/keymap';
import { CommandRegistry, type Preferences } from '../commands/registry';
import { createEditor, type EditorStatus } from '../editor/cm-setup';
import { setGhostEffect } from '../editor/decorations/ghost-text';
import {
  docVersionField,
  setFocusEffect,
  setOverwriteEffect,
  setTypewriterEffect,
} from '../editor/state';
import { downloadText } from '../export/download';
import { exportMarkdown, exportPlaintext, exportSource } from '../export/markdown';
import { clearDraft, saveDraft } from '../storage/autosave';
import type { DocumentRecord } from '../storage/db';
import { commitDocument } from '../storage/documents';
import { storageErrorMessage } from '../storage/persist';
import { createSnapshot } from '../storage/snapshots';
import ExportBar, { type ExportKind } from './ExportBar';
import DirectiveOutline from './DirectiveOutline';
import GhostDiff from './GhostDiff';
import HelpOverlay from './HelpOverlay';
import PrefixMenu, { type PrefixMenuOption } from './PrefixMenu';
import PreviewModal from './PreviewModal';
import PrintPreview from './PrintPreview';
import StatusBar from './StatusBar';

export interface EditorProps {
  document: DocumentRecord;
  preferences: Preferences;
  dirty: boolean;
  onPreferencesChange: (partial: Partial<Preferences>) => void;
  onSaved: (document: DocumentRecord) => void;
  onSaveDone: () => void;
  onQuit: () => void;
}

const DRAFT_DELAY_MS = 5_000;
const SNAPSHOT_INTERVAL_MS = 120_000;

export default function Editor({
  document,
  preferences,
  dirty,
  onPreferencesChange,
  onSaved,
  onSaveDone,
  onQuit,
}: EditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const prefsRef = useRef<Preferences>(preferences);
  const dirtyRef = useRef(dirty);
  const committedRevRef = useRef(document.committedRev);
  const initialContentRef = useRef(document.content);
  const [prefs, setPrefs] = useState<Preferences>(preferences);
  const [status, setStatus] = useState<EditorStatus>({
    line: 1,
    column: 1,
    mode: preferences.keyboardMode,
    overwrite: preferences.overwrite,
    length: document.content.length,
    focus: preferences.focusMode,
    typewriter: preferences.typewriterMode,
  });
  const [aiState, setAiState] = useState<GhostPhase>('idle');
  const [ghostCard, setGhostCard] = useState<{
    original: string;
    suggestion: string;
    type: 'replace' | 'insert';
  } | null>(null);
  const [previewText, setPreviewText] = useState<string | null>(null);
  const [printText, setPrintText] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [outlineText, setOutlineText] = useState(document.content);
  const outlineOpenRef = useRef(false);
  const outlineEntries = useMemo(() => listDirectives(outlineText), [outlineText]);
  const [menu, setMenu] = useState<{ prefix: string; options: PrefixMenuOption[] } | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    prefsRef.current = prefs;
  }, [prefs]);

  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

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

  useEffect(() => {
    if (!hostRef.current) return;

    const registry = registerDefaultHandlers(new CommandRegistry());
    const ghost = new GhostController();
    let abort: AbortController | null = null;
    let draftTimer: ReturnType<typeof setTimeout> | null = null;
    let snapshotTimer: ReturnType<typeof setInterval> | null = null;

    const scheduleDraft = (): void => {
      dirtyRef.current = true;
      if (draftTimer) clearTimeout(draftTimer);
      draftTimer = setTimeout(() => {
        const view = viewRef.current;
        if (!view) return;
        void saveDraft(document.id, view.state.doc.toString(), committedRevRef.current).catch(
          (error: unknown) => setMessage(storageErrorMessage(error)),
        );
      }, DRAFT_DELAY_MS);
    };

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

    const rejectGhost = (): void => {
      abort?.abort();
      abort = null;
      ghost.cancel();
      viewRef.current?.dispatch({ effects: setGhostEffect.of(null) });
      setGhostCard(null);
      setAiState('idle');
      setMessage('AI suggestion rejected');
    };

    const acceptGhost = (): void => {
      const acceptance = ghost.accept();
      if (!acceptance) {
        setMessage('No AI suggestion to accept');
        return;
      }

      abort?.abort();
      abort = null;
      const view = viewRef.current;
      if (!view) return;

      const { request, text } = acceptance;
      view.dispatch({ effects: setGhostEffect.of(null) });
      view.dispatch({
        changes: [
          {
            from: request.from,
            to: request.type === 'insert' ? request.from : request.to,
            insert: text,
          },
        ],
        selection: EditorSelection.single(request.from + text.length),
        userEvent: 'ai.accept',
      });
      setGhostCard(null);
      setAiState('idle');
      setMessage('AI accepted — ^U to undo');
    };

    const startAi = (payload: AiRunPayload): void => {
      const view = viewRef.current;
      if (!view) return;

      const request: GhostRequest = {
        requestId: crypto.randomUUID(),
        type: payload.type,
        from: payload.from,
        to: payload.to,
        instruction: payload.instruction,
        originalText: payload.originalText,
        docChangeSeq: view.state.field(docVersionField),
      };

      if (!ghost.begin(request)) {
        setMessage('AI request already in progress');
        return;
      }

      const controller = new AbortController();
      abort = controller;
      setGhostCard({ original: payload.originalText, suggestion: '', type: payload.type });
      setAiState('requested');
      setMessage('AI: requesting…');

      const sourceText =
        payload.directive === 'ghost' ? (payload.context ?? '') : payload.originalText;
      const bodyText = sourceText.trim() === '' ? '(empty document)' : sourceText;

      void streamAi(
        {
          directive: payload.directive,
          instruction: payload.instruction,
          text: bodyText,
          context: payload.context,
          type: payload.type,
          words: payload.words,
        },
        {
          signal: controller.signal,
          onDelta: (text) => {
            ghost.append(text);
            const snapshot = ghost.snapshot;
            const request = snapshot.request;
            if (viewRef.current && request) {
              viewRef.current.dispatch({
                effects: setGhostEffect.of({
                  from: request.from,
                  to: request.to,
                  text: snapshot.text,
                  type: request.type,
                }),
              });
            }
            if (request) {
              setGhostCard({
                original: request.originalText,
                suggestion: snapshot.text,
                type: request.type,
              });
            }
            setAiState('streaming');
            setMessage('AI: streaming…');
          },
        },
      )
        .then(() => {
          if (controller.signal.aborted) return;
          ghost.finish();
          setAiState(ghost.snapshot.phase);
          setMessage('AI: ready — accept or Esc');
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          ghost.fail(error instanceof Error ? error.message : String(error));
          viewRef.current?.dispatch({ effects: setGhostEffect.of(null) });
          setGhostCard(null);
          setAiState('error');
          setMessage(`AI error: ${error instanceof Error ? error.message : String(error)}`);
        });
    };

    const saveDocument = async (after?: () => void): Promise<void> => {
      const view = viewRef.current;
      if (!view) return;
      try {
        const updated = await commitDocument(document.id, view.state.doc.toString());
        committedRevRef.current = updated.committedRev;
        dirtyRef.current = false;
        onSaved(updated);
        setMessage('Saved');
        after?.();
      } catch (error) {
        setMessage(storageErrorMessage(error));
      }
    };

    const handle = createEditor({
      parent: hostRef.current,
      registry,
      initialText: initialContentRef.current,
      hooks: {
        get prefs() {
          return prefsRef.current;
        },
        pageSize: 30,
        onPreferences: applyPreferences,
        onEffect: (effect, payload) => {
          if (effect === 'ai-run') {
            startAi(payload as AiRunPayload);
          } else if (effect === 'ghost-accept') {
            acceptGhost();
          } else if (effect === 'ghost-reject') {
            rejectGhost();
          } else if (effect === 'save') {
            void saveDocument();
          } else if (effect === 'save-and-exit') {
            void saveDocument(onSaveDone);
          } else if (effect === 'quit') {
            if (
              !dirtyRef.current ||
              window.confirm('Discard uncommitted changes since the last save?')
            ) {
              void clearDraft(document.id);
              onQuit();
            } else {
              setMessage('Quit cancelled');
            }
          } else if (effect === 'export') {
            setMessage('Export requested');
          } else if (effect === 'help') {
            setHelpOpen(true);
          } else if (effect === 'outline-toggle') {
            toggleOutline();
          }
        },
      },
      onStatus: setStatus,
      onDocChanged: (view) => {
        scheduleDraft();
        if (outlineOpenRef.current) setOutlineText(view.state.doc.toString());
        if (ghost.invalidateIfStale(view.state.field(docVersionField))) {
          abort?.abort();
          abort = null;
          view.dispatch({ effects: setGhostEffect.of(null) });
          setGhostCard(null);
          setAiState('idle');
          setMessage('Suggestion is stale; run the directive again');
        }
      },
      onPrefixMenu: (prefix, combos) => setMenu({ prefix, options: optionsFor(combos) }),
      onPrefixHide: () => setMenu(null),
    });

    viewRef.current = handle.view;
    handle.view.dispatch({
      effects: [
        setOverwriteEffect.of(prefsRef.current.overwrite),
        setFocusEffect.of(prefsRef.current.focusMode),
        setTypewriterEffect.of(prefsRef.current.typewriterMode),
      ],
    });
    snapshotTimer = setInterval(() => {
      const view = viewRef.current;
      if (!view || !dirtyRef.current) return;
      void createSnapshot(document.id, view.state.doc.toString()).catch(() => undefined);
    }, SNAPSHOT_INTERVAL_MS);

    return () => {
      abort?.abort();
      if (draftTimer) clearTimeout(draftTimer);
      if (snapshotTimer) clearInterval(snapshotTimer);
      viewRef.current = null;
      handle.destroy();
    };
  }, [applyPreferences, document.id, onQuit, onSaveDone, onSaved, toggleOutline]);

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
      <StatusBar status={status} fileName={document.title} aiState={aiState} message={message} />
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
    </div>
  );
}
