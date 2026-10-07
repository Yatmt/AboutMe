/**
 * The margin-note lock.
 *
 * The hints live in the page source (see source.ts) and this is the only way to
 * them: read the sheet in the source, type the KEY it ends with, and the scene's
 * answer field unlocks. `core.ts` refuses a submission until then, so the rule
 * holds for the form, the in-page terminal and the console alike — there is no
 * back door into an answer.
 *
 * Hint text is written with textContent, from the comment, at the moment the
 * lock opens. It is never in the markup, and never in the bundle.
 */
import { hintUnlocked, readSheet, unlockHint } from './source'

const ERROR = 'Wrong.'
const LABELS = ['DIRECTION', 'METHOD', 'NEARLY']

let watching = false

function open(host: HTMLElement, id: string): void {
  const list = host.querySelector<HTMLElement>('[data-hint-list]')
  if (!list || list.dataset.filled) return
  const sheet = readSheet(id)
  if (!sheet) return
  list.dataset.filled = '1'
  sheet.lines.forEach((text, index) => {
    const row = document.createElement('li')
    row.className = 'hint-row'
    row.dataset.hintLevel = String(index + 1)
    const no = document.createElement('span')
    no.className = 'hint-no'
    no.textContent = String(index + 1).padStart(2, '0') + ' · ' + LABELS[index]
    const body = document.createElement('p')
    body.className = 'hint-text'
    body.tabIndex = -1
    body.textContent = text
    row.append(no, body)
    list.append(row)
  })
}

function render(host: HTMLElement): void {
  const id = host.dataset.gateHints ?? ''
  const unlocked = hintUnlocked(id)
  host.toggleAttribute('data-hint-open', unlocked)
  if (unlocked) open(host, id)
  const list = host.querySelector<HTMLElement>('[data-hint-list]')
  const form = host.querySelector<HTMLFormElement>('[data-hint-form]')
  const status = host.querySelector<HTMLElement>('[data-hint-status]')
  if (list) list.hidden = !(unlocked && list.dataset.filled)
  if (form) form.hidden = unlocked
  if (status && unlocked) status.textContent = 'Open.'
  if (status && !unlocked && status.dataset.keep !== '1') status.textContent = ''
}

function bindGate(id: string): void {
  const form = document.querySelector<HTMLFormElement>('form[data-gate-form="' + id + '"]')
  if (!form) return
  const input = form.querySelector<HTMLInputElement>('input')
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')
  const locked = !hintUnlocked(id)
  form.toggleAttribute('data-hint-locked', locked)
  if (input) {
    input.disabled = locked
    input.placeholder = locked ? 'locked · margins only' : ''
  }
  if (button) button.disabled = locked
}

export function bindHints(): void {
  document.querySelectorAll<HTMLElement>('[data-gate-hints]').forEach((host) => {
    const id = host.dataset.gateHints ?? ''
    if (!host.dataset.bound) {
      host.dataset.bound = '1'
      const form = host.querySelector<HTMLFormElement>('[data-hint-form]')
      const input = form?.querySelector<HTMLInputElement>('input')
      const status = host.querySelector<HTMLElement>('[data-hint-status]')
      form?.addEventListener('submit', (event) => {
        event.preventDefault()
        if (!input) return
        if (unlockHint(id, input.value)) {
          render(host)
          window.dispatchEvent(new CustomEvent('gate:hint', { detail: { id } }))
          document.querySelector<HTMLInputElement>('form[data-gate-form="' + id + '"] input')?.focus({ preventScroll: true })
          return
        }
        if (status) {
          status.dataset.keep = '1'
          status.textContent = ERROR
        }
        host.setAttribute('data-hint-denied', '')
        window.setTimeout(() => host.removeAttribute('data-hint-denied'), 700)
        input.select()
      })
    }
    render(host)
    bindGate(id)
  })
  if (watching) return
  watching = true
  const refreshAll = () => {
    document.querySelectorAll<HTMLElement>('[data-gate-hints]').forEach(render)
    document.querySelectorAll<HTMLFormElement>('form[data-gate-form]').forEach((form) => bindGate(form.dataset.gateForm ?? ''))
  }
  /* a key, or a solve: either one opens the sheet and the answer field */
  window.addEventListener('gate:hint', refreshAll)
  window.addEventListener('gate:opened', refreshAll)
}
