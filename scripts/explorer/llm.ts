import { requireEnv } from './shared.ts'

interface Completion {
    choices: { finish_reason: string; message: { content: string | null } }[]
}

export type JsonSchema = Record<string, unknown>

export const object = (properties: Record<string, JsonSchema>): JsonSchema => ({
    type: 'object',
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
})
export const text: JsonSchema = { type: 'string' }
export const list = (items: JsonSchema, minItems: number, maxItems: number): JsonSchema => ({
    type: 'array',
    items,
    minItems,
    maxItems,
})

const requestOnce = async (system: string, user: string, schema: JsonSchema): Promise<unknown> => {
    const response = await fetch(`${requireEnv('LLM_BASE_URL')}/chat/completions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${requireEnv('LLM_API_KEY')}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
            model: process.env.LLM_MODEL ?? 'code-l',
            temperature: 0.2,
            max_tokens: 16000,
            messages: [
                { role: 'system', content: system },
                { role: 'user', content: user },
            ],
            response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema } },
        }),
        signal: AbortSignal.timeout(240_000),
    })
    if (!response.ok) throw new Error(`LLM answered ${response.status}: ${(await response.text()).slice(0, 200)}`)
    const [choice] = ((await response.json()) as Completion).choices
    if (choice.finish_reason !== 'stop' || !choice.message.content)
        throw new Error(`LLM stopped: ${choice.finish_reason}`)
    return JSON.parse(choice.message.content)
}

/** `validate` turns the raw answer into the final value and throws to ask for another try. */
export const ask = async <Raw, Result>(
    system: string,
    user: string,
    schema: JsonSchema,
    validate: (raw: Raw) => Result,
    attempts = 4
): Promise<Result> => {
    let lastError: unknown
    for (let attempt = 0; attempt < attempts; attempt++) {
        try {
            return validate((await requestOnce(system, user, schema)) as Raw)
        } catch (error) {
            lastError = error
            await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt))
        }
    }
    throw lastError
}
