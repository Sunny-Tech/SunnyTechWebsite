import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildTalks, searchSuggestions, shorten, type Program } from '../../src/explorer/program.ts'
import type { TalkAnalysis } from '../../src/explorer/types.ts'

const session = (overrides: object) => ({
    id: 's1',
    title: 'Zig',
    abstract: 'Un langage.',
    speakerIds: ['p1'],
    ...overrides,
})
const program = (...sessions: object[]) =>
    ({
        event: { tracks: [{ id: 'r', name: 'Lavande' }], categories: [{ id: 'c', name: 'Cloud', color: '#fff' }] },
        speakers: [{ id: 'p1', name: 'Ada' }],
        sessions,
    }) as unknown as Program
const nothing = { analyses: {}, links: {}, themes: [] }
const build = (source: Program, data = nothing) => buildTalks(source, data, (text) => text)

test('a new programme works before scheduling and analysis', () => {
    const [talk] = build(program(session({})))
    assert.equal(talk.intro, 'Un langage.')
    assert.equal(talk.when, '')
    assert.equal(talk.category.name, 'Autres sujets')
    assert.equal(talk.analysis, undefined)
    assert.deepEqual(talk.related, [])
})

test('breaks are left out and scheduled talks use Paris time', () => {
    const talks = build(
        program(
            session({ dateStart: '2027-07-01T08:00:00.000Z', trackId: 'r', categoryId: 'c' }),
            session({ id: 'pause', speakerIds: [] })
        )
    )
    assert.equal(talks.length, 1)
    assert.equal(talks[0].when, 'jeudi 1 juillet, 10:00')
    assert.equal(talks[0].room, 'Lavande')
})

test('suggestions use categories until talks name technologies', () => {
    const source = program(session({ categoryId: 'c' }))
    assert.deepEqual(searchSuggestions(build(source)), ['Cloud'])
    const analysis = { takeaway: 'Bref', technologies: ['Zig', 'C'] } as unknown as TalkAnalysis
    const talks = buildTalks(source, { ...nothing, analyses: { s1: analysis } }, String)
    assert.equal(talks[0].intro, 'Bref')
    assert.deepEqual(searchSuggestions(talks), ['Zig', 'C'])
})

test('shorten cuts between words', () => {
    assert.equal(shorten('un deux trois', 8), 'un deux…')
    assert.equal(shorten('un\ndeux', 8), 'un deux')
})
