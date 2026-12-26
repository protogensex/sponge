import { GAME_LETTERS } from './data/gameLetters.ts'

/** A few signs that the letters of the game lack, drawn for this editor: eight rows, a digit in base 32 each, the leftmost pixel counts 16. */
const SIGNS: Record<string, string> = {
  '’': 'GG000000', '‘': 'GG000000', '“': 'KK000000', '”': 'KK000000', '–': '000V0000', '—': '000V0000', '•': '00EEE000', '✔': '0112AK80', '✘': '0HA4AH00', '→': '042V2400', '←': '048V8400',
}

export interface Letter {
  width: number
  /** Eight rows, bit 0 is the leftmost pixel. */
  rows: number[]
  /** Three rows above them, for accents. */
  top: number[]
}

export const FONT_HEIGHT = 8
/** Room above a capital for its accent. */
export const FONT_TOP = 3
export const LINE_HEIGHT = 10
/** Where the letters of the game stand beside a glyph, in pixels from the top of its field. The game puts the middle of the field on the middle of the line, and one pixel of the sheet is one of the game's. */
export const letterTop = (field: number): number => (field - LINE_HEIGHT) / 2 + 1

/** The game has three kinds of letters: its pixels, "MinecraftTen" for headings, and "smooth", which is Noto Sans. */
export type Kind = 'normal' | 'ten' | 'smooth'
/** How high a line is, and how far the letters stand below the first row of a label: their top, or for smooth ones the line they stand on. Measured in photos of the game with 4 pixels for one of the menu. */
export const LINES: Record<Kind, { height: number; top: number }> = { normal: { height: LINE_HEIGHT, top: 0 }, ten: { height: 12, top: 3 }, smooth: { height: 13.375, top: 8.38 } }

/** A tenth of the height of a heading letter. */
export const TEN = 0.671
/**
 * How many of these a heading letter is wide, without the 1.5 to the next one. Measured in the headings of ten photos.
 * ponytail: J Q X Z, 4 to 9 and signs were on none of them. They count as 7, narrow signs as 3.
 */
export const tenWidth = (c: string): number | null => (/[A-Z0-9?%&+*#$=<>/_"-]/.test(c) ? ({ I: 3, 1: 5, C: 6, L: 6, N: 8, M: 10, W: 10 }[c] ?? 7) : /[.,:;!'|]/.test(c) ? 3 : /[()[\]]/.test(c) ? 5 : null)

/** Widths of the smooth letters from the space to "~", in thousandths of their size. From Noto Sans, which is an open font. */
const SMOOTH = '260,269,408,646,572,831,732,225,300,300,551,572,268,322,268,372,572,572,572,572,572,572,572,572,572,572,268,268,572,572,572,434,899,639,650,632,730,556,519,728,741,339,273,619,524,907,760,781,605,781,622,549,556,731,600,930,586,566,572,329,372,329,572,444,281,561,615,480,615,564,344,615,618,258,258,534,258,935,618,605,615,615,413,479,361,618,508,786,529,510,470,380,551,380,572'.split(',').map(Number)
/** Size of the smooth letters. */
export const SMOOTH_SIZE = 7.84
export const smoothWidth = (c: string): number | null => { const w = SMOOTH[c.charCodeAt(0) - 32]; return w === undefined ? null : (w * SMOOTH_SIZE) / 1000 }

const hex = (s: string): number[] => (s.match(/../g) ?? []).map((d) => parseInt(d, 16)), NONE = [0, 0, 0]
const turned = (d: string): number => { const n = Number.parseInt(d, 32); return ((n >> 4) & 1) | ((n >> 2) & 2) | (n & 4) | ((n << 2) & 8) | ((n << 4) & 16) }
const ready = new Map<string, Letter | null>([[' ', { width: 3, rows: Array(8).fill(0), top: NONE }]])

/** Null: this letter is not in the font, the browser has to draw it. */
export function letter(c: string): Letter | null {
  let l = ready.get(c)
  if (l !== undefined) return l
  const [text, above] = GAME_LETTERS[c]?.split('.') ?? [], sign = SIGNS[c], rows = text ? hex(text) : sign ? [...sign].map(turned) : null, top = above ? hex(above) : NONE
  l = rows && { rows, top, width: 32 - Math.clz32([...rows, ...top].reduce((a, b) => a | b, 0)) }
  ready.set(c, l)
  return l
}
/** Everything it has. */
export const LETTERS: readonly string[] = [...Object.keys(GAME_LETTERS), ...Object.keys(SIGNS)]
