/**
 * Gate store — progress, and the root attributes the site bleeds through.
 *
 * Kept apart from `gate-crypto.ts` on purpose. `src/scripts/bleed.ts` runs on
 * EVERY page so the bleed survives a view transition, and it must not drag
 * PBKDF2 and the seal opener into every page's bundle. Store and attributes
 * here; crypto there.
 *
 * The bleed rides on attributes rather than on a class because it has to be
 * re-asserted after every navigation: `swapRootAttributes` removes every
 * attribute on <html> that does not start with `data-astro-`.
 */

export const STORE_KEY = 'gate.v1'
export const GATE_VERSION = 1

/** The five scenes, in the order they open. Index + 1 is the bleed step. */
export const SCENE_IDS = ['01', '02', '03', '04', '05'] as const
export type SceneId = (typeof SCENE_IDS)[number]

export interface GateStore {
  v: number
  /** opened scenes, by id */
  open: Record<string, 1>
  /** the witness object has been inspected in the console — see console.ts */
  witness: 0 | 1
  sealed: 0 | 1
  /** the content note has been acknowledged once */
  warned: 0 | 1
  /** the door (404) accepted the archive's own name — the key to G—01 */
  door: 0 | 1
  /** the scene's own key (the previous answer) was handed over at its veil */
  keys: Record<string, 1>
  attempts: Record<string, number>
  /** epoch ms of the first visit */
  first: number
  /** the source hint sheet for that scene has been opened, per scene */
  hints: Record<string, number>
  /** epoch ms each scene was first seen — the hint clock runs from here */
  seen: Record<string, number>
  /** epoch ms each scene was opened */
  solvedAt: Record<string, number>
}

export const emptyStore = (): GateStore => ({
  v: GATE_VERSION,
  open: {},
  witness: 0,
  sealed: 0,
  warned: 0,
  door: 0,
  keys: {},
  attempts: {},
  first: Date.now(),
  hints: {},
  seen: {},
  solvedAt: {},
})

/**
 * Storage throws in private-mode Safari and whenever the reader blocks it.
 * The game still has to be playable, so it degrades to a per-session object —
 * you can finish in one sitting, it just will not be remembered.
 */
let memory: GateStore | null = null
/** false once a write has thrown; from then on the session copy is the truth */
let storageOk = true

function parse(raw: string | null): GateStore {
  if (!raw) return emptyStore()
  const parsed = JSON.parse(raw) as GateStore
  if (!parsed || parsed.v !== GATE_VERSION) return emptyStore()
  return {
    ...emptyStore(),
    ...parsed,
    open: parsed.open ?? {},
    keys: parsed.keys ?? {},
    attempts: parsed.attempts ?? {},
    hints: parsed.hints ?? {},
    seen: parsed.seen ?? {},
    solvedAt: parsed.solvedAt ?? {},
  }
}

/* Read through to storage every time while it works (another tab may have
   moved on); the in-memory copy is only the fallback. */
export function readStore(): GateStore {
  if (!storageOk && memory) return memory
  try {
    return (memory = parse(localStorage.getItem(STORE_KEY)))
  } catch {
    storageOk = false
    return (memory ??= emptyStore())
  }
}

export function writeStore(next: GateStore): GateStore {
  memory = next
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(next))
  } catch {
    /* session only — the older browsers and the locked-down ones */
    storageOk = false
  }
  return next
}

export function clearStore(): GateStore {
  memory = null
  try {
    localStorage.removeItem(STORE_KEY)
  } catch {
    /* nothing to clear */
  }
  return readStore()
}

/** How far the site has bled: 0 with nothing open, 6 once the seal is broken. */
export function bleedStep(store: GateStore): number {
  if (store.sealed) return 6
  let step = 0
  for (let i = 0; i < SCENE_IDS.length; i++) if (store.open[SCENE_IDS[i]]) step = i + 1
  return step
}

/**
 * Re-assert the bleed on <html>. Called pre-paint by the inline head script in
 * BaseLayout (so a returning reader never sees a flash of Klein Blue) and
 * again after every view transition by `src/scripts/bleed.ts`.
 */
export function applyRoot(store: GateStore, root: Element = document.documentElement): void {
  for (const id of SCENE_IDS) {
    if (store.open[id]) root.setAttribute('data-gate-' + id, 'open')
    else root.removeAttribute('data-gate-' + id)
  }
  if (store.sealed) root.setAttribute('data-gate', 'sealed')
  else root.removeAttribute('data-gate')
  if (store.witness) root.setAttribute('data-gate-witness', '1')
  else root.removeAttribute('data-gate-witness')
  root.setAttribute('data-gate-index', store.sealed ? '06' : '05')
}
/**
 * What a page asks for before it opens at all. Every scene is behind the one
 * before it; G—01 is behind the door, because the archive's own name is the
 * first thing a reader has to produce.
 */
export type Requirement = SceneId | 'door'

export function requirement(id: string): Requirement | null {
  if (id === 'seal') return '05'
  if (id === '01') return 'door'
  const index = SCENE_IDS.indexOf(id as SceneId)
  return index > 0 ? SCENE_IDS[index - 1] : null
}

/** True once the key a page asks for has been handed over. */
export function isUnlocked(store: GateStore, id: string): boolean {
  if (store.keys[id]) return true
  const need = requirement(id)
  if (!need) return true
  return need === 'door' ? Boolean(store.door) : Boolean(store.open[need])
}

/**
 * The case board and the progress rail show G—01 as the way in — the door key is
 * asked for on the page itself, not on the board. (Without this a fresh reader
 * sees five locked cards and no obvious door.)
 */
export function boardUnlocked(store: GateStore, id: string): boolean {
  return id === '01' || isUnlocked(store, id)
}
