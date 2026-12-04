import type { IDBPDatabase } from 'idb'
import type { GuitarDB } from '../storage/indexeddb'
import { collection, COLLECTIONS, SETTINGS_KEY, sameRecord, type CollectionDef } from './collections'
import { markPending } from './tracking'

export interface SyncItem {
  collection: string
  key: string
  data: Record<string, unknown> | null
  updatedAt: number
  deleted: boolean
}

export interface SyncTransport {
  pull(since: number): Promise<{ version: number; records: SyncItem[] }>
  push(records: SyncItem[]): Promise<{ version: number }>
}

export interface SyncResult {
  pulled: number
  pushed: number
  /** Local records changed by the pull. */
  changedLocally: number
  version: number
}

type Db = IDBPDatabase<GuitarDB>
type AnyRec = Record<string, unknown> & { updatedAt?: number }
// The stores share no common value type, so go through a loose view.
type LooseStore = { get(k: string): Promise<unknown>; put(v: unknown, k?: string): Promise<unknown>; delete(k: string): Promise<void>; getAll(): Promise<unknown[]> }
const loose = (db: Db, def: CollectionDef, mode: IDBTransactionMode = 'readonly') =>
  db.transaction(def.store, mode).store as unknown as LooseStore

async function readLocal(db: Db, def: CollectionDef, key: string): Promise<AnyRec | undefined> {
  return (await loose(db, def).get(def.keyPath ? key : SETTINGS_KEY)) as AnyRec | undefined
}

async function writeLocal(db: Db, def: CollectionDef, rec: AnyRec): Promise<void> {
  if (def.keyPath) await loose(db, def, 'readwrite').put(rec)
  else await loose(db, def, 'readwrite').put(rec, SETTINGS_KEY)
}

const SYNC_STATE = 'syncState'
export async function syncVersion(db: Db): Promise<number> {
  return ((await db.get('kv', SYNC_STATE)) as { version?: number } | undefined)?.version ?? 0
}
async function setSyncState(db: Db, version: number) {
  await db.put('kv', { version, lastSyncAt: Date.now() }, SYNC_STATE)
}
export async function lastSyncAt(db: Db): Promise<number | undefined> {
  return ((await db.get('kv', SYNC_STATE)) as { lastSyncAt?: number } | undefined)?.lastSyncAt
}
export async function resetSyncState(db: Db) {
  await db.delete('kv', SYNC_STATE)
}

/** Mark every local record for upload, e.g. on first sign-in from a device that already has data. */
export async function markAllPending(db: Db): Promise<void> {
  for (const def of COLLECTIONS) {
    if (!def.keyPath) {
      if (await readLocal(db, def, SETTINGS_KEY)) await markPending(db, def.name, SETTINGS_KEY)
      continue
    }
    const all = (await loose(db, def).getAll()) as AnyRec[]
    for (const r of all) await markPending(db, def.name, String(r[def.keyPath]))
  }
}

/** Apply remote changes to local data, merging where both sides changed. */
async function applyRemote(db: Db, items: SyncItem[]): Promise<number> {
  let changed = 0
  for (const item of items) {
    const def = collection(item.collection)
    if (!def) continue
    const local = await readLocal(db, def, item.key)
    const pendingId = `${def.name}\n${item.key}`
    if (item.deleted) {
      if (local && (local.updatedAt ?? 0) > item.updatedAt) continue // edited here after the delete: keep
      if (local) {
        await loose(db, def, 'readwrite').delete(item.key)
        changed++
      }
      await db.delete('pending', pendingId)
      continue
    }
    const remote = item.data as AnyRec
    if (!local) {
      await writeLocal(db, def, remote)
      changed++
      continue
    }
    const merged = def.merge(local, remote)
    if (!sameRecord(merged, local)) {
      await writeLocal(db, def, merged)
      changed++
    }
    // The server lacks something only this device has: send the merge back.
    if (!sameRecord(merged, remote)) await markPending(db, def.name, item.key)
    else await db.delete('pending', pendingId)
  }
  return changed
}

async function collectPending(db: Db): Promise<{ items: SyncItem[]; marks: Map<string, number> }> {
  const pending = await db.getAll('pending')
  const items: SyncItem[] = []
  const marks = new Map<string, number>()
  for (const p of pending) {
    const def = collection(p.collection)
    marks.set(p.id, p.at)
    if (!def) continue
    const local = await readLocal(db, def, p.key)
    if (p.deleted || !local) items.push({ collection: p.collection, key: p.key, data: null, updatedAt: p.at, deleted: true })
    else items.push({ collection: p.collection, key: p.key, data: local, updatedAt: local.updatedAt ?? p.at, deleted: false })
  }
  return { items, marks }
}

/** Pull, merge, push. Safe to call any time; a no-op when nothing changed. */
export async function runSync(db: Db, transport: SyncTransport): Promise<SyncResult> {
  const since = await syncVersion(db)
  const pulled = await transport.pull(since)
  const changedLocally = await applyRemote(db, pulled.records)
  let version = pulled.version

  const { items, marks } = await collectPending(db)
  for (let i = 0; i < items.length; i += 500) {
    const res = await transport.push(items.slice(i, i + 500))
    version = Math.max(version, res.version)
  }
  // Clear only marks that weren't renewed while we were pushing.
  for (const [id, at] of marks) {
    const now = await db.get('pending', id)
    if (now && now.at === at) await db.delete('pending', id)
  }
  // Only advance past our own push if nobody else wrote in between.
  await setSyncState(db, items.length > 0 && version > pulled.version + 1 ? pulled.version : version)
  return { pulled: pulled.records.length, pushed: items.length, changedLocally, version }
}
