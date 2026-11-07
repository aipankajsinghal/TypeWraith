import type { CommandRegistry } from '../registry';
import { registerAiHandlers } from './ai';
import { registerBlockHandlers } from './block';
import { registerBreakCommand } from './break';
import { registerCursorHandlers } from './cursor';
import { registerDeleteHandlers } from './delete';
import { registerFileHandlers } from './file';
import { registerFindHandlers } from './find';
import { registerHelpHandlers } from './help';
import { registerHistoryHandlers } from './history';
import { registerOutlineHandlers } from './outline';
import { registerPreferenceHandlers } from './preferences';

export function registerDefaultHandlers(registry: CommandRegistry): CommandRegistry {
  registerBreakCommand();
  registerCursorHandlers(registry);
  registerDeleteHandlers(registry);
  registerBlockHandlers(registry);
  registerHistoryHandlers(registry);
  registerFileHandlers(registry);
  registerPreferenceHandlers(registry);
  registerAiHandlers(registry);
  registerHelpHandlers(registry);
  registerOutlineHandlers(registry);
  registerFindHandlers(registry);
  return registry;
}
