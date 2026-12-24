import type { Category, OpenPlannerType, Session, Speaker } from '../type.ts'
import type { TalkAnalysis, TalkLink, Theme } from './types.ts'
import { youtubeId } from './text.ts'

export type Program = OpenPlannerType & { event: { formats?: { id: string; name: string }[] } }

/** What scripts/explorer generated for an edition. Empty until its talks have been analysed. */
export interface EditionData {
    analyses: Record<string, TalkAnalysis>
    links: Record<string, TalkLink[]>
    themes: Theme[]
}

export interface ExplorerTalk {
    id: string
    title: string
    url: string
    description: string
    intro: string
    dateStart: string
    day: string
    when: string
    room: string
    format: string
    level: string
    category: Category
    speakers: Speaker[]
    videoId: string | undefined
    teaserImageUrl: string | null | undefined
    analysis: TalkAnalysis | undefined
    themes: Theme[]
    related: TalkLink[]
}

const LEVELS: Record<string, string> = { BEGINNER: 'Débutant', INTERMEDIATE: 'Intermédiaire', ADVANCED: 'Avancé' }
const NO_CATEGORY: Category = { id: 'none', name: 'Autres sujets', color: '#757575' }
const timeZone = 'Europe/Paris'

export const shorten = (text: string, maxLength = 200): string => {
    const flat = text.replace(/\s+/g, ' ').trim()
    if (flat.length <= maxLength) return flat
    return `${flat.slice(0, maxLength + 1).replace(/[\s,;:.]*\s\S*$/, '')}…`
}

const schedule = (dateStart: string | null | undefined): { day: string; when: string } => {
    if (!dateStart) return { day: '', when: '' }
    const date = new Date(dateStart)
    const day = date.toLocaleDateString('fr', { weekday: 'long', day: 'numeric', month: 'long', timeZone })
    const time = date.toLocaleTimeString('fr', { hour: '2-digit', minute: '2-digit', timeZone })
    return { day, when: `${day}, ${time}` }
}

export const buildTalks = (
    { event, sessions, speakers }: Program,
    { analyses, links, themes }: EditionData,
    toPlainText: (markdown: string) => string
): ExplorerTalk[] => {
    const toTalk = (session: Session): ExplorerTalk => {
        const analysis = analyses[session.id]
        const description = toPlainText(session.abstract ?? '')
        return {
            id: session.id,
            title: session.title,
            url: `/sessions/${session.id}`,
            description,
            intro: analysis?.takeaway ?? shorten(description),
            dateStart: session.dateStart ?? '',
            ...schedule(session.dateStart),
            room: event.tracks.find(({ id }) => id === session.trackId)?.name ?? '',
            format: event.formats?.find(({ id }) => id === session.formatId)?.name.replace(/s?\s*\(.*\)$/, '') ?? '',
            level: LEVELS[session.level ?? ''] ?? '',
            category: event.categories.find(({ id }) => id === session.categoryId) ?? NO_CATEGORY,
            speakers: speakers.filter(({ id }) => session.speakerIds.includes(id)),
            videoId: youtubeId(session.videoLink),
            teaserImageUrl: session.teaserImageUrl,
            analysis,
            themes: themes.filter(({ talkIds }) => talkIds.includes(session.id)),
            related: links[session.id] ?? [],
        }
    }
    return sessions
        .filter(({ speakerIds }) => speakerIds.length)
        .map(toTalk)
        .sort((a, b) => a.dateStart.localeCompare(b.dateStart) || a.room.localeCompare(b.room))
}

export const speakerNames = (talk: ExplorerTalk): string => talk.speakers.map(({ name }) => name).join(', ')

const mostFrequent = (values: string[], count: number): string[] => {
    const totals = new Map<string, number>()
    for (const value of values) totals.set(value, (totals.get(value) ?? 0) + 1)
    return [...totals]
        .sort((a, b) => b[1] - a[1])
        .slice(0, count)
        .map(([value]) => value)
}

/** Tools named in the most talks, or categories while no talk has been analysed. */
export const searchSuggestions = (talks: ExplorerTalk[], count = 5): string[] => {
    const technologies = mostFrequent(
        talks.flatMap(({ analysis }) => analysis?.technologies ?? []),
        count
    )
    return technologies.length
        ? technologies
        : mostFrequent(
              talks.map(({ category }) => category.name),
              count
          )
}
