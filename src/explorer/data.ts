import { OPENPLANNER_URL } from 'astro:env/client'
import type { Category, OpenPlannerType, Session, Speaker } from '../type'
import type { Segment, TalkAnalysis, TalkLink, Theme } from './types'
import analyses from '../data/explorer/talks.json'
import links from '../data/explorer/links.json'
import themeList from '../data/explorer/themes.json'
import { youtubeId } from './text'

export interface ExplorerTalk {
    id: string
    title: string
    url: string
    dateStart: string
    day: string
    time: string
    room: string
    format: string
    level: string
    category: Category
    speakers: Speaker[]
    videoId: string | undefined
    teaserImageUrl: string | null | undefined
    analysis: TalkAnalysis
    themes: Theme[]
    related: TalkLink[]
}

export const themes: Theme[] = themeList

const analysisById = analyses as unknown as Record<string, TalkAnalysis>
const linksById = links as Record<string, TalkLink[]>
const transcripts = import.meta.glob<Segment[]>('../data/explorer/transcripts/*.json', { import: 'default' })

const LEVELS: Record<string, string> = { BEGINNER: 'Débutant', INTERMEDIATE: 'Intermédiaire', ADVANCED: 'Avancé' }
const PARIS = 'Europe/Paris'

const loadProgram = async (): Promise<OpenPlannerType & { event: { formats: { id: string; name: string }[] } }> => {
    const response = await fetch(OPENPLANNER_URL)
    return response.json()
}

const toTalk = (session: Session, program: Awaited<ReturnType<typeof loadProgram>>): ExplorerTalk | undefined => {
    const analysis = analysisById[session.id]
    const category = program.event.categories.find(({ id }) => id === session.categoryId)
    if (!analysis || !category || !session.dateStart) return undefined
    const date = new Date(session.dateStart)
    return {
        id: session.id,
        title: session.title,
        url: `/sessions/${session.id}`,
        dateStart: session.dateStart,
        day: date.toLocaleDateString('fr', { weekday: 'long', day: 'numeric', month: 'long', timeZone: PARIS }),
        time: date.toLocaleTimeString('fr', { hour: '2-digit', minute: '2-digit', timeZone: PARIS }),
        room: program.event.tracks.find(({ id }) => id === session.trackId)?.name ?? '',
        format: program.event.formats.find(({ id }) => id === session.formatId)?.name.replace(/s?\s*\(.*\)$/, '') ?? '',
        level: LEVELS[session.level ?? ''] ?? '',
        category,
        speakers: program.speakers.filter(({ id }) => session.speakerIds.includes(id)),
        videoId: youtubeId(session.videoLink),
        teaserImageUrl: session.teaserImageUrl,
        analysis,
        themes: themes.filter(({ talkIds }) => talkIds.includes(session.id)),
        related: linksById[session.id] ?? [],
    }
}

let cached: Promise<ExplorerTalk[]> | undefined

export const getTalks = (): Promise<ExplorerTalk[]> =>
    (cached ??= loadProgram().then((program) =>
        program.sessions
            .flatMap((session) => toTalk(session, program) ?? [])
            .sort((a, b) => a.dateStart.localeCompare(b.dateStart) || a.room.localeCompare(b.room))
    ))

export const getTranscript = async (talkId: string): Promise<Segment[]> =>
    (await transcripts[`../data/explorer/transcripts/${talkId}.json`]?.()) ?? []

export const speakerNames = (talk: ExplorerTalk): string => talk.speakers.map(({ name }) => name).join(', ')
