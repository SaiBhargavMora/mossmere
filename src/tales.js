// The storyteller watches the whole simulation and notices what a resident
// would gossip about: dramatic, unusual or meaningful developments. Each tale
// is a living record that opens, unfolds and resolves as conditions change.
// Detectors only read the world. All wording uses stable hash draws.
import {ensurePsyche, mindOf, feeling, hash, day, first, kinOf, opposedBelief, beliefs, desires, fears, describeIntent, skillNames} from './psyche.js'
import {calendar} from './sim.js'

const byId = (t, id) => t.people.find(p => p.id === id)
const pick = (t, key, list) => list[hash(t, 'tale|' + key) % list.length]
const home = (t, id) => t.buildings.find(b => b.id === id)?.name || 'their home'
const when = (t, time) => { const c = calendar(t, time); return 'day ' + c.day + ' of ' + c.season + ', year ' + c.year }
const partners = p => p.relations.filter(r => r.type === 'Spouse' || r.type === 'Sweetheart').map(r => r.id)
const pair = (a, b) => a.id < b.id ? a.id + '-' + b.id : b.id + '-' + a.id
const memoryAbout = (t, p, id, kinds) => mindOf(t, p)?.mem.slice().reverse().find(m => m.with?.includes(id) && (!kinds || kinds.includes(m.k)))
const origin = (t, p, id, kinds) => {
  const m = memoryAbout(t, p, id, kinds)
  return m ? 'It began on ' + when(t, m.time) + ': ' + m.text[0].toLowerCase() + m.text.slice(1) : ''
}
export const kinds = {
  heart: ['Heart', 'Love'], feud: ['Swords', 'Conflict'], plague: ['FlaskConical', 'Hardship'], grief: ['Feather', 'Loss'], master: ['Hammer', 'Achievement'],
  hunger: ['Wheat', 'Hardship'], scheme: ['Eye', 'Intrigue'], beast: ['PawPrint', 'Wilds'], land: ['Trees', 'Land'], lonely: ['Moon', 'Lives'],
  unlikely: ['Handshake', 'Friendship'], lineage: ['UsersRound', 'Family'], hero: ['Swords', 'Heroes'], granary: ['Wheat', 'Town'], rift: ['Sparkles', 'Magic'],
}

// Each detector returns current candidates: {key, kind, title, text, people,
// place, context, consequences, weight, resolution}. A tale stays open while
// its key keeps appearing and resolves once it stops.
const detectors = [
  function triangles(t) {
    const out = []
    for (const a of t.people) for (const bid of partners(a)) {
      const b = byId(t, bid)
      if (!b || a.id > b.id) continue
      for (const c of t.people) {
        if (c === a || c === b || kinOf(c, b) || kinOf(c, a)) continue
        for (const [x, y] of [[a, b], [b, a]]) {
          // y is drawn to c, while x watches.
          const pull = feeling(t, y, c, 'affection'), want = feeling(t, c, y, 'affection')
          if (pull < 60 || want < 60 || pull < feeling(t, y, x, 'affection') - 15) continue
          const jealous = feeling(t, x, c, 'jealousy')
          out.push({
            key: 'heart:' + [x.id, y.id, c.id].join('-'), kind: 'heart', people: [y.id, c.id, x.id], place: y.homeId,
            title: pick(t, 'tri' + c.id, ['A heart divided', 'Three at the well', 'A second spring', 'An unspoken question']),
            text: first(y) + (y.relations.find(r => r.id === x.id)?.type === 'Spouse' ? ' is married to ' : ' is courting ') + x.name + ', yet has grown close to ' + c.name + '. ' + first(c) + ' finds reasons to linger nearby. ' +
              (jealous > 25 ? first(x) + ' has noticed, and it shows.' : first(x) + ' has not yet noticed anything.'),
            context: origin(t, y, c.id) || first(y) + ' and ' + first(c) + ' have met ' + Math.round(mindOf(t, y)?.bonds[c.id]?.[5] || 0) + ' times.',
            consequences: [first(x) + '’s jealousy: ' + Math.round(jealous) + '/100', first(y) + '’s fondness for ' + first(c) + ': ' + Math.round(pull) + '/100'],
            weight: 60 + jealous * .4,
            resolution: partners(y).includes(c.id) ? first(y) + ' and ' + first(c) + ' are together now.' : first(y) + ' chose ' + first(x) + '. The lingering stopped.',
          })
        }
      }
    }
    return out
  },
  function feuds(t) {
    const out = []
    for (const a of t.people) for (const b of t.people) {
      if (a.id >= b.id) continue
      const ra = feeling(t, a, b, 'resentment'), rb = feeling(t, b, a, 'resentment')
      if (Math.min(ra, rb) < 45) continue
      const clash = opposedBelief(mindOf(t, a), mindOf(t, b))
      const sides = t.people.filter(p => p !== a && p !== b && Math.abs(feeling(t, p, a, 'trust') - feeling(t, p, b, 'trust')) > 25).length
      out.push({
        key: 'feud:' + pair(a, b), kind: 'feud', people: [a.id, b.id], place: a.buildingId === b.buildingId ? a.buildingId : 'market',
        title: 'Bad blood between ' + first(a) + ' and ' + first(b),
        text: a.name + ' and ' + b.name + ' can no longer share a room without trading sharp words.' +
          (clash ? ' At its heart: ' + first(a) + ' believes “' + beliefs[clash[0]][0].toLowerCase() + '”, and ' + first(b) + ' will not hear it.' : '') +
          (a.buildingId === b.buildingId ? ' They work under the same roof, which makes it worse.' : ''),
        context: origin(t, a, b.id, ['quarrel', 'rumour']) || origin(t, b, a.id, ['quarrel', 'rumour']),
        consequences: [sides ? sides + ' neighbour' + (sides > 1 ? 's have' : ' has') + ' taken sides' : 'The town is staying out of it', 'Resentment: ' + Math.round(ra) + ' and ' + Math.round(rb)],
        weight: 45 + (ra + rb) / 4 + sides * 3,
        resolution: first(a) + ' and ' + first(b) + ' have let the quarrel go.',
      })
    }
    return out
  },
  function plague(t) {
    const s = t.psyche, ill = s.illness
    if (!ill) return []
    const sick = t.people.filter(p => mindOf(t, p)?.ill)
    if (ill.cases < 2) return []
    const homes = [...new Set(sick.map(p => p.homeId))]
    const healers = t.people.filter(p => (p.job === 'Healer' || p.job === 'Herbalist') && !mindOf(t, p)?.ill)
    const why = {hunger: 'Empty bellies left people weak.', water: 'Some blame the fouled river.', winter: 'It came in with the cold.', unknown: 'No one knows where it came from.'}[ill.cause]
    return [{
      key: 'plague:' + ill.since, kind: 'plague', people: [ill.first, ...sick.map(p => p.id)].filter((v, i, a) => a.indexOf(v) === i).slice(0, 6), place: 'chapel',
      title: (ill.name[0].toUpperCase() + ill.name.slice(1)) + ' in ' + t.name,
      text: ill.sign + '. ' + sick.length + ' ' + (sick.length === 1 ? 'person is' : 'people are') + ' ill across ' + homes.length + ' household' + (homes.length > 1 ? 's' : '') + '. ' + why +
        (healers.length ? ' ' + healers.map(first).join(' and ') + (healers.length > 1 ? ' go' : ' goes') + ' from door to door.' : ' There is no healer well enough to help.'),
      context: 'The first case was ' + ill.firstName + ' on ' + when(t, ill.since) + '. ' + ill.cases + ' have fallen ill so far.' + (s.log.length ? ' The town remembers ' + s.log[0].name + ' too.' : ''),
      consequences: ['Workers abed: ' + sick.filter(p => p.job !== 'Child').length, 'Homes affected: ' + homes.map(h => home(t, h)).join(', ')],
      weight: 55 + sick.length * 6, resolution: 'The sickness has passed. ' + ill.cases + ' fell ill and all recovered.',
    }]
  },
  function mourning(t) {
    return t.people.filter(p => mindOf(t, p)?.grief?.depth > 55).map(p => {
      const g = mindOf(t, p).grief, gone = t.retired?.find(r => r.id === g.id)
      return {
        key: 'grief:' + p.id + ':' + g.id, kind: 'grief', people: [p.id], place: p.homeId, title: first(p) + ' misses ' + g.name.split(' ')[0],
        text: g.name + (gone ? ' left for ' + gone.destination : ' is gone') + ', and ' + p.name + ' feels it most. ' + describeIntent(t, p) + '.',
        context: origin(t, p, g.id) || 'They had been close for many seasons.', consequences: ['Mood: ' + Math.round(mindOf(t, p).mood)],
        weight: 30 + g.depth / 3, resolution: first(p) + ' has found a way to carry on.',
      }
    })
  },
  function masters(t) {
    return t.people.filter(p => mindOf(t, p)?.mastered > t.time - 3).map(p => ({
      key: 'master:' + p.id, kind: 'master', people: [p.id], place: p.buildingId, title: 'A master ' + p.job.toLowerCase(),
      text: p.name + ' has become a master of ' + (skillNames[p.job] || 'the trade').toLowerCase() + '. Neighbours come to watch the work.',
      context: mindOf(t, p).desire === 'mastery' ? 'It is what ' + first(p) + ' always wanted.' : 'Years of quiet practice paid off.',
      consequences: ['Skill: ' + Math.round(mindOf(t, p).skill) + '/100'], weight: 35, resolution: 'Word of ' + first(p) + '’s skill has spread beyond the valley.',
    }))
  },
  function hardship(t) {
    const out = [], byHome = {}
    for (const p of t.people) (byHome[p.homeId] ??= []).push(p)
    for (const [id, folk] of Object.entries(byHome)) {
      const x = folk.map(p => t.lives?.people[p.id]).filter(Boolean)
      if (!x.length) continue
      const food = x.reduce((n, v) => n + v.food, 0) / x.length, safe = x.reduce((n, v) => n + v.security, 0) / x.length
      if (food > 30 && safe > 20) continue
      out.push({
        key: 'hunger:' + id, kind: 'hunger', people: folk.slice(0, 5).map(p => p.id), place: id, title: 'Hard times at ' + home(t, id),
        text: 'The ' + folk.length + ' people of ' + home(t, id) + ' are ' + (food <= 30 ? 'going without meals' : 'down to their last coins') + '. ' + folk.filter(p => mindOf(t, p)?.intent.k === 'scrape').map(first).join(', ') + ' counting every coin.',
        context: t.food < t.population * 2 ? 'The granary is low across the whole town.' : 'Wages here have not kept pace with the price of bread (' + (t.ledger?.price || 1) + ' gold).',
        consequences: ['Meals: ' + Math.round(food) + '/100', 'Security: ' + Math.round(safe) + '/100'], weight: 40 + (60 - food) / 2,
        resolution: 'There is bread on the table again at ' + home(t, id) + '.',
      })
    }
    return out
  },
  function schemes(t) {
    return t.people.filter(p => mindOf(t, p)?.intent.k === 'scheme' && mindOf(t, p).rumours >= 2).map(p => {
      const m = mindOf(t, p), o = byId(t, m.intent.target)
      if (!o) return null
      const believers = t.people.filter(q => q.id !== p.id && memoryAbout(t, q, o.id, ['rumour']) && feeling(t, q, o, 'trust') < 0).length
      return {
        key: 'scheme:' + p.id + ':' + o.id, kind: 'scheme', people: [p.id, o.id], place: 'inn', title: 'Whispers about ' + first(o),
        text: 'Someone has been telling stories about ' + o.name + '. You know who: ' + p.name + ', who has never forgiven ' + first(o) + '. ' +
          (m.exposed ? first(o) + ' has found out.' : first(o) + ' does not know yet.'),
        context: origin(t, p, o.id, ['quarrel', 'rumour']), consequences: [believers + ' neighbour' + (believers === 1 ? '' : 's') + ' now distrust ' + first(o), 'Rumours spread: ' + m.rumours],
        weight: 50 + believers * 5 + (m.exposed ? 15 : 0), resolution: first(p) + ' has stopped whispering, but some stories stuck.',
      }
    }).filter(Boolean)
  },
  function beasts(t) {
    const m = t.monster
    if (!m) return []
    const c = t.psyche.creatures[m.name]
    const back = c && c.seen > 1
    const scared = t.people.filter(p => mindOf(t, p)?.fear === 'monsters').length
    const friends = t.people.filter(p => (p.lore?.bonds?.[m.kind]?.score || 0) > 30).map(first)
    return [{
      key: 'beast:' + m.name + ':' + (c?.seen || 1), kind: 'beast', people: [], place: 'ruins',
      title: back ? m.name + ' has returned' : m.name + ' in the valley',
      text: (back ? 'The town has seen ' + m.name + ' before, ' + c.seen + ' times now. ' : '') + m.description + (friends.length ? ' ' + friends.slice(0, 3).join(', ') + ' would rather see it left in peace.' : ''),
      context: c ? 'First seen on ' + when(t, c.first) + '.' : '', consequences: [scared + ' residents fear creatures above all', 'Forest health: ' + Math.round(t.ecology?.forest || 0)],
      weight: back ? 70 : 45, resolution: m.name + ' has gone, for now.',
    }]
  },
  function land(t) {
    const h = t.ecology?.history
    if (!h || h.length < 13) return []
    const now = h[h.length - 1], then = h[h.length - 13], out = []
    const df = now.forest - then.forest
    if (Math.abs(df) >= 6) out.push({
      key: 'land:' + (df > 0 ? 'grow' : 'shrink'), kind: 'land', people: [], place: 'cottages',
      title: df > 0 ? 'The woods are advancing' : 'The woods are retreating',
      text: df > 0 ? 'Young birch and hazel are creeping into the edges of the fields. The forest has grown by ' + Math.round(df) + ' points in a season.' : 'Stumps line the old woodland path. The forest has lost ' + Math.round(-df) + ' points in a season.',
      context: 'Felling, rain, creatures and blessings all shape the woods.', consequences: ['Forest health: ' + Math.round(now.forest)], weight: 30 + Math.abs(df),
      resolution: 'The woodland edge has settled.',
    })
    if (now.pollution > 35) out.push({
      key: 'land:foul', kind: 'land', people: [], place: 'mill', title: 'The river runs foul',
      text: 'Scum gathers at the weir and the fishers come home with empty nets. Pollution stands at ' + Math.round(now.pollution) + '.',
      context: 'It rose from ' + Math.round(then.pollution) + ' a season ago.', consequences: ['Fish: ' + Math.round(now.fish), 'Sickness risk is higher'], weight: 35 + now.pollution / 3,
      resolution: 'The river runs clear again.',
    })
    return out
  },
  function loneliness(t) {
    return t.people.filter(p => p.age >= 16 && (t.lives?.people[p.id]?.company ?? 100) < 22 && !Object.values(mindOf(t, p)?.bonds || {}).some(v => v[0] > 35)).slice(0, 3).map(p => ({
      key: 'lonely:' + p.id, kind: 'lonely', people: [p.id], place: p.homeId, title: 'Alone in a crowded town',
      text: p.name + ' has no one to talk to. ' + describeIntent(t, p) + '.', context: mindOf(t, p).fear === 'loneliness' ? 'It is ' + first(p) + '’s oldest fear.' : '',
      consequences: ['Company: ' + Math.round(t.lives.people[p.id].company) + '/100'], weight: 25 + (mindOf(t, p).fear === 'loneliness' ? 15 : 0), resolution: first(p) + ' has found a friend.',
    }))
  },
  function unlikely(t) {
    const out = []
    for (const a of t.people) for (const [id, v] of Object.entries(mindOf(t, a)?.bonds || {})) {
      const b = byId(t, Number(id))
      if (!b || a.id >= b.id || v[0] < 60 || feeling(t, b, a, 'affection') < 55) continue
      const clash = opposedBelief(mindOf(t, a), mindOf(t, b))
      if (!clash) continue
      out.push({
        key: 'unlikely:' + pair(a, b), kind: 'unlikely', people: [a.id, b.id], place: a.buildingId, title: 'An unlikely friendship',
        text: first(a) + ' believes “' + beliefs[clash[0]][0].toLowerCase() + '”. ' + first(b) + ' believes “' + beliefs[clash[1]][0].toLowerCase() + '”. They are inseparable anyway.',
        context: origin(t, a, b.id), consequences: ['Mutual fondness: ' + Math.round(v[0])], weight: 30, resolution: 'Still friends, still arguing.',
      })
    }
    return out.slice(0, 2)
  },
  function lineage(t) {
    for (const g of t.people) {
      const kids = g.relations.filter(r => r.type === 'Child').map(r => byId(t, r.id)).filter(Boolean)
      for (const k of kids) {
        const grand = k.relations.find(r => r.type === 'Child' && byId(t, r.id))
        if (grand) {
          const c = byId(t, grand.id), name = g.name.split(' ')[1] || g.name
          return [{
            key: 'lineage:' + g.id, kind: 'lineage', people: [g.id, k.id, c.id], place: g.homeId, title: 'Three generations of the ' + name + ' family',
            text: g.name + ' has lived to see a grandchild: little ' + first(c) + ', child of ' + k.name + '.', context: 'The family has been in ' + t.name + ' since ' + when(t, mindOf(t, g)?.born * 1 || 0) + '.',
            consequences: [], weight: 40, resolution: 'The family story goes on.',
          }]
        }
      }
    }
    return []
  },
  function heroes(t) {
    const out = []
    for (const h of t.depths?.heroes || []) {
      if (h.level >= 4 || h.finds >= 3) out.push({
        key: 'hero:' + h.id, kind: 'hero', people: [], place: 'inn', title: h.name + ' of ' + h.company,
        text: 'A ' + h.job.toLowerCase() + ' of level ' + h.level + ' with ' + h.finds + ' finds and ' + h.rescues + ' rescues. Children play at being ' + h.name.split(' ')[0] + ' in the square.',
        context: h.history[0]?.text || h.story, consequences: ['Missions: ' + h.missions], weight: 38 + h.level * 3, resolution: h.name + '’s story has passed into local legend.',
      })
      if (h.health < 40 && h.status !== 'Retired') out.push({
        key: 'wound:' + h.id, kind: 'hero', people: [], place: 'chapel', title: h.name + ' lies wounded',
        text: h.name + ' of ' + h.company + ' came back from the ruins badly hurt (health ' + h.health + ').', context: h.history[0]?.text || '',
        consequences: ['The company may not risk another descent soon'], weight: 45, resolution: h.name + ' is back on their feet.',
      })
    }
    return out
  },
  function granary(t) {
    if (t.food > t.population * 1.2) return []
    return [{
      key: 'granary', kind: 'granary', people: [], place: 'farm', title: 'The granary runs low',
      text: 'Only ' + Math.round(t.food) + ' food remains for ' + t.population + ' people. Bread costs ' + (t.ledger?.price || 1) + ' gold a loaf.',
      context: t.weather !== 'Clear' ? 'The weather has been ' + t.weather.toLowerCase() + '.' : '', consequences: ['Hunger will spread house to house', 'A harvest blessing would help'], weight: 55,
      resolution: 'The granary is filling again.',
    }]
  },
]

export function ensureTales(t) {
  ensurePsyche(t)
  return t.tales ??= {serial: 0, open: [], closed: [], seen: {}, day: -1}
}

// Run once a day after the inner lives update.
export function talesStep(t, hour) {
  const s = ensureTales(t)
  if (hour !== 6 || s.day === day(t)) return
  s.day = day(t)
  const found = new Map()
  for (const d of detectors) for (const c of d(t)) if (!found.has(c.key)) found.set(c.key, c)
  for (const tale of [...s.open]) {
    const c = found.get(tale.key)
    if (c) {
      found.delete(tale.key)
      const changed = c.text !== tale.text
      Object.assign(tale, {title: c.title, text: c.text, consequences: c.consequences, weight: c.weight, resolution: c.resolution, updated: t.time, missing: 0})
      if (changed) note(tale, t, c.text)
    } else if (++tale.missing >= 2) {
      tale.status = 'Resolved'
      tale.updated = t.time
      note(tale, t, tale.resolution)
      s.open.splice(s.open.indexOf(tale), 1)
      s.closed.unshift(tale)
      if (s.closed.length > 30) s.closed.pop()
    }
  }
  // Open the most interesting new tales, but never flood the town with them.
  const fresh = [...found.values()].filter(c => !s.seen[c.key] || t.time - s.seen[c.key] > 12).sort((a, b) => b.weight - a.weight)
  let opened = 0
  for (const c of fresh) {
    // Variety matters more than volume: a few new tales a day, three of a kind at most.
    if (opened >= 3) break
    if (s.open.filter(x => x.kind === c.kind).length >= 3) continue
    opened++
    if (s.open.length >= 14) {
      const weakest = s.open.reduce((w, x) => x.weight < w.weight ? x : w)
      if (weakest.weight >= c.weight) break
      s.open.splice(s.open.indexOf(weakest), 1)
    }
    s.seen[c.key] = t.time
    const tale = {id: ++s.serial, ...c, names: c.people.map(id => byId(t, id)?.name).filter(Boolean), status: 'Unfolding', opened: t.time, updated: t.time, missing: 0, log: []}
    note(tale, t, c.text)
    s.open.push(tale)
  }
  for (const [k, v] of Object.entries(s.seen)) if (t.time - v > 30) delete s.seen[k]
}
function note(tale, t, text) {
  tale.log.push({time: t.time, text})
  if (tale.log.length > 6) tale.log.splice(1, 1)
}
export const allTales = t => {
  const s = t.tales
  if (!s) return []
  return [...s.open.slice().sort((a, b) => b.weight - a.weight), ...s.closed]
}
export {desires, fears}
