/**
 * The answer form. Verification lives in core.ts so the terminal and the
 * console take exactly the same path.
 */
import { sceneOf } from '../../data/gates'
import { readStore } from '../../lib/gate-store'
import { release, submit } from './core'

export function bindForms(): void {
  document.querySelectorAll<HTMLFormElement>('form[data-gate-form]').forEach((form) => {
    if (form.dataset.bound) return
    form.dataset.bound = '1'

    const scene = sceneOf(form.dataset.gateForm ?? '')
    const input = form.querySelector<HTMLInputElement>('input')
    const status = form.querySelector<HTMLElement>('[data-gate-status]')
    if (!scene || !input || !status) return

    // the archive writes it down as you type: the same text, a beat late
    const echo = form.querySelector<HTMLElement>('[data-gate-echo]')
    if (echo) {
      const mirror = () => {
        echo.textContent = input.value
      }
      input.addEventListener('input', mirror)
      mirror()
    }

    const mark = (kind: 'open' | 'denied' | null, text: string) => {
      status.textContent = text
      status.classList.toggle('gate-status--open', kind === 'open')
      status.classList.toggle('gate-status--denied', kind === 'denied')
    }

    if (readStore().open[scene.id]) {
      release(scene.id)
      form.setAttribute('data-solved', '')
      mark('open', 'FILED.')
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault()
      if (!input.value.trim()) {
        mark('denied', 'Blank.')
        input.focus()
        return
      }
      form.setAttribute('aria-busy', 'true')
      const { verdict, line } = await submit(scene.id, input.value)
      form.removeAttribute('aria-busy')
      if (verdict === 'open') {
        form.setAttribute('data-solved', '')
        mark('open', line)
        const next = document.querySelector<HTMLElement>('[data-gate-next="' + scene.id + '"] a')
        next?.focus({ preventScroll: true })
        return
      }
      mark('denied', line)
      input.select()
    })
  })
}
