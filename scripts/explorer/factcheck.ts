import { existsSync } from 'node:fs'
import path from 'node:path'
import type { Segment, TalkAnalysis } from '../../src/explorer/types.ts'
import { ask, list, object, text } from './llm.ts'
import { cacheDir, dataDir, isTalk, loadProgram, mapPool, readJson, writeJson } from './shared.ts'

const SYSTEM = `Tu vérifies une fiche de talk contre sa source. Signale seulement les affirmations fausses, contredites par la source
ou absentes de la source : chiffres, noms, attributions, résultats, conclusions. Ignore le style, les reformulations fidèles et les
fautes de transcription corrigées. Pour chaque problème, recopie l'affirmation, explique, et propose une version corrigée.
Si tout est fondé, renvoie une liste vide.`

const SCHEMA = object({
    problems: list(object({ field: text, claim: text, explanation: text, correction: text }), 0, 8),
})

interface Problem {
    field: string
    claim: string
    explanation: string
    correction: string
}

const { sessions } = await loadProgram()
const talks = await readJson<Record<string, TalkAnalysis>>(path.join(dataDir, 'talks.json'))

const reports = await mapPool(sessions.filter(isTalk), 12, async ({ id, title, abstract }) => {
    const file = path.join(dataDir, 'transcripts', `${id}.json`)
    const segments = existsSync(file) ? await readJson<Segment[]>(file) : []
    const { summary, takeaway, whyItMatters, keyPoints, technologies, moments } = talks[id]
    const sheet = {
        summary,
        takeaway,
        whyItMatters,
        keyPoints,
        technologies,
        moments: moments.map((m) => m.description),
    }
    const prompt = `Titre : ${title}\nRésumé du programme :\n${abstract}\n\nTranscription :\n${segments.map(([, line]) => line).join('\n')}\n\nFiche à vérifier :\n${JSON.stringify(sheet, null, 1)}`
    const { problems } = await ask<{ problems: Problem[] }, { problems: Problem[] }>(
        SYSTEM,
        prompt,
        SCHEMA,
        (raw) => raw
    )
    return { id, title, problems }
})

const flagged = reports.filter(({ problems }) => problems.length)
await writeJson(path.join(cacheDir, 'factcheck.json'), flagged)
console.log(
    `${flagged.length} talks flagged, ${flagged.reduce((sum, { problems }) => sum + problems.length, 0)} claims to review`
)
