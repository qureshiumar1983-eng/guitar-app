import { memo, useEffect, useRef } from 'react'
import { displayChord } from '../../songs/chordSymbol'
import type { Timeline } from '../../songs/timeline'

interface Props {
  timeline: Timeline
  /** Current beat index, or -1 when stopped. */
  current: number
  /** Highlight this span (loop). */
  loopSpan?: number | null
  onBeatTap?: (beatIndex: number) => void
  selected?: Set<number>
  autoScroll?: boolean
  /** Listening verdicts by beat index. */
  marks?: Map<number, 'right' | 'late' | 'wrong' | 'missed'>
  /** Scrollable element that contains the chart; only it scrolls, never the page. */
  scrollRef?: React.RefObject<HTMLElement | null>
}

/** Lead-sheet style chart: one row of bars per line, chord names where they change. */
export const ChartView = memo(function ChartView({ timeline, current, loopSpan, onBeatTap, selected, autoScroll = true, scrollRef, marks }: Props) {
  const per = timeline.beatsPerBar
  const currentBar = current >= 0 ? timeline.beats[current]?.bar : undefined
  const barRefs = useRef(new Map<number, HTMLDivElement>())

  useEffect(() => {
    const box = scrollRef?.current
    const el = currentBar === undefined ? undefined : barRefs.current.get(currentBar)
    if (!autoScroll || !box || !el) return
    const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop
    box.scrollTo({ top: top - box.clientHeight / 3, behavior: 'smooth' })
  }, [currentBar, autoScroll, scrollRef])

  return (
    <div className="chart">
      {timeline.spans.map((span, si) => {
        const bars: number[] = []
        for (let b = span.startBeat; b < span.endBeat; b += per) bars.push(b)
        return (
          <section key={si} className={`chart-section${loopSpan === si ? ' looping' : ''}`}>
            <h3 className="chart-section-label">{span.label}</h3>
            <div className="chart-bars">
              {bars.map((start) => {
                const barNo = timeline.beats[start]!.bar
                return (
                  <div
                    key={start}
                    className={`chart-bar${barNo === currentBar ? ' now' : ''}`}
                    ref={(el) => {
                      if (el) barRefs.current.set(barNo, el)
                      else barRefs.current.delete(barNo)
                    }}
                  >
                    {Array.from({ length: per }, (_, k) => {
                      const beat = timeline.beats[start + k]!
                      const showName = k === 0 || beat.change
                      const cls = `chart-beat${beat.index === current ? ' now' : ''}${selected?.has(beat.index) ? ' selected' : ''}${showName ? ' named' : ''}${marks?.has(beat.index) ? ` mark v-${marks.get(beat.index)}` : ''}`
                      const content = showName ? displayChord(beat.chord) : '·'
                      return onBeatTap ? (
                        <button key={k} className={cls} onClick={() => onBeatTap(beat.index)} aria-label={`Bar ${barNo + 1} beat ${k + 1}: ${beat.chord}`}>
                          {content}
                        </button>
                      ) : (
                        <span key={k} className={cls}>
                          {content}
                        </span>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
})
