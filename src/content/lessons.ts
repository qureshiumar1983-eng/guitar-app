import { positions, SCALES } from '../music/fretboard'
import type { Lesson, Level } from './types'

const A_MINOR_PENT_BOX1 = positions('6:5 6:8 5:5 5:7 4:5 4:7 3:5 3:7 2:5 2:8 1:5 1:8')

export const LESSONS: Lesson[] = [
  // ───────────── Beginner ─────────────
  {
    id: 'b1-open-strings',
    level: 'beginner',
    title: 'Meet your strings',
    summary: 'Hold the guitar comfortably and play each open string.',
    minutes: 5,
    steps: [
      {
        title: 'Get comfortable',
        text: [
          'Sit up straight with the guitar body resting on your right leg. The neck points slightly up, to your left.',
          'Your right forearm rests on the top edge of the body so your hand hangs over the sound hole.',
          'Keep your left thumb behind the neck, roughly opposite your middle finger. Relax your shoulders.',
        ],
        tip: 'Tune up before every session. It takes a minute and makes everything sound better.',
      },
      {
        title: 'The six strings',
        text: [
          'From the thickest (closest to your face) to the thinnest: E, A, D, G, B, E.',
          'Guitarists number them the other way: the thin high E is string 1, the thick low E is string 6.',
          'A memory trick: Eddie Ate Dynamite, Good Bye Eddie.',
        ],
        fretboard: { positions: positions('6:0 5:0 4:0 3:0 2:0 1:0') },
      },
    ],
    exercise: {
      type: 'notes',
      notes: positions('6:0 5:0 4:0 3:0 2:0 1:0'),
      prompt: 'Pluck each open string, thickest first. Let each one ring.',
    },
  },
  {
    id: 'b2-em-am',
    level: 'beginner',
    title: 'First chords: Em and Am',
    summary: 'Two easy, great-sounding minor chords.',
    minutes: 8,
    steps: [
      {
        title: 'E minor',
        text: [
          'Place your middle finger on the 2nd fret of the A string and your ring finger on the 2nd fret of the D string.',
          'Press just behind the fret wire, using your fingertips. Strum all six strings.',
        ],
        chords: ['em'],
      },
      {
        title: 'A minor',
        text: [
          'Index on the B string, 1st fret. Middle on the D string, 2nd fret. Ring on the G string, 2nd fret.',
          'Skip the low E: start your strum from the open A string.',
          'Notice that Am uses the same shape as E major, moved over by one string.',
        ],
        chords: ['am'],
        tip: 'If a string sounds dull, a finger is probably touching it. Arch your fingers more.',
      },
    ],
    exercise: { type: 'chords', chords: ['em', 'am', 'em', 'am'], prompt: 'Strum each chord once and let it ring.' },
  },
  {
    id: 'b3-c-g-d',
    level: 'beginner',
    title: 'The big three: C, G and D',
    summary: 'The three chords behind thousands of songs.',
    minutes: 10,
    steps: [
      {
        title: 'C major',
        text: ['Ring finger on the 3rd fret of the A string, middle on the D string 2nd fret, index on the B string 1st fret.', 'Strum from the A string down.'],
        chords: ['c'],
      },
      {
        title: 'G major',
        text: ['Middle finger on the low E 3rd fret, index on the A string 2nd fret, ring on the high E 3rd fret.', 'Strum all six strings.'],
        chords: ['g'],
      },
      {
        title: 'D major',
        text: ['A little triangle: index on G 2nd fret, middle on high E 2nd fret, ring on B 3rd fret.', 'Strum only the top four strings, from the open D.'],
        chords: ['d'],
        tip: 'G, C and D together are a complete song kit. Try G-C-D-G slowly.',
      },
    ],
    exercise: { type: 'chords', chords: ['c', 'g', 'd', 'g'] },
  },
  {
    id: 'b4-a-e',
    level: 'beginner',
    title: 'A and E major',
    summary: 'Two bright chords that sit side by side.',
    minutes: 8,
    steps: [
      {
        title: 'E major',
        text: ['Like Em, plus your index finger on the G string 1st fret.', 'Strum all six strings. It is one of the fullest chords on the guitar.'],
        chords: ['e'],
      },
      {
        title: 'A major',
        text: ['Index, middle and ring fingers side by side on the 2nd fret of the D, G and B strings.', 'It is a tight squeeze. Angle your fingers so the high E can ring open.'],
        chords: ['a'],
      },
    ],
    exercise: { type: 'chords', chords: ['e', 'a', 'd', 'a'] },
  },
  {
    id: 'b5-down-strums',
    level: 'beginner',
    title: 'Strumming in time',
    summary: 'Steady down strums with a pulse.',
    minutes: 6,
    steps: [
      {
        title: 'Feel the beat',
        text: [
          'Most songs count in fours: 1, 2, 3, 4.',
          'Strum down once on every beat. Move from the wrist, loosely, like shaking water off your hand.',
          'Steady beats matter more than speed or perfect chords.',
        ],
        chords: ['em'],
      },
    ],
    exercise: { type: 'strum', chord: 'em', bpm: 70, pattern: 'D.D.D.D.', bars: 4 },
  },
  {
    id: 'b6-eighth-pattern',
    level: 'beginner',
    title: 'A strumming pattern',
    summary: 'The down, down-up, up-down-up pattern used everywhere.',
    minutes: 8,
    steps: [
      {
        title: 'Down, down-up, up-down-up',
        text: [
          'Count “1 & 2 & 3 & 4 &”. Your hand moves down on the numbers and up on the “&”s, all the time.',
          'Only some movements hit the strings: D . D U . U D U',
          'The missed strums are the secret. Keep your hand moving through them.',
        ],
        chords: ['g'],
        tip: 'Say the pattern out loud at first: “down, down-up, up-down-up”.',
      },
    ],
    exercise: { type: 'strum', chord: 'g', bpm: 70, pattern: 'D.DU.UDU', bars: 4 },
  },
  {
    id: 'b7-changes-g-c',
    level: 'beginner',
    title: 'Clean changes: G to C',
    summary: 'The one-minute changes drill.',
    minutes: 5,
    steps: [
      {
        title: 'One-minute changes',
        text: [
          'Switch between two chords as many times as you can in a minute, strumming once each time.',
          'Speed comes from not lifting your fingers too far from the strings.',
          'Do this every day for a week and watch your number grow.',
        ],
        chords: ['g', 'c'],
        tip: 'Move your fingers together as one shape, not one at a time.',
      },
    ],
    exercise: { type: 'changes', chords: ['g', 'c'], seconds: 60, goal: 15 },
  },
  {
    id: 'b8-changes-a-d',
    level: 'beginner',
    title: 'Clean changes: A to D',
    summary: 'A pair that keeps one finger close.',
    minutes: 5,
    steps: [
      {
        title: 'Find the guide finger',
        text: [
          'Your index finger is on the 2nd fret of the G string in D, and nearby in A.',
          'Slide it rather than lifting it, and let the others follow.',
        ],
        chords: ['a', 'd'],
      },
    ],
    exercise: { type: 'changes', chords: ['a', 'd'], seconds: 60, goal: 15 },
  },

  // ───────────── Intermediate ─────────────
  {
    id: 'i1-first-barre',
    level: 'intermediate',
    title: 'Your first barre: F',
    summary: 'One finger across all six strings.',
    minutes: 10,
    steps: [
      {
        title: 'Warm up with easy F',
        text: ['Start with the small barre: your index finger flat across the B and high E strings at the 1st fret.', 'Play only the top four strings.'],
        chords: ['f-easy'],
      },
      {
        title: 'The full F',
        text: [
          'Lay your index finger across all six strings at the 1st fret, then add the E major shape with your other fingers, one fret higher.',
          'Roll the index finger slightly onto its bony side, close to the fret. Pull back gently with your arm instead of squeezing with your thumb.',
        ],
        chords: ['f'],
        tip: 'Barres take weeks to sound clean. Buzzing is normal at first.',
      },
    ],
    exercise: { type: 'chords', chords: ['f-easy', 'f', 'f'] },
  },
  {
    id: 'i2-movable-barres',
    level: 'intermediate',
    title: 'Movable barre shapes',
    summary: 'E-shape and A-shape barres reach every chord.',
    minutes: 10,
    steps: [
      {
        title: 'Two shapes, every key',
        text: [
          'The F barre is an E shape. Slide it up two frets and it becomes G, up to the 3rd fret with a minor shape and it is Gm.',
          'The A shape barre (like B♭ and Bm) has its root on the A string.',
          'Learn the notes on the low E and A strings and you can play any major or minor chord.',
        ],
        chords: ['bb', 'bm', 'fsm'],
      },
    ],
    exercise: { type: 'chords', chords: ['f', 'bb', 'bm', 'fsm'] },
  },
  {
    id: 'i3-minor-pentatonic',
    level: 'intermediate',
    title: 'The minor pentatonic',
    summary: 'The five-note scale behind most rock and blues solos.',
    minutes: 10,
    steps: [
      {
        title: 'Box one in A',
        text: [
          'Put your index finger at the 5th fret. Each string has two notes: index plus ring or little finger.',
          'The highlighted dots are A, the root of the scale.',
          'Play it up and down slowly, one finger per fret.',
        ],
        fretboard: { positions: A_MINOR_PENT_BOX1, roots: [9] },
      },
    ],
    exercise: { type: 'notes', notes: positions('6:5 6:8 5:5 5:7 4:5 4:7'), prompt: 'Play the first octave going up: A C D E G A.' },
  },
  {
    id: 'i4-major-scale',
    level: 'intermediate',
    title: 'The major scale',
    summary: 'Do-re-mi on the guitar, in G.',
    minutes: 10,
    steps: [
      {
        title: 'G major, one octave',
        text: [
          'Start on the 3rd fret of the low E string with your middle finger: that is G.',
          'Whole, whole, half, whole, whole, whole, half: the pattern every major scale follows.',
        ],
        fretboard: { positions: positions('6:3 6:5 5:2 5:3 5:5 4:2 4:4 4:5'), roots: [7] },
      },
    ],
    exercise: { type: 'notes', notes: positions('6:3 6:5 5:2 5:3 5:5 4:2 4:4 4:5'), prompt: 'G A B C D E F♯ G, going up.' },
  },
  {
    id: 'i5-fingerpicking',
    level: 'intermediate',
    title: 'Fingerpicking basics',
    summary: 'Thumb on the bass, fingers on the treble.',
    minutes: 10,
    steps: [
      {
        title: 'Thumb and fingers',
        text: [
          'Your thumb (p) plays the three bass strings. Index (i), middle (m) and ring (a) play the G, B and high E.',
          'Rest your little finger lightly on the guitar top for stability if it helps.',
        ],
        chords: ['am', 'c'],
      },
      {
        title: 'Arpeggios',
        text: [
          'Hold Am and pick one string at a time: A, D, G, B, E. Let every note ring into the next.',
          'Then hold C and alternate: thumb on A, index on G, thumb on D, middle on B.',
        ],
        tip: 'Pick each note clearly and wait for the app to hear it before the next.',
      },
    ],
    exercise: { type: 'notes', notes: positions('5:0 4:2 3:2 2:1 1:0 5:3 3:0 4:2 2:1') },
  },
  {
    id: 'i6-barre-changes',
    level: 'intermediate',
    title: 'Changes with a barre: C to F',
    summary: 'Getting in and out of the barre quickly.',
    minutes: 5,
    steps: [
      {
        title: 'Keep the shape',
        text: ['Your ring and middle fingers move together between C and F. Lay the barre down last.', 'Count your changes each day.'],
        chords: ['c', 'f'],
      },
    ],
    exercise: { type: 'changes', chords: ['c', 'f'], seconds: 60, goal: 10 },
  },

  // ───────────── Advanced ─────────────
  {
    id: 'a1-bends',
    level: 'advanced',
    title: 'String bends',
    summary: 'Push a note up to the pitch you want.',
    minutes: 10,
    steps: [
      {
        title: 'A whole-step bend',
        text: [
          'Fret the G string at the 7th fret with your ring finger, supported by your middle and index behind it.',
          'Push the string up towards the ceiling until the note rises two frets, to the pitch of the 9th fret.',
          'The power comes from rotating your wrist, not your finger.',
        ],
        fretboard: { positions: positions('3:7 3:9 2:8 2:10'), roots: [] },
      },
    ],
    exercise: {
      type: 'notes',
      notes: positions('3:7 3:7b2 2:8 2:8b2'),
      prompt: 'Play the note, then bend it up a whole step. The app checks the pitch you reach.',
    },
  },
  {
    id: 'a2-pentatonic-lick',
    level: 'advanced',
    title: 'Your first lick',
    summary: 'A descending phrase in A minor pentatonic.',
    minutes: 8,
    steps: [
      {
        title: 'Coming down the box',
        text: ['Start on the high E 5th fret and come down through the box: A G E D C A.', 'Use alternate picking: down, up, down, up.'],
        fretboard: { positions: positions('1:5 2:8 2:5 3:7 3:5 4:7'), roots: [9] },
      },
    ],
    exercise: { type: 'notes', notes: positions('1:5 2:8 2:5 3:7 3:5 4:7') },
  },
  {
    id: 'a3-chord-tones',
    level: 'advanced',
    title: 'How chords are built',
    summary: 'Root, third and fifth.',
    minutes: 8,
    steps: [
      {
        title: 'Triads',
        text: [
          'A major chord stacks a root, a major third (4 frets up) and a fifth (7 frets up). C major is C, E and G.',
          'A minor chord lowers the third by one fret: A minor is A, C and E; A major is A, C♯ and E.',
          'That single fret is the difference between happy and sad.',
        ],
        chords: ['a', 'am'],
      },
    ],
    exercise: {
      type: 'notes',
      notes: positions('5:0 5:4 4:2 5:0 5:3 4:2'),
      anyOctave: true,
      prompt: 'Play A major (A C♯ E) then A minor (A C E) one note at a time. Any octave counts.',
    },
  },
  {
    id: 'a4-caged',
    level: 'advanced',
    title: 'The CAGED system',
    summary: 'Five open shapes that map the whole neck.',
    minutes: 10,
    steps: [
      {
        title: 'C, A, G, E, D',
        text: [
          'Every major chord can be played using one of the five open shapes: C, A, G, E and D, moved up the neck with a barre.',
          'They link together in that order. The top of one shape is the bottom of the next.',
          'Start by making sure each open shape is clean.',
        ],
        chords: ['c', 'a', 'g', 'e', 'd'],
      },
    ],
    exercise: { type: 'chords', chords: ['c', 'a', 'g', 'e', 'd'] },
  },
  {
    id: 'a5-call-response',
    level: 'advanced',
    title: 'Call and response',
    summary: 'Listen to a phrase, then play it back.',
    minutes: 8,
    steps: [
      {
        title: 'Learn by ear',
        text: [
          'Tap “Hear it” to listen to a short phrase from the A minor pentatonic box.',
          'Sing it back, then find it on the neck. Starting note: A on the D string, 7th fret.',
        ],
        fretboard: { positions: A_MINOR_PENT_BOX1, roots: [9] },
      },
    ],
    exercise: { type: 'notes', notes: positions('4:7 3:5 3:7 2:5'), prompt: 'Play the phrase you heard. Tap “Hear it” as often as you like.' },
  },
  {
    id: 'a6-improvise',
    level: 'advanced',
    title: 'Improvise',
    summary: 'Make up your own phrases in A minor pentatonic.',
    minutes: 10,
    steps: [
      {
        title: 'There are no wrong notes in the box',
        text: [
          'Play anything you like from the box. Mix short and long notes, leave gaps, repeat ideas.',
          'Try ending phrases on A, the root. It sounds like coming home.',
        ],
        fretboard: { positions: A_MINOR_PENT_BOX1, roots: [9] },
      },
    ],
    exercise: { type: 'improv', rootPc: 9, scale: SCALES.minorPentatonic, scaleName: 'A minor pentatonic', notesNeeded: 16, shape: A_MINOR_PENT_BOX1 },
  },
]

export function lessonsFor(level: Level): Lesson[] {
  return LESSONS.filter((l) => l.level === level)
}

export function findLesson(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id)
}

export function nextLesson(id: string): Lesson | undefined {
  const i = LESSONS.findIndex((l) => l.id === id)
  return i >= 0 ? LESSONS[i + 1] : undefined
}
