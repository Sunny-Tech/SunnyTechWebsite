import path from 'node:path'
import type { TalkAnalysis, TalkLink } from '../../src/explorer/types.ts'
import { ask, list, object, text } from './llm.ts'
import { dataDir, isTalk, loadProgram, mapPool, readJson, writeJson } from './shared.ts'

const SYSTEM = `Tu relies entre eux les talks d'une conférence tech, pour qu'un visiteur qui a aimé l'un découvre les autres.
Choisis exactement 4 talks à partir du catalogue, du plus au moins proche. Cherche un vrai fil commun : même problème, approche
opposée, suite logique, même technologie. Pour chacun, reason dit en une phrase courte (moins de 25 mots) ce qui les relie, sans
répéter les titres et sans rien inventer : appuie-toi seulement sur le catalogue. Réponds en français.`

const { sessions } = await loadProgram()
const analyses = await readJson<Record<string, TalkAnalysis>>(path.join(dataDir, 'talks.json'))
const talks = sessions
    .filter(isTalk)
    .map((session, index) => ({ key: `t${index + 1}`, id: session.id, title: session.title }))
const idByKey = new Map(talks.map(({ key, id }) => [key, id]))
const catalogue = talks
    .map(
        ({ key, id, title }) =>
            `${key} | ${title}\n${analyses[id].summary}\nSujets : ${analyses[id].rawThemes.join(', ')}`
    )
    .join('\n\n')

const links = await mapPool(talks, 12, async ({ key, id, title }) => {
    const others = talks.filter((talk) => talk.key !== key).map((talk) => talk.key)
    const related = await ask<{ links: { talk: string; reason: string }[] }, TalkLink[]>(
        SYSTEM,
        `Catalogue :\n${catalogue}\n\nTalk de départ : ${key} | ${title}`,
        object({ links: list(object({ talk: { type: 'string', enum: others }, reason: text }), 4, 4) }),
        (raw) => {
            if (new Set(raw.links.map(({ talk }) => talk)).size !== 4) throw new Error(`Duplicate links for ${key}`)
            return raw.links.map(({ talk, reason }) => ({ id: idByKey.get(talk)!, reason }))
        }
    )
    return [id, related] as const
})

await writeJson(path.join(dataDir, 'links.json'), Object.fromEntries(links))
console.log(`${links.length} talks linked`)
