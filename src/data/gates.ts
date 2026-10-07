/**
 * ARCHIVE G — the six scenes.
 *
 * Everything a reader can read lives here, and everything that decides whether
 * an answer is right lives here too, but only as a SHA-256 digest: the plaintext
 * answers are never in this repo. They are either printed on a page (and have to
 * be decoded, assembled, counted or observed) or derived from `site.ts` at
 * runtime. `scripts/smoke-gate.mjs` enforces the rule against the build output.
 *
 * The copy here is English: the case file is not part of the Chinese site, and
 * a reader only meets it after the door. The bleed step is the scene's other
 * half — opening a scene hands one more surface of the site to the blood ramp.
 * See the GATE section of `src/styles/global.css`.
 */
import type { SceneId } from '../lib/gate-store'

export type AnswerMode = 'text' | 'token'

export interface Scene {
  id: SceneId
  /** designation printed on the docket */
  fig: string
  label: string
  title: string
  prompt: string
  mode: AnswerMode
  /** sha256 of the normalised answer — absent when it is derived at runtime */
  digest?: string
  /** derive the expected answer from published material instead of a digest */
  derive?: 'site-description'
  /** digest of a near miss that deserves its own rejection */
  nearMiss?: string
  nearMissNote?: string
  reveal: string
  bleed: 1 | 2 | 3 | 4 | 5
  /** where the "next" link goes once this scene is open */
  next: string
}

export const SCENES: Scene[] = [
  {
    id: '01',
    fig: 'G—01',
    label: 'TRANSLATION',
    title: 'THE HEAD',
    prompt: 'What does it say?',
    mode: 'text',
    derive: 'site-description',
    nearMiss: '19d9eeb2ae374f7915a6de8456f22136c9d518e8a974d58b5b8f91d0a360635a',
    nearMissNote: 'You corrected it.',
    reveal: 'e / y transposed.',
    bleed: 1,
    next: '/g/02',
  },
  {
    id: '02',
    fig: 'G—02',
    label: 'REGISTRATION',
    title: 'THE PLATES',
    prompt: 'Spell the word.',
    mode: 'text',
    digest: '161965df2d19166dafa20a1524d78331e099a0fc87c264f9dd1dea7d22c66281',
    reveal: 'You wrote it.',
    bleed: 2,
    next: '/g/03',
  },
  {
    id: '03',
    fig: 'G—03',
    label: 'LEDGER',
    title: 'ONE SHORT',
    prompt: 'Which number?',
    mode: 'token',
    digest: '3491f905b529783de4a51ec9e0b7926fc07bf9a82c3a5a31340ef8ed33d974ff',
    reveal: 'S—04.',
    bleed: 3,
    next: '/g/04',
  },
  {
    id: '04',
    fig: 'G—04',
    label: 'THE COPY',
    title: 'THE COPY',
    prompt: 'The key.',
    mode: 'text',
    digest: '87780fa5de684e87cb92b279f0bc07b14f572851e73b8943a097c1770a5f38e6',
    reveal: 'Filed. No notes.',
    bleed: 4,
    next: '/g/05',
  },
  {
    id: '05',
    fig: 'G—05',
    label: 'OPERATION',
    title: 'THE OPERATION',
    prompt: 'Its name.',
    mode: 'text',
    digest: '371a286d5872a3730d644327581546ec3e658bbf1a3c7f7f0de2bc19905d4402',
    reveal: 'The third field.',
    bleed: 5,
    next: '/g/seal',
  },
]

export const sceneOf = (id: string): Scene | undefined => SCENES.find((s) => s.id === id)

/**
 * The three printed groups of G—02, in the order the plate prints them — which
 * is the wrong order. The assembled word is computed from these at runtime
 * (`PLATE_ORDER[i]`), never stored: the word is a credential, the pieces are
 * the puzzle.
 */
export const PLATE_GROUPS = ['aXNo', 'TXlB', 'bmd1'] as const
export const PLATE_ORDER = [1, 2, 0] as const

/** The ledger G—03 counts. One entry of the six is not listed. */
export const LEDGER_HEAD = { intake: '06', listed: '05' }
export const LEDGER = [
  { id: 'S—01', note: 'COMPLETE' },
  { id: 'S—02', note: 'COMPLETE' },
  { id: 'S—03', note: 'TWO VERSIONS' },
  { id: 'S—05', note: 'COMPLETE' },
  { id: 'S—06', note: 'IN PROGRESS' },
]
export const LEDGER_HOLE = 'S—04'

/** The plate G—05 is naming: value, representation, and the blank. */
export const OPERATION_PLATES = [
  { from: 'VALUE', to: 'REPRESENTATION' },
  { from: 'REPRESENTATION', to: 'VALUE' },
  { from: '?', to: '?' },
]

export const WARNING = {
  title: 'READING NOTE',
  body: 'Intrusive memory · dissociation · fiction · wipe: __archive.erase("CONFIRM")',
  enter: 'CONTINUE',
  leave: 'LEAVE',
}

export const SEAL = {
  title: 'THE SEAL',
  prompt: 'Three fields.',
  fields: [
    { name: 'value', label: 'VALUE', hint: 'the word' },
    { name: 'representation', label: 'REPRESENTATION', hint: 'encoded' },
    { name: 'operation', label: 'OPERATION', hint: 'the link' },
  ],
  fail: 'No match.',
  insecure: 'Needs WebCrypto — https or localhost.',
  done: 'Unsealed. Memory only.',
}

/**
 * The door. `digest` is the archive's own name — the word a reader has to
 * encode themselves and put in the path. It is stored as a digest for the same
 * reason every other answer is: the bundle ships this file, and the word is
 * half of the seal.
 */
export const DOOR = {
  digest: '161965df2d19166dafa20a1524d78331e099a0fc87c264f9dd1dea7d22c66281',
  decodedLabel: 'decodes to',
  cold: 'Not asked for.',
  hit: 'Known.',
  enter: 'OPEN',
}
