// Inner lives: personality, health, skills, memories and feelings for every
// resident. Like lives.js, every choice here is a stable hash draw. The layer
// never touches the town's random stream or event serials and writes only to
// t.psyche, so replays, sagas and time-lapses reconstruct exactly as before.

export const day = t => Math.floor(t.time + 1/3 + 1e-7)
const clamp = (x, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, x))
const round = x => Math.round(x * 10) / 10 + 0
// JSON turns -0 into 0, so keep zeros positive for saves to resume exactly.
const whole = x => Math.round(x) + 0
export const first = p => p.name.split(' ')[0]
const byId = (t, id) => t.people.find(p => p.id === id)
export function hash(t, key) {
  let h = 2166136261
  for (const c of t.seed + '|psyche|' + key) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h = Math.imul(h ^ h >>> 16, 0x7feb352d)
  return (h ^ h >>> 15) >>> 0
}
const unit = (t, key) => hash(t, key) / 4294967296
const pick = (t, key, list) => list[hash(t, key) % list.length]

// Big Five, nudged by the trait the town sim already gave each resident.
const traitBias = {
  Kind: {a: 22, n: -6}, Bold: {e: 16, n: -16}, Curious: {o: 24}, Dreamy: {o: 18, c: -14}, Patient: {c: 14, n: -14, a: 8},
  Wry: {o: 8, a: -8}, Stubborn: {a: -16, c: 8}, Shy: {e: -26, n: 10}, Cheerful: {e: 18, n: -18}, Daring: {e: 10, o: 12, n: -10, c: -8},
  Generous: {a: 20}, Meticulous: {c: 26}, Restless: {o: 12, c: -16, n: 8}, Gentle: {a: 16, e: -6}, Sly: {a: -22, o: 6}, Loyal: {a: 10, c: 12},
}
export const facets = [['o', 'Openness', 'Curious', 'Set in their ways'], ['c', 'Diligence', 'Careful', 'Careless'], ['e', 'Sociability', 'Outgoing', 'Reserved'],
  ['a', 'Warmth', 'Warm', 'Prickly'], ['n', 'Nerves', 'Anxious', 'Steady']]

export const fears = {
  monsters: 'Creatures from the wild', ruins: 'The dark beneath the ruins', poverty: 'An empty purse', sickness: 'Falling ill',
  loneliness: 'Being alone', loss: 'Losing family', war: 'Soldiers at the gate', storms: 'Thunderstorms', forgotten: 'Being forgotten',
}
export const desires = {
  love: 'To be loved', family: 'A family of their own', wealth: 'A comfortable fortune', renown: 'A name the town remembers',
  mastery: 'Mastery of their trade', knowledge: 'Answers to old questions', peace: 'A quiet life', adventure: 'Adventure beyond the valley', belonging: 'A place to belong',
}
// Opposed beliefs share a group and differ in sign.
export const beliefs = {
  dawn: ['The Dawn watches over the valley', 'faith', 1], doubt: ['Prayers never mended a roof', 'faith', -1],
  guard: ['Magic must be guarded', 'magic', -1], share: ['Magic belongs to everyone', 'magic', 1],
  wild: ['Every creature has its place', 'wild', 1], hunt: ['Beasts must be driven out', 'wild', -1],
  coin: ['Coin settles every argument', 'coin', 1], gift: ['A gift binds better than a debt', 'coin', -1],
  reeve: ['The reeve knows best', 'order', 1], free: ['No one should rule a free town', 'order', -1],
  old: ['The old ways are best', 'change', -1], new: ['Tomorrow is better than yesterday', 'change', 1],
}
const beliefKeys = Object.keys(beliefs)
const jobFear = {Guard: 'war', Ranger: 'monsters', Scholar: 'ruins', Merchant: 'poverty', Healer: 'sickness', Fisher: 'storms', Bard: 'forgotten'}
const jobDesire = {Smith: 'mastery', Mason: 'mastery', Carpenter: 'mastery', Scholar: 'knowledge', Mage: 'knowledge', Merchant: 'wealth', Bard: 'renown', Ranger: 'adventure', Priest: 'peace', Child: 'adventure'}
const jobBelief = {Priest: 'dawn', Healer: 'dawn', Mage: 'share', Scholar: 'guard', Ranger: 'wild', Guard: 'hunt', Merchant: 'coin', Farmer: 'old', Mason: 'reeve'}
export const skillNames = {
  Farmer: 'Husbandry', Herbalist: 'Herb lore', Miller: 'Milling', Baker: 'Baking', Innkeeper: 'Hospitality', Bard: 'Music', Woodcutter: 'Forestry', Carpenter: 'Joinery',
  Merchant: 'Haggling', Weaver: 'Weaving', Smith: 'Smithing', Guard: 'Swordwork', Scholar: 'Old runes', Mage: 'Spellcraft', Healer: 'Healing', Priest: 'Ritual',
  Fisher: 'Fishing', Ranger: 'Tracking', Mason: 'Masonry', Beekeeper: 'Beekeeping', Brewer: 'Brewing', Child: 'Play',
}
const hobbies = ['Music', 'Storytelling', 'Herb lore', 'Woodcarving', 'Swordwork', 'Old runes', 'Cooking', 'Gardening', 'Sailing', 'Healing', 'Stargazing']
const diseases = [['the grey cough', 'A dry cough that settles in the chest for days'], ['marsh fever', 'Chills and fever that come up from the wet ground'],
  ['the sleeping sickness', 'A heavy drowsiness that keeps people abed past noon'], ['ember pox', 'Hot red spots that itch and burn'], ['the weeping chill', 'Streaming eyes and a chill no fire can reach']]

const partnered = (p, q) => p.relations.some(r => r.id === q.id && (r.type === 'Spouse' || r.type === 'Sweetheart'))
const partnerOf = (t, p) => { const r = p.relations.find(r => r.type === 'Spouse' || r.type === 'Sweetheart'); return r && byId(t, r.id) }
export const kinOf = (p, q) => p.relations.some(r => r.id === q.id && ['Parent', 'Child', 'Sibling'].includes(r.type))

function mindFor(t, p) {
  const k = p.id + ':' + p.name, bias = traitBias[p.trait] || {}
  const m = {id: p.id, name: p.name, born: day(t)}
  for (const [f] of facets) m[f] = whole(clamp(28 + unit(t, k + f) * 44 + (bias[f] || 0), 3, 97))
  m.fear = unit(t, k + 'fj') < .5 && jobFear[p.job] || pick(t, k + 'fear', Object.keys(fears))
  m.desire = unit(t, k + 'dj') < .5 && jobDesire[p.job] || pick(t, k + 'desire', Object.keys(desires))
  const b1 = unit(t, k + 'bj') < .55 && jobBelief[p.job] || pick(t, k + 'b1', beliefKeys)
  let b2 = pick(t, k + 'b2', beliefKeys)
  if (beliefs[b2][1] === beliefs[b1][1]) b2 = beliefKeys[(beliefKeys.indexOf(b2) + 2) % beliefKeys.length]
  m.beliefs = beliefs[b2][1] === beliefs[b1][1] ? [b1] : [b1, b2]
  const years = Math.max(0, (p.age || 0) - 16)
  m.skill = whole(clamp(p.job === 'Child' ? 8 + unit(t, k + 's') * 12 : 18 + Math.min(52, years * 1.6) + unit(t, k + 's') * 18, 1, 88))
  m.hobby = [pick(t, k + 'hobby', hobbies), whole(5 + unit(t, k + 'h') * 35)]
  m.health = whole(clamp(96 - Math.max(0, (p.age || 0) - 45) * .7 - unit(t, k + 'hp') * 10, 35, 100))
  m.mood = 0
  m.ill = null
  m.bonds = {}
  m.mem = []
  m.life = []
  m.intent = {k: 'routine', since: day(t)}
  return m
}

export function ensurePsyche(t) {
  const s = t.psyche ??= {version: 1, seen: t.serial, people: {}, illness: null, cases: 0, day: day(t), log: [], creatures: {}, rumours: 0}
  for (const p of t.people) if (!s.people[p.id] || s.people[p.id].name !== p.name) {
    s.people[p.id] = mindFor(t, p)
    if (p.job === 'Child' && t.time > 0) life(t, p, 'Born in ' + t.name + '.')
    // Existing ties start with feelings to match, varied per person.
    for (const r of p.relations) {
      const base = startingFeelings[r.type]
      if (!base) continue
      const jitter = unit(t, 'tie' + p.id + ':' + r.id) * 20 - 10
      s.people[p.id].bonds[r.id] = [round(base[0] + jitter), round(base[1] + jitter / 2), base[2], base[3] ? round(base[3] + jitter) : 0, 0, 3, day(t)]
    }
  }
  return s
}
const startingFeelings = {Spouse: [70, 65, 40, 0], Sweetheart: [62, 45, 30, 0], Friend: [38, 35, 20, 0], Rival: [-25, -20, 15, 52],
  Parent: [66, 60, 45, 0], Child: [72, 55, 20, 0], Sibling: [48, 45, 20, 8]}
export const mindOf = (t, p) => t.psyche?.people[p?.id]

// Bond fields: affection, trust, respect, resentment, jealousy, times met, first met.
const F = {affection: 0, trust: 1, respect: 2, resentment: 3, jealousy: 4, met: 5, since: 6}
export function bond(t, a, b) {
  const m = mindOf(t, a)
  if (!m || !b || a.id === b.id) return null
  return m.bonds[b.id] ??= [0, 0, 0, 0, 0, 0, day(t)]
}
export const feeling = (t, a, b, field) => mindOf(t, a)?.bonds[b.id]?.[F[field]] || 0
function nudge(t, a, b, change) {
  const v = bond(t, a, b)
  if (!v) return
  for (const [k, d] of Object.entries(change)) v[F[k]] = k === 'met' ? v[F[k]] + d : whole(clamp(v[F[k]] + d, k === 'affection' || k === 'trust' || k === 'respect' ? -100 : 0, 100))
}
export function remember(t, p, text, {with: w = [], v = 0, i = 1, k = 'life', eventId} = {}) {
  const m = mindOf(t, p)
  if (!m) return
  if (m.mem[0]?.text === text) return
  if (text.length > 120) text = text.slice(0, text.lastIndexOf(' ', 116)) + '…'
  m.mem.unshift({time: whole(t.time * 100) / 100, k, text, with: w, v, i, ...(eventId ? {eventId} : {})})
  if (m.mem.length > 8) {
    // Forget the faintest memory, never the strongest.
    let weakest = m.mem.length - 1
    for (let j = m.mem.length - 1; j > 2; j--) if (m.mem[j].i < m.mem[weakest].i) weakest = j
    m.mem.splice(weakest, 1)
  }
  m.mood = clamp(m.mood + v * i * 4, -60, 60)
}
function life(t, p, text) {
  const m = mindOf(t, p)
  if (!m) return
  m.life.push({time: t.time, text})
  if (m.life.length > 10) m.life.splice(1, 1)
}
const shared = (ma, mb) => {
  let n = 0
  for (const x of ma.beliefs) for (const y of mb.beliefs) {
    if (x === y) n++
    else if (beliefs[x][1] === beliefs[y][1]) n--
  }
  return n
}
export const opposedBelief = (ma, mb) => {
  for (const x of ma.beliefs) for (const y of mb.beliefs) if (x !== y && beliefs[x][1] === beliefs[y][1]) return [x, y]
  return null
}

// The chronicle is the record of what actually happened. Each new entry
// becomes a memory for the people in it and shapes how they feel.
const tone = [
  [/wedding|vows|love that lasts|romance|kiss|sweetheart|wedding dance/i, {affection: 14, trust: 8}, 2, 3, 'love'],
  [/new arrival|welcomed little|a blanket at the door/i, {affection: 10, trust: 6}, 2, 3, 'family'],
  [/feud|quarrel|tempers|falling out|broken promise/i, {resentment: 18, affection: -10, trust: -8}, -2, 2, 'quarrel'],
  [/make peace|missing verse|truce|forgive/i, {resentment: -22, affection: 10, trust: 6}, 1, 2, 'peace'],
  [/friend|kindred|together|afternoon|across the counter|supper|soup/i, {affection: 7, trust: 5, met: 1}, 1, 1, 'friendship'],
  [/lesson|apprentice|keys|mentor|first spell/i, {respect: 9, trust: 4}, 1, 1, 'learning'],
  [/promise kept|pear|roof|letters/i, {trust: 8, respect: 6}, 1, 1, 'promise'],
]
function ingest(t, s) {
  const fresh = []
  for (const e of t.events) { if (e.id <= s.seen) break; fresh.push(e) }
  s.seen = Math.max(s.seen, t.serial)
  for (const e of fresh.reverse()) {
    const a = byId(t, e.personId), b = byId(t, e.otherId)
    const rule = tone.find(([re]) => re.test(e.title))
    if (a && b && rule) {
      const [, change, v, i, k] = rule
      nudge(t, a, b, change); nudge(t, b, a, change)
      for (const [x, y] of [[a, b], [b, a]]) {
        remember(t, x, e.text, {with: [y.id], v, i, k, eventId: e.id})
        // A partner who sees affection given elsewhere may grow jealous.
        if (k === 'love' || k === 'friendship') {
          const partner = partnerOf(t, y)
          if (partner && partner !== x && !partnered(x, y) && !kinOf(partner, x)) nudge(t, partner, x, {jealousy: (mindOf(t, partner).n / 100) * 9})
        }
      }
      if (k === 'love' && /wedding|vows/i.test(e.title)) { life(t, a, 'Married ' + b.name + '.'); life(t, b, 'Married ' + a.name + '.') }
      if (k === 'family') { life(t, a, 'Welcomed a child.'); life(t, b, 'Welcomed a child.') }
    } else if (a) {
      const k = e.type === 'magic' ? 'wonder' : e.type === 'trade' ? 'work' : e.type
      remember(t, a, e.text, {v: /broken|lost|fail|wound|fled|ruin/i.test(e.title) ? -1 : 1, i: 1, k, eventId: e.id})
      if (rule?.[4] === 'learning') life(t, a, e.title + '.')
    }
    if (e.retiredName) farewell(t, e)
    if (e.type === 'monster' || e.type === 'war') {
      // Public alarms reach everyone, but they frighten some far more.
      const dread = e.type === 'monster' ? 'monsters' : 'war'
      for (const p of t.people) {
        const m = mindOf(t, p)
        if (!m) continue
        const afraid = m.fear === dread
        if (afraid || unit(t, 'alarm' + e.id + ':' + p.id) < .12) remember(t, p, e.text, {v: -1, i: afraid ? 3 : 1, k: 'dread', eventId: e.id})
        m.mood = clamp(m.mood - (afraid ? 12 : 3) * (.5 + m.n / 100), -60, 60)
      }
      if (e.creature) {
        const c = s.creatures[e.creature] ??= {first: t.time, seen: 0, species: e.speciesName || e.species}
        if (t.time - (c.last ?? -9) > 4) c.seen++
        c.last = t.time
      }
    }
  }
  return fresh
}
function farewell(t, e) {
  const gone = t.retired?.find(r => r.name === e.retiredName)
  if (!gone) return
  for (const p of t.people) {
    const m = mindOf(t, p), v = m?.bonds[gone.id]
    if (!v || v[0] < 25) continue
    remember(t, p, gone.name + ' left for ' + gone.destination + '. The house feels quieter now.', {v: -1, i: v[0] > 60 ? 3 : 2, k: 'grief', with: [gone.id]})
    m.grief = {name: gone.name, id: gone.id, since: t.time, depth: v[0]}
    delete m.bonds[gone.id]
  }
}

// Where someone is during a two-hour step, following the town's routines.
function placeOf(p, hour) {
  if (hour < 7 || hour >= 22) return 'home:' + p.homeId
  if (hour >= 18) return /inn/.test(p.activity) ? 'inn' : /river/.test(p.activity) ? 'river' : /neighbour/.test(p.activity) ? 'lane' : 'home:' + p.homeId
  return p.buildingId
}
const topics = {
  warm: ['shared a joke about the reeve', 'swapped recipes', 'talked about the harvest until the lamps were lit', 'traded stories of the ruins',
    'sang the old river song together', 'mended a fence side by side', 'shared a pot of nettle tea', 'laughed about the runaway goose'],
  cold: ['argued about ', 'traded sharp words over ', 'fell out over '],
}
const beliefTopic = {faith: 'the chapel', magic: 'the tower’s spells', wild: 'the creatures by the ford', coin: 'a debt', order: 'the reeve', change: 'the new districts'}

function encounters(t, hour) {
  const s = t.psyche, groups = {}
  for (const p of t.people) {
    if (p.chamberId || p.flightId) continue
    const at = placeOf(p, hour)
    if (at.startsWith('home:') && hour < 7) continue
    ;(groups[at] ??= []).push(p)
  }
  const key = day(t) + ':' + hour
  for (const [at, here] of Object.entries(groups)) {
    if (here.length < 2) continue
    const talks = Math.min(here.length - 1, 1 + (hash(t, key + at) % 3))
    for (let n = 0; n < talks; n++) {
      const a = here[hash(t, key + at + 'a' + n) % here.length]
      const ma = mindOf(t, a)
      if (!ma || unit(t, key + a.id + 'mood') * 100 > 40 + ma.e * .7) continue
      // People seek out those they like, and sometimes the ones they resent.
      let b = null, best = -1e9
      for (const q of here) {
        if (q === a) continue
        const v = ma.bonds[q.id]
        const pull = (v ? v[0] * .5 + v[3] * .25 : 8) + unit(t, key + a.id + '>' + q.id) * 40 + (ma.intent.target === q.id ? 40 : 0)
        if (pull > best) { best = pull; b = q }
      }
      const mb = mindOf(t, b)
      if (!mb) continue
      const va = bond(t, a, b), vb = bond(t, b, a)
      const warmth = (ma.a + mb.a) / 2 + shared(ma, mb) * 12 + (va[0] + vb[0]) * .2 - (va[3] + vb[3]) * .35 + (ma.mood + mb.mood) * .2 - (ma.n + mb.n) * .12
      const roll = unit(t, key + a.id + '*' + b.id) * 100
      const firstMeeting = !va[5]
      if (roll < warmth) {
        // Fondness grows quickly at first, then slowly.
        const lift = (2 + mb.e / 50) * (1 - Math.max(0, va[0]) / 110)
        nudge(t, a, b, {affection: lift, trust: 1.2, met: 1, resentment: -1.5}); nudge(t, b, a, {affection: lift, trust: 1.2, met: 1, resentment: -1.5})
        const partner = partnerOf(t, b)
        if (partner && partner !== a && va[0] > 45 && !kinOf(a, b)) nudge(t, partner, a, {jealousy: mindOf(t, partner).n / 40})
        if (firstMeeting || va[0] > 49 && va[0] < 52.5 || unit(t, key + 'note' + a.id) < .06) {
          const what = pick(t, key + 'topic' + a.id, topics.warm)
          const where = at.startsWith('home:') ? 'at home' : at === 'lane' ? 'on the lane' : at === 'river' ? 'by the river' : 'at the ' + ({inn: 'Gilded Hare', market: 'market', chapel: 'chapel', mill: 'mill', farm: 'farm', smithy: 'forge', castle: 'castle', ruins: 'ruins', wizard: 'tower', cottages: 'cottages'}[at] || at)
          const text = (firstMeeting ? 'Got to know ' : 'With ') + b.name + ' ' + where + ': ' + what + '.'
          remember(t, a, text, {with: [b.id], v: 1, i: 1, k: 'talk'})
          remember(t, b, text.replace(b.name, a.name), {with: [a.id], v: 1, i: 1, k: 'talk'})
        }
      } else if (roll > warmth + 38) {
        const clash = opposedBelief(ma, mb)
        const subject = clash ? beliefTopic[beliefs[clash[0]][1]] : pick(t, key + 'sub' + a.id, ['a borrowed ladder', 'the price of flour', 'a game of nine stones', 'whose turn it was at the well'])
        const sting = 4 + ma.n / 20
        nudge(t, a, b, {resentment: sting, affection: -2, trust: -1, met: 1}); nudge(t, b, a, {resentment: sting * (mb.a > 60 ? .5 : 1), affection: -2, met: 1})
        const text = pick(t, key + 'cold' + a.id, topics.cold) + subject + ' with ' + b.name + '.'
        const cap = text[0].toUpperCase() + text.slice(1)
        remember(t, a, cap, {with: [b.id], v: -1, i: 2, k: 'quarrel'})
        remember(t, b, cap.replace(b.name, a.name), {with: [a.id], v: -1, i: 2, k: 'quarrel'})
      } else nudge(t, a, b, {met: 1}), nudge(t, b, a, {met: 1})
    }
  }
}

// Health, illness and contagion. Disease is a local story, not a death toll:
// the town sim alone decides who arrives and leaves.
function health(t) {
  const s = t.psyche, d = day(t), winter = d % 48 >= 36, hungry = t.food < t.population
  const healers = t.people.filter(p => p.job === 'Healer' || p.job === 'Herbalist')
  const care = healers.reduce((n, p) => n + (mindOf(t, p)?.skill || 30), 0) / 100
  for (const p of t.people) {
    const m = mindOf(t, p)
    if (!m) continue
    const meals = t.lives?.people[p.id]?.food ?? 70
    const drift = (meals < 30 ? -3 : 1.2) - Math.max(0, p.age - 60) * .05 + (m.ill ? -m.ill.severity : 0) + (m.intent.k === 'rest' ? 2 : 0)
    m.health = whole(clamp(m.health + drift, 5, 100 - Math.max(0, p.age - 50) * .6))
    m.mood = round(m.mood * .82 + (meals < 30 ? -3 : 0))
    if (m.grief && t.time - m.grief.since > 6 + m.grief.depth / 12) delete m.grief
    if (m.ill) {
      m.ill.days++
      if (unit(t, 'mend' + d + p.id) < .12 + care * .07 + m.health / 400 + m.ill.days * .03) {
        remember(t, p, 'Recovered from ' + m.ill.name + '.', {v: 1, i: 1, k: 'health'})
        m.ill = null
      }
    }
  }
  const sick = t.people.filter(p => mindOf(t, p)?.ill)
  if (!s.illness && !sick.length) {
    const risk = (winter ? .05 : .012) + (hungry ? .05 : 0) + (t.ecology?.pollution > 40 ? .04 : 0) + (t.monster ? .01 : 0)
    if (unit(t, 'outbreak' + d) < risk) {
      const [name, sign] = diseases[hash(t, 'disease' + d) % diseases.length]
      const host = t.people[hash(t, 'patient' + d) % t.people.length]
      s.illness = {name, sign, since: t.time, first: host.id, firstName: host.name, cases: 0, cause: hungry ? 'hunger' : t.ecology?.pollution > 40 ? 'water' : winter ? 'winter' : 'unknown'}
      infect(t, host)
    }
  } else if (s.illness) {
    // Spreads through homes and workplaces, slower where healers are strong.
    for (const p of sick) for (const q of t.people) {
      if (mindOf(t, q)?.ill || q === p) continue
      const close = q.homeId === p.homeId ? .22 : q.buildingId === p.buildingId ? .1 : 0
      if (close && unit(t, 'spread' + d + p.id + ':' + q.id) < close * (1.4 - mindOf(t, q).health / 100) / (1 + care * .35)) infect(t, q)
    }
    if (!t.people.some(p => mindOf(t, p)?.ill)) {
      s.log.unshift({...s.illness, ended: t.time})
      if (s.log.length > 6) s.log.pop()
      s.illness = null
    }
  }
}
function infect(t, p) {
  const s = t.psyche, m = mindOf(t, p)
  m.ill = {name: s.illness.name, days: 0, severity: round(1 + unit(t, 'sev' + p.id + s.illness.since) * 3)}
  s.illness.cases++
  s.cases++
  remember(t, p, 'Fell ill with ' + s.illness.name + '.', {v: -1, i: m.fear === 'sickness' ? 3 : 2, k: 'health'})
}

// Skills grow with practice, faster for the diligent and those who want mastery.
function practice(t) {
  for (const p of t.people) {
    const m = mindOf(t, p)
    if (!m || m.ill) continue
    const before = m.skill
    const room = (100 - m.skill) / 100
    m.skill = round(clamp(m.skill + room * (.05 + m.c / 900 + (m.intent.k === 'master' ? .12 : 0) + (p.age < 30 ? .04 : 0))))
    if (before < 90 && m.skill >= 90) { life(t, p, 'Became a master of ' + (skillNames[p.job] || 'their craft').toLowerCase() + '.'); m.mastered = t.time }
    if (unit(t, 'hobby' + day(t) + p.id) < .3) m.hobby[1] = whole(clamp(m.hobby[1] + 1))
  }
}

// Each resident weighs their needs, fears, desires and feelings, then commits
// to an intention. Intentions change how the next days unfold.
export const intents = {
  routine: m => 'Going about the day',
  rest: (m, o, p) => m.ill ? 'Abed with ' + m.ill.name : 'Resting to get strength back',
  scrape: () => 'Counting every coin for tomorrow’s bread',
  mourn: m => 'Missing ' + m.grief.name,
  court: (m, o) => 'Finding reasons to pass ' + first(o) + '’s door',
  avoid: (m, o) => 'Keeping out of ' + first(o) + '’s way',
  scheme: (m, o) => 'Quietly turning neighbours against ' + first(o),
  mend: (m, o) => 'Looking for a way to make peace with ' + first(o),
  comfort: (m, o) => 'Bringing broth to ' + first(o),
  confide: (m, o) => 'Confiding in ' + first(o),
  company: () => 'Looking for company at the Gilded Hare',
  master: (m, o, p) => 'Practising ' + (skillNames[p.job] || 'a trade').toLowerCase() + ' late into the evening',
  wander: () => 'Listening to adventurers’ tales at the inn',
  pray: () => 'Praying at the Chapel of Dawn',
  guard: (m, o) => 'Watching ' + first(o) + ' with narrowed eyes',
}
export const describeIntent = (t, p) => {
  const m = mindOf(t, p)
  if (!m) return ''
  const o = byId(t, m.intent.target)
  return (m.intent.target && !o) ? intents.routine(m) : intents[m.intent.k](m, o, p)
}
function decide(t) {
  const d = day(t)
  for (const p of t.people) {
    const m = mindOf(t, p), x = t.lives?.people[p.id]
    if (!m) continue
    const options = [['routine', null, 20]]
    const add = (k, target, score) => options.push([k, target?.id ?? null, score + unit(t, d + k + p.id) * 8])
    if (m.ill || m.health < 40) add('rest', null, 90 - m.health * .5)
    if (x && (x.food < 30 || x.security < 22)) add('scrape', null, 70 - x.security * .4 + (m.fear === 'poverty' ? 15 : 0))
    if (m.grief) add('mourn', null, 30 + m.grief.depth * .4)
    const fearful = m.mem.slice(0, 4).some(r => r.k === 'dread' && t.time - r.time < 3)
    if (fearful && m.beliefs.includes('dawn')) add('pray', null, 40 + m.n * .3)
    if (x && x.company < 30) add('company', null, 30 + m.e * .3 + (m.fear === 'loneliness' ? 20 : 0))
    if (m.desire === 'mastery' && m.skill < 90) add('master', null, 22 + m.c * .2)
    if (m.desire === 'adventure' && p.age < 40) add('wander', null, 18 + m.o * .15)
    for (const [id, v] of Object.entries(m.bonds)) {
      const o = byId(t, Number(id))
      if (!o) continue
      const [aff, trust, , res, jeal] = v
      const free = !partnerOf(t, p) && !partnerOf(t, o) && p.age >= 18 && o.age >= 18 && !kinOf(p, o)
      if (free && aff > 55 && ['love', 'family', 'belonging'].includes(m.desire)) add('court', o, aff * .7)
      if (res > 45 && m.a >= 55) add('mend', o, res * .5 + m.a * .2)
      if (res > 45 && m.a < 55 && m.a >= 35) add('avoid', o, res * .6)
      if (res > 55 && m.a < 35) add('scheme', o, res * .7 - m.c * .1)
      if (jeal > 35) add('guard', o, jeal * .9)
      const om = mindOf(t, o)
      if (aff > 40 && om && (om.ill || om.grief) && m.a > 50) add('comfort', o, 30 + aff * .4)
      if (trust > 50 && m.mood < -10) add('confide', o, 25 + trust * .3 - m.mood * .3)
    }
    options.sort((a, b) => b[2] - a[2])
    const [k, target] = options[0]
    // Commitment: people rarely drop an intention after a single day.
    if (m.intent.k !== k || m.intent.target !== target) {
      if (m.intent.k !== 'routine' && d - m.intent.since < 2 && options.some(o => o[0] === m.intent.k && o[1] === m.intent.target)) continue
      m.intent = {k, target, since: d}
    }
    act(t, p, m, byId(t, target))
  }
}
// Consequences of each intention, applied once a day.
function act(t, p, m, o) {
  const k = m.intent.k, d = day(t), s = t.psyche
  if (k === 'court' && o) {
    nudge(t, o, p, {affection: 2 + m.e / 40})
    const partner = partnerOf(t, o)
    if (partner) nudge(t, partner, p, {jealousy: 3})
  } else if (k === 'mend' && o) {
    nudge(t, p, o, {resentment: -4})
    if (unit(t, 'mend' + d + p.id) < .35) {
      nudge(t, o, p, {resentment: -10, trust: 4})
      remember(t, p, 'Offered ' + o.name + ' an olive branch.', {with: [o.id], v: 1, i: 2, k: 'peace'})
      remember(t, o, p.name + ' came to make amends.', {with: [p.id], v: 1, i: 2, k: 'peace'})
    }
  } else if (k === 'avoid' && o) nudge(t, p, o, {resentment: -1.5})
  else if (k === 'scheme' && o) {
    // A rumour reaches someone the schemer trusts, and colours their view of the target.
    const ears = Object.entries(m.bonds).filter(([id, v]) => v[1] > 20 && Number(id) !== o.id && byId(t, Number(id)))
    if (ears.length && unit(t, 'rumour' + d + p.id) < .55) {
      const listener = byId(t, Number(ears[hash(t, 'ear' + d + p.id) % ears.length][0]))
      nudge(t, listener, o, {trust: -6, affection: -3})
      m.rumours = (m.rumours || 0) + 1
      m.rumourAbout = o.id
      s.rumours++
      remember(t, listener, 'Heard from ' + first(p) + ' that ' + o.name + ' can’t be trusted.', {with: [o.id, p.id], v: -1, i: 1, k: 'rumour'})
      const om = mindOf(t, o)
      if (om && unit(t, 'found' + d + o.id) < .15) {
        nudge(t, o, p, {resentment: 12, trust: -15})
        remember(t, o, 'Learned that ' + p.name + ' has been spreading stories.', {with: [p.id], v: -1, i: 3, k: 'quarrel'})
        m.exposed = t.time
      }
    }
  } else if (k === 'comfort' && o) {
    nudge(t, o, p, {affection: 3, trust: 3})
    const om = mindOf(t, o)
    if (om?.ill) om.health = clamp(om.health + 2)
    if (om?.grief) om.mood = clamp(om.mood + 6, -60, 60)
    if (unit(t, 'broth' + d + p.id) < .3) remember(t, o, p.name + ' looked in with a warm bowl.', {with: [p.id], v: 1, i: 1, k: 'care'})
  } else if (k === 'confide' && o) {
    nudge(t, p, o, {trust: 3, affection: 2}); nudge(t, o, p, {trust: 2, affection: 2})
    m.mood = clamp(m.mood + 8, -60, 60)
  } else if (k === 'pray') m.mood = clamp(m.mood + 5, -60, 60)
  else if (k === 'guard' && o) nudge(t, p, o, {resentment: 1.5})
}

// Partners notice where each other's fondness goes, especially anxious ones.
function jealousy(t) {
  for (const x of t.people) {
    const y = partnerOf(t, x), mx = mindOf(t, x), my = mindOf(t, y)
    if (!y || !mx || !my) continue
    for (const [id, v] of Object.entries(my.bonds)) {
      const c = byId(t, Number(id))
      if (!c || c === x || v[0] < 55 || kinOf(y, c) || kinOf(x, c)) continue
      const seen = x.buildingId === c.buildingId || x.homeId === c.homeId || unit(t, 'notice' + day(t) + x.id + ':' + c.id) < .35
      if (seen) nudge(t, x, c, {jealousy: (v[0] - 50) / 8 * (.4 + mx.n / 100)})
    }
  }
}
export function psycheStep(t, hour) {
  const s = ensurePsyche(t)
  ingest(t, s)
  if (hour === 10 || hour === 14 || hour === 20) encounters(t, hour)
  if (hour === 6 && s.day !== day(t)) {
    s.day = day(t)
    for (const [id, m] of Object.entries(s.people)) if (!t.people.some(p => p.id === Number(id))) delete s.people[id]
    for (const m of Object.values(s.people)) {
      // Feelings fade without contact, and minds hold only so many people.
      for (const [id, v] of Object.entries(m.bonds)) {
        const close = (startingFeelings[t.people.find(p => p.id === Number(id))?.relations.find(r => r.id === m.id)?.type] || [0])[0]
        if (v[0] > close) v[0] = whole(v[0] - (v[0] - close) * .03)
        v[3] = whole(v[3] * .97); v[4] = whole(v[4] * .95)
      }
      const ids = Object.keys(m.bonds)
      if (ids.length > 16) {
        const weight = v => Math.abs(v[0]) + v[3] + v[4] * 2 + Math.min(30, v[5])
        ids.sort((a, b) => weight(m.bonds[b]) - weight(m.bonds[a]))
        for (const id of ids.slice(16)) delete m.bonds[id]
      }
    }
    health(t)
    practice(t)
    jealousy(t)
    decide(t)
  }
}
