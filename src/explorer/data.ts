import { markdownToTxt } from 'markdown-to-txt'
import { PROGRAM_EDITION } from '../og/event'
import { buildTalks, type EditionData, type ExplorerTalk, type Program } from './program'
import type { Segment, TalkAnalysis, TalkLink, Theme } from './types'

const analyses = import.meta.glob<Record<string, TalkAnalysis>>('../data/explorer/*/talks.json', {
    import: 'default',
    eager: true,
})
const links = import.meta.glob<Record<string, TalkLink[]>>('../data/explorer/*/links.json', {
    import: 'default',
    eager: true,
})
const themeLists = import.meta.glob<Theme[]>('../data/explorer/*/themes.json', { import: 'default', eager: true })
const transcripts = import.meta.glob<Segment[]>('../data/explorer/*/transcripts/*.json', { import: 'default' })

const editionPath = `../data/explorer/${PROGRAM_EDITION.year}`

export const themes: Theme[] = themeLists[`${editionPath}/themes.json`] ?? []

const edition: EditionData = {
    analyses: analyses[`${editionPath}/talks.json`] ?? {},
    links: links[`${editionPath}/links.json`] ?? {},
    themes,
}

const loadProgram = async (): Promise<Program> => {
    const response = await fetch(PROGRAM_EDITION.openPlannerUrl)
    return response.json()
}

let cached: Promise<ExplorerTalk[]> | undefined

export const getTalks = (): Promise<ExplorerTalk[]> =>
    (cached ??= loadProgram().then((program) => buildTalks(program, edition, markdownToTxt)))

export const getTranscript = async (talkId: string): Promise<Segment[]> =>
    (await transcripts[`${editionPath}/transcripts/${talkId}.json`]?.()) ?? []
