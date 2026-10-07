/**
 * ARCHIVE G — verdicts and their consequences. Shared by the form, the
 * terminal and the console; nothing here animates (motion/effects/gate.ts
 * listens for the events dispatched below — GSAP owns transform).
 *
 * Two locks live here as well, because every front end has to respect them:
 *   - the scene's hint sheet has to have been opened (the KEY from the page
 *     source) before an answer is even considered — see source.ts;
 *   - the previous scene's answer is the key to this page — that one is asked
 *     for by the veil in lock.ts and only remembered here.
 *
 * Decrypted or decoded text is only ever written with textContent.
 */
import { DOOR, sceneOf, type Scene } from '../../data/gates'
import { site } from '../../data/site'
import { decodeBase64Text, normalize, normalizeToken, sha256Hex } from '../../lib/gate-crypto'
import { applyRoot, isUnlocked, readStore, writeStore, type GateStore } from '../../lib/gate-store'
import { hintUnlocked } from './source'

export type Verdict = 'open' | 'near' | 'no'

/** colder with every refusal — and never a lockout */
export const DENIED = ['No.', 'Wrong.', 'Again.', 'Noted.', 'Recorded.', 'Watched.']

export const deniedWord = (attempts: number): string =>
  DENIED[Math.min(Math.max(attempts, 1) - 1, DENIED.length - 1)]

export const HINT_LOCKED = 'Locked. Margins only.'
export const ORDER_LOCKED = 'Out of order.'
export const KEY_DENIED = 'No.'

export function setState(next: 'idle' | 'checking' | 'denied' | 'open'): void {
  document.documentElement.setAttribute('data-gate-state', next)
}

async function expected(scene: Scene): Promise<string | null> {
  if (scene.digest) return scene.digest
  if (scene.derive === 'site-description') {
    const decoded = decodeBase64Text(site.description)
    return decoded ? sha256Hex(normalize(decoded)) : null
  }
  return null
}

async function matches(want: string | null, value: string, mode: 'text' | 'token'): Promise<boolean> {
  if (!want) return false
  const norm = mode === 'token' ? normalizeToken(value) : normalize(value)
  return Boolean(norm) && (await sha256Hex(norm)) === want
}

export async function judge(scene: Scene, input: string): Promise<Verdict> {
  const value = scene.mode === 'token' ? normalizeToken(input) : normalize(input)
  if (!value) return 'no'
  const digest = await sha256Hex(value)
  const want = await expected(scene)
  if (want && digest === want) return 'open'
  if (scene.nearMiss && digest === scene.nearMiss) return 'near'
  return 'no'
}

/**
 * The key a page asks for — the answer to the scene before it, or to the door.
 *
 * Deliberately not `submit()`: the veil must not be blocked by the *previous*
 * page's hint lock, and handing the key over here must not mark that scene as
 * read. Both the plaintext and its Base64 form are accepted, which is the same
 * pair the door asks a reader for.
 */
export async function judgeKey(need: string, input: string): Promise<boolean> {
  const value = input.trim()
  if (!value) return false
  if (need === 'door') {
    if (await matches(DOOR.digest, value, 'text')) return true
    const decoded = decodeBase64Text(value)
    return Boolean(decoded && (await matches(DOOR.digest, decoded, 'text')))
  }
  const scene = sceneOf(need)
  if (!scene) return false
  const want = await expected(scene)
  if (await matches(want, value, scene.mode)) return true
  if (scene.mode === 'text') {
    const decoded = decodeBase64Text(value)
    if (decoded && (await matches(want, decoded, 'text'))) return true
  }
  return false
}

export function release(id: string): void {
  document.querySelectorAll('[data-gate-fragment="' + id + '"]').forEach((el) => el.removeAttribute('hidden'))
  document.querySelectorAll('[data-gate-next="' + id + '"]').forEach((el) => el.removeAttribute('hidden'))
}

/** worst attempt count on record — the page never forgets being got wrong */
export function showCracks(): void {
  const worst = Object.values(readStore().attempts).reduce((most, n) => Math.max(most, n), 0)
  document.documentElement.setAttribute('data-gate-cracks', String(Math.min(6, worst)))
}

export function openScene(scene: Scene, store: GateStore = readStore()): void {
  const first = !store.open[scene.id]
  store.open[scene.id] = 1
  if (first) store.solvedAt[scene.id] = Date.now()
  writeStore(store)
  applyRoot(store)
  release(scene.id)
  setState('open')
  window.dispatchEvent(new CustomEvent('gate:opened', { detail: { id: scene.id, step: scene.bleed, first } }))
}

export function deny(id: string): number {
  const store = readStore()
  const attempts = (store.attempts[id] = (store.attempts[id] ?? 0) + 1)
  writeStore(store)
  setState('denied')
  showCracks()
  window.dispatchEvent(new CustomEvent('gate:denied', { detail: { id, attempts } }))
  return attempts
}

/** one entry point for every front end; returns the line to show */
export async function submit(id: string, value: string): Promise<{ verdict: Verdict; line: string }> {
  const scene = sceneOf(id)
  if (!scene) return { verdict: 'no', line: 'No such entry.' }
  if (!isUnlocked(readStore(), id)) return { verdict: 'no', line: ORDER_LOCKED }
  if (!hintUnlocked(id)) return { verdict: 'no', line: HINT_LOCKED }
  setState('checking')
  const verdict = await judge(scene, value)
  if (verdict === 'open') {
    openScene(scene)
    return { verdict, line: scene.reveal }
  }
  if (verdict === 'near') {
    setState('denied')
    window.dispatchEvent(new CustomEvent('gate:near', { detail: { id } }))
    return { verdict, line: scene.nearMissNote ?? 'Close.' }
  }
  return { verdict, line: deniedWord(deny(id)) }
}
