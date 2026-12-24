import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSearch, excerpt } from '../../src/explorer/search.ts'

const talk = (id: string) => ({ id, title: id, speakers: [], category: '', color: '', intro: '', replay: null })
const search = createSearch(['kube', 'moto', 'zig'].map(talk), [
    { talkId: 'kube', start: null, text: 'Les conteneurs dans Kubernetes' },
    { talkId: 'kube', start: 60, text: 'On déploie un conteneur sur le cluster' },
    { talkId: 'moto', start: 30, text: 'Le traceur envoie sa position' },
    { talkId: 'zig', start: 90, text: 'La mémoire est libérée avec defer' },
])
const ids = (query: string) => search(query).map((hit) => hit.talk.id)

test('finds plurals, accents, aliases and unfinished words', () => {
    assert.deepEqual(ids('traceurs'), ['moto'])
    assert.deepEqual(ids('memoire'), ['zig'])
    assert.deepEqual(ids('k8s'), ['kube'])
    assert.deepEqual(ids('kuber'), ['kube'])
})

test('groups passages by talk and leaves out the untimed one', () => {
    const [hit] = search('conteneur')
    assert.deepEqual(
        hit.passages.map(({ start }) => start),
        [60]
    )
})

test('returns nothing for stop words and unknown words', () => {
    assert.deepEqual(ids('avec le'), [])
    assert.deepEqual(ids('blockchain'), [])
})

test('excerpt marks matches and keeps the passage text', () => {
    const parts = excerpt('Le traceur envoie sa position', 'traceurs')
    assert.deepEqual(
        parts.filter(({ match }) => match).map(({ text }) => text),
        ['traceur']
    )
    assert.equal(parts.map(({ text }) => text).join(''), 'Le traceur envoie sa position')
})
