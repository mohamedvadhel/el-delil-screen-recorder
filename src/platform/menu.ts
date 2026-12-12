/**
 * Commandes du menu natif de l'application de bureau (src-tauri/src/menu.rs).
 * La liste est vérifiée contre le fichier Rust par tests/unit/desktop.test.ts.
 */
export const MENU_COMMANDS = [
  'open',
  'save-as',
  'library',
  'share',
  'editor',
  'camera',
  'theme',
  'font-up',
  'font-down',
  'primary',
  'back',
  'pause',
  'replay',
  'finish',
  'rhythm',
  'record',
  'videos',
  'videos-folder',
  'presenter',
  'shortcuts'
] as const;

export type MenuCommand = (typeof MENU_COMMANDS)[number];

export const isMenuCommand = (id: unknown): id is MenuCommand =>
  typeof id === 'string' && (MENU_COMMANDS as readonly string[]).includes(id);
