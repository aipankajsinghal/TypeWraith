import { StateEffect, StateField } from '@codemirror/state';
import { Decoration, EditorView, WidgetType, type DecorationSet } from '@codemirror/view';

export interface GhostDecoration {
  from: number;
  to: number;
  text: string;
  type: 'replace' | 'insert';
}

export const setGhostEffect = StateEffect.define<GhostDecoration | null>();

class GhostWidget extends WidgetType {
  constructor(readonly text: string) {
    super();
  }

  eq(other: GhostWidget): boolean {
    return other.text === this.text;
  }

  toDOM(): HTMLElement {
    const span = document.createElement('span');
    span.className = 'cm-ghost-text';
    span.textContent = this.text;
    return span;
  }

  ignoreEvent(): boolean {
    return true;
  }
}

const originalMark = Decoration.mark({ class: 'cm-ghost-original' });

function build(value: GhostDecoration | null): DecorationSet {
  if (!value || value.text === '') return Decoration.none;

  const ranges = [];
  if (value.type === 'replace' && value.from < value.to) {
    ranges.push(originalMark.range(value.from, value.to));
  }
  const anchor = value.type === 'replace' ? value.to : value.from;
  ranges.push(Decoration.widget({ widget: new GhostWidget(value.text), side: 1 }).range(anchor));
  return Decoration.set(ranges);
}

export const ghostField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(value, transaction) {
    let next = value;
    let explicit = false;

    for (const effect of transaction.effects) {
      if (effect.is(setGhostEffect)) {
        next = build(effect.value);
        explicit = true;
      }
    }

    if (transaction.docChanged && !explicit) {
      return Decoration.none;
    }
    return next;
  },
});

export const ghostDecorations = EditorView.decorations.from(ghostField);
