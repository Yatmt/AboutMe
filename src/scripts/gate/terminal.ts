/**
 * The in-page terminal — the console layer for readers without devtools
 * (phones, locked-down browsers). Commands are looked up in a whitelist in
 * gate-console.ts; nothing typed here is ever evaluated. Output is text nodes.
 */
import { getArchive } from '../gate-console'

const HISTORY: string[] = []
let active: { panel: HTMLElement; input: HTMLInputElement; setOpen: (open: boolean) => void; toggle?: HTMLElement } | null = null
let keysBound = false

function onKey(event: KeyboardEvent): void {
  if (!active || !active.panel.isConnected) return
  const { panel, input, setOpen } = active
  const typing = (event.target as Element | null)?.closest?.('input, textarea, [contenteditable]')
  if (event.key === '`' && (!typing || event.target === input)) {
    event.preventDefault()
    setOpen(panel.hidden)
  } else if (event.key === 'Escape' && !panel.hidden) {
    setOpen(false)
    active.toggle?.focus()
  }
}

function line(log: HTMLElement, text: string, kind = ''): HTMLElement {
  const row = document.createElement('div')
  row.className = 'term-line' + (kind ? ' term-line--' + kind : '')
  row.textContent = text
  log.append(row)
  return row
}

/** look hands over an object; expanding it is what fires the witness */
function witnessNode(log: HTMLElement): void {
  const archive = getArchive()
  if (!archive) return
  const node = document.createElement('button')
  node.type = 'button'
  node.className = 'term-node'
  node.setAttribute('aria-expanded', 'false')
  node.textContent = '▸ witness { records, body }'
  node.addEventListener('click', () => {
    if (node.getAttribute('aria-expanded') === 'true') return
    node.setAttribute('aria-expanded', 'true')
    node.textContent = '▾ witness'
    for (const text of archive.witness()) line(log, '    ' + text, 'witness')
    log.scrollTop = log.scrollHeight
  })
  log.append(node)
}

export function bindTerminal(): void {
  const panel = document.querySelector<HTMLElement>('[data-gate-term]')
  if (!panel || panel.dataset.bound) return
  panel.dataset.bound = '1'
  const log = panel.querySelector<HTMLElement>('[data-term-log]')
  const form = panel.querySelector<HTMLFormElement>('[data-term-form]')
  const input = form?.querySelector<HTMLInputElement>('input')
  const toggles = document.querySelectorAll<HTMLButtonElement>('[data-term-toggle]')
  if (!log || !form || !input) return
  let cursor = 0

  const setOpen = (open: boolean) => {
    panel.hidden = !open
    toggles.forEach((t) => t.setAttribute('aria-expanded', String(open)))
    document.documentElement.toggleAttribute('data-gate-term', open)
    if (open) {
      input.focus({ preventScroll: true })
      window.dispatchEvent(new CustomEvent('gate:term'))
    }
  }
  toggles.forEach((t) => t.addEventListener('click', () => setOpen(panel.hidden)))

  active = { panel, input, setOpen, toggle: toggles[0] }
  if (!keysBound) {
    keysBound = true
    document.addEventListener('keydown', onKey)
  }

  input.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    if (!HISTORY.length) return
    event.preventDefault()
    cursor = Math.max(0, Math.min(HISTORY.length, cursor + (event.key === 'ArrowUp' ? -1 : 1)))
    input.value = HISTORY[cursor] ?? ''
  })

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    const raw = input.value.trim()
    input.value = ''
    if (!raw) return
    HISTORY.push(raw)
    cursor = HISTORY.length
    line(log, '> ' + raw, 'cmd')
    const [name, ...args] = raw.replace(/^__archive\./, '').replace(/[()"'`,]/g, ' ').split(/\s+/).filter(Boolean)
    if (name === 'clear') {
      log.replaceChildren()
      return
    }
    const archive = getArchive()
    if (!archive) {
      line(log, 'No registrar.', 'err')
      return
    }
    const out = await archive.run(name, args)
    for (const text of out) line(log, text)
    if (name === 'look') witnessNode(log)
    log.scrollTop = log.scrollHeight
  })
}
