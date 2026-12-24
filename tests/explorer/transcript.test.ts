import assert from 'node:assert/strict'
import { test } from 'node:test'
import { locateQuote, parseJson3, toChunks, toSegments } from '../../src/explorer/transcript.ts'
import type { Segment } from '../../src/explorer/types.ts'

test('parseJson3 joins lines, drops sound tags and empty captions', () => {
    const captions = parseJson3({
        events: [
            { tStartMs: 1500, segs: [{ utf8: 'Bonjour\nà tous [rires]' }] },
            { tStartMs: 3000, segs: [{ utf8: '\n' }] },
            { tStartMs: 4000 },
        ],
    })
    assert.deepEqual(captions, [{ start: 1, text: 'Bonjour à tous' }])
})

test('toSegments ends on a sentence and keeps every word', () => {
    const captions = [
        { start: 0, text: 'Une phrase' },
        { start: 10, text: 'qui finit ici.' },
        { start: 20, text: 'Une autre sans fin' },
    ]
    assert.deepEqual(toSegments(captions), [
        [0, 'Une phrase qui finit ici.'],
        [20, 'Une autre sans fin'],
    ])
})

const segments: Segment[] = [
    [0, "Alors, l'idée c'est"],
    [20, 'de repartir de zéro.'],
    [40, 'Merci beaucoup.'],
]

test('locateQuote ignores case, accents and punctuation across segments', () => {
    assert.equal(locateQuote("L'IDEE, c'est de repartir", segments), 0)
    assert.equal(locateQuote('de repartir de zero', segments), 20)
})

test('locateQuote rejects invented and too short quotes', () => {
    assert.equal(locateQuote('de repartir de presque zéro', segments), undefined)
    assert.equal(locateQuote('merci beaucoup', segments), undefined)
})

test('toChunks groups segments under their first start', () => {
    assert.deepEqual(toChunks('t', segments, 2), [
        { talkId: 't', start: 0, text: "Alors, l'idée c'est de repartir de zéro." },
        { talkId: 't', start: 40, text: 'Merci beaucoup.' },
    ])
})
