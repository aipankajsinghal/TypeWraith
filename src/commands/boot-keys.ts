import { formatCombo, resolveBindings } from './keymap';
import type { KeyboardModeName } from './registry';

export interface BootKey {
  combo: string;
  description: string;
}

export function bootKey(id: string, mode: KeyboardModeName = 'compatible'): BootKey | null {
  const candidates = resolveBindings(mode).filter((candidate) => candidate.id === id);
  const binding = id.startsWith('cursor')
    ? (candidates.find((candidate) => candidate.combos[0]?.startsWith('ctrl+')) ?? candidates[0])
    : candidates[0];
  if (!binding) return null;
  return {
    combo: binding.combos.map(formatCombo).join(' '),
    description: binding.description,
  };
}
