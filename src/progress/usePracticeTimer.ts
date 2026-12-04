import { useEffect } from 'react'
import { storage } from '../storage'

/** Adds practice time while `active` and the page is visible. Saves every 15 s and on stop. */
export function usePracticeTimer(active: boolean): void {
  useEffect(() => {
    if (!active) return
    let last = performance.now()
    let seconds = 0
    const tick = () => {
      const now = performance.now()
      if (document.visibilityState === 'visible') seconds += (now - last) / 1000
      last = now
    }
    const flush = () => {
      tick()
      const whole = Math.floor(seconds)
      if (whole <= 0) return
      seconds -= whole
      void storage().practice.add(whole)
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush()
      else last = performance.now()
    }
    const iv = window.setInterval(flush, 15000)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.clearInterval(iv)
      document.removeEventListener('visibilitychange', onVisibility)
      flush()
    }
  }, [active])
}
