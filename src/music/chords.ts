import { STANDARD_TUNING } from './tuning'

export type ChordCategory = 'major' | 'minor' | 'seventh' | 'sus-add' | 'power' | 'barre'

/**
 * A chord voicing. Arrays run low E (string 6) to high E (string 1).
 * frets: -1 = muted, 0 = open, n = absolute fret.
 * fingers: 0 = none, 1 index, 2 middle, 3 ring, 4 little.
 */
export interface ChordShape {
  id: string
  name: string
  category: ChordCategory
  frets: number[]
  fingers: number[]
  barre?: { fret: number; from: number; to: number } // string numbers, e.g. from 6 to 1
  tip?: string
  beginner?: boolean
}

const s = (frets: string): number[] => frets.split('').map((c) => (c === 'x' ? -1 : parseInt(c, 36)))
const f = (fingers: string): number[] => fingers.split('').map((c) => (c === '-' ? 0 : Number(c)))

function chord(
  id: string,
  name: string,
  category: ChordCategory,
  frets: string,
  fingers: string,
  extra: Partial<ChordShape> = {},
): ChordShape {
  return { id, name, category, frets: s(frets), fingers: f(fingers), ...extra }
}

export const CHORDS: ChordShape[] = [
  // Open major
  chord('c', 'C', 'major', 'x32010', '-32-1-', { beginner: true, tip: 'Keep your fingers arched so the open G and E ring clearly.' }),
  chord('a', 'A', 'major', 'x02220', '--123-', { beginner: true, tip: 'Three fingers squeezed into the 2nd fret. Let the top E ring.' }),
  chord('g', 'G', 'major', '320003', '21---3', { beginner: true, tip: 'Strum all six strings. Your middle finger anchors the low G.' }),
  chord('e', 'E', 'major', '022100', '-231--', { beginner: true, tip: 'One of the fullest-sounding chords. Strum all six strings.' }),
  chord('d', 'D', 'major', 'xx0232', '---132', { beginner: true, tip: 'Strum only the top four strings, starting from the open D.' }),
  chord('f-easy', 'F (easy)', 'major', 'xx3211', '--3211', { beginner: true, barre: { fret: 1, from: 2, to: 1 }, tip: 'A small barre on the top two strings. A stepping stone to the full F.' }),
  chord('f', 'F', 'barre', '133211', '134211', { barre: { fret: 1, from: 6, to: 1 }, tip: 'E shape barred at fret 1. Roll your index finger slightly onto its side.' }),
  chord('bb', 'B♭', 'barre', 'x13331', '-13331', { barre: { fret: 1, from: 5, to: 1 }, tip: 'A shape at fret 1. Flatten your ring finger across three strings.' }),
  chord('b', 'B', 'barre', 'x24442', '-13331', { barre: { fret: 2, from: 5, to: 1 }, tip: 'A shape barred at fret 2.' }),

  // Minor
  chord('am', 'Am', 'minor', 'x02210', '--231-', { beginner: true, tip: 'Same shape as E, moved over one string.' }),
  chord('em', 'Em', 'minor', '022000', '-23---', { beginner: true, tip: 'The easiest chord: two fingers, all six strings.' }),
  chord('dm', 'Dm', 'minor', 'xx0231', '---231', { beginner: true, tip: 'Top four strings only.' }),
  chord('bm', 'Bm', 'barre', 'x24432', '-13421', { barre: { fret: 2, from: 5, to: 1 }, tip: 'Am shape barred at fret 2. Skip the low E.' }),
  chord('fsm', 'F♯m', 'barre', '244222', '134111', { barre: { fret: 2, from: 6, to: 1 }, tip: 'Em shape barred at fret 2.' }),
  chord('cm', 'Cm', 'barre', 'x35543', '-13421', { barre: { fret: 3, from: 5, to: 1 }, tip: 'Am shape barred at fret 3.' }),
  chord('gm', 'Gm', 'barre', '355333', '134111', { barre: { fret: 3, from: 6, to: 1 }, tip: 'Em shape barred at fret 3.' }),

  // Sevenths
  chord('a7', 'A7', 'seventh', 'x02020', '--2-3-', { beginner: true }),
  chord('b7', 'B7', 'seventh', 'x21202', '-213-4', { tip: 'The go-to B chord for beginners in the key of E.' }),
  chord('c7', 'C7', 'seventh', 'x32310', '-3241-'),
  chord('d7', 'D7', 'seventh', 'xx0212', '---213', { beginner: true }),
  chord('e7', 'E7', 'seventh', '020100', '-2-1--', { beginner: true }),
  chord('g7', 'G7', 'seventh', '320001', '32---1'),
  chord('am7', 'Am7', 'seventh', 'x02010', '--2-1-', { beginner: true }),
  chord('em7', 'Em7', 'seventh', '022030', '-12-3-'),
  chord('dm7', 'Dm7', 'seventh', 'xx0211', '---211', { barre: { fret: 1, from: 2, to: 1 } }),
  chord('cmaj7', 'Cmaj7', 'seventh', 'x32000', '-32---', { beginner: true }),
  chord('fmaj7', 'Fmaj7', 'seventh', 'xx3210', '--321-', { beginner: true, tip: 'A friendly substitute for F.' }),
  chord('amaj7', 'Amaj7', 'seventh', 'x02120', '--213-'),
  chord('dmaj7', 'Dmaj7', 'seventh', 'xx0222', '---111', { barre: { fret: 2, from: 3, to: 1 } }),

  // Sus and add
  chord('dsus2', 'Dsus2', 'sus-add', 'xx0230', '---13-'),
  chord('dsus4', 'Dsus4', 'sus-add', 'xx0233', '---134'),
  chord('asus2', 'Asus2', 'sus-add', 'x02200', '--12--'),
  chord('asus4', 'Asus4', 'sus-add', 'x02230', '--123-'),
  chord('esus4', 'Esus4', 'sus-add', '022200', '-234--'),
  chord('cadd9', 'Cadd9', 'sus-add', 'x32033', '-21-34', { tip: 'Pairs well with G (320033) because the ring and little fingers stay put.' }),

  // Power chords
  chord('e5', 'E5', 'power', '022xxx', '-13---', { beginner: true }),
  chord('a5', 'A5', 'power', 'x022xx', '--13--', { beginner: true }),
  chord('d5', 'D5', 'power', 'xx023x', '---13-'),
  chord('f5', 'F5', 'power', '133xxx', '134---'),
  chord('g5', 'G5', 'power', '355xxx', '134---'),
  chord('c5', 'C5', 'power', 'x355xx', '-134--'),
]

export const CATEGORY_LABELS: Record<ChordCategory, string> = {
  major: 'Major',
  minor: 'Minor',
  seventh: '7ths',
  'sus-add': 'Sus & add',
  power: 'Power',
  barre: 'Barre',
}

export function findChord(id: string): ChordShape | undefined {
  return CHORDS.find((c) => c.id === id)
}

/** MIDI notes sounded by a voicing, low to high (muted strings skipped). */
export function chordMidiNotes(shape: Pick<ChordShape, 'frets'>): number[] {
  return shape.frets.flatMap((fret, i) => (fret < 0 ? [] : [STANDARD_TUNING[i]!.midi + fret]))
}

/** Lowest fret shown in a 5-fret diagram window. */
export function diagramBaseFret(shape: Pick<ChordShape, 'frets'>): number {
  const fretted = shape.frets.filter((n) => n > 0)
  const max = Math.max(0, ...fretted)
  if (max <= 4) return 1
  return Math.min(...fretted)
}
