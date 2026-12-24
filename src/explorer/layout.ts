import type { MapPoint } from './types.ts'

export interface MapNode {
    id: string
    group: string
}

export interface MapEdge {
    a: string
    b: string
    weight: number
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
const STEPS = 600

/** Deterministic force layout: linked talks attract, all talks repel, categories lean together. */
export const layoutMap = (nodes: MapNode[], edges: MapEdge[]): MapPoint[] => {
    const groups = [...new Set(nodes.map(({ group }) => group))]
    const anchors = new Map(
        groups.map((group, i) => {
            const angle = (2 * Math.PI * i) / groups.length
            return [group, { x: Math.cos(angle), y: Math.sin(angle) }]
        })
    )
    const index = new Map(nodes.map(({ id }, i) => [id, i]))
    const points = nodes.map(({ group }, i) => {
        const anchor = anchors.get(group)!
        const radius = 0.05 * Math.sqrt(i + 1)
        return { x: anchor.x + radius * Math.cos(i * GOLDEN_ANGLE), y: anchor.y + radius * Math.sin(i * GOLDEN_ANGLE) }
    })

    for (let step = 0; step < STEPS; step++) {
        const cooling = 1 - step / STEPS
        const push = points.map(() => ({ x: 0, y: 0 }))
        for (let i = 0; i < points.length; i++) {
            const anchor = anchors.get(nodes[i].group)!
            push[i].x += (anchor.x - points[i].x) * 0.02
            push[i].y += (anchor.y - points[i].y) * 0.02
            for (let j = i + 1; j < points.length; j++) {
                const dx = points[i].x - points[j].x
                const dy = points[i].y - points[j].y
                const strength = 0.004 / (dx * dx + dy * dy + 0.002)
                push[i].x += dx * strength
                push[i].y += dy * strength
                push[j].x -= dx * strength
                push[j].y -= dy * strength
            }
        }
        for (const { a, b, weight } of edges) {
            const i = index.get(a)!
            const j = index.get(b)!
            const dx = (points[j].x - points[i].x) * 0.05 * weight
            const dy = (points[j].y - points[i].y) * 0.05 * weight
            push[i].x += dx
            push[i].y += dy
            push[j].x -= dx
            push[j].y -= dy
        }
        points.forEach((point, i) => {
            point.x += push[i].x * cooling
            point.y += push[i].y * cooling
        })
    }

    const xs = points.map(({ x }) => x)
    const ys = points.map(({ y }) => y)
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    return points.map(({ x, y }, i) => ({
        id: nodes[i].id,
        x: (x - minX) / (maxX - minX || 1),
        y: (y - minY) / (maxY - minY || 1),
    }))
}
