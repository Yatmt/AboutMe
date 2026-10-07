/**
 * 页边注 / MARGIN NOTES — English only, and never in the bundle.
 *
 * These are the archive's own margin notes. They are deliberately NOT in
 * `gates.ts`: that file is imported by the client runtime, so anything in it
 * ships to the browser. `GateHints.astro` prints each note into the page as an
 * HTML comment instead, which means the only copy lives in the page source —
 * and the page says nothing about that. The lock and the note share one label
 * (`MARGIN KEY`) and nothing else, so connecting them is the reader's work.
 *
 * Each sheet ends with a KEY. `src/scripts/gate/source.ts` reads that comment
 * back off the DOM at runtime, so the key is never duplicated into JavaScript:
 * the page source is the single source of truth for both the hints and the lock.
 *
 * House rules for the text below:
 *   - English, one word each: DIRECTION → METHOD → NEARLY.
 *   - never the plaintext answer (`smoke:gate` scans the build for it);
 *   - a KEY that is not an answer to any scene.
 *
 * Nothing here is ever rendered. The page shows the lock; the note is in the
 * source; the two are only connected by the label they share.
 */
export interface HintSheet {
  /** the scene it belongs to — the note carries the same designation */
  fig: string
  key: string
  /** three single words: where to look, how, and the shape of the answer */
  lines: [string, string, string]
}

export const HINT_LABELS = ['DIRECTION', 'METHOD', 'NEARLY'] as const

/**
 * What the comment calls itself. Deliberately *not* the word "hint": the page
 * never tells the reader where to look, so someone grepping the source for
 * "hint" finds nothing, and the marker has to be recognised for what it is.
 */
export const MARGIN_MARK = 'MARGIN NOTE'

/** The label that pairs the visible lock with the last line of the comment. */
export const MARGIN_KEY_LABEL = 'MARGIN KEY'

/** The only thing the page says about it — a riddle, not an instruction. */
export const MARGIN_RIDDLE = 'Notes live in margins.'

export const HINT_SHEETS: Record<string, HintSheet> = {
  '01': {
    fig: 'G—01',
    key: 'DECODE',
    lines: ['ENCODED', 'CONSOLE', 'TYPO'],
  },
  '02': {
    fig: 'G—02',
    key: 'PRESS',
    lines: ['SLICES', 'REORDER', 'START'],
  },
  '03': {
    fig: 'G—03',
    key: 'TALLY',
    lines: ['SEQUENCE', 'COUNT', 'S—0?'],
  },
  '04': {
    fig: 'G—04',
    key: 'GAZE',
    lines: ['ELSEWHERE', 'CONSOLE', 'LOOK'],
  },
  '05': {
    fig: 'G—05',
    key: 'CIPHER',
    lines: ['BOTHWAYS', 'RECURRING', '6CHARS'],
  },
}

export const sheetFor = (id: string): HintSheet | undefined => HINT_SHEETS[id]

/**
 * The note exactly as it is printed, lines and all. One builder, so the markup
 * that ships it and the parser that reads it back cannot drift apart.
 */
export function noteText(id: string): string {
  const sheet = sheetFor(id)
  if (!sheet) return ''
  return [
    '',
    '  ' + MARGIN_MARK + ' — ' + sheet.fig,
    '  ' + MARGIN_RIDDLE,
    '',
    ...sheet.lines.map((text, index) => '  ' + HINT_LABELS[index].padEnd(9, ' ') + ' — ' + text),
    '',
    '  ' + MARGIN_KEY_LABEL + ' — ' + sheet.key,
    '',
  ].join('\n')
}
