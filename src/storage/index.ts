import { createIndexedDbStorage } from './indexeddb'
import type { Storage } from './types'

export * from './types'

let instance: Storage | null = null

export function storage(): Storage {
  instance ??= createIndexedDbStorage()
  return instance
}
