/**
 * ARCHIVE G — the console layer, shared by the devtools console and the
 * in-page terminal (gate/terminal.ts). Every command returns lines; the two
 * front ends only differ in where they print them.
 *
 * G—04 is solved by inspection: the witness object's getters fire when it is
 * expanded, stringified or serialised. Deterministic on purpose — devtools
 * panel detection is a heuristic that cannot be tested.
 *
 * No cryptography here: door.ts imports banner() alone.
 */
import { SCENE_IDS, type GateStore } from '../lib/gate-store'
import { SCENES, sceneOf } from '../data/gates'

export interface ConsoleHooks {
  store: () => GateStore
  reprint: (id: string) => boolean
  answer: (id: string, value: string) => Promise<string>
  observe: () => void
  erase: () => void
}

/**
 * The S—04 key.
 *
 * Kept as an `atob` literal rather than a word: the repository is public, and
 * whoever greps it for an answer should not get one for free. This is
 * obfuscation, not security — the browser decodes it, so the value is in the
 * bundle either way. The only real secrets are the seal's three keys, and none
 * of them is written down anywhere in this repository.
 */
export const WITNESS_KEY = atob('UkVHSVNURVI=')
const STYLE_BANNER = 'background:%s;color:#E8E6E1;padding:2px 8px;font-weight:700'
const NL = String.fromCharCode(10)

function accent(): string {
  try {
    return getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#002FA7'
  } catch {
    return '#002FA7'
  }
}

export function banner(): void {
  console.log('%c ARCHIVE G ', STYLE_BANNER, accent())
  console.log('REGISTRAR ONLINE. __archive.help()')
}

export const HELP = [
  'help              this list',
  'dump              progress',
  'open 03           reprint a fragment',
  'look              witness — S—04',
  'answer 04 …       submit',
  'preview 6         bleed ladder only',
  'erase CONFIRM     forget',
]

export interface Archive {
  run: (name: string, args: string[]) => Promise<string[]>
  /** fires the witness once; returns what it printed */
  witness: () => string[]
}

let archive: Archive | null = null

export function createArchive(hooks: ConsoleHooks): Archive {
  let fired = false
  const witness = (): string[] => {
    const lines = ['S—04 — off the ledger.', 'Key: ' + WITNESS_KEY]
    if (!fired) {
      fired = true
      hooks.observe()
    }
    return lines
  }

  const commands: Record<string, (args: string[]) => string[] | Promise<string[]>> = {
    help: () => HELP,
    dump: () => {
      const s = hooks.store()
      const opened = SCENES.filter((x) => s.open[x.id]).map((x) => x.fig)
      const minutes = Math.max(0, Math.round((Date.now() - s.first) / 60000))
      return [
        'FILED — ' + (opened.length ? opened.join('  ') : '(none)'),
        'REFUSALS — ' + JSON.stringify(s.attempts),
        'WITNESSED — ' + (s.witness ? 'yes' : 'not yet'),
        'SEAL — ' + (s.sealed ? 'open' : 'intact'),
        'ON FILE FOR — ' + minutes + ' minutes',
      ]
    },
    open: ([id = '']) => (hooks.reprint(id) ? [sceneOf(id)?.fig + ' reprinted.'] : ['Not open yet.']),
    look: () => ['Open it.'],
    answer: async ([id = '', ...rest]) => {
      if (!sceneOf(id)) return ['No such volume.']
      return [await hooks.answer(id, rest.join(' '))]
    },
    preview: ([step]) => {
      const wanted = Number(step ?? 6)
      const n = Math.max(0, Math.min(6, Number.isFinite(wanted) ? Math.round(wanted) : 6))
      const root = document.documentElement
      SCENE_IDS.forEach((id, i) => {
        if (i < n) root.setAttribute('data-gate-' + id, 'open')
        else root.removeAttribute('data-gate-' + id)
      })
      if (n >= 6) root.setAttribute('data-gate', 'sealed')
      else root.removeAttribute('data-gate')
      return ['preview ' + n]
    },
    erase: ([confirm]) => {
      if (confirm !== 'CONFIRM') return ['erase CONFIRM']
      hooks.erase()
      return ['Forgotten.']
    },
  }

  return {
    witness,
    async run(name, args) {
      const command = commands[name]
      if (!command) return ['No such command. help']
      return command(args)
    },
  }
}

export const getArchive = (): Archive | null => archive

export function installApi(hooks: ConsoleHooks): Archive {
  archive = createArchive(hooks)
  const a = archive
  const print = (lines: string[]) => console.log(lines.join(NL))
  const call = (name: string, ...args: unknown[]) =>
    void a.run(name, args.map((x) => String(x ?? ''))).then(print)

  const reveal = () => {
    const lines = a.witness()
    console.log('%c S—04 ', STYLE_BANNER, accent())
    print(lines)
    return WITNESS_KEY
  }
  const look = () => ({
    get records() { return reveal() },
    get body() { return reveal() },
    toString() { return reveal() },
    toJSON() { return reveal() },
  })

  const api = {
    help: () => print(HELP.map((l) => '__archive.' + l)),
    dump: () => call('dump'),
    open: (id: string) => call('open', id),
    look,
    answer: (id: string, value: string) => hooks.answer(id, value),
    preview: (step?: number) => call('preview', step ?? 6),
    erase: (confirm?: string) => call('erase', confirm),
  }
  ;(window as unknown as { __archive?: typeof api }).__archive = api
  console.log(SCENES[3].fig + '  ' + SCENES[3].title)
  return a
}
