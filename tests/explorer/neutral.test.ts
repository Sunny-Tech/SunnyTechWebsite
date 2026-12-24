import assert from 'node:assert/strict'
import { test } from 'node:test'
import { genderedSentences } from '../../scripts/explorer/neutral.ts'

test('flags pronouns and nouns that gender the speaker', () => {
    const gendered = [
        'Le talk part de Zig. Il montre comptime.',
        'Le conférencier conclut.',
        'L’oratrice répond.',
        'Elle détaille.',
    ]
    assert.deepEqual(genderedSentences(gendered), gendered)
})

test('accepts neutral wording and impersonal turns', () => {
    assert.deepEqual(
        genderedSentences([
            'Le talk montre comptime.',
            'Il faut tester.',
            'Il existe une API.',
            'Les speakers répondent.',
        ]),
        []
    )
})
