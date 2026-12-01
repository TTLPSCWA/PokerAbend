import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const backlogKitSource = readFileSync(new URL('../../public/games/backlog-kit.js', import.meta.url), 'utf8');

/** Use the actual name helpers while stubbing the command channel for isolated render tests. */
export function backlogKitFor({ esc, commands } = {}) {
  const window = {};
  vm.runInNewContext(backlogKitSource, { window, esc });
  return { ...window.BacklogKit, ...(commands ? { commands } : {}) };
}
