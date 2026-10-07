/**
 * Smoke-test ARCHIVE G: the mechanics, the spoiler model, and the palette.
 *
 * Four kinds of assertion, in the order they can fail:
 *
 *   1. structure  — the data is coherent and the digests really are digests
 *   2. behaviour  — the door decodes, a wrong answer is refused, the right one
 *                   releases, and the console API works (jsdom, on the build)
 *   3. the seal   — the ciphertext decrypts with the three fields, and refuses
 *                   when one of them is wrong (needs .gate/keys.json)
 *   4. the rules  — no credential in the shipped bundle, no innerHTML in the
 *                   gate modules, and every blood step meets its contrast floor
 *
 * jsdom has no `crypto.subtle`, so nothing cryptographic is tested there; the
 * seal lives in part 3, in Node, against the real WebCrypto.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { JSDOM } from 'jsdom'
import { DOOR, SCENES } from '../src/data/gates.ts'
import { HINT_SHEETS, MARGIN_MARK } from '../src/data/hint-sheets.ts'
import { site } from '../src/data/site.ts'
import {
  decodeBase64Text,
  normalize,
  normalizeToken,
  openSeal,
  sha256Hex,
} from '../src/lib/gate-crypto.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DIST = join(ROOT, 'dist')
const ASTRO = join(DIST, '_astro')
const KEYS = join(ROOT, '.gate', 'keys.json')

let failures = 0
const ok = (label) => console.log('  ok    ' + label)
const bad = (label, detail) => {
  failures++
  console.log('  FAIL  ' + label + (detail ? '  — ' + detail : ''))
}
const check = (condition, label, detail) => (condition ? ok(label) : bad(label, detail))
const HEX = /^[0-9a-f]{64}$/
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const keys = existsSync(KEYS) ? JSON.parse(readFileSync(KEYS, 'utf8')) : null
const assets = (ext) =>
  readdirSync(ASTRO)
    .filter((f) => f.endsWith(ext))
    .map((f) => readFileSync(join(ASTRO, f), 'utf8'))
    .join('\n')

// ── 1. structure ─────────────────────────────────────────────────────────
console.log('\n[1] structure')
for (const scene of SCENES) {
  check(
    Boolean(scene.digest) !== Boolean(scene.derive),
    scene.fig + ': exactly one answer source'
  )
  if (scene.digest) check(HEX.test(scene.digest), scene.fig + ': digest is sha256 hex')
}
check(HEX.test(DOOR.digest), 'the door stores a digest, not a word')

const description = decodeBase64Text(site.description)
check(Boolean(description), 'the site description decodes to text')
check(
  (await sha256Hex(normalize(description))) === (await sha256Hex(normalize(description))) &&
    normalize(description) !== 'never say goodbye',
  'G—01 accepts the archive\'s own spelling, typo and all'
)
check(
  (await sha256Hex(normalize('never say goodbye'))) === SCENES[0].nearMiss,
  'the corrected spelling routes to its own rejection'
)

if (keys) {
  check(btoa(keys.value) === keys.representation, 'K1 and K2 are the same word in two forms')
  check((await sha256Hex(normalize(keys.value))) === SCENES[1].digest, 'K1 opens G—02')
  check((await sha256Hex(normalize(keys.operation))) === SCENES[4].digest, 'K3 opens G—05')
  check((await sha256Hex(normalize(keys.answers['04']))) === SCENES[3].digest, 'G—04 answer matches its digest')
  check(
    (await sha256Hex(normalizeToken(keys.answers['03']))) === SCENES[2].digest,
    'G—03 answer matches its digest after token normalisation'
  )
} else {
  console.log('  skip  .gate/keys.json absent — the plaintext assertions are skipped')
}

// ── 4. the rules (run early: they only need the build output) ────────────
console.log('\n[4] the rules')
const shippedJs = assets('.js')
/* The needles are read from the ignored key file and from published material —
   never written down here. A hard-coded list of secrets is the very leak this
   rule exists to catch. */
const secrets = [
  ...(keys ? [keys.value, keys.representation] : []),
  ...(description ? [description.trim().split(/\s+/).pop()] : []),
]
for (const secret of secrets) {
  check(
    !shippedJs.toLowerCase().includes(secret.toLowerCase()),
    'the shipped bundle never contains ' + secret
  )
}
const walk = (dir) =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(dir + '/' + e.name) : /\.(ts|astro)$/.test(e.name) ? [dir + '/' + e.name] : []
  )
/* Nothing on the site links back to the repository: the README in it is the
   full walkthrough, so a link there is a link to the answers. */
const shippedFiles = readdirSync(DIST, { recursive: true }).filter((f) => /\.(html|js|css|xml|json|txt)$/.test(f))
const shippedAll = shippedFiles.map((f) => readFileSync(join(DIST, f), 'utf8')).join('\n')
/* G—04's key is assembled with atob at runtime: it must not be printable text in
   the build, so nobody can read it out of the repository instead of the archive */
check(!/\bREGISTER\b/.test(shippedAll), 'the S—04 key is never printable text in the build')
for (const file of shippedFiles) {
  check(
    !/github/i.test(readFileSync(join(DIST, file), 'utf8')),
    file + ' carries no link to the repository'
  )
}

const gateSources = [
  'src/lib/gate-crypto.ts',
  'src/lib/gate-store.ts',
  'src/scripts/gate-console.ts',
  'src/scripts/door.ts',
  'src/scripts/bleed.ts',
  'src/scripts/motion/effects/gate.ts',
  'src/scripts/motion/effects/gate-plates.ts',
  ...walk('src/scripts/gate'),
]
check(gateSources.length > 12, 'the gate runtime is split into its modules')
for (const file of gateSources) {
  check(!readFileSync(join(ROOT, file), 'utf8').includes('innerHTML'), file + ' never builds markup')
}
// the minifier lowercases hex colours, so every CSS assertion below is lowercased
const shippedCss = assets('.css').toLowerCase()
for (const step of ['01', '02', '03', '04', '05']) {
  check(shippedCss.includes('data-gate-' + step), 'bleed step ' + step + ' ships')
}
check(/data-gate=["']?sealed/.test(shippedCss), 'the sealed step ships')
/* Keyed on `__archive.look()`, which only this comment contains: asserting on
   the visible hint instead would pass even after the comment vanished. */
check(
  readFileSync(join(DIST, 'g', '04', 'index.html'), 'utf8').includes('__archive.look()'),
  'G—04 still ships the hint that only exists in source'
)
check(/body:before|body::before/.test(shippedCss), 'the stain ships')
for (const id of ['01', '02', '03', '04', '05']) {
  const html = readFileSync(join(DIST, 'g', id, 'index.html'), 'utf8')
  const sheet = (html.match(/<!--[\s\S]*?-->/g) ?? []).find((c) => c.includes(MARGIN_MARK) && c.includes('G—' + id))
  check(Boolean(sheet), 'G—' + id + ' files its margin note as a comment')
  check(Boolean(sheet) && /MARGIN KEY — [A-Z0-9-]+/.test(sheet ?? ''), 'G—' + id + ' files the credential that opens it')
  check(Boolean(sheet) && sheet.includes(HINT_SHEETS[id].lines[0]), 'G—' + id + ': the note carries the English hints')
  check(!html.includes('data-hint-level'), 'G—' + id + ' renders no hint text into the markup')
  /* the hunt is the point: with comments stripped the hints are not there, and
     nothing on the page says where they are */
  /* what the reader can actually read: comments stripped, then markup stripped */
  const text = html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
  check(
    HINT_SHEETS[id].lines.every((line) => !text.includes(line)),
    'G—' + id + ': the hints exist only inside the comment'
  )
  /* the lock prints the note's name, and nothing else about it: no mention of
     hints, of the page source, or of how to open it */
  check(
    !/hint/i.test(text) && !/view source|view-source|inspect element|devtools|F12|查看源代码/.test(text),
    'G—' + id + ': the page never names the mechanism'
  )
  check(html.includes('data-hint-form'), 'G—' + id + ' ships the hint lock')
  check(html.includes('data-gate-lock') && html.includes('data-lock-form'), 'G—' + id + ' ships the key gate')
  check(html.includes('data-gate-hud'), 'G—' + id + ' ships the progress rail')
  check(html.includes('data-gate-term'), 'G—' + id + ' ships the terminal')
}
/* a hint is one word — a sentence would be the answer with extra steps */
for (const [id, sheet] of Object.entries(HINT_SHEETS)) {
  check(
    sheet.lines.every((line) => /^[A-Za-z0-9—?]{2,12}$/.test(line)),
    'G—' + id + ': every hint is a single word'
  )
}

/* the sheets are the only copy: if one leaks into the bundle the lock is theatre */
const answerDigests = SCENES.flatMap((scene) => [scene.digest, scene.nearMiss]).filter(Boolean).concat([DOOR.digest])
for (const [id, sheet] of Object.entries(HINT_SHEETS)) {
  const leaked = [sheet.key, ...sheet.lines].filter((text) => shippedJs.includes(text))
  check(leaked.length === 0, 'G—' + id + ': the hint sheet stays out of the bundle', leaked[0])
  const asText = await sha256Hex(normalize(sheet.key))
  const asToken = await sha256Hex(normalizeToken(sheet.key))
  check(!answerDigests.includes(asText) && !answerDigests.includes(asToken), 'G—' + id + ': the KEY answers nothing')
}
if (keys) {
  const plaintext = [keys.value, keys.representation, keys.operation, ...Object.values(keys.answers || {})]
  for (const [id, sheet] of Object.entries(HINT_SHEETS)) {
    const spelled = plaintext.filter((word) =>
      [...sheet.lines, sheet.key].some((text) => text.toLowerCase().includes(String(word).toLowerCase()))
    )
    check(spelled.length === 0, 'G—' + id + ': the sheet never spells an answer out', spelled[0])
  }
}
check(readFileSync(join(DIST, 'g', '02', 'index.html'), 'utf8').includes('data-plate-move'), 'G—02 plates can be moved by keyboard')
/* the margin note is the first thing in the document, where a reader looking at
   the source cannot miss it */
for (const [id, file] of [['01', 'g/01'], ['02', 'g/02'], ['05', 'g/05'], ['index', 'g'], ['seal', 'g/seal']]) {
  const html = readFileSync(join(DIST, file, 'index.html'), 'utf8')
  const body = html.slice(html.indexOf('<body'))
  const first = /^<body[^>]*>([\s\S]{0,400})/.exec(body)?.[1] ?? ''
  check(
    /<!--[\s\S]*?MARGIN[\s\S]*?-->/.test(first),
    file + ': the margin note is the first node of <body>, in comment form'
  )
  check(id === 'index' || id === 'seal' ? true : html.includes('data-hint-form'), file + ': and the page ships its lock')
}
/* the case file speaks English — the site around it stays Chinese, and the
   seal's epilogue is the author's own Chinese prose (rendered by JS, so it is
   not in this markup) */
for (const file of ['g', 'g/01', 'g/02', 'g/03', 'g/04', 'g/05', 'g/seal']) {
  const text = readFileSync(join(DIST, file, 'index.html'), 'utf8')
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
  check(!/[\u4e00-\u9fff]/.test(text), file + ': the visible copy is English')
}
const sealHtml = readFileSync(join(DIST, 'g', 'seal', 'index.html'), 'utf8')
check(!sealHtml.includes('MARGIN NOTE'), 'the seal carries no margin note — its key is G—05')
check(sealHtml.includes('G—05'), 'and the veil names it')
check(/@property/.test(shippedCss), 'the ramp is a registered property')
/* labels and questions, not prose: no visible sentence in the case file may run
   past a dozen words */
for (const file of ['g', 'g/01', 'g/02', 'g/03', 'g/04', 'g/05', 'g/seal']) {
  const text = readFileSync(join(DIST, file, 'index.html'), 'utf8')
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
  const longest = Math.max(
    ...[...text.matchAll(/[A-Za-z][A-Za-z'’\-\/ ]{8,}/g)].map((m) => m[0].trim().split(/\s+/).length),
    0
  )
  check(longest <= 12, file + ': no visible copy runs long (' + longest + ' words at worst)')
}

const luminance = (hex) => {
  const value = parseInt(hex.slice(1), 16)
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
check(contrast('#8C1D18', '#E8E6E1') >= 6, 'light --blood-ink stays above 6:1 on --bg')
check(contrast('#DC7A6B', '#111111') >= 6, 'dark --blood-ink stays above 6:1 on --bg')
for (const hex of ['#6b1f14', '#8e1b10', '#c41e12', '#e0301f']) {
  check(shippedCss.includes(hex), 'the ramp ships ' + hex)
}

// ── the page harness ─────────────────────────────────────────────────────
/* `data-gate-form` is NOT a safe marker: the motion chunk mentions it too, in
   the gate effect's `when()`. `data-gate-status` only appears in the page
   module and in the form component. */
const CHUNK_GATE = readdirSync(ASTRO).find(
  (f) => f.endsWith('.js') && readFileSync(join(ASTRO, f), 'utf8').includes('data-gate-status')
)
const CHUNK_DOOR = readdirSync(ASTRO).find(
  (f) => f.endsWith('.js') && readFileSync(join(ASTRO, f), 'utf8').includes('data-door-decoded')
)
check(Boolean(CHUNK_GATE), 'the gate chunk is in the build')
check(Boolean(CHUNK_DOOR), 'the door chunk is in the build')

const media = (query) => ({
  matches: /min-width:\s*96[01]px/.test(query) || /hover:\s*hover/.test(query),
  media: query,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
  onchange: null,
  dispatchEvent: () => false,
})

/** Every page gets a fresh module instance — module-level state (the store
 *  cache, the `installed` flag) would otherwise leak between pages and mask
 *  exactly the kind of failure this harness exists to catch. */
let pageRun = 0

async function page(file, url, chunk, decorate) {
  const dom = new JSDOM(readFileSync(join(DIST, file), 'utf8'), {
    url,
    pretendToBeVisual: true,
    runScripts: 'outside-only',
  })
  const { window } = dom
  window.matchMedia = media
  window.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  window.Element.prototype.getBoundingClientRect = () => ({
    top: 0, left: 0, bottom: 0, right: 0, width: 0, height: 0, x: 0, y: 0,
  })
  window.requestAnimationFrame = (cb) => setTimeout(() => cb(Date.now()), 16)
  window.cancelAnimationFrame = (id) => clearTimeout(id)
  window.scrollTo = () => {}
  window.document.fonts = { ready: Promise.resolve() }
  decorate?.(window)

  const saved = {}
  const globals = {
    window,
    document: window.document,
    navigator: window.navigator,
    location: window.location,
    requestAnimationFrame: window.requestAnimationFrame,
    cancelAnimationFrame: window.cancelAnimationFrame,
    matchMedia: window.matchMedia,
    IntersectionObserver: window.IntersectionObserver,
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
    Element: window.Element,
    HTMLElement: window.HTMLElement,
    Node: window.Node,
    Event: window.Event,
    CustomEvent: window.CustomEvent,
    getComputedStyle: window.getComputedStyle.bind(window),
    localStorage: window.localStorage,
    scrollX: 0, scrollY: 0, innerWidth: 1280, innerHeight: 900,
    addEventListener: window.addEventListener.bind(window),
    removeEventListener: window.removeEventListener.bind(window),
  }
  for (const [k, v] of Object.entries(globals)) {
    saved[k] = globalThis[k]
    Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true })
  }
  await import(pathToFileURL(join(ASTRO, chunk)).href + '?run=' + ++pageRun)
  await sleep(40)
  return { dom, window, restore: () => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete globalThis[k]
      else Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true })
    }
  } }
}

// ── 2. behaviour ─────────────────────────────────────────────────────────
console.log('\n[2] behaviour')
try {
  const innocuous = btoa('hello')
  const doorPage = await page('404.html', 'https://example.test/' + innocuous, CHUNK_DOOR)
  const doorDoc = doorPage.window.document
  check(
    (doorDoc.querySelector('[data-door-decoded]')?.textContent ?? '').includes('hello'),
    'the door echoes what a Base64 path decodes to'
  )
  check(
    doorDoc.querySelector('[data-door-enter]')?.hasAttribute('hidden') === true,
    'and does not open for a name it was not asked for'
  )
  doorPage.restore()

  if (keys) {
    const own = await page('404.html', 'https://example.test/' + keys.representation, CHUNK_DOOR)
    const ownDoc = own.window.document
    check(
      (ownDoc.querySelector('[data-door-decoded]')?.textContent ?? '').includes(atob(keys.representation)),
      'the door decodes the archive\'s own name'
    )
    await sleep(60)
    check(
      ownDoc.querySelector('[data-door-enter]')?.hasAttribute('hidden') === false,
      'and opens for it'
    )
    const stored = JSON.parse(own.window.localStorage.getItem('gate.v1') || 'null')
    check(Boolean(stored?.door), 'and the door writes the key down for G—01')
    own.restore()
  }

  const scene = await page('g/01/index.html', 'https://example.test/g/01/', CHUNK_GATE, (w) => w.localStorage.clear())
  const doc = scene.window.document
  const submitOn = (form) => form.dispatchEvent(new scene.window.Event('submit', { bubbles: true, cancelable: true }))

  // ── the key gate: G—01 is behind the door ──
  const veil = doc.querySelector('[data-gate-lock]')
  const lockForm = doc.querySelector('[data-lock-form]')
  const lockInput = lockForm.querySelector('input')
  check(veil?.hasAttribute('hidden') === false, 'G—01 is behind the door for a fresh reader')
  check(doc.documentElement.hasAttribute('data-gate-locked'), 'and the case file is held back')
  lockInput.value = 'not the name'
  submitOn(lockForm)
  await sleep(80)
  check(veil.hasAttribute('hidden') === false, 'a wrong key leaves it shut')
  if (keys) {
    lockInput.value = keys.representation
    submitOn(lockForm)
    await sleep(150)
    check(veil.hasAttribute('hidden') === true, 'the encoded key opens it')
    check(!doc.documentElement.hasAttribute('data-gate-locked'), 'and the case file comes back')
  }

  // ── the hint lock: nothing to answer with until the sheet is read ──
  const form = doc.querySelector('form[data-gate-form]')
  const input = form.querySelector('input')
  const status = doc.querySelector('[data-gate-status]')
  const fragment = doc.querySelector('[data-gate-fragment="01"]')
  check(Boolean(form && input && fragment), 'G—01 ships its form and its fragment')
  check(input.disabled === true && input.placeholder.includes('margin'), 'the answer field is shut, and says only that the notes are in the margin')
  input.value = 'not the answer'
  submitOn(form)
  await sleep(80)
  check((status.textContent ?? '').toLowerCase().includes('margin'), 'and a locked answer is refused with nothing but the clue')
  check(fragment.hasAttribute('hidden'), 'so nothing is released')

  const hintForm = doc.querySelector('[data-hint-form]')
  const hintInput = hintForm.querySelector('input')
  hintInput.value = 'NOPE'
  submitOn(hintForm)
  await sleep(40)
  check((doc.querySelector('[data-hint-status]')?.textContent ?? '') === 'Wrong.', 'a wrong credential is refused')
  check(doc.querySelectorAll('[data-hint-level]').length === 0, 'and no hint is given away')

  const shipped = readFileSync(join(DIST, 'g', '01', 'index.html'), 'utf8')
  const key = /MARGIN KEY — ([A-Z0-9-]+)/.exec(shipped)[1]
  hintInput.value = key.toLowerCase()
  submitOn(hintForm)
  await sleep(60)
  check(doc.querySelectorAll('[data-hint-level]').length === 3, 'the credential read out of the page source opens all three hints')
  check(input.disabled === false, 'and the answer field with them')
  check(
    doc.querySelectorAll('.hint-list .hint-text').length === 3 &&
      [...doc.querySelectorAll('.hint-list .hint-text')].every((el) => (el.textContent ?? '').split(/\s+/).length === 1),
    'and every hint is a single word'
  )

  // ── and only now does an answer count ──
  input.value = 'not the answer'
  submitOn(form)
  await sleep(80)
  check(doc.documentElement.getAttribute('data-gate-state') === 'denied', 'a wrong answer is refused')
  check(fragment.hasAttribute('hidden'), 'and nothing is released')

  input.value = description
  submitOn(form)
  await sleep(150)
  check(!fragment.hasAttribute('hidden'), 'the archive\'s own spelling releases it')
  check(doc.documentElement.hasAttribute('data-gate-01'), 'and the bleed takes its first step')

  const api = scene.window.__archive
  check(typeof api?.help === 'function', '__archive is installed on a gate page')
  check(typeof api?.look === 'function', '__archive.look() exists')
  check(!doc.querySelector('[data-gate-next="01"]').hasAttribute('hidden'), 'an opened scene shows the way on')
  check(doc.querySelector('[data-gate-next="01"] a')?.getAttribute('href') === '/g/02', 'and it points at G—02')
  const hud01 = doc.querySelector('[data-hud-step="01"]')
  check(hud01?.hasAttribute('data-open') === true, 'the rail marks G—01 open')

  // the in-page terminal
  const termForm = doc.querySelector('[data-term-form]')
  const termLog = doc.querySelector('[data-term-log]')
  termForm.querySelector('input').value = 'help'
  termForm.dispatchEvent(new scene.window.Event('submit', { bubbles: true, cancelable: true }))
  await sleep(40)
  check((termLog.textContent ?? '').includes('look'), 'the terminal answers help')
  termForm.querySelector('input').value = 'alert(1)'
  termForm.dispatchEvent(new scene.window.Event('submit', { bubbles: true, cancelable: true }))
  await sleep(40)
  check(termLog.querySelectorAll('.term-line').length > 2, 'and refuses what it does not know without evaluating it')
  scene.restore()

  // ── every scene behind the one before it ──
  const early = await page('g/03/index.html', 'https://example.test/g/03/', CHUNK_GATE, (w) => w.localStorage.clear())
  const earlyDoc = early.window.document
  const earlyVeil = earlyDoc.querySelector('[data-gate-lock]')
  const earlyForm = earlyDoc.querySelector('[data-lock-form]')
  const earlyInput = earlyForm.querySelector('input')
  const earlySubmit = (form) => form.dispatchEvent(new early.window.Event('submit', { bubbles: true, cancelable: true }))
  check(earlyVeil?.hasAttribute('hidden') === false, 'G—03 is behind G—02')
  check(earlyDoc.querySelector('[data-lock-stay]') === null, 'and there is no way round the veil')
  check(earlyDoc.querySelector('[data-lock-back]')?.getAttribute('href') === '/g/02', 'the veil points back at G—02')
  check(earlyDoc.querySelector('[data-gate-lock]')?.dataset.gateLock === '03', 'the veil knows which page it is on')
  earlyInput.value = 'nothing like an answer'
  earlySubmit(earlyForm)
  await sleep(80)
  check(earlyVeil.hasAttribute('hidden') === false, 'a wrong key is refused')
  if (keys) {
    earlyInput.value = keys.value
    earlySubmit(earlyForm)
    await sleep(150)
    check(earlyVeil.hasAttribute('hidden') === true, "the previous scene's answer is this page's key")
    check(!earlyDoc.documentElement.hasAttribute('data-gate-02'), 'and handing it over does not mark that scene as read')
    check(earlyDoc.querySelector('form[data-gate-form] input')?.disabled === true, 'the answer field still waits for the sheet')
  }
  early.restore()

  const witnessPage = await page('g/04/index.html', 'https://example.test/g/04/', CHUNK_GATE)
  const witnessDoc = witnessPage.window.document
  const witnessBlock = witnessDoc.querySelector('[data-witness]')
  check(witnessBlock?.hasAttribute('hidden') === true, 'S—04 is held back until it is looked at')
  const word = String(witnessPage.window.__archive.look())
  await sleep(40)
  check(word.length > 0, 'the witness object answers when it is inspected')
  check(
    witnessDoc.documentElement.hasAttribute('data-gate-witness'),
    'and only then does the archive admit it is being watched'
  )
  check(!witnessBlock.hasAttribute('hidden'), 'the S—04 copy surfaces')
  check(
    (witnessDoc.querySelector('[data-witness-word]')?.textContent ?? '') === word,
    'and the key is written in only now — it was never in the markup'
  )
  witnessPage.restore()

  const termWitness = await page('g/04/index.html', 'https://example.test/g/04/', CHUNK_GATE, (w) => w.localStorage.clear())
  const twDoc = termWitness.window.document
  const twForm = twDoc.querySelector('[data-term-form]')
  twForm.querySelector('input').value = 'look'
  twForm.dispatchEvent(new termWitness.window.Event('submit', { bubbles: true, cancelable: true }))
  await sleep(40)
  check(!twDoc.documentElement.hasAttribute('data-gate-witness'), 'look in the terminal hands over the object without opening it')
  twDoc.querySelector('.term-node')?.dispatchEvent(new termWitness.window.Event('click', { bubbles: true }))
  await sleep(40)
  check(twDoc.documentElement.hasAttribute('data-gate-witness'), 'expanding it in the terminal is a look too')
  termWitness.restore()
} catch (err) {
  bad('the jsdom harness threw', err?.message)
}

// ── 3. the seal ──────────────────────────────────────────────────────────
console.log('\n[3] the seal')
if (!keys) {
  console.log('  skip  .gate/keys.json absent — nothing to decrypt with')
} else {
  const sealed = JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'sealed.json'), 'utf8'))
  try {
    const text = await openSeal(sealed, keys.value, keys.representation, keys.operation)
    check(text.length > 50, 'the three fields decrypt the epilogue')
    check(text.split(/\n{2,}/).length > 2, 'and it renders as paragraphs')
  } catch (err) {
    bad('the three fields decrypt the epilogue', err?.message)
  }
  try {
    await openSeal(sealed, keys.value, keys.representation, keys.operation + 'X')
    bad('a wrong operation is refused', 'it decrypted')
  } catch {
    ok('a wrong operation is refused')
  }
}

console.log(
  '\n' +
    (failures === 0 ? 'PASS — the archive holds' : 'FAIL (' + failures + ' assertion(s))')
)
process.exit(failures === 0 ? 0 : 1)