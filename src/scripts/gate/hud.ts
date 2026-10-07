/**
 * The progress rail across the top of every case-file page: which scenes are
 * open, which one this is, how long the file has been open.
 */
import { boardUnlocked, readStore } from '../../lib/gate-store'
import { elapsed } from './scenes'

let ticking: number | undefined

export function markHud(): void {
  const hud = document.querySelector<HTMLElement>('[data-gate-hud]')
  if (!hud) return
  const store = readStore()
  const here = hud.dataset.gateHud ?? ''
  hud.querySelectorAll<HTMLElement>('[data-hud-step]').forEach((el) => {
    const id = el.dataset.hudStep ?? ''
    const open = id === 'seal' ? Boolean(store.sealed) : Boolean(store.open[id])
    el.toggleAttribute('data-open', open)
    el.toggleAttribute('data-locked', !open && !boardUnlocked(store, id))
    if (id === here) el.setAttribute('aria-current', 'step')
    else el.removeAttribute('aria-current')
  })
  const tries = hud.querySelector<HTMLElement>('[data-hud-attempts]')
  if (tries) tries.textContent = String(store.attempts[here] ?? 0).padStart(2, '0')
}

export function bindHud(): void {
  window.clearInterval(ticking)
  const time = document.querySelector<HTMLElement>('[data-hud-time]')
  markHud()
  if (!time) return
  const tick = () => {
    time.textContent = elapsed(readStore().first)
  }
  tick()
  ticking = window.setInterval(tick, 1000)
}
