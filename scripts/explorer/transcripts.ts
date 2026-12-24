import { execFile } from 'node:child_process'
import { mkdir, readdir } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { youtubeId } from '../../src/explorer/text.ts'
import { parseJson3, toSegments } from '../../src/explorer/transcript.ts'
import { cacheDir, dataDir, isTalk, loadProgram, mapPool, readJson, writeJson } from './shared.ts'

const run = promisify(execFile)
const captionsDir = path.join(cacheDir, 'captions')
const AUTOMATIC_TRACK = 'fr-orig'

/** Uploaded captions are punctuated, so they win over the automatic ones. */
const findCaptions = async (video: string): Promise<string | undefined> => {
    const files = (await readdir(captionsDir)).filter((file) => file.startsWith(`${video}.fr`))
    const best = files.find((file) => !file.includes(AUTOMATIC_TRACK)) ?? files[0]
    return best && path.join(captionsDir, best)
}

const download = (video: string, ...options: string[]) =>
    run('yt-dlp', [
        '--ignore-config',
        '--skip-download',
        '--sub-format',
        'json3',
        ...options,
        '-o',
        path.join(captionsDir, '%(id)s.%(ext)s'),
        `https://www.youtube.com/watch?v=${video}`,
    ])

const ensureCaptions = async (video: string): Promise<string> => {
    if (!(await findCaptions(video))) await download(video, '--write-subs', '--sub-langs', 'fr.*')
    if (!(await findCaptions(video))) await download(video, '--write-auto-subs', '--sub-langs', AUTOMATIC_TRACK)
    const file = await findCaptions(video)
    if (!file) throw new Error(`No French captions for ${video}`)
    return file
}

await mkdir(captionsDir, { recursive: true })
const { sessions } = await loadProgram()
const recorded = sessions.filter(isTalk).flatMap(({ id, videoLink }) => {
    const video = youtubeId(videoLink)
    return video ? [{ id, video }] : []
})

await mapPool(recorded, 3, async ({ id, video }) => {
    const file = await ensureCaptions(video)
    await writeJson(path.join(dataDir, 'transcripts', `${id}.json`), toSegments(parseJson3(await readJson(file))))
})
console.log(`Wrote ${recorded.length} transcripts`)
