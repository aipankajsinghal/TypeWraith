import type { CommandRegistry } from '../registry';
import { registerAiHandlers } from './ai';
import { registerBlockHandlers } from './block';
import { registerCursorHandlers } from './cursor';
import { registerDeleteHandlers } from './delete';
import { registerFileHandlers } from './file';
import { registerHistoryHandlers } from './history';
import { registerPreferenceHandlers } from './preferences';

export function registerDefaultHandlers(registry: CommandRegistry): CommandRegistry {
  registerCursorHandlers(registry);
  registerDeleteHandlers(registry);
  registerBlockHandlers(registry);
  registerHistoryHandlers(registry);
  registerFileHandlers(registry);
  registerPreferenceHandlers(registry);
  registerAiHandlers(registry);
  return registry;
}
