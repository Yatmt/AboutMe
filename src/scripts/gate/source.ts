/**
 * The margin note.
 *
 * Each scene page carries its hints as an HTML comment and nothing else: no
 * element, no data attribute, no copy in the JavaScript. This module is the only
 * thing that reads it back — it walks the comment nodes, finds the note, and
 * holds both the three English hints and the credential that opens the scene's
 * answer field. The page never says any of this out loud.
 *
 * Two consequences worth keeping:
 *   - the key is never duplicated into the bundle, so the page source really is
 *     the single source of truth (smoke:gate asserts the hints never ship in JS);
 *   - with JavaScript off the answer field is simply open, and the hints are
 *     still readable in the source — the lock is an enhancement, not a wall.
 */
import { normalizeToken } from '../../lib/gate-crypto'
import { readStore, writeStore } from '../../lib/gate-store'

export interface HintSheet {
  /** the token printed after KEY — what the reader has to type */
  key: string
  /** DIRECTION, METHOD, NEARLY, in that order */
  lines: string[]
}

/* the mark the note carries, and the label its last line shares with the lock */
const MARK = 'MARGIN NOTE'
const KEY_LINE = /MARGIN KEY[^A-Za-z0-9]*([A-Za-z0-9-]+)/
const LABELS = ['DIRECTION', 'METHOD', 'NEARLY']
/** NodeFilter.SHOW_COMMENT. Spelled out so nothing depends on a global. */
const SHOW_COMMENT = 128

/**
 * The sheet as it is printed on this page, or null when the page has none.
 *
 * The comment is matched on the mark plus the scene's designation, so a stray
 * comment elsewhere in the document cannot be mistaken for a hint sheet.
 */
export function readSheet(id: string): HintSheet | null {
  const fig = 'G—' + id
  const walker = document.createTreeWalker(document, SHOW_COMMENT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.nodeValue ?? ''
    if (!text.includes(MARK) || !text.includes(fig)) continue
    const lines: string[] = []
    let key = ''
    for (const raw of text.split('\n')) {
      const line = raw.trim()
      const label = LABELS.find((name) => line.startsWith(name))
      if (label) {
        lines.push(line.slice(label.length).replace(/^[\s—–:-]+/, '').trim())
        continue
      }
      const found = KEY_LINE.exec(line)
      if (found) key = found[1]
    }
    if (!key || lines.length !== LABELS.length) return null
    return { key, lines }
  }
  return null
}

/** A solved scene counts as read: no scene reopens its answer field. */
export function hintUnlocked(id: string): boolean {
  const store = readStore()
  return Boolean(store.hints[id]) || Boolean(store.open[id])
}

/**
 * Compare what the reader typed with the KEY in the page source. Case, spaces
 * and punctuation do not matter — the token survives a sloppy copy-paste.
 */
export function unlockHint(id: string, value: string): boolean {
  const sheet = readSheet(id)
  if (!sheet) return true
  const typed = normalizeToken(value)
  if (!typed || typed !== normalizeToken(sheet.key)) return false
  const store = readStore()
  store.hints[id] = 1
  writeStore(store)
  return true
}
