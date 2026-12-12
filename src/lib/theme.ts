export const THEME_STORAGE_KEY = 'emwave-theme';
export const THEME_EVENT = 'emwave-theme-change';

export type ThemePreference = 'light' | 'dark' | 'system';

export function isDarkModeEnabled(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('dark');
}

export function getStoredThemePreference(): ThemePreference {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light' || saved === 'system') {
      return saved;
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  return isDarkModeEnabled() ? 'dark' : 'light';
}

export function resolveIsDark(pref: ThemePreference): boolean {
  if (pref === 'dark') return true;
  if (pref === 'light') return false;
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function setDarkModeEnabled(isDark: boolean): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  document.documentElement.classList.toggle('dark', isDark);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
  } catch {
    // Ignore storage errors in restricted environments
  }
  window.dispatchEvent(
    new CustomEvent(THEME_EVENT, { detail: { isDark } })
  );
}

export function subscribeThemeChange(
  onChange: (isDark: boolean) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleCustom = (evt: Event) => {
    const custom = evt as CustomEvent<{ isDark?: boolean }>;
    if (typeof custom.detail?.isDark === 'boolean') {
      onChange(custom.detail.isDark);
    } else {
      onChange(isDarkModeEnabled());
    }
  };

  const handleStorage = (evt: StorageEvent) => {
    if (evt.key !== THEME_STORAGE_KEY) return;
    const pref = getStoredThemePreference();
    const nextIsDark = resolveIsDark(pref);
    document.documentElement.classList.toggle('dark', nextIsDark);
    onChange(nextIsDark);
  };

  window.addEventListener(THEME_EVENT, handleCustom);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(THEME_EVENT, handleCustom);
    window.removeEventListener('storage', handleStorage);
  };
}
