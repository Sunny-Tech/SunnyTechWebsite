export const foldAccents = (text: string): string =>
    text
        .toLowerCase()
        .replace(/œ/g, 'oe')
        .replace(/æ/g, 'ae')
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')

export const words = (text: string): string[] => foldAccents(text).match(/[\p{L}\p{N}]+/gu) ?? []

export const slugify = (text: string): string => words(text).join('-')

export const timeLabel = (seconds: number): string => {
    const total = Math.max(0, Math.floor(seconds))
    const hours = Math.floor(total / 3600)
    const minutes = Math.floor((total % 3600) / 60)
    const rest = String(total % 60).padStart(2, '0')
    return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`
}

export const youtubeId = (url: string | null | undefined): string | undefined =>
    url?.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/)?.[1]
