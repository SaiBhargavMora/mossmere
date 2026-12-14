// "Living stories": the storyteller's open tales, and the inner life of each
// resident. Read-only views over t.psyche and t.tales.
import {allTales, kinds, ensureTales} from './tales.js'
import {mindOf, facets, fears, desires, beliefs, skillNames, describeIntent, first} from './psyche.js'
import './tales.css'

const tone = {heart: '#eda9a3', feud: '#ee9d84', plague: '#c9d58e', grief: '#a9b8d8', master: '#eed390', hunger: '#e3bf7d', scheme: '#bfb0eb',
  beast: '#d7a575', land: '#a6d897', lonely: '#a1ccdf', unlikely: '#8ed4c3', lineage: '#e8c7a0', hero: '#f0c27a', granary: '#e3bf7d'}
const iconOf = k => k === 'unlikely' ? 'UsersRound' : kinds[k]?.[0] || 'Sparkles'
const ago = (t, time) => { const d = Math.floor(t.time - time); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago' }

function card(t, s, h) {
  return '<button class="tale-card" style="--tale:' + tone[s.kind] + '" data-act="tale:' + s.id + '">' +
    '<span class="tale-seal">' + h.icon(iconOf(s.kind), 19) + '</span><span class="tale-body"><span class="tale-kicker">' + (kinds[s.kind]?.[1] || 'Story') +
    '<em>' + (s.status === 'Unfolding' ? 'Unfolding · ' + ago(t, s.opened) : 'Resolved · ' + ago(t, s.updated)) + '</em></span><strong>' + h.escape(s.title) + '</strong>' +
    '<small>' + h.escape(s.text.length > 118 ? s.text.slice(0, s.text.lastIndexOf(' ', 114)) + '…' : s.text) + '</small></span>' + h.icon('ChevronRight', 15) + '</button>'
}

export function talesPanel(t, id, h) {
  ensureTales(t)
  const list = allTales(t)
  if (id) {
    const s = list.find(x => x.id === Number(id))
    if (!s) return {title: 'A forgotten tale', sub: '', html: '<p>This story has passed out of memory.</p>' + h.item('tales', 'BookOpen', 'All living stories')}
    const people = s.people.map(pid => t.people.find(p => p.id === pid)).filter(Boolean)
    const missing = s.names.filter(n => !people.some(p => p.name === n))
    const place = h.building(s.place)
    let html = '<article class="tale-page" style="--tale:' + tone[s.kind] + '"><div class="tale-kicker">' + h.icon(iconOf(s.kind), 15) + (kinds[s.kind]?.[1] || 'Story') +
      '<em class="' + (s.status === 'Unfolding' ? 'open' : 'shut') + '">' + s.status + '</em></div><p>' + h.escape(s.text) + '</p>' +
      (s.context ? '<div class="tale-context">' + h.icon('Hourglass', 14) + '<span>' + h.escape(s.context) + '</span></div>' : '') + '</article>'
    if (s.consequences?.length) html += h.titleLine('Consequences') + '<ul class="tale-effects">' + s.consequences.map(c => '<li>' + h.escape(c) + '</li>').join('') + '</ul>'
    if (people.length || missing.length) html += h.titleLine('People') + people.map(p => h.personLink(p, p.job + ' · ' + h.escape(describeIntent(t, p)))).join('') +
      missing.map(n => '<p class="tale-gone">' + h.escape(n) + ' has left town.</p>').join('')
    if (place) html += h.titleLine('Where') + h.bLink(place) + h.locate('building:' + place.id)
    html += h.titleLine('How it unfolded') + '<div class="life-log">' + s.log.slice().reverse().map(e =>
      '<article><time>' + h.date(h.calendar(t, e.time)) + '</time><p>' + h.escape(e.text) + '</p></article>').join('') + '</div>'
    return {title: h.escape(s.title), sub: (kinds[s.kind]?.[1] || 'Story') + ' · ' + s.status, html}
  }
  const open = list.filter(s => s.status === 'Unfolding'), done = list.filter(s => s.status !== 'Unfolding')
  const ps = t.psyche, ill = t.people.filter(p => mindOf(t, p)?.ill).length
  let html = '<p class="tale-intro">Nobody tells these stories. They grow out of what the people, creatures and land of ' + h.escape(t.name) + ' actually do. Check back: tales open, change and resolve as days pass.</p>'
  html += '<div class="tale-pulse">' + [['Unfolding', open.length], ['Ill today', ill], ['Rumours told', ps.rumours], ['Tales resolved', done.length]].map(([k, v]) => '<span><b>' + v + '</b>' + k + '</span>').join('') + '</div>'
  html += h.titleLine('Unfolding now') + (open.map(s => card(t, s, h)).join('') || '<p>A quiet spell in the valley. Nothing remarkable is brewing yet.</p>')
  if (done.length) html += h.titleLine('Recently resolved') + done.slice(0, 12).map(s => card(t, s, h)).join('')
  html += h.item('minds', 'UsersRound', 'Hearts and minds', 'What every resident is thinking about today')
  return {title: 'Living stories', sub: h.escape(t.name) + ' · ' + open.length + ' unfolding', html}
}

// A ranked roster: who is doing something other than their routine today.
export function mindsPanel(t, h) {
  const rows = t.people.map(p => ({p, m: mindOf(t, p)})).filter(r => r.m)
  rows.sort((a, b) => (a.m.intent.k === 'routine') - (b.m.intent.k === 'routine') || Math.abs(b.m.mood) - Math.abs(a.m.mood))
  const html = '<p class="tale-intro">Each resident weighs their needs, fears and feelings every morning and commits to an intention.</p>' +
    rows.map(({p, m}) => h.personLink(p, h.escape(describeIntent(t, p)) + ' · ' + moodWord(m.mood))).join('')
  return {title: 'Hearts and minds', sub: rows.filter(r => r.m.intent.k !== 'routine').length + ' with something on their mind', html}
}
const moodWord = v => v > 25 ? 'Elated' : v > 8 ? 'Content' : v > -8 ? 'Even' : v > -25 ? 'Troubled' : 'Despairing'
const bar = (label, v, tip, cls = '') => '<span class="mind-bar ' + cls + '" data-tip="' + tip + '"><em>' + label + '</em><span><i style="width:' + Math.max(2, Math.min(100, v)) + '%"></i></span></span>'

export function innerLife(t, p, h) {
  const m = mindOf(t, p)
  if (!m) return ''
  let html = h.titleLine('Inner life') + '<div class="mind">'
  html += '<div class="mind-now">' + h.icon('Sparkle', 15) + '<span>' + h.escape(describeIntent(t, p)) + '<small>Mood: ' + moodWord(m.mood) + ' · Health ' + Math.round(m.health) + '/100' + (m.ill ? ' · Ill with ' + h.escape(m.ill.name) : '') + '</small></span></div>'
  html += '<div class="mind-bars">' + facets.map(([k, name, hi, lo]) => bar(name, m[k], name + ': ' + (m[k] >= 50 ? hi : lo) + ' (' + m[k] + ')')).join('') + '</div>'
  html += '<div class="mind-tags">' +
    '<span>' + h.icon('Heart', 13) + '<b>Wants</b>' + desires[m.desire] + '</span>' +
    '<span>' + h.icon('ShieldAlert', 13) + '<b>Fears</b>' + fears[m.fear] + '</span>' +
    m.beliefs.map(b => '<span>' + h.icon('Scroll', 13) + '<b>Believes</b>' + beliefs[b][0] + '</span>').join('') +
    '<span>' + h.icon('Hammer', 13) + '<b>' + (skillNames[p.job] || 'Craft') + '</b>' + Math.round(m.skill) + '/100' + (m.skill >= 90 ? ' · Master' : '') + '</span>' +
    '<span>' + h.icon('Star', 13) + '<b>Pastime</b>' + m.hobby[0] + ' · ' + m.hobby[1] + '/100</span></div>'
  const ties = Object.entries(m.bonds).map(([id, v]) => [t.people.find(q => q.id === Number(id)), v]).filter(([q]) => q)
  const strongest = ties.sort((a, b) => (Math.abs(b[1][0]) + b[1][3] + b[1][4]) - (Math.abs(a[1][0]) + a[1][3] + a[1][4])).slice(0, 6)
  if (strongest.length) html += '<h4>Feelings</h4>' + strongest.map(([q, v]) => h.personLink(q, feelingWords(v))).join('')
  if (m.mem.length) html += '<h4>Memories</h4><div class="life-log">' + m.mem.slice(0, 6).map(r =>
    '<article><time>' + h.date(h.calendar(t, r.time)) + '</time><p>' + h.escape(r.text) + '</p></article>').join('') + '</div>'
  if (m.life.length) html += '<h4>Life story</h4><ul class="tale-effects">' + m.life.map(e => '<li>' + h.escape(e.text) + '</li>').join('') + '</ul>'
  html += h.item('tales', 'BookOpen', 'Living stories', 'Dramas unfolding across ' + h.escape(t.name))
  return html + '</div>'
}
function feelingWords([aff, trust, respect, res, jeal]) {
  const out = []
  out.push(aff > 70 ? 'Adores' : aff > 40 ? 'Fond of' : aff > 12 ? 'Likes' : aff < -30 ? 'Dislikes' : 'Knows')
  if (trust > 50) out.push('trusts completely'); else if (trust < -15) out.push('distrusts')
  if (respect > 40) out.push('admires')
  if (res > 40) out.push('resents'); else if (res > 18) out.push('irritated by')
  if (jeal > 25) out.push('jealous of')
  return out.join(', ')
}
