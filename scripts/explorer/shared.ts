import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { PROGRAM_EDITION } from '../../src/og/event.ts'
import type { OpenPlannerType, Session } from '../../src/type.ts'

const root = path.resolve(import.meta.dirname, '../..')
export const dataDir = path.join(root, 'src/data/explorer', String(PROGRAM_EDITION.year))
export const cacheDir = path.join(root, '.explorer-cache', String(PROGRAM_EDITION.year))

export const readJson = async <T>(file: string): Promise<T> => JSON.parse(await readFile(file, 'utf8')) as T

export const writeJson = async (file: string, value: unknown): Promise<void> => {
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, `${JSON.stringify(value, null, 1)}\n`)
}

export const requireEnv = (name: string): string => {
    const value = process.env[name]
    if (!value) throw new Error(`Missing ${name}, see .env.example`)
    return value
}

export const loadProgram = async (): Promise<OpenPlannerType> => {
    const response = await fetch(PROGRAM_EDITION.openPlannerUrl)
    if (!response.ok) throw new Error(`OpenPlanner answered ${response.status}`)
    return (await response.json()) as OpenPlannerType
}

export const isTalk = (session: Session): boolean => session.speakerIds.length > 0

export const mapPool = async <T, R>(items: T[], size: number, run: (item: T) => Promise<R>): Promise<R[]> => {
    const results: R[] = new Array(items.length)
    let next = 0
    await Promise.all(
        Array.from({ length: Math.min(size, items.length) }, async () => {
            while (next < items.length) {
                const index = next++
                results[index] = await run(items[index])
            }
        })
    )
    return results
}
