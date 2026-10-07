/**
 * Per-scene instruments: the content note, the case board, G—02's plates,
 * G—04's witness panel, and the G—02 reveal. Text only via textContent.
 */
import { PLATE_GROUPS, PLATE_ORDER, SCENES } from '../../data/gates'
import { applyRoot, boardUnlocked, clearStore, readStore, writeStore } from '../../lib/gate-store'
import { WITNESS_KEY } from '../gate-console'

export function bindOath(): void {
  const oath = document.querySelector<HTMLElement>('[data-oath]')
  if (!oath || oath.dataset.bound) return
  oath.dataset.bound = '1'
  if (readStore().warned) {
    oath.hidden = true
    return
  }
  oath.querySelector('[data-oath-enter]')?.addEventListener('click', () => {
    const store = readStore()
    store.warned = 1
    writeStore(store)
    oath.hidden = true
    document.querySelector<HTMLElement>('[data-gate-entry="01"]')?.focus({ preventScroll: true })
  })
}

const clock = (ms: number): string => {
  const s = Math.max(0, Math.round(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(s % 60).padStart(2, '0')
}
export const elapsed = (from: number, to = Date.now()): string => clock(to - from)

/** the case board: open / current / locked, and when each one was opened */
export function markEntries(): void {
  const store = readStore()
  let current = false
  document.querySelectorAll<HTMLElement>('[data-gate-entry]').forEach((el) => {
    const id = el.dataset.gateEntry ?? ''
    const open = Boolean(store.open[id])
    const unlocked = boardUnlocked(store, id)
    el.toggleAttribute('data-open', open)
    el.toggleAttribute('data-locked', !unlocked)
    const here = !open && unlocked && !current
    if (here) current = true
    el.toggleAttribute('data-current', here)
    const time = el.querySelector<HTMLElement>('[data-entry-time]')
    if (time) time.textContent = open && store.solvedAt[id] ? '+' + elapsed(store.first, store.solvedAt[id]) : ''
  })
  const count = document.querySelector<HTMLElement>('[data-board-count]')
  if (count) count.textContent = String(SCENES.filter((s) => store.open[s.id]).length).padStart(2, '0')
}

/** G—02 reveal: computed from the printed groups, never stored */
export function assemble(): void {
  const host = document.querySelector<HTMLElement>('[data-assemble]')
  if (!host) return
  const word = PLATE_ORDER.map((index) => atob(PLATE_GROUPS[index])).join('')
  const plain = host.querySelector<HTMLElement>('[data-assemble-word]')
  const encoded = host.querySelector<HTMLElement>('[data-assemble-encoded]')
  if (plain) plain.textContent = word
  if (encoded) encoded.textContent = btoa(word)
}

/**
 * G—02: the plates can be put back in register. Buttons are the source of
 * truth (keyboard and no-motion readers); the drag in motion/effects/
 * gate-plates.ts calls the same reorder. Registration only aligns the plates
 * — it never decodes them; the reader still does that.
 */
export function platesOrder(host: HTMLElement): number[] {
  return Array.from(host.querySelectorAll<HTMLElement>('[data-plate]')).map((el) => Number(el.dataset.plate))
}

export function checkPlates(host: HTMLElement): void {
  const registered = platesOrder(host).join() === PLATE_ORDER.join()
  const was = host.hasAttribute('data-registered')
  host.toggleAttribute('data-registered', registered)
  const status = host.querySelector<HTMLElement>('[data-plates-status]')
  if (status) status.textContent = registered ? 'In register.' : 'Out of register.'
  host.querySelectorAll<HTMLButtonElement>('[data-plate-move]').forEach((b) => {
    const plate = b.closest<HTMLElement>('[data-plate]')
    const list = Array.from(host.querySelectorAll('[data-plate]'))
    const index = plate ? list.indexOf(plate) : -1
    b.disabled = b.dataset.plateMove === 'up' ? index <= 0 : index >= list.length - 1
  })
  if (registered && !was) window.dispatchEvent(new CustomEvent('gate:registered'))
}

export function movePlate(host: HTMLElement, plate: HTMLElement, delta: number): void {
  const list = Array.from(host.querySelectorAll<HTMLElement>('[data-plate]'))
  const index = list.indexOf(plate)
  const target = list[index + delta]
  if (!target) return
  if (delta < 0) target.before(plate)
  else target.after(plate)
  checkPlates(host)
}

export function bindPlates(): void {
  const host = document.querySelector<HTMLElement>('[data-plates]')
  if (!host || host.dataset.bound) return
  host.dataset.bound = '1'
  host.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-plate-move]')
    const plate = button?.closest<HTMLElement>('[data-plate]')
    if (!button || !plate) return
    movePlate(host, plate, button.dataset.plateMove === 'up' ? -1 : 1)
    button.disabled ? plate.querySelector<HTMLButtonElement>('[data-plate-move]:not(:disabled)')?.focus() : button.focus()
  })
  // the drag (motion/effects/gate-plates.ts) asks for the same move
  host.addEventListener('gate:plate-move', (event) => {
    const { index, delta } = (event as CustomEvent<{ index: number; delta: number }>).detail
    const plate = host.querySelectorAll<HTMLElement>('[data-plate]')[index]
    let step = delta
    while (plate && step !== 0) {
      movePlate(host, plate, Math.sign(step))
      step -= Math.sign(step)
    }
  })
  checkPlates(host)
}

let measuring: number | undefined

/** G—04: the archive measures the reader. All local; nothing is sent. */
export function measure(): void {
  window.clearInterval(measuring)
  if (!document.querySelector('[data-m-elapsed]')) return
  const set = (selector: string, value: string) => {
    const el = document.querySelector<HTMLElement>(selector)
    if (el && el.textContent !== value) el.textContent = value
  }
  const zone = -new Date().getTimezoneOffset() / 60
  const tick = () => {
    set('[data-m-elapsed]', elapsed(readStore().first))
    set('[data-m-attempts]', String(readStore().attempts['04'] ?? 0))
  }
  set('[data-m-viewport]', window.innerWidth + ' × ' + window.innerHeight)
  set('[data-m-zone]', 'UTC' + (zone >= 0 ? '+' : '') + zone)
  set('[data-m-lang]', navigator.language || 'unknown')
  set('[data-m-scheme]', document.documentElement.getAttribute('data-theme') ?? 'light')
  tick()
  measuring = window.setInterval(tick, 1000)
}

export function observe(): void {
  const store = readStore()
  const first = !store.witness
  if (first) {
    store.witness = 1
    writeStore(store)
    applyRoot(store)
  }
  document.querySelectorAll('[data-witness]').forEach((el) => el.removeAttribute('hidden'))
  document.querySelectorAll<HTMLElement>('[data-witness-word]').forEach((el) => {
    el.textContent = WITNESS_KEY
  })
  window.dispatchEvent(new CustomEvent('gate:witness', { detail: { first } }))
}

export function erase(): void {
  clearStore()
  applyRoot(readStore())
  window.location.reload()
}
