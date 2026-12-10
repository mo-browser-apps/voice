export type SettingsPageId = 'dashboard' | 'history' | 'settings' | 'models' | 'permissions' | 'feedback' | 'about';
export const SETTINGS_PAGE_IDS: readonly SettingsPageId[] = ['dashboard', 'history', 'settings', 'models', 'permissions', 'feedback', 'about'];

/**
 * Converts a settings page id to a hash-router pathname.
 */
export function getSettingsPagePath(pageId: SettingsPageId): string {
  return `/${pageId}`;
}
