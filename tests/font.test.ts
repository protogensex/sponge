import { expect, it } from 'vitest'
import { LETTERS, letter, tenLetter } from '../src/core/ui/font.ts'
import { HEADING_LETTERS } from '../src/core/ui/data/headingLetters.ts'
import { createPack } from '../src/core/pack/create.ts'
import { Library } from '../src/core/ui/library.ts'
import { builtinLibrary, findEl, openScreen, packSources } from '../src/core/ui/screen.ts'
import { layoutText, translated } from '../src/core/ui/text.ts'

const write = (text: string): string[] => Array.from({ length: 8 }, (_, y) => [...text].map((c) => { const l = letter(c)!; return Array.from({ length: l.width + 1 }, (_, x) => ((l.rows[y]! >> x) & 1 ? '#' : '.')).join('') }).join('').slice(0, -1))

it('writes as the game does', () => {
  // read out of a screenshot of the game on an iPad, 4 pixels of the screen for one of the menu. The space after the last letter counts for the width
  expect(write('Daily rewards')).toMatchInlineSnapshot(`
    [
      "####........#.#..............................................#......",
      "#...#.........#..............................................#......",
      "#...#..###..#.#..#...#.....#.##...###..#...#..###..#.##...##.#..####",
      "#...#.....#.#.#..#...#.....##..#.#...#.#...#.....#.##..#.#..##.#....",
      "#...#..####.#.#..#...#.....#.....#####.#.#.#..####.#.....#...#..###.",
      "#...#.#...#.#.#...####.....#.....#.....#.#.#.#...#.#.....#...#.....#",
      "####...####.#..#.....#.....#......####..####..####.#......####.####.",
      ".................####...............................................",
    ]
  `)
  expect([layoutText('Daily rewards', Infinity)[0]!.width, layoutText('27/28 Message that slides in', Infinity)[0]!.width]).toEqual([69, 145])
})

it('knows the letters of a keyboard and those with accents', () => {
  for (let c = 33; c < 127; c++) expect(letter(String.fromCharCode(c)), String.fromCharCode(c)).not.toBeNull()
  expect(letter('É')!.top.some(Boolean)).toBe(true)
  expect([letter('E')!.top, letter('ก')]).toEqual([[0, 0, 0], null])
  expect(new Set(LETTERS).size).toBe(LETTERS.length)
})

it('knows how big the other kinds of letters are', () => {
  // frames around the same words in a photo of the game, 4 pixels of the screen for one of the menu
  const words = 'Sponge makes menus 0123', label = (more: object) => ({ type: 'label', text: words, ...more })
  const pack = createPack('T', '')
  pack.editTexts('x', [['ui/a.json', JSON.stringify({ namespace: 'a', x: { type: 'panel', size: [400, 200], controls: [
    { normal: label({}) }, { smooth: label({ font_type: 'smooth' }) }, { two: label({ font_type: 'smooth', text: `${words}\n${words}` }) }, { large: label({ font_type: 'smooth', font_size: 'large' }) }, { ten: label({ font_type: 'MinecraftTen' }) },
  ] } })]])
  const s = openScreen(new Library(packSources(pack), builtinLibrary()), 'a.x', { width: 400, height: 200, sample: { values: {}, collections: {} } as never })
  expect(['normal', 'smooth', 'two', 'large', 'ten'].map((n) => { const b = s.layout.boxes.get(findEl(s.root, n)!)!; return [b.w, b.h] })).toEqual([[131, 10], [102, 13.375], [102, 26.75], [203, 26.75], [125, 12]])
})

it('has a heading letter for everything on a keyboard that titles need, ten rows high', () => {
  for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:;!?-+/()%&\'') expect(tenLetter(c), c).not.toBeNull()
  expect([tenLetter('a'), tenLetter('ก'), tenLetter(' ')]).toEqual([tenLetter('A'), null, null])
  for (const [c, { width, path }] of HEADING_LETTERS) {
    const rects = [...path.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)/g)].map((m) => m.slice(1).map(Number) as [number, number, number, number])
    // only the tail of the Q reaches over the next letter
    expect([Math.min(...rects.map(([x]) => x)), Math.max(...rects.map(([x, , w]) => x + w)) - (c === 'Q' ? 8 - width : 0), Math.max(...rects.map(([, y, , h]) => y + h)) <= (',;'.includes(c) ? 12 : 10)], c).toEqual([0, width, true])
  }
})

it('texts as in photos of the game: a last line break begins no line, and a lone % is left out', () => {
  const lines = (t: string) => layoutText(t, 200).map((l) => l.glyphs.map((g) => g.char).join(''))
  expect([lines('a\n\nb\n\n'), lines('a\n'), lines('\n'), lines('')]).toEqual([['a', '', 'b', ''], ['a'], [''], ['']])
  const find = (k: string) => ({ 'gui.done': 'Done', whole: '100%' })[k]
  expect(['.A,A+A%A', '50% off', '%gui.done, %gui.none', 'whole', 'plain'].map((t) => translated(t, find))).toEqual(['.A,A+AA', '50 off', 'Done, gui.none', '100%', 'plain'])
})
