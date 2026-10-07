/**
 * The door — what this archive answers when the path is Base64.
 *
 * Any path that decodes to something short and printable gets echoed back, so
 * the mechanic teaches itself: the site's own description has been Base64 since
 * the first commit, and now the URL is too. A path that decodes to the
 * archive's own name opens it.
 *
 * The decoded string is attacker-controlled. It is written with `textContent`,
 * never as markup, and `decodePathToken` already refused anything that is not
 * short, printable, valid UTF-8 and round-trippable.
 *
 * The stock 404 stays the default DOM: with no JS, or with a path that is not
 * Base64, this page is exactly the page it was before.
 */
import { DOOR } from '../data/gates'
import { readStore, writeStore } from '../lib/gate-store'
import { decodeBase64Text, decodePathToken, normalize, sha256Hex } from '../lib/gate-crypto'
import { banner } from './gate-console'

banner()

const hit = decodePathToken(window.location.pathname)

if (hit) {
  const show = (selector: string): HTMLElement | null => {
    const el = document.querySelector<HTMLElement>(selector)
    el?.removeAttribute('hidden')
    return el
  }

  document.querySelector('[data-door-body]')?.setAttribute('hidden', '')
  document.querySelector('[data-door-quote]')?.setAttribute('hidden', '')

  const decoded = show('[data-door-decoded]')
  if (decoded) decoded.textContent = DOOR.decodedLabel + '：' + hit.decoded

  show('[data-door-cold]')

  /* async, but deliberately not awaited: the stock 404 must not wait on a
     digest to paint */
  void (async () => {
    if ((await sha256Hex(normalize(hit.decoded))) !== DOOR.digest) return
    const cold = document.querySelector('[data-door-cold]')
    if (cold) cold.textContent = DOOR.hit
    const enter = show('[data-door-enter]')
    if (enter) {
      const target = document.querySelector<HTMLAnchorElement>('[data-door-enter]')
      target?.focus({ preventScroll: true })
    }
    /* the name a reader just proved they hold is also the key to G—01: write it
       down so the first scene does not ask for it twice */
    const store = readStore()
    store.door = 1
    writeStore(store)
    document.querySelector('[data-door-decoded]')?.setAttribute('data-hit', '')
    document.documentElement.setAttribute('data-door', 'open')
    window.dispatchEvent(new CustomEvent('door:open'))
  })()
}

/* the door answers Base64 — say so in the console, where the rest of the
   archive also speaks */
if (!hit) {
  const example = btoa('hello')
  console.log('Not Base64. Try /' + example)
} else {
  const round = decodeBase64Text(btoa(hit.decoded))
  if (round === hit.decoded) console.log('Read: ' + hit.decoded)
}