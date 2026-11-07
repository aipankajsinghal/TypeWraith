import { describe, expect, it } from 'vitest';
import {
  commandIds,
  formatCombo,
  KEYMAP,
  resolveBindings,
  type KeyboardMode,
} from '../../../src/commands/keymap';

const MODES = ['classic', 'compatible'] as const satisfies readonly KeyboardMode[];

describe('keymap', () => {
  it('has no duplicate combo within a mode (FR-008-AC-9)', () => {
    for (const mode of MODES) {
      const seen = new Map<string, string>();
      for (const binding of resolveBindings(mode)) {
        const combo = binding.combos.join(' ');
        expect(
          seen.get(combo),
          `${combo} is bound to both ${binding.id} and ${seen.get(combo)} in ${mode}`,
        ).toBeUndefined();
        seen.set(combo, binding.id);
      }
    }
  });

  it('gives every command at least one binding in each mode (FR-008-AC-6)', () => {
    const allIds = new Set(KEYMAP.map((binding) => binding.id));
    for (const mode of MODES) {
      expect(new Set(commandIds(mode))).toEqual(allIds);
    }
  });

  it('never binds Ctrl+V so system paste stays intact', () => {
    for (const mode of MODES) {
      const combos = resolveBindings(mode).flatMap((binding) => [...binding.combos]);
      expect(combos).not.toContain('ctrl+v');
      expect(combos).not.toContain('alt+v');
    }
  });

  it('keeps the ghost accept bindings from the spec', () => {
    const classic = resolveBindings('classic').find((binding) => binding.id === 'ghostAccept');
    const compatible = resolveBindings('compatible').find(
      (binding) => binding.id === 'ghostAccept',
    );

    expect(classic?.combos).toEqual(['ctrl+k', 'g']);
    expect(compatible?.combos).toEqual(['alt+k', 'g']);
  });

  it('moves page motion to Alt in compatible mode', () => {
    const classic = resolveBindings('classic');
    const compatible = resolveBindings('compatible');

    expect(classic.find((binding) => binding.id === 'pageUp')?.combos).toEqual(['ctrl+r']);
    expect(compatible.find((binding) => binding.id === 'pageUp')?.combos).toEqual(['alt+r']);
    expect(classic.find((binding) => binding.id === 'pageDown')?.combos).toEqual(['ctrl+c']);
    expect(compatible.find((binding) => binding.id === 'pageDown')?.combos).toEqual(['alt+c']);
  });

  it('toggles overwrite with Insert only', () => {
    const bindings = resolveBindings('classic').filter(
      (binding) => binding.id === 'overwriteToggle',
    );
    expect(bindings).toHaveLength(1);
    expect(bindings[0]?.combos).toEqual(['insert']);
  });

  it('marks find/replace, reflow, and help delay as P1', () => {
    const p1 = KEYMAP.filter((binding) => binding.priority === 'p1').map((binding) => binding.id);
    expect(p1).toContain('find');
    expect(p1).toContain('replace');
    expect(p1).toContain('reflow');
    expect(p1).toContain('repeatFind');
    expect(p1).toContain('helpDelay');
  });

  it('formats combos for the prefix menu and help', () => {
    expect(formatCombo('ctrl+k')).toBe('^K');
    expect(formatCombo('alt+k')).toBe('Alt+K');
    expect(formatCombo('escape')).toBe('Esc');
    expect(formatCombo('insert')).toBe('Ins');
    expect(formatCombo('arrowup')).toBe('Up');
  });
});
