/**
 * Builds the Sunny Tech email signature. Email clients ignore stylesheets and
 * SVG, so the markup is a table with inline styles and PNG images, either as
 * absolute URLs or inlined as data URIs (see `SIGNATURE_IMAGES`).
 */

export interface SignatureInput {
    firstName: string
    lastName: string
    phone?: string
}

const SITE_DOMAIN = 'sunny-tech.io'
/** Links always target production: a signature outlives the page it was made on. */
const SITE_URL = `https://${SITE_DOMAIN}`
const TEXT_COLOR = '#818181'
const NAME_COLOR = '#111111'

// Social links go through redirects on the site (see firebase.json), so a
// profile URL can change without everyone updating their signature.
const SOCIALS = [
    { name: 'LinkedIn', url: `${SITE_URL}/linkedin`, icon: '/email-signature/linkedin.png' },
    { name: 'Bluesky', url: `${SITE_URL}/bluesky`, icon: '/email-signature/bluesky.png' },
]

const LOGO = '/logos-sunnytech/logo_small.png'

/** Site paths of every image in the signature. */
export const SIGNATURE_IMAGES = [LOGO, ...SOCIALS.map((social) => social.icon)]

/** Turns an image path into the `src` used in the markup. */
export type ImageSrc = (path: string) => string

const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

/** `06 12 34 56 78` → `+33612345678`, keeps numbers already in international form. */
export function telHref(phone: string): string {
    const digits = phone.replace(/[^\d+]/g, '')
    return digits.startsWith('0') ? `+33${digits.slice(1)}` : digits
}

/** Absolute URLs on `siteUrl`, for signatures that load their images from the site. */
export const imageUrlsOn =
    (siteUrl: string): ImageSrc =>
    (path) =>
        `${siteUrl.replace(/\/$/, '')}${path}`

export function signatureHtml(input: SignatureInput, imageSrc: ImageSrc): string {
    const fullName = escapeHtml(`${input.firstName} ${input.lastName}`.trim())
    const phone = input.phone?.trim()
    const linkStyle = `color:${TEXT_COLOR};text-decoration:none`

    const phoneHtml = phone
        ? ` <span style="color:${TEXT_COLOR}">|</span> <a href="tel:${escapeHtml(telHref(phone))}" style="${linkStyle}">${escapeHtml(phone)}</a>`
        : ''

    const socialsHtml = SOCIALS.map(
        (social) =>
            `<a href="${social.url}" style="display:inline-block;margin-right:6px" target="_blank"><img src="${imageSrc(social.icon)}" alt="${social.name}" width="20" height="20" style="display:block;border:0"></a>`
    ).join('')

    return [
        `<table cellpadding="0" cellspacing="0" border="0" style="font-family:Tahoma,Arial,sans-serif;border-collapse:collapse">`,
        `<tr>`,
        `<td style="padding:0 12px 0 0;vertical-align:middle">`,
        `<a href="${SITE_URL}" target="_blank"><img src="${imageSrc(LOGO)}" alt="Sunny Tech" width="70" height="69" style="display:block;border:0"></a>`,
        `</td>`,
        `<td style="vertical-align:middle;font-size:11px;line-height:150%;color:${TEXT_COLOR};white-space:nowrap">`,
        `<div style="font-size:16px;color:${NAME_COLOR}">${fullName}</div>`,
        `<div><a href="${SITE_URL}" style="${linkStyle}" target="_blank">${SITE_DOMAIN}</a>${phoneHtml}</div>`,
        `<div style="padding-top:4px">${socialsHtml}</div>`,
        `</td>`,
        `</tr>`,
        `</table>`,
    ].join('')
}

export function signatureText(input: SignatureInput): string {
    const phone = input.phone?.trim()
    return [
        `${input.firstName} ${input.lastName}`.trim(),
        phone ? `${SITE_DOMAIN} | ${phone}` : SITE_DOMAIN,
        ...SOCIALS.map((social) => `${social.name}: ${social.url}`),
    ]
        .filter(Boolean)
        .join('\n')
}
