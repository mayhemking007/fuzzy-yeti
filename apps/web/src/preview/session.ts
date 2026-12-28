import { defaults, type Preferences } from "../reader/preferences";
import type { Mark } from "../reader/layout";
import { presets, presetDefaults } from "./presets";

export type View = ReturnType<typeof presetDefaults> & { cover: boolean };
export type PreviewSession = {
  view: View;
  settings: Preferences;
  mark?: Mark;
  path?: string;
};
// A selection owns its temporary preview state, even when switching routes.
// Replacing or clearing the File lets the browser reclaim the entry.
const sessions = new WeakMap<File, PreviewSession>();
export function previewFor(file: File) {
  let session = sessions.get(file);
  if (!session) {
    session = {
      view: { ...presetDefaults(presets[0]), cover: false },
      settings: defaults,
    };
    sessions.set(file, session);
  }
  return session;
}
