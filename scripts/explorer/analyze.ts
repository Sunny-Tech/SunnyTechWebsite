import { existsSync } from 'node:fs'
import path from 'node:path'
import type { Moment, Segment, TalkAnalysis } from '../../src/explorer/types.ts'
import { PROGRAM_EDITION } from '../../src/og/event.ts'
import { locateQuote } from '../../src/explorer/transcript.ts'
import { ask, list, object, text } from './llm.ts'
import { assertNeutral } from './neutral.ts'
import { dataDir, isTalk, loadProgram, mapPool, readJson, writeJson } from './shared.ts'

const SYSTEM = `Tu documentes les talks de Sunny Tech ${PROGRAM_EDITION.year}, une conférence tech à Montpellier, pour un site public en français.
Règles :
- Décris ce qui a vraiment été dit dans la transcription, pas ce que promet le résumé du programme.
- N'invente rien : aucun chiffre, nom ou résultat absent de la source.
- La transcription est automatique : corrige l'orthographe des noms et technologies grâce au titre et au résumé du programme.
- Français clair et direct, sans superlatifs ni ton publicitaire. Ne nomme jamais une personne du public.
- Ne suppose jamais le genre des speakers : pas de « il », « elle », « le conférencier » ni « l'oratrice » pour les désigner.
  Écris « le talk », leur nom, ou une tournure neutre (« la démo montre », « retour sur »).
- summary : 2 à 4 phrases. takeaway : une phrase. whyItMatters : une phrase, fondée sur le talk.
- keyPoints : 3 à 5 idées concrètes, une phrase chacune.
- rawThemes : 3 à 6 sujets courts et précis. technologies : outils, langages ou standards réellement abordés.
- moments : 3 à 5 passages qui valent le détour (démo, résultat, explication, anecdote), répartis sur tout le talk.
  Pour chacun, quote recopie MOT POUR MOT 6 à 15 mots consécutifs de la transcription, là où le passage commence,
  et description dit en une phrase ce qu'on va y voir ou entendre.`

const SCHEMA = object({
    summary: text,
    takeaway: text,
    whyItMatters: text,
    keyPoints: list(text, 3, 5),
    rawThemes: list(text, 3, 6),
    technologies: list(text, 0, 12),
    moments: list(object({ quote: text, description: text }), 0, 5),
})

type RawAnalysis = Omit<TalkAnalysis, 'source' | 'moments'> & { moments: Omit<Moment, 'start'>[] }

const MIN_MOMENTS = 2

const checkMoments = (moments: RawAnalysis['moments'], segments: Segment[]): Moment[] =>
    moments
        .flatMap((moment) => {
            const start = locateQuote(moment.quote, segments)
            return start === undefined ? [] : [{ start, ...moment }]
        })
        .sort((a, b) => a.start - b.start)
        .filter((moment, i, all) => i === 0 || moment.start - all[i - 1].start >= 60)

const { sessions, speakers } = await loadProgram()
const only = new Set(process.argv.slice(2))
const target = path.join(dataDir, 'talks.json')
const known = existsSync(target) ? await readJson<Record<string, TalkAnalysis>>(target) : {}
const hasTranscript = (id: string) => existsSync(path.join(dataDir, 'transcripts', `${id}.json`))
const isOutdated = (id: string) => !known[id] || (known[id].source === 'abstract' && hasTranscript(id))
const pending = sessions.filter(isTalk).filter(({ id }) => (only.size ? only.has(id) : isOutdated(id)))

await mapPool(pending, 8, async (session) => {
    const file = path.join(dataDir, 'transcripts', `${session.id}.json`)
    const segments = existsSync(file) ? await readJson<Segment[]>(file) : []
    const names = speakers.filter(({ id }) => session.speakerIds.includes(id)).map(({ name }) => name)
    const source = segments.length ? 'transcript' : 'abstract'
    const body = segments.length
        ? `Transcription :\n${segments.map(([, line]) => line).join('\n')}`
        : `Pas de captation : fonde-toi uniquement sur le résumé du programme, parle au présent et laisse moments vide.`
    const prompt = `Titre : ${session.title}\nSpeakers : ${names.join(', ')}\nRésumé du programme :\n${session.abstract}\n\n${body}`
    known[session.id] = await ask<RawAnalysis, TalkAnalysis>(SYSTEM, prompt, SCHEMA, (raw) => {
        assertNeutral([
            raw.summary,
            raw.takeaway,
            raw.whyItMatters,
            ...raw.keyPoints,
            ...raw.moments.map((m) => m.description),
        ])
        const moments = checkMoments(raw.moments, segments)
        if (segments.length && moments.length < MIN_MOMENTS) throw new Error(`Unverified moments for ${session.id}`)
        return { source, ...raw, moments }
    }).catch((error: unknown) => {
        console.error(`FAILED ${session.id} ${session.title}`, error)
        return known[session.id]
    })
})

await writeJson(target, known)
const counts = Object.values(known).filter(Boolean)
console.log(`${counts.length} analyses, ${counts.reduce((sum, talk) => sum + talk.moments.length, 0)} verified moments`)
