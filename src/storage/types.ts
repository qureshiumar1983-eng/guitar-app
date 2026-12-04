/**
 * Storage interfaces. The UI depends only on these, so the IndexedDB
 * implementation can later be wrapped by one that syncs with the API
 * (phase 5) without touching screens.
 */
export type ThemePreference = 'system' | 'light' | 'dark'

export interface Settings {
  theme: ThemePreference
  /** Reference pitch for A4 in Hz. */
  a4: number
}

export const DEFAULT_SETTINGS: Settings = { theme: 'system', a4: 440 }

export interface SettingsRepo {
  get(): Promise<Settings>
  update(patch: Partial<Settings>): Promise<Settings>
}

export interface Storage {
  settings: SettingsRepo
}
