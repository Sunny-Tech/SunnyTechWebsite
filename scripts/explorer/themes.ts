import path from 'node:path'
import type { TalkAnalysis, Theme } from '../../src/explorer/types.ts'
import { slugify } from '../../src/explorer/text.ts'
import { ask, list, object, text } from './llm.ts'
import { dataDir, isTalk, loadProgram, mapPool, readJson, writeJson } from './shared.ts'

const { sessions } = await loadProgram()
const analyses = await readJson<Record<string, TalkAnalysis>>(path.join(dataDir, 'talks.json'))
const talks = sessions.filter(isTalk).map(({ id, title }) => ({ id, title, ...analyses[id] }))

const catalogue = talks.map((talk) => `- ${talk.title} : ${talk.rawThemes.join(', ')}`).join('\n')

const vocabulary = await ask<{ themes: { name: string; description: string }[] }, Omit<Theme, 'talkIds'>[]>(
    `Tu construis le vocabulaire de thèmes d'une conférence tech, pour naviguer entre les talks. Réponds en français.`,
    `Voici les ${talks.length} talks et leurs sujets bruts :\n${catalogue}\n\nPropose 18 à 24 thèmes qui, ensemble, couvrent tous les talks.
Chaque thème doit relier au moins 2 talks et rester assez précis pour donner envie de cliquer (« Agents IA et vibe coding » plutôt que « IA »).
Pas de doublons. name : 1 à 5 mots, avec une majuscule initiale. description : une phrase simple.`,
    object({ themes: list(object({ name: text, description: text }), 18, 24) }),
    ({ themes }) => {
        const named = themes.map((theme) => ({ id: slugify(theme.name), ...theme }))
        if (new Set(named.map(({ id }) => id)).size !== named.length) throw new Error('Duplicate themes')
        return named
    }
)

const themeIds = vocabulary.map(({ id }) => id)
const choices = vocabulary.map(({ id, name, description }) => `- ${id} : ${name}. ${description}`).join('\n')
const assigned = await mapPool(talks, 12, async (talk) => {
    const picked = await ask<{ themes: string[] }, string[]>(
        `Tu classes un talk dans les thèmes d'une conférence tech. Choisis 1 à 4 identifiants, du plus au moins central. Ne garde que les thèmes vraiment traités dans le talk.`,
        `Thèmes :\n${choices}\n\nTalk : ${talk.title}\n${talk.summary}\nSujets : ${talk.rawThemes.join(', ')}\nPoints clés : ${talk.keyPoints.join(' ')}`,
        object({ themes: list({ type: 'string', enum: themeIds }, 1, 4) }),
        ({ themes }) => [...new Set(themes)]
    )
    return { id: talk.id, picked }
})

const themes: Theme[] = vocabulary
    .map((theme) => ({
        ...theme,
        talkIds: assigned.filter(({ picked }) => picked.includes(theme.id)).map(({ id }) => id),
    }))
    .filter(({ talkIds }) => talkIds.length >= 2)
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'))

const covered = new Set(themes.flatMap(({ talkIds }) => talkIds))
await writeJson(path.join(dataDir, 'themes.json'), themes)
console.log(`${themes.length} themes, ${talks.length - covered.size} talks without theme`)
themes.forEach(({ name, talkIds }) => console.log(`${talkIds.length} ${name}`))
