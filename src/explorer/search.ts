import { words } from './text.ts'

export interface SearchTalk {
    id: string
    title: string
    speakers: string[]
    category: string
    color: string
    intro: string
    replay: string | null
}

export interface SearchPassage {
    talkId: string
    /** Null for the talk's own title and summary, which have no position in the replay. */
    start: number | null
    text: string
}

export interface SearchHit {
    talk: SearchTalk
    passages: SearchPassage[]
}

const STOP_WORDS = new Set(
    words(
        `a à au aux avec c ce ces cette d dans de des donc du elle en est et eu il ils j je l la le les leur lui m ma mais me même
        mes moi mon n ne nos notre nous on ont ou où par pas pour qu que qui s sa se ses si son sont sur t ta te tes toi ton tu un une vos
        votre vous y ça comme plus fait faire être avoir quoi comment quel quelle the of and to in is`
    )
)

const ALIASES: Record<string, string> = {
    k8s: 'kubernetes',
    ai: 'ia',
    llms: 'llm',
    js: 'javascript',
    ts: 'typescript',
    a11y: 'accessibilité',
    postgresql: 'postgres',
}

const stem = (word: string): string => (word.length > 3 ? word.replace(/[sx]$/, '').replace(/e$/, '') : word)

export const tokenize = (text: string): string[] =>
    words(text)
        .filter((word) => word.length > 1 && !STOP_WORDS.has(word))
        .flatMap((word) => (ALIASES[word] ? words(ALIASES[word]) : [word]))
        .map(stem)

const K1 = 1.2
const B = 0.75
const INTRO_BOOST = 1.6

export const createSearch = (talks: SearchTalk[], passages: SearchPassage[]) => {
    const postings = new Map<string, Map<number, number>>()
    const lengths = passages.map((passage, index) => {
        const terms = tokenize(passage.text)
        for (const term of terms) {
            const counts = postings.get(term) ?? new Map<number, number>()
            counts.set(index, (counts.get(index) ?? 0) + 1)
            postings.set(term, counts)
        }
        return terms.length
    })
    const averageLength = lengths.reduce((sum, length) => sum + length, 0) / (lengths.length || 1)
    const talkById = new Map(talks.map((talk) => [talk.id, talk]))
    const vocabulary = [...postings.keys()]

    /** An unknown word may still be being typed, so it matches the words it starts. */
    const expand = (term: string): string[] =>
        postings.has(term) || term.length < 3 ? [term] : vocabulary.filter((known) => known.startsWith(term))

    return (query: string, maxTalks = 20, maxPassages = 3): SearchHit[] => {
        const terms = [...new Set(tokenize(query))]
        const scores = new Map<number, number>()
        const matched = new Map<number, Set<string>>()
        for (const term of terms) {
            for (const known of expand(term)) {
                const counts = postings.get(known)
                if (!counts) continue
                const idf = Math.log(1 + (passages.length - counts.size + 0.5) / (counts.size + 0.5))
                for (const [index, count] of counts) {
                    const norm = count + K1 * (1 - B + (B * lengths[index]) / averageLength)
                    scores.set(index, (scores.get(index) ?? 0) + (idf * count * (K1 + 1)) / norm)
                    matched.set(index, (matched.get(index) ?? new Set()).add(term))
                }
            }
        }
        const ranked = [...scores]
            .map(([index, score]) => {
                const coverage = (matched.get(index)?.size ?? 0) / terms.length
                return {
                    passage: passages[index],
                    score: score * coverage * (passages[index].start === null ? INTRO_BOOST : 1),
                }
            })
            .sort((a, b) => b.score - a.score)

        const hits = new Map<string, SearchHit>()
        for (const { passage } of ranked) {
            const talk = talkById.get(passage.talkId)
            if (!talk) continue
            if (!hits.has(talk.id)) {
                if (hits.size >= maxTalks) continue
                hits.set(talk.id, { talk, passages: [] })
            }
            const hit = hits.get(talk.id)!
            if (passage.start !== null && hit.passages.length < maxPassages) hit.passages.push(passage)
        }
        return [...hits.values()]
    }
}

export interface TextPart {
    text: string
    match: boolean
}

/** Cuts the passage around its first match and marks the matching words. */
export const excerpt = (text: string, query: string, radius = 140): TextPart[] => {
    const terms = tokenize(query)
    const isMatch = (word: string) => tokenize(word).some((token) => terms.some((term) => token.startsWith(term)))
    const pieces = text.split(/([\p{L}\p{N}]+)/u).map((piece) => ({ text: piece, match: isMatch(piece) }))
    const firstMatch = pieces.findIndex(({ match }) => match)
    const position = pieces.slice(0, Math.max(firstMatch, 0)).reduce((sum, piece) => sum + piece.text.length, 0)
    const from = Math.max(0, position - radius)
    const to = position + radius * 2

    let offset = 0
    const visible = pieces.filter((piece) => {
        const start = offset
        offset += piece.text.length
        return start >= from && offset <= to
    })
    const parts: TextPart[] = []
    for (const piece of visible) {
        const last = parts.at(-1)
        if (last && last.match === piece.match) last.text += piece.text
        else parts.push({ ...piece })
    }
    if (from > 0) parts.unshift({ text: '… ', match: false })
    if (to < text.length) parts.push({ text: ' …', match: false })
    return parts
}
