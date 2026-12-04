import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { DEFAULT_SETTINGS, type Settings, type SettingsRepo, type Storage } from './types'

interface GuitarDB extends DBSchema {
  kv: { key: string; value: unknown }
}

const DB_NAME = 'guitar-app'
const DB_VERSION = 1

function open(): Promise<IDBPDatabase<GuitarDB>> {
  return openDB<GuitarDB>(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion) {
      // Add a case per version bump; never edit earlier cases.
      if (oldVersion < 1) db.createObjectStore('kv')
    },
  })
}

class IdbSettingsRepo implements SettingsRepo {
  constructor(private readonly db: Promise<IDBPDatabase<GuitarDB>>) {}

  async get(): Promise<Settings> {
    const stored = (await (await this.db).get('kv', 'settings')) as Partial<Settings> | undefined
    return { ...DEFAULT_SETTINGS, ...stored }
  }

  async update(patch: Partial<Settings>): Promise<Settings> {
    const next = { ...(await this.get()), ...patch }
    await (await this.db).put('kv', next, 'settings')
    return next
  }
}

export function createIndexedDbStorage(): Storage {
  const db = open()
  return { settings: new IdbSettingsRepo(db) }
}
