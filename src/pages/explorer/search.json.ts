import type { APIRoute } from 'astro'
import { getTalks, getTranscript } from '../../explorer/data'
import type { SearchPassage, SearchTalk } from '../../explorer/search'
import { toChunks } from '../../explorer/transcript'

export const GET: APIRoute = async () => {
    const talks = await getTalks()
    const entries: SearchTalk[] = talks.map((talk) => ({
        id: talk.id,
        title: talk.title,
        speakers: talk.speakers.map(({ name }) => name),
        category: talk.category.name,
        color: talk.category.color ?? '',
        intro: talk.analysis.takeaway,
        replay: talk.videoId ?? null,
    }))
    const passages = await Promise.all(
        talks.map(async (talk): Promise<SearchPassage[]> => {
            const { summary, keyPoints, technologies } = talk.analysis
            const speakers = talk.speakers.map(({ name, company }) => `${name} ${company ?? ''}`)
            const themes = talk.themes.map(({ name }) => name)
            const about = [talk.title, talk.title, ...speakers, summary, ...keyPoints, ...technologies, ...themes]
            return [
                { talkId: talk.id, start: null, text: about.join(' ') },
                ...toChunks(talk.id, await getTranscript(talk.id)),
            ]
        })
    )
    return new Response(JSON.stringify({ talks: entries, passages: passages.flat() }), {
        headers: { 'Content-Type': 'application/json' },
    })
}
