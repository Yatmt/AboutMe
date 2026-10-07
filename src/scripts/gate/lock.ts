/**
 * The key gate.
 *
 * Every scene sits behind the one before it: G—01 behind the door, G—02 behind
 * G—01's answer, the seal behind G—05's. Landing on a page early raises this
 * veil, and the veil wants the key — the previous answer, as written or encoded.
 * Handing it over records the key for *this* page; it deliberately does not mark
 * the previous scene as read, because it was never opened.
 *
 * With scripting off the veil stays hidden and the page is readable: the site
 * has to work without JS, so this is an enhancement. With JS it is a wall.
 */
import { SCENES } from '../../data/gates'
import { isUnlocked, readStore, requirement, writeStore } from '../../lib/gate-store'
import { judgeKey, KEY_DENIED, setState } from './core'

export function bindLock(): void {
  const veil = document.querySelector<HTMLElement>('[data-gate-lock]')
  if (!veil) return
  const id = veil.dataset.gateLock ?? ''
  if (!id) return
  const root = document.documentElement
  const need = requirement(id)
  const form = veil.querySelector<HTMLFormElement>('[data-lock-form]')
  const input = form?.querySelector<HTMLInputElement>('input')
  const status = veil.querySelector<HTMLElement>('[data-lock-status]')

  const apply = () => {
    const open = isUnlocked(readStore(), id)
    veil.hidden = open
    root.toggleAttribute('data-gate-locked', !open)
  }

  if (!veil.dataset.bound) {
    veil.dataset.bound = '1'
    form?.addEventListener('submit', async (event) => {
      event.preventDefault()
      if (!input || !need) return
      if (!input.value.trim()) {
        if (status) status.textContent = 'Blank.'
        input.focus()
        return
      }
      form.setAttribute('aria-busy', 'true')
      const ok = await judgeKey(need, input.value)
      form.removeAttribute('aria-busy')
      if (ok) {
        const store = readStore()
        store.keys[id] = 1
        writeStore(store)
        if (status) status.textContent = 'Accepted.'
        window.dispatchEvent(new CustomEvent('gate:keyed', { detail: { id } }))
        apply()
        document.querySelector<HTMLElement>('.case-title')?.focus({ preventScroll: true })
        return
      }
      if (status) status.textContent = KEY_DENIED
      setState('denied')
      window.dispatchEvent(new CustomEvent('gate:denied', { detail: { id } }))
      input.select()
    })
    window.addEventListener('gate:opened', apply)
  }

  const back = veil.querySelector<HTMLAnchorElement>('[data-lock-back]')
  const prev = need && need !== 'door' ? SCENES.find((scene) => scene.id === need) : null
  if (back) {
    if (prev) {
      back.href = '/g/' + prev.id
      back.textContent = 'BACK TO ' + prev.fig + ' →'
    } else {
      back.href = '/g/'
      back.textContent = 'CASE FILE →'
    }
  }

  const locked = !isUnlocked(readStore(), id)
  apply()
  if (locked && input) input.focus({ preventScroll: true })
}
