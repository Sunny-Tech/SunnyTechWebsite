import type { SearchChunk, Segment } from './types.ts'
import { words } from './text.ts'

export interface Caption {
    start: number
    text: string
}

interface Json3 {
    events?: { tStartMs: number; segs?: { utf8?: string }[] }[]
}

const SOUND_TAG = /\[[^\]]*\]/g

export const parseJson3 = (raw: Json3): Caption[] =>
    (raw.events ?? [])
        .map((event) => ({
            start: Math.floor(event.tStartMs / 1000),
            text: (event.segs ?? [])
                .map((segment) => segment.utf8 ?? '')
                .join('')
                .replace(SOUND_TAG, ' ')
                .replace(/\s+/g, ' ')
                .trim(),
        }))
        .filter((caption) => caption.text)

export const toSegments = (captions: Caption[], minSeconds = 15, maxSeconds = 40): Segment[] => {
    const segments: Segment[] = []
    let current: Caption | undefined
    captions.forEach((caption, index) => {
        current = current ? { start: current.start, text: `${current.text} ${caption.text}` } : { ...caption }
        const elapsed = (captions[index + 1]?.start ?? Infinity) - current.start
        const endsSentence = /[.!?…]$/.test(current.text)
        if (elapsed >= maxSeconds || (elapsed >= minSeconds && endsSentence)) {
            segments.push([current.start, current.text])
            current = undefined
        }
    })
    return segments
}

export const toChunks = (talkId: string, segments: Segment[], size = 3): SearchChunk[] => {
    const chunks: SearchChunk[] = []
    for (let i = 0; i < segments.length; i += size) {
        const group = segments.slice(i, i + size)
        chunks.push({ talkId, start: group[0][0], text: group.map(([, text]) => text).join(' ') })
    }
    return chunks
}

/** Start of the segment where the quote begins, or undefined when it was not said. */
export const locateQuote = (quote: string, segments: Segment[]): number | undefined => {
    const wanted = words(quote)
    if (wanted.length < 4) return undefined
    const spoken: string[] = []
    const starts: number[] = []
    for (const [start, text] of segments) {
        for (const word of words(text)) {
            spoken.push(word)
            starts.push(start)
        }
    }
    const index = spoken.findIndex((_, i) => wanted.every((word, offset) => spoken[i + offset] === word))
    return index === -1 ? undefined : starts[index]
}
