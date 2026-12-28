import test from 'node:test'
import assert from 'node:assert/strict'
import { languages, pigLatin, translate } from '../src/language.js'
import { messages } from '../src/translations.js'
import { hats, accessories } from '../src/profile.js'
import { rooms, foods, furniture } from '../src/house.js'
import { subjects, activities } from '../src/schoolwork.js'
import { clubRound } from '../src/clubs.js'
import { schoolLines } from '../src/schoolStory.js'

test('the language menu and its templates have complete, unambiguous translations', () => {
  assert.deepEqual(Object.keys(languages), ['en', 'fi', 'el', 'pig'])
  assert.equal(new Set(messages.map(([key]) => key)).size, messages.length)
  for (const [source, fi, el] of messages) {
    const slots = [...source.matchAll(/\{\+?(\d+)\}/g)]
    slots.forEach((match, i) => assert.equal(+match[1], i, source))
    for (const target of [fi, el]) {
      assert.ok(target.trim(), source)
      for (const match of target.matchAll(/\{(\d+)\}/g)) assert.ok(slots[+match[1]], source)
    }
  }
})

test('the story, wardrobe, home, activities, reading choices and spelling pictures are in the dictionary', () => {
  const keys = new Set(messages.map(([source]) => source))
  const labels = [
    ...schoolLines.map(({ text }) => text),
    ...hats,
    ...accessories,
    ...rooms.map(([room]) => room),
    ...Object.values(foods),
    ...furniture.map(({ label }) => label),
    ...Object.values(activities).flatMap(({ name, goal, help }) => [name, goal, help]),
    ...subjects.flatMap(({ name, work }) => [
      name,
      ...work.flatMap(([task, , options, , hint, sentence]) => [task, ...options, hint, sentence]),
    ]),
    ...Array.from({ length: 15 }, (_, i) => clubRound('spelling', i, 0).pictures[0]),
  ]
  for (const label of labels) if (label && /[a-z]/.test(label)) assert.ok(keys.has(label), label)
})

test('translated templates keep codes, names and scores and localise nested activity names', () => {
  assert.equal(translate('Room ABCX72 · Copy', 'fi'), 'Huone ABCX72 · Kopioi')
  assert.equal(translate('Reading · 1 of 3', 'el'), 'Ανάγνωση · 1 από 3')
  assert.equal(translate('Art A+! Well done!', 'fi'), 'Kuvataide A+! Hienoa!')
  assert.equal(translate('You Art', 'fi'), 'Sinä Art')
  assert.equal(translate('You Rose', 'pig'), 'Ouyay Rose')
  assert.equal(translate('Room ABCX72 · Copy', 'pig'), 'Oomray ABCX72 · Opycay')
  assert.equal(translate('Quick Play', 'en'), 'Quick Play')
})

test('Pig Latin moves consonant groups, keeps the plushes and key bindings, and adapts the rhyme puzzle', () => {
  assert.equal(pigLatin('Quick Play'), 'Ickquay Ayplay')
  assert.equal(pigLatin('Butty & Butko! WASD'), 'Butty & Butko! WASD')
  assert.equal(pigLatin('Apple pie!'), 'Appleway iepay!')
  assert.match(translate(subjects[1].work[1][0], 'pig'), /“bat”/)
})
