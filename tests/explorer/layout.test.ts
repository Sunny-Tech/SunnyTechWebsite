import assert from 'node:assert/strict'
import { test } from 'node:test'
import { layoutMap } from '../../src/explorer/layout.ts'

const nodes = Array.from({ length: 20 }, (_, i) => ({ id: `n${i}`, group: `g${i % 4}` }))
const edges = [{ a: 'n0', b: 'n1', weight: 3 }]
const distance = (points: { x: number; y: number }[], i: number, j: number) =>
    Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y)

test('layout is deterministic and stays in the unit square', () => {
    const points = layoutMap(nodes, edges)
    assert.deepEqual(points, layoutMap(nodes, edges))
    assert.ok(points.every(({ x, y }) => x >= 0 && x <= 1 && y >= 0 && y <= 1))
})

test('a link brings two talks closer', () => {
    assert.ok(distance(layoutMap(nodes, edges), 0, 1) < distance(layoutMap(nodes, []), 0, 1))
})
