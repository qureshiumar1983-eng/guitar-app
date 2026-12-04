import type { IDBPDatabase } from 'idb'
import { withChangeTracking } from '../sync/tracking'
import { createIndexedDbStorage, openGuitarDb, type GuitarDB } from './indexeddb'
import type { Storage } from './types'

export * from './types'

let db: Promise<IDBPDatabase<GuitarDB>> | null = null
let instance: Storage | null = null

/** The app's database connection (shared by storage and sync). */
export function guitarDb(): Promise<IDBPDatabase<GuitarDB>> {
  db ??= openGuitarDb()
  return db
}

/** App storage. Every write is also queued for sync. */
export function storage(): Storage {
  instance ??= withChangeTracking(createIndexedDbStorage(undefined, guitarDb()), guitarDb())
  return instance
}
