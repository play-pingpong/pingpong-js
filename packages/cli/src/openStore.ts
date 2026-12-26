import { chmodSync } from 'fs';
import { join } from 'path';
import Conf from 'conf';

const HOME = process.platform === 'win32' ? process.env.USERPROFILE || process.env.HOME : process.env.HOME || process.env.USERPROFILE;

/** Opens one of the files in `~/.config/pingpong`. Only the person themself can read them, because they can hold tokens and cookies. */
export function openStore(configName: string, defaults?: Record<string, any>): Conf<any> {
  const store = new Conf<any>({ projectName: 'pingpong', configName, cwd: join(`${HOME}`, '.config', 'pingpong'), configFileMode: 0o600, defaults });
  try {
    // Up to version 2.0.0, everyone on the computer could read and change them
    chmodSync(store.path, 0o600);
  } catch {
    // There is no such file yet, or it belongs to someone else
  }
  return store;
}
