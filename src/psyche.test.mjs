import test from 'node:test'
import assert from 'node:assert/strict'
import {createTown, advance} from './sim.js'
import {mindOf, describeIntent, feeling} from './psyche.js'
import {allTales} from './tales.js'

const strip = t => { const c = structuredClone(t); delete c.psyche; delete c.tales; return JSON.stringify(c) }

test('inner lives and tales are deterministic for a seed', () => {
  const a = createTown('psyche'), b = createTown('psyche')
  advance(a, 40); advance(b, 40)
  assert.equal(JSON.stringify(a.psyche), JSON.stringify(b.psyche))
  assert.equal(JSON.stringify(a.tales), JSON.stringify(b.tales))
})

test('a saved town continues exactly as an unsaved one', () => {
  const a = createTown('saved'), b = createTown('saved')
  advance(a, 25); advance(b, 25)
  const c = JSON.parse(JSON.stringify(b))
  advance(a, 20); advance(c, 20)
  assert.equal(JSON.stringify(a), JSON.stringify(c))
})

test('the layer never disturbs the town simulation', () => {
  // Removing inner lives mid-run must not change anything the town sim owns.
  const a = createTown('apart'), b = createTown('apart')
  advance(a, 30); advance(b, 30)
  delete b.psyche; delete b.tales
  advance(a, 15); advance(b, 15)
  assert.equal(strip(a), strip(b))
})

test('every resident has a full inner life', () => {
  const t = createTown('1234')
  advance(t, 30)
  for (const p of t.people) {
    const m = mindOf(t, p)
    assert.ok(m, p.name)
    for (const k of ['o', 'c', 'e', 'a', 'n', 'skill', 'health']) assert.ok(m[k] >= 0 && m[k] <= 100, p.name + ' ' + k)
    assert.ok(m.fear && m.desire && m.beliefs.length)
    assert.ok(describeIntent(t, p).length > 5)
    assert.ok(Object.keys(m.bonds).length <= 17)
    assert.ok(m.mem.length <= 8)
  }
})

test('relationships evolve from experiences', () => {
  const t = createTown('1234')
  advance(t, 60)
  const warm = t.people.some(p => t.people.some(q => feeling(t, p, q, 'affection') > 60))
  const sour = t.people.some(p => t.people.some(q => feeling(t, p, q, 'resentment') > 30))
  assert.ok(warm && sour)
  assert.ok(t.people.some(p => mindOf(t, p).mem.some(m => m.k === 'talk')))
})

test('the storyteller opens and resolves varied tales', () => {
  const t = createTown('1234')
  advance(t, 120)
  const tales = allTales(t)
  assert.ok(tales.some(s => s.status === 'Unfolding'))
  assert.ok(tales.some(s => s.status === 'Resolved'))
  assert.ok(new Set(tales.map(s => s.kind)).size >= 5)
  for (const s of tales) {
    assert.ok(s.title && s.text && s.log.length, s.key)
    assert.ok(Array.isArray(s.consequences))
  }
  assert.ok(t.tales.open.length <= 14)
  assert.ok(JSON.stringify(t.psyche).length < 200000)
})
