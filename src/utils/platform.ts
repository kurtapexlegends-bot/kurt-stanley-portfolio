/** Return platform-appropriate shortcut hint for Command Palette triggers. */
export function getShortcutLabel(): string {
  if (typeof navigator === 'undefined') return '⌘K';
  const platform = navigator.platform || navigator.userAgent || '';
  return /(Mac|iPhone|iPod|iPad)/i.test(platform) ? '⌘K' : 'Ctrl K';
}
