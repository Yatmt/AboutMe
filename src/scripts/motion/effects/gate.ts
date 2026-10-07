/**
 * The gate — every movement in the case file is GSAP's, because CSS and GSAP
 * must never both write `transform` (stamps tilt with the separate `rotate`
 * property, so a GSAP scale on top is safe). The runtime in scripts/gate/
 * only dispatches events; this file decides what they look like.
 *
 *   gate:denied   the form judders, the page flashes blood, the title slips
 *   gate:near     a softer bounce — close, not right
 *   gate:opened   the FILED stamp slams down, the numeral bleeds
 *   gate:witness  a scanline crosses the instrument panel
 *   gate:sealed   the wordmark re-registers; the epilogue decodes paragraph by paragraph
 *   door:open     (404) the decoded name resolves out of noise
 *
 * Reduced motion never gets here (the kernel disarms), and the CSS already
 * shows every end state, so a reader without motion loses nothing.
 */
import { defineEffect, TIER } from '../kernel'
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin'
import { gsap } from '../kernel'
import { qa } from '../guards'

gsap.registerPlugin(ScrambleTextPlugin)

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/—#'

export default defineEffect({
  id: 'gate',
  minTier: TIER.MOBILE,
  when: () => !!document.querySelector('[data-gate-form], [data-gate-seal], [data-gate-hud], [data-door-decoded]'),
  targets: '.gate, .seal-grid, .stamp, .case-title-echo, .case-numeral-echo, .case-flash, .witness-eye, .brand-mark g:nth-of-type(2) use',

  run({ gsap, tier }) {
    const releases: Array<() => void> = []
    const on = (name: string, fn: (e: Event) => void) => {
      window.addEventListener(name, fn)
      releases.push(() => window.removeEventListener(name, fn))
    }
    const big = tier >= TIER.DESKTOP

    // ── intro: the evidence numeral and the second printing arrive late ──
    const echo = qa('.case-title-echo')
    if (echo.length) gsap.from(echo, { x: -14, y: -6, opacity: 0, duration: 1.1, ease: 'power3.out', delay: 0.15 })
    const numeral = qa('.case-numeral-echo')
    if (numeral.length) gsap.from(numeral, { x: big ? 60 : 20, opacity: 0, duration: 1.6, ease: 'expo.out' })

    // ── refusal ─────────────────────────────────────────────────────────
    on('gate:denied', (event) => {
      const attempts = (event as CustomEvent<{ attempts?: number }>).detail?.attempts ?? 1
      const force = Math.min(3 + attempts * 1.5, 12)
      const form = document.querySelector('.gate, .seal-grid')
      if (form) gsap.fromTo(form, { x: -force }, { x: 0, duration: 0.6, ease: 'elastic.out(1, 0.25)', overwrite: 'auto' })
      const flash = document.querySelector('.case-flash')
      if (flash) gsap.fromTo(flash, { opacity: Math.min(0.08 + attempts * 0.03, 0.28) }, { opacity: 0, duration: 0.7, ease: 'power2.out', overwrite: 'auto' })
      if (echo.length) gsap.fromTo(echo, { x: force * 0.8 }, { x: 0, duration: 0.9, ease: 'power3.out', overwrite: 'auto' })
    })

    on('gate:near', () => {
      const form = document.querySelector('.gate')
      if (form) gsap.fromTo(form, { y: -6 }, { y: 0, duration: 0.7, ease: 'bounce.out', overwrite: 'auto' })
    })

    // ── a scene opens: the stamp comes down ────────────────────────────
    on('gate:opened', () => {
      const stamp = document.querySelector('.gate .stamp--filed')
      if (stamp) {
        gsap.fromTo(stamp, { scale: 2.6, opacity: 0 }, { scale: 1, opacity: 0.9, duration: 0.42, ease: 'power4.in', overwrite: 'auto',
          onComplete: () => { gsap.fromTo('.case', { y: 3 }, { y: 0, duration: 0.35, ease: 'power2.out', clearProps: 'transform' }) } })
      }
      const flash = document.querySelector('.case-flash')
      if (flash) gsap.fromTo(flash, { opacity: 0.32 }, { opacity: 0, duration: 1.6, ease: 'power2.out', overwrite: 'auto' })
      if (numeral.length) gsap.fromTo(numeral, { x: 0 }, { x: big ? 24 : 8, duration: 1.4, ease: 'expo.out' })
      const fragment = qa('.fragment:not([hidden])').pop()
      if (fragment) gsap.from(fragment, { x: -24, opacity: 0, duration: 0.8, ease: 'power3.out', delay: 0.3 })
    })

    on('gate:witness', () => {
      const eye = document.querySelector('.witness-eye')
      if (eye) gsap.fromTo(eye, { y: 0 }, { y: () => (eye.parentElement?.clientHeight ?? 200), duration: 1.8, ease: 'sine.inOut', repeat: 2, yoyo: true })
    })

    // ── the seal ───────────────────────────────────────────────────────
    on('gate:sealed', () => {
      const slice = document.querySelector('.brand-mark g:nth-of-type(2) use')
      if (slice) {
        gsap.timeline()
          .to(slice, { attr: { x: 0 }, duration: 1.4, ease: 'power2.inOut' })
          .to({}, { duration: 1.1 })
          .to(slice, { attr: { x: -1.6 }, duration: 1.3, ease: 'power2.inOut' })
      }
      const stamp = document.querySelector('.stamp--sealed')
      if (stamp) gsap.fromTo(stamp, { scale: 3, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'power4.in' })
      const tl = gsap.timeline({ delay: 0.6 })
      qa('[data-seal-body] p').forEach((p) => {
        const text = p.textContent ?? ''
        tl.from(p, { opacity: 0, y: 10, duration: 0.4, ease: 'power2.out' })
        if (big && text.length < 400) tl.to(p, { duration: Math.min(2.4, 0.4 + text.length * 0.012), ease: 'none', scrambleText: { text, chars: CHARS, speed: 0.6, revealDelay: 0.1 } }, '<')
      })
    })

    on('door:open', () => {
      const el = document.querySelector('[data-door-decoded]')
      const text = el?.textContent ?? ''
      if (el && text) gsap.to(el, { duration: 1.2, ease: 'none', scrambleText: { text, chars: CHARS, speed: 0.5 } })
    })

    return () => releases.forEach((release) => release())
  },
})
