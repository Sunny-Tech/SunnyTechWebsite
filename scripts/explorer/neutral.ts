const GENDERED_NOUN =
    /\b(?:le|la|du|au|un|une|l['’])\s*(?:conférenci(?:er|ère)|orateur|oratrice|présentat(?:eur|rice)|speaker)\b/i
const PRONOUN_SUBJECT = /(?:^|[.!?;:,]\s+)(?:puis |et |où )?(Il|Elle|Ils|Elles)\s+(\S+)/g
const IMPERSONAL = /^(?:faut|faudra|existe|s['’]agit|suffit|est|n['’]est|reste|y|devient|convient|vaut|manque)/

/** Sentences that would guess a speaker's gender from their name. */
export const genderedSentences = (texts: string[]): string[] =>
    texts.filter(
        (text) =>
            GENDERED_NOUN.test(text) ||
            [...text.matchAll(PRONOUN_SUBJECT)].some(([, pronoun, verb]) => pronoun !== 'Il' || !IMPERSONAL.test(verb))
    )

export const assertNeutral = (texts: string[]): void => {
    const [found] = genderedSentences(texts)
    if (found) throw new Error(`Gendered speaker: ${found}`)
}
