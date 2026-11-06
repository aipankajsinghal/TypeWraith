import type { Preferences } from '../commands/registry';
import { db } from './db';

const APP_KEY = 'app';

export const DEFAULT_PREFERENCES: Preferences = {
  keyboardMode: 'compatible',
  theme: 'green',
  overwrite: false,
  focusMode: false,
  typewriterMode: false,
};

export async function getPreferences(): Promise<Preferences> {
  const row = await db.preferences.get(APP_KEY);
  return { ...DEFAULT_PREFERENCES, ...((row?.value as Partial<Preferences> | undefined) ?? {}) };
}

export async function updatePreferences(partial: Partial<Preferences>): Promise<Preferences> {
  const next = { ...(await getPreferences()), ...partial };
  await db.preferences.put({ key: APP_KEY, value: next });
  return next;
}
