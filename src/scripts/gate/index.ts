/**
 * ARCHIVE G — the case-file runtime. Loaded only by GateLayout; the rest of
 * the site pays for bleed.ts and the store alone.
 *
 * Hoisted module scripts run once per document, so everything is bound by
 * data- hooks and re-bound on astro:page-load. Two rules: decrypted text is
 * never stored or inserted as markup, and nothing here animates — the motion
 * layer listens for the gate:* events (GSAP owns transform).
 */
import { applyRoot, readStore } from '../../lib/gate-store'
import { banner, installApi } from '../gate-console'
import { deniedWord, release, showCracks, submit } from './core'
import { bindForms } from './forms'
import { bindHints } from './hints'
import { bindHud, markHud } from './hud'
import { bindLock } from './lock'
import { assemble, bindOath, bindPlates, erase, markEntries, measure, observe } from './scenes'
import { bindSeal, markEvidence } from './seal'
import { bindTerminal } from './terminal'

let installed = false

function refresh(): void {
  markHud()
  markEntries()
  markEvidence()
}

function boot(): void {
  applyRoot(readStore())
  if (!installed) {
    installed = true
    banner()
    installApi({
      store: readStore,
      reprint(id) {
        if (!readStore().open[id]) return false
        release(id)
        return true
      },
      async answer(id, value) {
        const { verdict, line } = await submit(id, value)
        return verdict === 'open' ? 'Filed. ' + line : line
      },
      observe,
      erase,
    })
    window.addEventListener('gate:opened', refresh)
    window.addEventListener('gate:denied', markHud)
    window.addEventListener('gate:sealed', refresh)
  }
  bindLock()
  bindHints()
  bindForms()
  bindSeal()
  bindOath()
  bindPlates()
  bindHud()
  bindTerminal()
  showCracks()
  refresh()
  assemble()
  measure()
}

export { deniedWord }

boot()
document.addEventListener('astro:page-load', boot)
document.addEventListener('astro:after-swap', () => applyRoot(readStore()))
