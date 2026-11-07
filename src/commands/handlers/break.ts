import { registerDotHandler } from '../dot-parser';

// Undocumented easter egg: .break opens Snake when run with Alt+O A.
export function registerBreakCommand(): void {
  registerDotHandler('break', () => ({ kind: 'effect', effect: 'break' }));
}
