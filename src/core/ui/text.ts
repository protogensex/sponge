import { FONT_HEIGHT, letter, LINE_HEIGHT, LINES, smoothWidth, TEN, TEN_GAP, TEN_SPACE, tenLetter, type Kind } from './font.ts'

/** Colors of the "§" codes in Bedrock. */
export const CODES: Record<string, string> = {
  0: '#000000', 1: '#0000aa', 2: '#00aa00', 3: '#00aaaa', 4: '#aa0000', 5: '#aa00aa', 6: '#ffaa00', 7: '#aaaaaa', 8: '#555555', 9: '#447fff', a: '#55ff55', b: '#55ffff', c: '#ff5555', d: '#ff55ff', e: '#ffff55', f: '#ffffff',
  g: '#f0cf17', h: '#d9ccb8', i: '#a9b4b7', j: '#8f727d', m: '#ee222c', n: '#c87363', p: '#ffbf1e', q: '#13a045', s: '#5fecff', t: '#577bff', u: '#b66cdd', v: '#ff6a00', w: '#8cb3ff',
}

/** The same codes in data-driven forms, where some are lighter to be seen on gray. Read in a photo of the game with all of them. */
export const FORM_CODES: Record<string, string> = { ...CODES, 1: '#5245ff', 4: '#d00000', 5: '#b50bb5', 8: '#666666', g: '#ddd605', i: '#aab4b7', j: '#7c5f6a', m: '#e1151f', q: '#14a045' }

export interface Glyph {
  char: string
  /** Null: the color of the label. */
  color: string | null
  bold: boolean
  italic: boolean
  /** Distance to the next letter, in font pixels. */
  advance: number
}

export interface Line {
  glyphs: Glyph[]
  /** In font pixels, without the gap behind the last letter. */
  width: number
}

/** What only the drawing side can know: widths of letters our font does not have, and pictures from glyph sheets. */
export const outside = {
  width: (_: string): number => 5,
  /** Where the visible part of a character of the pack's own sheets begins, and its size. Null: there is no such sheet. */
  glyph: (_: string): { x: number; w: number; h: number } | null => null,
}

export const isGlyph = (c: string): boolean => c >= '\ue000' && c <= '\uf8ff'
function advanceOf(char: string, bold: boolean, kind: Kind): number {
  if (isGlyph(char)) return (outside.glyph(char)?.w ?? 8) + 1
  if (kind === 'smooth') return smoothWidth(char) ?? outside.width(char)
  if (kind === 'ten') {
    if (char === ' ') return TEN_SPACE * TEN
    const l = tenLetter(char)
    if (l) return (l.width + TEN_GAP) * TEN
  }
  return (letter(char)?.width ?? outside.width(char)) + (bold ? 2 : 1)
}

/**
 * What the game makes of a text that it may translate: a key becomes its text, also behind a "%" in the middle of others. A "%" that stands
 * for nothing is left out.
 */
export const translated = (text: string, find: (key: string) => string | undefined): string => find(text) ?? text.replace(/%([\w.]*)/g, (_, key: string) => (key && find(key)) || key)

/** Breaks text into lines that fit into {@link most} font pixels. Codes such as "§a" color the letters and take no room. */
export function layoutText(text: string, most: number, kind: Kind = 'normal'): Line[] {
  const lines: Line[] = []
  let color: string | null = null, bold = false, italic = false
  let word: Glyph[] = [], line: Glyph[] = []
  const widthOf = (g: Glyph[]) => g.reduce((n, x) => n + x.advance, 0)
  let lineWidth = 0, wordWidth = 0
  const endLine = () => {
    while (line.at(-1)?.char === ' ') line.pop()
    // the space behind the last letter counts, as in the game: boxes around a text and its middle depend on it
    lines.push({ glyphs: line, width: widthOf(line) })
    line = []
    lineWidth = 0
  }
  const endWord = () => {
    if (line.length && lineWidth + wordWidth - 1 > most) endLine()
    for (const g of word) {
      if (line.length && lineWidth + g.advance - 1 > most) endLine() // a word longer than a line
      line.push(g)
      lineWidth += g.advance
    }
    word = []
    wordWidth = 0
  }
  const chars = [...text]
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]!
    if (c === '§' && i + 1 < chars.length) {
      const code = chars[++i]!.toLowerCase()
      if (code === 'r') {
        color = null
        bold = italic = false
      } else if (code === 'l') bold = true
      else if (code === 'o') italic = true
      else if (CODES[code]) color = CODES[code]!
      continue
    }
    if (c === '\n') {
      endWord()
      endLine()
      continue
    }
    const g: Glyph = { char: c, color, bold, italic, advance: advanceOf(c, bold, kind) }
    if (c === ' ') {
      endWord()
      if (lineWidth || !lines.length) {
        line.push(g)
        lineWidth += g.advance
      }
    } else {
      word.push(g)
      wordWidth += g.advance
    }
  }
  endWord()
  // a line break at the very end begins no line
  if (line.length || !lines.length) endLine()
  return lines
}

export const textSize = (lines: Line[], linePadding = 0, kind: Kind = 'normal'): { w: number; h: number } => ({
  w: lines.reduce((n, l) => Math.max(n, l.width), 0),
  h: lines.length * LINES[kind].height + (lines.length - 1) * linePadding,
})

export { FONT_HEIGHT, LINE_HEIGHT }
