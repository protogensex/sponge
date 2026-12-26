/**
 * Makes an addon that opens data-driven forms with every kind of row in the real game, to measure photos of them. The forms and their
 * code come from Sponge itself. It is apart from game-test.ts, because it needs a newer game: 26.70.
 *
 *   node tools/form-test.ts [out.mcaddon] [number that is added to its name]
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { zipSync, type Zippable } from 'fflate'
import { allFormsCode } from '../src/core/forms/code.ts'
import { EMPTY_FORM, FORMS, troubleOf, writeForm, type DataForm } from '../src/core/forms/form.ts'
import { createPack, spongeIcon } from '../src/core/pack/create.ts'

const NAME = `Sponge forms ${process.argv[3] ?? ''}`.trim(), pack = createPack(NAME, 'Data-driven forms, to be photographed')
for (const f of readdirSync('public/kits').filter((x) => x.endsWith('.png'))) pack.editTexts('x', [[`textures/ui/icons/${f}`, new Uint8Array(readFileSync(`public/kits/${f}`))]])
const form = (title: string, rows: DataForm['rows'], more: Partial<DataForm> = {}): DataForm => ({ ...structuredClone(EMPTY_FORM), title, rows, ...more }), icon = (n: string) => `textures/ui/icons/${n}`
const COLORS = '0123456789abcdefghijmnpqstuv'
const forms: Record<string, DataForm> = {
  letters: form('JQXZ 456789', [{ kind: 'header', text: 'ABCDEFGHIKLM' }, { kind: 'header', text: 'NOPRSTUVWY 0123' }, { kind: 'header', text: '. , : ; ! ? - + / ( ) % & # *' }, { kind: 'header', text: 'ภาษาไทย Thai' }, { kind: 'label', text: 'The quick brown fox jumps over 0123456789' }, { kind: 'label', text: 'ภาษาไทย ที่นี่ กำลัง' }]),
  colors: form('§eColors §bhere', [0, 1, 2, 3].map((n) => ({ kind: 'label' as const, text: [...COLORS].slice(n * 7, n * 7 + 7).map((c) => `§${c}${c.toUpperCase()}${c}`).join(' ') }))),
  rows: form('Rows', [
    { kind: 'buttons', buttons: [{ text: 'One', to: '' }, { text: 'Two', to: '' }, { text: 'Three', to: '' }] }, { kind: 'buttons', buttons: [{ text: 'Left', to: '' }, { text: 'Right', to: '' }] }, { kind: 'button', text: 'With a picture', picture: icon('crown'), to: '' }, { kind: 'divider' },
    { kind: 'image', picture: icon('chest'), width: 0.3 }, { kind: 'spacer' }, { kind: 'button', text: 'With a tooltip', tooltip: 'This is the tooltip', to: '' },
  ]),
  locked: form('Locked', [
    { kind: 'button', text: 'Locked button', locked: 'always', to: '' }, { kind: 'toggle', name: 'a', text: 'Locked on', value: 'true', locked: 'always' }, { kind: 'toggle', name: 'b', text: 'Locked off', value: 'false', locked: 'always' }, { kind: 'slider', name: 'c', text: 'Locked slider', value: '40', min: 0, max: 100, step: 1, locked: 'always' },
    { kind: 'dropdown', name: 'd', text: 'Locked list', value: '0', items: ['First', 'Second'], locked: 'always' }, { kind: 'textField', name: 'e', text: 'Locked text', value: 'Hello', locked: 'always' },
  ]),
  two: form('Two answers', [], { kind: 'message', text: 'A question with a text that is long enough for a second line, to see where it breaks.', answers: [{ text: 'Yes', to: 'close' }, { text: 'No', to: 'close' }] }),
  side: form('Side by side', [], { kind: 'message', text: 'The answers stand beside each other.', answers: [{ text: 'Yes', to: 'close' }, { text: 'No', to: 'close' }], side: true }),
  three: form('Three answers', [], { kind: 'message', text: 'Three of them.', answers: [{ text: 'Yes', to: 'close' }, { text: 'No', to: 'close' }, { text: 'Later', to: 'close' }] }),
}
const wrong = Object.entries(forms).flatMap(([name, f]) => troubleOf(f, pack, Object.keys(forms)).map((t) => `${name}: ${t.text}`))
for (const w of wrong) console.log('MISTAKE', w)
pack.editTexts('x', Object.entries(forms).map(([name, f]) => [`${FORMS}${name}.json`, writeForm(f)] as const))
const rp = pack.json('manifest.json') as { header: { uuid: string; version: number[] } }
const { text } = allFormsCode(Object.entries(forms).map(([name, f]) => ({ name, form: f })), 'js', rp.header.uuid), opens = Object.keys(forms).map((name) => [name, `open${name[0]!.toUpperCase()}${name.slice(1)}`] as const)
for (const [, f] of opens) if (!text.includes(`function ${f}(`)) throw new Error(`The code has no ${f}`)
const manifest = {
  format_version: 2, header: { name: `${NAME}, script`, description: 'Opens the forms. Use the clock', uuid: crypto.randomUUID(), version: [1, 0, 0], min_engine_version: [1, 26, 70] },
  modules: [{ type: 'data', uuid: crypto.randomUUID(), version: [1, 0, 0] }, { type: 'script', language: 'javascript', entry: 'scripts/main.js', uuid: crypto.randomUUID(), version: [1, 0, 0] }],
  dependencies: [{ module_name: '@minecraft/server', version: '2.0.0' }, { module_name: '@minecraft/server-ui', version: '2.4.0' }, { uuid: rp.header.uuid, version: rp.header.version }],
}
const main = `import { ItemStack, system, world } from '@minecraft/server'
import { ActionFormData } from '@minecraft/server-ui'
import * as forms from './forms.js'

const OPEN = ${JSON.stringify(opens)}
async function list(player) {
  const f = new ActionFormData().title('Forms').body('Please take a screenshot of each one.')
  for (const [name] of OPEN) f.button(name)
  const r = await f.show(player)
  if (!r.canceled) system.runTimeout(() => Promise.resolve(forms[OPEN[r.selection][1]](player)).catch((e) => player.sendMessage('§c' + e)), 10)
}
world.afterEvents.itemUse.subscribe(({ source, itemStack }) => itemStack.typeId === 'minecraft:clock' && system.run(() => list(source)))
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  if (!initialSpawn) return
  player.getComponent('minecraft:inventory')?.container?.addItem(new ItemStack('minecraft:clock'))
  player.sendMessage('§eSponge forms: use the clock')
})
`
const out: Zippable = {}, bytes = (s: string) => new TextEncoder().encode(s)
for (const [path, b] of pack.entries()) out[`sponge_forms_rp/${path}`] = b
Object.assign(out, { 'sponge_forms_bp/manifest.json': bytes(`${JSON.stringify(manifest, null, 2)}\n`), 'sponge_forms_bp/scripts/main.js': bytes(main), 'sponge_forms_bp/scripts/forms.js': bytes(text), 'sponge_forms_bp/pack_icon.png': spongeIcon() })
const file = process.argv[2] ?? 'sponge-forms.mcaddon'
writeFileSync(file, zipSync(out))
console.log(`${file}: ${opens.length} forms, ${wrong.length} mistakes`)
