import assert from 'node:assert/strict'
import { test } from 'node:test'
import clips from './clips.json' with { type: 'json' }
import { lineSearch } from './search.ts'

const search = lineSearch(clips.map((clip) => clip.line))
const best = (query: string) => clips[search(query, 1)[0]?.index]?.line

for (const [query, line] of [
  ["it's a trap", "No! Emo! It's a trap!"],
  ['ITS A TRAP!!', "No! Emo! It's a trap!"],
  ['it is a trap', "No! Emo! It's a trap!"],
  ['this is pretty freaky', 'This is pretty freaky.'],
  ['what the hell are those', 'What the bloody hell are those things?'],
  ['freaked out by a robot hand', "Why don't you just admit that you're freaked out by my robot hand?"],
  ["we'd be famous", "We'd be famous!"],
  ['pepermint tea', 'Could I interest you in some peppermint tea?'],
  ["you're a jerk", "You're a jerk, Thom."],
  ['thats it', "That's it?"],
  ['mushrooms', "It's like a gnome shagged a mushroom."],
])
  test(`"${query}" finds "${line}"`, () => assert.equal(best(query), line))

for (const query of ['houston we have a problem', 'i see dead people', 'asdf', '', '!!!'])
  test(`"${query}" finds nothing`, () => assert.equal(best(query), undefined))

test('a line that only shares some words is offered as a guess', () => {
  assert.equal(best("i'll be back"), "I'll be right down.")
  assert.equal(search("i'll be back", 1)[0].sure, false)
  assert.equal(search("it's a trap", 1)[0].sure, true)
})

for (const query of ['tie that rope', 'middle of something', 'with my hooves'])
  test(`"${query}" does not reach the scenes about suicide`, () => assert.doesNotMatch(best(query) ?? '', /rope|middle|hooves/))
