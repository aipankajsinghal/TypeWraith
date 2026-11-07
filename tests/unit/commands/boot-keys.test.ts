import { describe, expect, it } from 'vitest';
import { bootKey } from '../../../src/commands/boot-keys';

describe('boot key legend (FR-001)', () => {
  it('derives the diamond and core shortcuts from the keymap', () => {
    expect(bootKey('cursorUp')?.combo).toBe('^E');
    expect(bootKey('cursorLeft')?.combo).toBe('^S');
    expect(bootKey('cursorDown')?.combo).toBe('^X');
    expect(bootKey('cursorRight')?.combo).toBe('^D');
    expect(bootKey('wordLeft')?.combo).toBe('^A');
    expect(bootKey('wordRight')?.combo).toBe('^F');
    expect(bootKey('save')?.combo).toBe('Alt+K S');
    expect(bootKey('aiRun')?.combo).toBe('Alt+O A');
    expect(bootKey('ghostAccept')?.combo).toBe('Alt+K G');
    expect(bootKey('help')?.combo).toBe('Alt+H');
  });

  it('returns null for an unknown command', () => {
    expect(bootKey('not-a-command')).toBeNull();
  });
});
