/**
 * The seal: three fields, PBKDF2 + AES-GCM. The plaintext stays in memory and
 * is rendered as paragraphs with textContent — never as markup.
 */
import sealedJson from '../../data/sealed.json'
import { SEAL } from '../../data/gates'
import { canDecrypt, openSeal, type Sealed } from '../../lib/gate-crypto'
import { applyRoot, readStore, writeStore } from '../../lib/gate-store'
import { setState } from './core'
import { elapsed } from './scenes'

function renderSealed(text: string, host: HTMLElement): void {
  host.replaceChildren()
  for (const block of text.split(/\n{2,}/)) {
    const trimmed = block.trim()
    if (!trimmed) continue
    const p = document.createElement('p')
    p.textContent = trimmed
    host.append(p)
  }
  host.removeAttribute('hidden')
}

/** the evidence strip: what each opened scene handed back */
export function markEvidence(): void {
  const store = readStore()
  document.querySelectorAll<HTMLElement>('[data-evidence]').forEach((el) => {
    el.toggleAttribute('data-open', Boolean(store.open[el.dataset.evidence ?? '']))
  })
}

export function bindSeal(): void {
  const form = document.querySelector<HTMLFormElement>('form[data-gate-seal]')
  if (!form || form.dataset.bound) return
  form.dataset.bound = '1'
  const status = form.querySelector<HTMLElement>('[data-gate-status]')
  const body = document.querySelector<HTMLElement>('[data-seal-body]')
  const stamp = document.querySelector<HTMLElement>('[data-seal-stamp]')
  const total = document.querySelector<HTMLElement>('[data-seal-time]')
  const say = (text: string, kind: 'open' | 'denied' | null) => {
    if (!status) return
    status.textContent = text
    status.classList.toggle('gate-status--open', kind === 'open')
    status.classList.toggle('gate-status--denied', kind === 'denied')
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (!status || !body) return
    if (!canDecrypt()) return say(SEAL.insecure, 'denied')
    const data = new FormData(form)
    say('UNSEALING…', null)
    form.setAttribute('aria-busy', 'true')
    setState('checking')
    try {
      const text = await openSeal(
        sealedJson as Sealed,
        String(data.get('value') ?? ''),
        String(data.get('representation') ?? ''),
        String(data.get('operation') ?? '')
      )
      renderSealed(text, body)
      const store = readStore()
      store.sealed = 1
      writeStore(store)
      applyRoot(store)
      stamp?.removeAttribute('hidden')
      if (total) {
        total.textContent = 'TIME ON FILE ' + elapsed(store.first)
        total.removeAttribute('hidden')
      }
      form.hidden = true
      say(SEAL.done, 'open')
      setState('open')
      window.dispatchEvent(new CustomEvent('gate:sealed'))
      body.focus({ preventScroll: true })
    } catch {
      say(SEAL.fail, 'denied')
      setState('denied')
      window.dispatchEvent(new CustomEvent('gate:denied', { detail: { id: 'seal' } }))
    } finally {
      form.removeAttribute('aria-busy')
    }
  })
}
