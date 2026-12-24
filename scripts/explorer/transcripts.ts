import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import { youtubeId } from '../../src/explorer/text.ts'
import { parseJson3, toSegments } from '../../src/explorer/transcript.ts'
import { cacheDir, dataDir, isTalk, loadProgram, mapPool, readJson, writeJson } from './shared.ts'

const run = promisify(execFile)
const UPLOADED_TRACK = 'fr-m1wJ4miM1Z8'
const AUTOMATIC_TRACK = 'fr-orig'

const captionFile = (video: string, track: string) => path.join(cacheDir, 'captions', `${video}.${track}.json3`)

const findCaptions = (video: string) =>
    [UPLOADED_TRACK, AUTOMATIC_TRACK].map((track) => captionFile(video, track)).find((file) => existsSync(file))

const download = (video: string) =>
    run('yt-dlp', [
        '--ignore-config',
        '--skip-download',
        '--write-subs',
        '--write-auto-subs',
        '--sub-langs',
        `${UPLOADED_TRACK},${AUTOMATIC_TRACK}`,
        '--sub-format',
        'json3',
        '-o',
        path.join(cacheDir, 'captions', '%(id)s.%(ext)s'),
        `https://www.youtube.com/watch?v=${video}`,
    ])

const { sessions } = await loadProgram()
const recorded = sessions.filter(isTalk).flatMap(({ id, videoLink }) => {
    const video = youtubeId(videoLink)
    return video ? [{ id, video }] : []
})

await mapPool(recorded, 3, async ({ id, video }) => {
    if (!findCaptions(video)) await download(video)
    const file = findCaptions(video)
    if (!file) throw new Error(`No French captions for ${video}`)
    await writeJson(path.join(dataDir, 'transcripts', `${id}.json`), toSegments(parseJson3(await readJson(file))))
})
console.log(`Wrote ${recorded.length} transcripts`)
