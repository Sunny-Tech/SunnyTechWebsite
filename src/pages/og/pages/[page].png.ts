import type { APIRoute } from 'astro'
import {
    getFlamingoDataUri,
    getMonochromeLogoDataUri,
    pngResponse,
    readOgCache,
    renderOg,
    writeOgCache,
} from '../../../og/render'
import { pageTemplate } from '../../../og/templates'
import { EVENT, PROGRAM_EDITION } from '../../../og/event'

type PageSpec = {
    title: string
    eyebrow?: string
    description?: string
}

const PAGES: Record<string, PageSpec> = {
    team: {
        eyebrow: 'Équipe',
        title: 'Les bénévoles',
        description: `Une association à but non lucratif, créée par la communauté tech de ${EVENT.city}.`,
    },
    speakers: {
        eyebrow: 'Programme',
        title: 'Speakers',
        description: `Découvrez les conférencier·e·s de l'édition ${EVENT.year}.`,
    },
    explorer: {
        eyebrow: 'Replays',
        title: `Explorer les talks ${PROGRAM_EDITION.year}`,
        description: 'Cherchez dans ce qui a été dit sur scène et lancez le replay au bon moment.',
    },
    schedule: {
        eyebrow: 'Programme',
        title: 'Schedule',
        description: `Deux jours de conférences les ${EVENT.displayDates}.`,
    },
    jobs: {
        eyebrow: 'Sponsors',
        title: "Offres d'emploi",
        description: 'Les opportunités proposées par nos sponsors.',
    },
    location: {
        eyebrow: 'Venue',
        title: 'Lieu & accès',
        description: `${EVENT.venue.name} — ${EVENT.venue.streetAddress}.`,
    },
    anecdotes: {
        eyebrow: 'Bonus',
        title: 'Anecdotes des sponsors',
    },
    jeu: {
        eyebrow: 'Règlement',
        title: 'Règlement du jeu',
    },
    coc: {
        eyebrow: 'Communauté',
        title: 'Code de conduite',
        description: 'Une conférence respectueuse, inclusive et bienveillante pour tou·te·s.',
    },
    blog: {
        eyebrow: 'Blog',
        title: 'Blog',
        description: "Coulisses, chiffres et décisions de l'équipe Sunny Tech.",
    },
    'sponsors-new': {
        eyebrow: 'Sponsoring',
        title: `Sponsoriser Sunny Tech ${EVENT.year}`,
        description: `Stands, soirées et recrutement : toutes les formules, les ${EVENT.displayDates}.`,
    },
    '404': {
        eyebrow: 'Erreur 404',
        title: 'Page introuvable',
    },
}

export function getStaticPaths() {
    return Object.keys(PAGES).map((page) => ({
        params: { page },
        props: PAGES[page],
    }))
}

export const GET: APIRoute = async ({ params, props }) => {
    const cacheKey = `pages/${params.page}.png`
    const cached = await readOgCache(cacheKey)
    if (cached) return pngResponse(cached)

    const [logo, flamingo] = await Promise.all([getMonochromeLogoDataUri(), getFlamingoDataUri()])
    const png = await renderOg(
        pageTemplate(
            logo,
            {
                eyebrow: props.eyebrow,
                title: props.title,
                description: props.description,
            },
            flamingo
        )
    )
    await writeOgCache(cacheKey, png)
    return pngResponse(png)
}
