import knockin from '../../samples/knockin-on-heavens-door.json'
import standByMe from '../../samples/stand-by-me.json'
import { storage } from '../storage'
import { validateChart } from './chart'

const SEEDED_KEY = 'samplesSeeded'

/** Adds the bundled sample charts the first time the Songs screen opens. */
export async function seedSamplesOnce(): Promise<void> {
  if (localStorage.getItem(SEEDED_KEY)) return
  localStorage.setItem(SEEDED_KEY, '1')
  await addSamples()
}

export async function addSamples(): Promise<void> {
  for (const raw of [knockin, standByMe]) {
    const r = validateChart(raw)
    if (!r.ok) continue
    if (await storage().songs.get(r.chart.id)) continue
    const now = Date.now()
    await storage().songs.put({ id: r.chart.id, chart: r.chart, createdAt: now, updatedAt: now })
  }
}
