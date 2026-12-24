export type Segment = [start: number, text: string]

export interface Moment {
    start: number
    description: string
    quote: string
}

export interface TalkAnalysis {
    source: 'transcript' | 'abstract'
    summary: string
    takeaway: string
    whyItMatters: string
    keyPoints: string[]
    rawThemes: string[]
    technologies: string[]
    moments: Moment[]
}

export interface Theme {
    id: string
    name: string
    description: string
    talkIds: string[]
}

export interface TalkLink {
    id: string
    reason: string
}

export interface MapPoint {
    id: string
    x: number
    y: number
}

export interface SearchChunk {
    talkId: string
    start: number
    text: string
}
