import {ensureSky,stepSky} from './skyLife.js'
import {ensureRepairs,stepRepairs} from './reweave.js'
import {ensureGuilds,guildStep} from './guildLife.js'
import {ensureSoundings,stepSoundings} from './soundings.js'
import {ensureOrchard,orchardStep} from './heirloom.js'
import {ensureGarden,gardenStep} from './garden.js'
import {ensureAerie,aerieStep} from './aerie.js'
import {ensureTroupe,troupeStep} from './troupe.js'
import {lodging,rehouse} from './housing.js'
import {ensureIndoors,indoorStep} from './indoors.js'
import {ensureWilds,wildStep} from './wilds.js'
import {ensureWorkshops,workshopStep} from './workshops.js'
import {ensureCalendar,calendarStep} from './calendarLife.js'
import {forecast,ensureClimate,climateStep} from './climate.js'
import {ensureDepths, preferredCompany, enlist, startDelve, advanceDepths, duty, leaveTown, standDown} from './delves.js'
import {ensureLives,livesStep} from './lives.js'
import {psycheStep} from './psyche.js'
import {talesStep} from './tales.js'
import {ensurePort,portStep} from './seafaring.js'
import {ensureEcology,moveIn,raidImpact,riverDay} from './ecology.js'
import { encounter } from './species.js'
import { ensureLore, sighting, intervene, witnessRaid, departure, practise, spellcaster } from './lore.js'
// All randomness and clocks live inside the save, including partially elapsed days.
// The twelve two-hour steps in a day are independent of the browser's frame rate.
export const powerCost = 40
export const seasonLength = 12
const seasons = ['Spring', 'Summer', 'Autumn', 'Winter']
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
const chance = (t, p) => random(t) < p
const choose = (t, list) => list[Math.floor(random(t) * list.length)]
const roll = (t, low, high) => low + Math.floor(random(t) * (high - low + 1))
const first = p => p.name.split(' ')[0]
const building = (t, id) => t.buildings.find(b => b.id === id)
const mood = (t, amount) => { t.happiness = clamp(t.happiness + amount, 0, 100) }
const protectedNow = t => t.wardUntil > t.time
function seedNumber(value) {
  let hash = 2166136261
  for (const char of String(value)) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return hash >>> 0
}
function random(t) {
  let x = t.rng = (t.rng + 0x6D2B79F5) >>> 0
  x = Math.imul(x ^ (x >>> 15), x | 1)
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296
}

export function calendar(t, time = t.time) {
  const total = Math.floor(time * 1440 + 480 + 1e-7)
  const day = Math.floor(total / 1440)
  return {
    day: day % seasonLength + 1,
    season: seasons[Math.floor(day / seasonLength) % seasons.length],
    year: Math.floor(day / (seasonLength * 4)) + 1,
    hour: Math.floor(total / 60) % 24,
    minute: total % 60,
  }
}

// Treasury and stores are the source of truth. Every posted entry is the
// measured change since the preceding one, including capped gains or losses.
const goods = ['gold','food','wood','ore']
const holdings = t => ({gold:t.gold, food:t.food, wood:t.wood, ore:t.ore})
const dayBook = t => ({
  opening:t.gold, income:0, expenses:0, net:0, trade:0, shipments:0,
  wages:0, foodCost:0, rent:0, produced:0, eaten:0, lumber:0,
})
function newWallet(t,p) {
  return {coins:p.job==='Child' ? 0 : 6 + seedNumber(t.seed + ':savings:' + p.id)%21,
    pay:0, food:0, rent:0, net:0, support:0}
}
function householdTotals(t) {
  const totals = {coins:0,pay:0,food:0,rent:0,net:0,support:0}
  for (const p of t.people) {
    p.wallet ??= newWallet(t,p)
    for (const key in totals) totals[key] += p.wallet[key] || 0
  }
  t.households = totals
  return totals
}
export function ensureEconomy(t) {
  t.ore ??= 3
  if (t.book && t.history && t.transactions && t.households) return t.book
  t.history ??= []
  t.transactions ??= []
  t.book = { serial:t.transactions[0]?.id ?? 0, last:holdings(t), day:dayBook(t), partial:t.time>0 }
  householdTotals(t)
  return t.book
}
function post(t,category,title,extra={}) {
  const book=t.book
  if (!book || goods.every(k=>book.last[k]===t[k])) return
  const row={id:++book.serial, time:extra.time ?? t.time, category, title}
  for(const k of goods) {
    row[k]=t[k]-book.last[k]
    book.last[k]=t[k]
  }
  for (const k of ['neighborId','personId','shipmentId','buildingId']) if(extra[k]!=null) row[k]=extra[k]
  const day=book.day
  day.income += Math.max(0,row.gold)
  day.expenses += Math.max(0,-row.gold)
  day.net += row.gold
  if (category==='trade') day.trade += row.gold
  if (row.shipmentId) day.shipments++
  if (category==='harvest') {
    day.produced += Math.max(0,row.food)
    day.lumber += Math.max(0,row.wood)
  }
  t.transactions.unshift(row)
  if(t.transactions.length>144)t.transactions.pop()
}
function closeBooks(t) {
  const b=t.book
  // New saves include the founding morning. A legacy save can be restored
  // mid-day, so its first partial interval is not published as a full day.
  if(!b.partial) {
    t.history.push({...b.day,...holdings(t),time:t.time-1/1440,population:t.population,happiness:t.happiness})
    if(t.history.length>24)t.history.shift()
  }
  b.partial=false
  b.day=dayBook(t)
}

// Daily payroll is paid out of the treasury. Meals and rents flow back into
// it. Only the money actually available in each purse can be collected.
function payHouseholds(t, meals, price, time=t.time) {
  const day=Math.floor(time+1/3+1e-7)
  const adults=t.people.filter(p=>p.job!=='Child')
  const count=adults.length
  const byId=new Map(t.people.map(p=>[p.id,p]))
  const dailyRate=Math.min(2,Math.floor(t.gold/count))
  const budget=t.gold-dailyRate*count
  const bonusSlots=Math.min(budget,Math.ceil(count/4))
  const priorities=adults.slice().sort((a,b)=>{
    const rank=p=>((p.id+day)%4===1?3:0)+(p.job==='Guard' && t.war?3:0)+
      (p.job==='Farmer' && t.harvestUntil>time && t.harvestUntil>0?2:0)+
      (p.job==='Smith' && t.ore>0?1:0)
    return rank(b)-rank(a) || (a.id+day)%count-(b.id+day)%count
  })
  const bonuses=new Set(priorities.slice(0,bonusSlots))
  for(const p of t.people) {
    const w=p.wallet
    w.pay=p.job==='Child'?0:dailyRate+Number(bonuses.has(p))
    w.food=w.rent=w.support=0
    delete w.supportedBy
    w.coins+=w.pay
    t.gold-=w.pay
  }
  post(t,'wages','Daily pay for '+count+' workers',{time})
  const served=Math.min(meals,t.food)
  for(let j=0;j<served;j++) {
    const eater=t.people[(j+day*7)%t.people.length]
    let payer=eater
    // A parent, spouse or friend can buy a meal for a dependent or someone
    // short of money. A free ration still leaves the pantry when nobody can.
    if(payer.wallet.coins<price) {
      const helpers=eater.relations.filter(r=>['Parent','Spouse','Friend'].includes(r.type))
        .map(r=>byId.get(r.id)).filter(Boolean)
      payer=helpers.find(p=>p.wallet.coins>price) ||
        adults.find(p=>p.homeId===eater.homeId && p.wallet.coins>price) || eater
    }
    const cost=Math.min(payer.wallet.coins,price)
    payer.wallet.coins-=cost
    payer.wallet.food+=cost
    if(payer!==eater) {
      payer.wallet.support+=cost
      eater.wallet.supportedBy=payer.id
    }
    t.gold+=cost
  }
  t.food-=served
  post(t,'housing','Meals for '+served+' residents',{time})
  for(const p of t.people) {
    const w=p.wallet
    w.rent=p.job==='Child' ? 0 : Math.min(w.coins,1)
    w.coins-=w.rent
    t.gold+=w.rent
    w.net=w.pay-w.food-w.rent
  }
  post(t,'housing','Rent from occupied homes',{time})
  const totals=householdTotals(t)
  const b=t.book.day
  b.wages+=totals.pay
  b.foodCost+=totals.food
  b.rent+=totals.rent
  b.eaten+=served
  return served
}

function record(t, type, title, text, buildingId, personId, extra = {}) {
  const e = { id: ++t.serial, time: t.time, type, title, text, ...extra }
  if (e.species && e.species===t.monster?.species) Object.assign(e,creatureInfo(t.monster))
  if (buildingId) e.buildingId = buildingId
  if (personId) e.personId = personId
  post(t,type,title,e)
  t.events.unshift(e)
  if (t.events.length > 160) t.events.pop()
  if (personId) {
    const p = t.people.find(p => p.id === personId)
    if (p) p.memory = text
  }
}
const core = [
  ['castle', 'Highkeep Castle', 'The reeve keeps the treasury here. At the first sign of trouble the watch lights its beacon.'],
  ['mill', 'Clover Windmill', 'A turn of its painted sails grinds grain for every oven in town.'],
  ['inn', 'The Gilded Hare', 'Travelling companies find hot supper, a soft bed and word of nearby quests.'],
  ['market', 'Market Square', 'Traders buy the harvest and bring in grain when local stores run low.'],
  ['smithy', 'Emberforge', 'A family forge providing fine ironwork for the market and repairs for the town watch.'],
  ['chapel', 'Chapel of Dawn', 'The dawn bell calls neighbours to the healing spring. Each sunrise restores favour.'],
  ['wizard', 'Starfall Tower', 'The mages keep a chart of every rift that has opened above the valley.'],
  ['farm', 'Honeymead Farm', 'Fields of barley and orchard fruit feed the village. A blessing makes even the winter soil bear fruit.'],
  ['ruins', 'The Elder Ruins', 'A buried city lies beneath these broken arches. Its vaults hold ancient treasures and stranger things.'],
  ['cottages', 'Willow House', 'Two dormers look out over the well on Willow Row. Climbing roses take shelter under blue slate.'],
  ['home0', 'Rosemary Steps', 'The scent of herbs drifts from the window boxes beneath the terracotta gable.'],
  ['home1', 'The Long Hearth', 'Carpenters stack oak to season beneath the deep thatched eaves. The loft still smells of fresh sawdust.'],
  ['home2', 'Pennyroyal', 'A round turret with a green copper cap houses a collection of tinctures and little apothecary jars.'],
  ['home3', 'Swallow Rest', 'A timber balcony hangs over the lane. Swallows nest in the beams every spring.'],
  ['home4', 'The Cob Loaf', 'Each morning the twin chimneys wake first, followed by the smell of hot bread.'],
]
const names = {
  f: 'Nella Mira Elowen Thalia Rowan Pip Lark Aria Aster Una Iona Sylvie Maeve Lyra Edda Juniper Isolde Flora Maren Tamsin Oona Jessa Sable Ada Roslin Nell Iris Bria Maia Alma Nyx Fenna Linnet Alba Veda Runa Dahlia Pippa Celia Delia Eira Mabel Sora Wren Ida Hazel Willow'.split(' '),
  m: 'Osric Bram Alden Silas Torin Ren Kit Lucan Cedric Edwin Hugo Felix Otis Theo Dorian Arlo Leif Ewan Beck Ansel Hollis Orrin Finn Nolan Caspar Jory Taran Ronan Emrys Milo Remy Ash Theo Peregrin Fenn Tal Jasper Linden Rook Corin Alistair Moss Benji Oren Oscar Ellis Percival'.split(' '),
}
const familyNames = 'Underhill Foxglove Reed Oakley Goodroot Wrenwood Briar Vale Halloway Hawthorn Bramble Wilding Flint Ashby Stonewick Goldleaf Moonbrook Merrybell Brook Fenwick Birch Woodward Bright Copperpot Peregrin Honeywell Hill Mallow Hart Whitlock Thistledown Lowry Banks Sparrow Oatfield Starling March Pike Thorne Quill Moss Burrow Bell Dawnsong'.split(' ')
const traits = 'Kind Bold Curious Dreamy Patient Wry Stubborn Shy Cheerful Daring Generous Meticulous Restless Gentle Sly Loyal'.split(' ')
const origins = [
  'Once crossed the marshes on a door pulled by geese.', 'Grew up aboard a barge on the glass river.', 'Keeps a sprig of lavender in every pocket.',
  'Can name every star above the valley.', 'Inherited a map with a path that changes after dark.', 'Arrived here on the last coach before the great thaw.',
  'Carves a tiny wooden bird each midsummer.', 'Quietly feeds the stray cats behind the inn.', 'Remembers every face from the spring fair.',
  'Can imitate the call of a moon owl.', 'Spent a childhood summer in the court of the fae.', 'Once traded a brass button for a prophecy.',
  'Collects coloured glass along the riverbank.', 'Sings old sailing songs whenever it rains.', 'Has never lost a game of nine stones.',
  'Carries a letter addressed to a town that no longer exists.', 'Tends the roses outside the chapel.', 'Found a dragon scale in a pie one winter.',
  'Wears a silver ring made from a fallen star.', 'Knows the names of all seven winds.', 'Keeps a tiny notebook of overheard jokes.',
]
const dreams = [
  'Dreams of owning a little orchard.', 'Hopes to join a company of explorers.', 'Wants to hear the buried bells of the ruins.',
  'Is saving for a voyage beyond the valley.', 'Wants to write a book of local legends.', 'Is looking for a missing family heirloom.',
  'Plans to build a boat before the next thaw.', 'Longs to see the northern lights.', 'Is trying to teach a magpie to count.',
  'Hopes to find a cure for sleepless nights.', 'Wants to enter the royal baking contest.', 'Is secretly rehearsing a play for the harvest fair.',
  'Is learning to read the old runes.', 'Wants to discover a new kind of wildflower.', 'Is trying to grow a blue rose.',
]
const jobs = {
  Farmer: ['farm', 'Tending the fields'], Herbalist: ['chapel', 'Drying wild herbs'], Miller: ['mill', 'Grinding barley'], Baker: ['mill', 'Baking honey bread'],
  Innkeeper: ['inn', 'Welcoming travellers'], Bard: ['inn', 'Playing a new ballad'], Woodcutter: ['cottages', 'Splitting firewood'], Carpenter: ['cottages', 'Fitting roof beams'],
  Merchant: ['market', 'Trading at the market'], Weaver: ['market', 'Weaving a tapestry'], Smith: ['smithy', 'Working the bellows'], Guard: ['castle', 'Walking the battlements'],
  Scholar: ['ruins', 'Studying the inscriptions'], Mage: ['wizard', 'Charting the ley lines'], Healer: ['chapel', 'Mixing a remedy'], Priest: ['chapel', 'Tending the shrine'],
  Fisher: ['market', 'Checking the fish traps'], Ranger: ['ruins', 'Scouting the old road'], Mason: ['castle', 'Restoring the stonework'], Beekeeper: ['farm', 'Checking the hives'],
  Brewer: ['inn', 'Brewing amber ale'], Child: ['cottages', 'Playing by the well'],
}
const founders = [
  'Farmer', 'Bard', 'Mage', 'Smith', 'Miller', 'Merchant', 'Guard', 'Healer', 'Herbalist', 'Ranger', 'Baker', 'Innkeeper', 'Priest', 'Carpenter', 'Scholar', 'Farmer', 'Fisher', 'Woodcutter', 'Weaver', 'Beekeeper', 'Mason', 'Brewer',
  'Miller', 'Baker', 'Fisher', 'Woodcutter', 'Guard', 'Merchant', 'Farmer', 'Carpenter', 'Guard', 'Farmer', 'Farmer', 'Farmer', 'Ranger', 'Farmer', 'Weaver', 'Farmer',
]

function settle(t, job, homeId = 'cottages', surname) {
  const sex = chance(t, .5) ? 'f' : 'm'
  let forename = choose(t, names[sex])
  const taken = new Set(t.people.map(p => first(p)))
  const unused = names[sex].filter(n => !taken.has(n))
  if (unused.length) forename = choose(t, unused)
  let name = forename + ' ' + (surname || choose(t, familyNames))
  while (t.people.some(p => p.name === name)) name = forename + ' ' + choose(t, familyNames)
  const p = {
    id: ++t.lastPerson, name, sex, job, trait: choose(t, traits), age: job === 'Child' ? 0 : roll(t, 18, 66),
    homeId, buildingId: jobs[job][0], activity: jobs[job][1],
    story: job === 'Child' ? 'Born in ' + t.name + ' beneath a lucky star.' : choose(t, origins) + ' ' + choose(t, dreams),
    relations: [], memory: '',
  }
  p.wallet = newWallet(t,p)
  t.people.push(p)
  if(t.households)t.households.coins+=p.wallet.coins
  t.population = t.people.length
  return p
}
function connect(a, b, type, reverse = type) {
  for (const [p, other, label] of [[a, b, type], [b, a, reverse]]) {
    const link = p.relations.find(r => r.id === other.id)
    if (link) link.type = label
    else p.relations.push({ id: other.id, type: label })
  }
}
function person(t, job) { return t.people.find(p => p.job === job) || t.people[0] }
const partnered = p => p.relations.some(r => r.type === 'Spouse' || r.type === 'Sweetheart')
const kin = (p, q) => p.relations.some(r => r.id === q.id && ['Parent', 'Child', 'Sibling'].includes(r.type)) ||
  p.relations.some(r => r.type === 'Parent' && q.relations.some(s => s.type === 'Parent' && s.id === r.id))

function routines(t, hour) {
  for (const p of t.people) {
    let action = jobs[p.job][1]
    if (p.job === 'Guard' && (t.war || t.monster)) action = 'Standing watch at the gates'
    else if (hour === 22 || hour < 6) {
      if (p.job === 'Guard' && p.id % 2) action = 'Keeping the night watch'
      else if (p.job === 'Mage' && hour === 22) action = 'Reading the stars'
      else action = 'Asleep at home'
    } else if (hour >= 18 && !['Innkeeper', 'Bard', 'Brewer'].includes(p.job)) {
      action = p.job === 'Child' ? 'Listening to a story' : ['Sharing supper at home', 'Walking by the river', 'Talking at the inn', 'Visiting a neighbour'][(p.id + Math.floor(t.time)) % 4]
    } else if (hour === 12 && p.job !== 'Merchant') action = 'Taking a midday break'
    else if (hour === 6 && p.job !== 'Baker') action = 'Getting ready for the day'
    p.activity = action
  }
}

function friendship(t) {
  const adults = t.people.filter(p => p.age >= 18)
  const a = choose(t, adults)
  const close = a.relations.filter(r => ['Friend', 'Sweetheart', 'Rival', 'Spouse'].includes(r.type))
  const link = close.length && chance(t, a.trait === 'Shy' || a.trait === 'Loyal' ? .8 : .55) ? choose(t, close) : null
  const b = link ? t.people.find(p => p.id === link.id) : choose(t, adults.filter(p => a !== p && !a.relations.some(r => r.id === p.id) && !kin(a, p)))
  if (!b) return
  const pair = first(a) + ' and ' + first(b)
  let title, text, site = 'inn'
  if (link?.type === 'Sweetheart') {
    connect(a, b, 'Spouse')
    b.homeId = a.homeId
    site = 'chapel'
    title = 'Wedding bells'
    text = pair + ' exchanged vows beneath the chapel bells. Every table in the square is set for the feast.'
    t.food = Math.max(0, t.food - 5)
    mood(t, 5)
  } else if (link?.type === 'Spouse') {
    if (t.population < t.capacity && t.food > t.population * 2 && chance(t, .5) && Math.min(a.age, b.age) < 50) {
      const child = settle(t, 'Child', a.homeId, a.name.split(' ')[1])
      connect(a, child, 'Child', 'Parent')
      connect(b, child, 'Child', 'Parent')
      title = 'A new arrival'
      text = pair + ' welcomed little ' + first(child) + '. The neighbours left a knitted blanket by the door.'
      site = a.homeId
    } else {
      title = 'A love that lasts'
      text = pair + choose(t, [' renewed their vows by the water.', ' danced to the song from their wedding day.', ' planted an apple tree outside their cottage.'])
    }
    mood(t, 2)
  } else if (link?.type === 'Rival') {
    title = 'Old rivals make peace'
    text = pair + choose(t, [' shook hands over a shared loaf of bread.', ' put aside their quarrel to fix a leaking roof.', ' settled their long feud with a game of cards.'])
    connect(a, b, 'Friend')
    mood(t, 2)
  } else if (link?.type === 'Friend' && !partnered(a) && !partnered(b) && !kin(a, b) && chance(t, .7)) {
    title = 'A budding romance'
    text = pair + choose(t, [' held hands all the way home from the fair.', ' shared a first kiss beneath the willows.', ' finally admitted how they feel about each other.'])
    connect(a, b, 'Sweetheart')
    mood(t, 2)
  } else if (chance(t, (t.happiness < 50 ? .35 : .11) + (a.trait === 'Stubborn' || b.trait === 'Sly' ? .15 : 0))) {
    title = choose(t, ['A quiet feud', 'A quarrel in the square', 'Frayed tempers'])
    text = pair + choose(t, [' both laid claim to the prize at the fair.', ' fell out over the price of flour.', ' are no longer speaking after a disputed game of dice.'])
    connect(a, b, 'Rival')
    site = 'market'
    mood(t, -2)
  } else {
    const [place, tale] = choose(t, [
      ['market', ' spent the afternoon hunting down a runaway goose.'], ['inn', ' discovered they know different endings to the same ballad.'],
      ['mill', ' shared warm bread straight from the oven.'], ['farm', ' built a scarecrow that looks suspiciously like the reeve.'],
      ['wizard', ' watched a shower of green stars from the tower steps.'], ['ruins', ' found their initials carved into an ancient stone.'],
      ['inn', ' stayed up trading ghost stories by the fire.'], ['chapel', ' nursed a fallen swallow back to health.'],
      ['cottages', ' hung paper lanterns all along Willow Row.'], ['smithy', ' made matching copper charms for good luck.'],
    ])
    title = link ? 'An afternoon together' : choose(t, ['Fast friends', 'A new friendship', 'Kindred spirits'])
    site = place
    text = pair + tale
    connect(a, b, 'Friend')
    mood(t, 1)
  }
  b.memory = text
  record(t, 'society', title, text, site, a.id, { otherId: b.id })
}

const companies = ['The Copper Owls', 'The Dawnseekers', 'The Silver Foxes', 'The Wandering Stars', 'The Amber Company', 'The Rose Knights', 'The Verdant Oath', 'The Lantern Guard', 'The Seven Bells', 'The Briarbound', 'The Little Giants', 'The Last Light']
function arrival(t, initial = false) {
  const pool = companies.filter(n => !t.heroes.some(h => h.name === n) && n !== t.lastCompany)
  const name = preferredCompany(t, pool, choose(t, pool))
  const members = []
  while (members.length < 3) {
    const n = choose(t, names[choose(t, ['m', 'f'])])
    if (!members.includes(n)) members.push(n)
  }
  const quest = "The guild’s summons", description = "Meet the innkeeper to learn where the town needs help.", relic = null
  const party = {
    name, id: ++t.lastParty, members, quest, description, relic, status: 'Visiting',
    returnAt: t.time + (initial ? .375 : .5), power: roll(t, 2, 4),
  }
  enlist(t,party)
  t.heroes.push(party)
  if(initial)startDelve(t,party)
  t.lastCompany = name
  t.gold += 8
  const reason = initial ? 'They have already descended into the Elder Ruins.' : t.monster ? 'They came to investigate sightings of ' + t.monster.name + '.' : t.war ? 'They answered Highkeep’s call for aid.' : 'They seek a trail into the Elder Ruins.'
  const [a,b,c]=party.members.map(n=>n.split(' ')[0])
  record(t, 'heroes', name + ' arrive', a + ', ' + b + ' and ' + c + ' have taken rooms at the Gilded Hare. ' + reason, 'inn', null, { partyId: party.id })
}
function heroStep(t) {
  advanceDepths(t,record,post)
  if (t.time >= t.nextParty && t.heroes.length < 2) {
    arrival(t)
    t.nextParty = t.time + roll(t, 3, 6)
  }
  for (const party of [...t.heroes]) {
    if (party.status === 'Exploring' || party.returnAt > t.time + 1e-7) continue
    const details = { partyId: party.id }
    if (party.status === 'Resting') {
      leaveTown(t,party)
      t.heroes.splice(t.heroes.indexOf(party), 1)
      record(t, 'heroes', 'On the road again', party.name + ' left with full packs and an invitation to return.', 'inn', null, details)
    } else if (party.status === 'Visiting') {
      if (t.monster) {
        duty(t,party,'Hunting')
        party.quest = 'Track ' + t.monster.name
        party.description = 'Follow the tracks from the fields and bring the creature’s rampage to an end.'
        party.target = t.monster.id
        record(t, 'heroes', 'The hunt begins', party.name + ' picked up the trail of ' + t.monster.name + ' near ' + habitatNames[t.monster.habitat] + '.', 'ruins', null, { ...details,...creatureInfo(t.monster) })
      } else if (t.war) {
        duty(t,party,'Defending')
        party.quest = 'Hold the valley'
        party.description = 'Guard the road to the castle until the siege of ' + t.name + ' is lifted.'
        record(t, 'heroes', 'Reinforcements', party.name + ' joined the town watch. The castle bells rang in welcome.', 'castle', null, details)
      } else {
        startDelve(t,party)
        record(t, 'heroes', party.quest, party.name + ' descended into the Elder Ruins. ' + party.description, 'ruins', null, {...details,chamberId:party.destinationId})
        continue
      }
      party.returnAt = t.time + 1
    } else {
      if (party.status === 'Hunting' && t.monster?.id === party.target) {
        t.monster.health -= party.power
        if (t.monster.health <= 0) banish(t, party.name)
        else record(t, 'heroes', 'A creature wounded', party.name + ' drove ' + t.monster.name + ' back from the fields. The watch will finish the task.', 'farm', null, details)
      } else if (party.status === 'Defending' && t.war) {
        t.war.strength -= party.power * 2
        t.food += 12
        record(t, 'heroes', 'The line holds', party.name + ' broke the blockade of the trade road. Fresh supplies can reach the castle.', 'castle', null, details)
        if (t.war.strength <= 0) truce(t)
      } else {
        record(t, 'heroes', 'The road is clear', party.name + ' found no danger on their patrol and returned to the inn.', 'inn', null, details)
      }
      standDown(t,party,party.status)
    }
  }
}

const activityWindows = {
  day:[8,10,12,14,16], twilight:[6,18], night:[20,22,0,2,4],
}
const habitatNames = {
  orchard:'the orchard', forest:'the woods', streets:'the market lanes',
  quarry:'the quarry', river:'the riverbank', ruins:'the old arches',
}
const habits = {
  skittish:'Listening for footsteps', curious:'Inspecting the stalls',
  sociable:'Looking for a familiar face', territorial:'Patrolling its boundary',
  greedy:'Following a promising scent', proud:'Surveying the valley',
}
function creatureInfo(m) {
  return {species:m.species,kind:m.kind,speciesName:m.speciesName,creature:m.name,
    temperament:m.temperament,activeHours:m.activeHours,diet:m.diet,habitat:m.habitat}
}

// The next visit is scheduled on a real two-hour simulation step. Fast and
// hungry individuals return sooner, but never outside their own waking hours.
function planAction(t,m) {
  const personal=seedNumber(m.name+':'+m.encounters)
  const delay=m.encounters===0 ? 4 : m.temperament==='greedy' ? 6 : m.temperament==='skittish' ? 12 : 9
  const firstTick=t.tick+clamp(Math.round(delay/m.speed),3,16)
  const hours=activityWindows[m.activeHours]
  let tick=firstTick
  while (!hours.includes((8+tick*2)%24)) tick++
  if (personal%3===0 && hours.includes((10+tick*2)%24)) tick++
  m.nextAction=tick/12
}
function updateCreature(t,m) {
  if (!m) return
  // A visitor already in the valley when an older save is loaded keeps its
  // identity, strength and history. Only missing behavioural data is supplied.
  m.kind ??= m.species
  m.speciesName ??= m.species[0].toUpperCase()+m.species.slice(1)
  m.temperament ??= 'proud'
  m.activeHours ??= 'night'
  m.habitat ??= 'ruins'
  m.diet ??= ({golem:'wood',wraith:'dreams',dragon:'gold'})[m.species] || 'grain'
  m.speed ??= 1
  m.encounters ??= 0
  m.lastAction ??= 'arriving'
  if (m.nextAction==null) planAction(t,m)
  const hour=(8+t.tick*2)%24
  m.awake=activityWindows[m.activeHours].includes(hour)
  const place=habitatNames[m.habitat]
  m.activity = m.awake ? habits[m.temperament] : 'Resting near '+place
  if (m.awake && m.nextAction-t.time<=1/12+1e-7) {
    m.activity = protectedNow(t) ? 'Circling the shining ward' :
      m.temperament==='sociable' ? 'Approaching the town with a gift' : 'Searching for '+m.diet
  }
  if (m.lastAt!=null && t.time-m.lastAt<.16) {
    m.activity=({trade:'Trading with the townsfolk',retreat:'Taking cover near '+place,
      raid:'Carrying spoils back to '+place,warded:'Retreating from the ward'})[m.lastAction]||m.activity
  }
}
function spawnMonster(t) {
  const animal=encounter(t)
  t.lastSpecies=animal.species
  const m=t.monster={...animal,id:t.serial+1,arrival:t.time,health:animal.hp,maxHealth:animal.hp}
  updateCreature(t,m)
  moveIn(t,m)
  record(t,'monster',m.name+' appears',m.description,'ruins',null,{...creatureInfo(m),den:true})
  sighting(t,m,record)
  t.nextParty=Math.min(t.nextParty,t.time+.5)
  mood(t,m.temperament==='sociable' ? -1 : -3)
}
function banish(t,who) {
  const m=t.monster
  departure(t,m,who,record)
  t.monster=null
  t.nextMonster=t.time+roll(t,4,9)
  t.gold+=12
  mood(t,4)
  record(t,'monster','The valley is safe',who+' drove '+m.name+' beyond the ridge. Grateful merchants offered 12 gold for reopening the road.','castle',null,creatureInfo(m))
}

// Visitors sometimes bring something as well as taking it. These exchanges
// go through the same stores, purses and journal as the regular market.
function barter(t,m) {
  const visitor=m.temperament==='sociable'
  const item=({grain:'food',wood:'wood',ore:'ore',gold:'gold'})[m.diet]
  const payment=visitor ? 1 : 2
  const cost=item && t[item]>=payment ? payment : 0
  if(cost)t[item]-=cost
  const gift=m.habitat==='quarry' || m.habitat==='ruins' ? 'ore' :
    m.habitat==='forest' ? 'wood' : m.habitat==='streets' ? 'gold' : 'food'
  const reward=gift===item ? (item==='ore'?'gold':'ore') : gift
  const amount=reward==='ore'?2:roll(t,4,7)
  t[reward]+=amount
  const goods={food:'food',wood:'timber',ore:'ore',gold:'gold'}
  const trader=t.people.find(p=>p.id===m.guardian) || person(t,'Merchant')
  const text=cost ? first(trader)+' offered '+cost+' '+goods[item]+'. '+m.name+' brought back '+amount+' '+goods[reward]+' from '+habitatNames[m.habitat]+'.' :
    m.name+' left '+amount+' '+goods[reward]+' at the feet of '+first(trader)+' before slipping back to '+habitatNames[m.habitat]+'.'
  record(t,'trade',cost?'An unusual exchange':'A gift from '+m.name,text,'market',trader.id,creatureInfo(m))
  m.lastAction='trade'
  mood(t,2)
}
function trespass(t,m) {
  const extra=m.temperament==='greedy' ? 1.6 : 1
  const prefer=({grain:'food',wood:'wood',ore:'ore',gold:'gold'})[m.diet]
  let site='cottages',outcome
  if (!prefer) {
    const drain=Math.min(t.favor,Math.ceil(3*extra))
    t.favor-=drain
    mood(t,-3)
    outcome='stole the townsfolk’s dreams. The chapel lost '+drain+' favour.'
  } else {
    const resource=t[prefer] ? prefer : (t.gold?'gold':prefer)
    const limit={gold:[4,8],wood:[3,6],ore:[1,3],food:[5,10]}[resource]
    const loss=Math.min(t[resource],Math.round(roll(t,...limit)*extra))
    t[resource]-=loss
    site=({food:'farm',wood:'cottages',ore:'smithy',gold:'market'})[resource]
    outcome=loss ? ({
      food:'broke into the granary and ate '+loss+' food.',
      wood:'tore through the lumber yard, scattering '+loss+' timber.',
      ore:'dragged '+loss+' ore from the forge back to '+habitatNames[m.habitat]+'.',
      gold:'slipped into the market and made off with '+loss+' gold.',
    })[resource] : 'found the stores empty and left muddy tracks across the square.'
  }
  if (m.temperament==='territorial') {
    const trip=t.region.travelers.find(v=>v.kind==='caravan' && v.arrives-t.time>.125)
    if (trip) {
      // Extend the journey without making the wagon jump backwards on the map.
      const remaining=trip.arrives-t.time
      trip.started-=.25*(t.time-trip.started)/remaining
      trip.arrives+=.25
      outcome+=' '+trip.name+' took a detour that added six hours to the journey.'
    } else {
      t.region.nextDeparture+=3
      outcome+=' The carriers delayed their next departure.'
    }
  } else if (m.temperament==='proud' && t.heroes.length) {
    outcome+=' Its challenge rang out above the inn. The whole company heard it.'
    mood(t,-2)
  } else if (m.temperament==='greedy') {
    outcome+=' Already it was circling back for more.'
  }
  m.lastAction='raid'
  record(t,'monster','Trouble at the edge of town',m.name+' '+outcome,site,null,creatureInfo(m))
  raidImpact(t,m)
  witnessRaid(t,m,record,connect)
  mood(t,-1)
}
function raid(t) {
  const m=t.monster
  if (!m || t.time+1e-8<m.nextAction) return
  m.encounters++
  m.lastAt=t.time
  planAction(t,m)
  const ward=protectedNow(t)
  // A twilight visit can coincide with the first dawn in a new cottage.
  ensureLore(t)
  if (intervene(t,m,ward,record,connect)) {
    m.lastAction=t.monster ? 'retreat' : 'truce'
    post(t,'monster','A peace offering for '+m.name)
    return
  }
  const firstVisit=m.encounters===1
  if (ward) {
    m.lastAction='warded'
    m.health-=3
  } else if (m.temperament==='skittish' && (t.weather==='Storm' || t.heroes.length || firstVisit)) {
    m.health-=2
    m.lastAction='retreat'
    if (m.health>0) record(t,'society','A sudden retreat',m.name+' startled at '+(t.weather==='Storm'?'a thunderclap':'the sound of boots nearby')+' and darted back to '+habitatNames[m.habitat]+'.','ruins',null,creatureInfo(m))
  } else if (firstVisit && (m.temperament==='sociable' || (m.temperament==='curious' && chance(t,.72)))) {
    barter(t,m)
  } else {
    trespass(t,m)
    m.health-=1+Number(m.temperament!=='proud' && chance(t,.12*building(t,'smithy').level))
  }
  if(m.health<=0)banish(t,ward?'The shining ward':'The town watch')
}

// The region has its own random stream so opening a pre-region save never
// regenerates local families, buildings, chronicle entries or visiting heroes.
const districts = [
  {
    id: 'west', good: 'wood', landmark: 'The Timber Exchange',
    starts: ['Briar', 'Elder', 'Grey', 'Fern', 'Hazel', 'Red', 'Wolf', 'Yew'],
    ends: ['holt', 'grove', 'pine', 'bark', 'wood', 'keep'],
    wares: ['Cedar timber', 'Black oak', 'Silver birch', 'Fir planks'],
    text: 'Rafts of freshly cut timber wait below the western sawmills. Foresters meet beneath the carved beams of the Timber Exchange.',
    disputes: ['claims the rights to fell the ancient woods', 'demands a toll on every raft crossing the western ford'],
  }, {
    id: 'east', good: 'food', landmark: 'The Seven-Sail Mill',
    starts: ['Honey', 'Bright', 'Barley', 'Green', 'Sun', 'Meadow', 'Gold', 'Hare'],
    ends: ['field', 'brook', 'mead', 'ford', 'wick', 'combe'],
    wares: ['Golden wheat', 'Winter rye', 'Barley flour', 'Honey oats'],
    text: 'The eastern fields ripple like a lake in the wind. Farmers from a dozen hamlets bring their harvest to the Seven-Sail Mill.',
    disputes: ['claims the river meadows beyond the barley fields', 'has closed the grain road over unpaid tolls'],
  }, {
    id: 'north', good: 'ore', landmark: 'The Copper Bell Foundry',
    starts: ['Iron', 'Flint', 'Storm', 'Stone', 'Copper', 'High', 'Raven', 'Slate'],
    ends: ['fell', 'barrow', 'watch', 'crag', 'ridge', 'spire'],
    wares: ['Copper ore', 'Tin ingots', 'Iron ore', 'Bell bronze'],
    text: 'Miners follow veins of bright metal into the high crags. The bells cast in the northern foundry can be heard across the pass.',
    disputes: ['has closed the pass to the northern mines', 'lays claim to the old quarry beneath Highkeep'],
  },
]
const neighbor = (t, id) => t.region.neighbors.find(n => n.id === id)
const relations = (n, delta) => { n.relation = clamp(n.relation + delta, -100, 100) }
const openRoutes = t => t.region.neighbors.filter(n => n.id !== t.war?.neighborId)

function extendedTown(t){
  if(t.rebuilding)return
  if(t.chronicle?.version===2){
    t.chronicle.version=3
    t.chronicle.upgradedAt=t.time
    t.chronicle.earlierInputs=t.chronicle.choices.length
  }
  ensureClimate(t)
  ensureWilds(t)
  ensureWorkshops(t)
  ensureCalendar(t)
  ensureIndoors(t)
  if(t.beforeFourth)return
  if(t.chronicle?.version===3){
    t.chronicle.version=4
    t.chronicle.fourthAt=t.time
    t.chronicle.thirdInputs=t.chronicle.choices.length
  }
  ensureGarden(t)
  ensureOrchard(t)
  ensureAerie(t)
  ensureTroupe(t)
  ensureGuilds(t)
}
export function ensureRegion(t) {
  ensureDepths(t)
  ensureSoundings(t)
  ensureSky(t)
  ensureRepairs(t)
  ensureEcology(t)
  updateCreature(t,t.monster)
  if (!t.buildings.some(b=>b.id==='home0')) {
    for(const [id,name,description] of core.filter(b=>b[0].startsWith('home')))t.buildings.push({id,name,description,type:'cottage',level:1})
    for(const p of t.people)if(p.homeId==='cottages')p.homeId=['cottages','home0','home1','home2','home3','home4'][Math.floor((p.id-1)/2)%6]
  }
  ensureEconomy(t)
  if (t.region?.neighbors?.length === 3 && Array.isArray(t.region.travelers)) {
    ensureLore(t)
    ensurePort(t)
    ensureLives(t)
    extendedTown(t)
    return t.region
  }
  const r = t.region = {
    rng: seedNumber(t.seed + ':highroads'), neighbors: [], travelers: [],
    serial: 0, nextDeparture: t.tick + 7, nextDiplomacy: t.tick + 42,
    lastTrade: t.time - 2, deliveries: 0, offers: 0,
  }
  t.ore ??= 3
  const rival = roll(r, 0, 2)
  for (const [i, d] of districts.entries()) {
    const seed = (seedNumber(t.seed) + Math.imul(0x9e3779b9, i + 1)) >>> 0
    const local = { rng: seed }
    let name = choose(local, d.starts) + choose(local, d.ends)
    if (name === t.name) name = 'Old ' + name
    const population = roll(local, 28, 67)
    const n = {
      id: d.id, seed, name, description: d.text, good: d.good, specialty: choose(local, d.wares), landmark: d.landmark,
      population, capacity: population + roll(local, 16, 33), gold: roll(local, 242, 518),
      food: roll(local, 90, 169), wood: roll(local, 42, 95), ore: roll(local, 8, 17),
      prosperity: roll(local, 52, 83), weather: 'Clear', relation: i === rival ? roll(local, -36, -16) : roll(local, 9, 47),
      tradeCount: 0, truceUntil: 0,
    }
    n[n.good] += 44
    r.neighbors.push(n)
  }
  // Preserve the opposing realm's name and the progress of an existing war.
  if (t.war) {
    const n = neighbor(t, t.war.neighborId) || r.neighbors.find(n => n.name === t.war.enemy) || r.neighbors[rival]
    n.name = t.war.enemy
    n.relation = -64
    t.war.neighborId = n.id
  }
  const accessible = openRoutes(t)
  sendCargo(t, accessible[0], true, 6)
  sendCargo(t, accessible[1], false, 11)
  ensureLore(t)
  ensurePort(t)
  ensureLives(t)
  extendedTown(t)
  return r
}

function depart(t, n, inbound, kind, name, cargo, extra, duration) {
  const r = t.region
  const started = t.time
  const ticks = duration ?? roll(r, 9, 16) + (n.id === 'north' ? 3 : 0)
  const journey = {
    id: ++r.serial, from: inbound ? n.id : 'town', to: inbound ? 'town' : n.id,
    kind, name, cargo, started, arrives: (t.tick + ticks) / 12, ...extra,
  }
  r.travelers.push(journey)
  return journey
}
function sendCargo(t, n, inbound, duration) {
  const r = t.region
  const exportGrain = (t.food > 3 * t.population && n.good !== 'food') || n.good === 'wood'
  const good = inbound ? n.good : exportGrain ? 'food' : 'wood'
  const quantity = good === 'ore' ? roll(r, 3, 6) : roll(r, 7, 14)
  const price = good === 'ore' ? 3 : good === 'food' && calendar(t).season === 'Winter' ? 2 : 1
  const unit = inbound ? n.specialty.toLowerCase() : good === 'food' ? 'barley bread' : 'seasoned timber'
  const cargo = quantity + (good === 'food' ? ' crates of ' : ' loads of ') + unit
  const name = choose(r, ['The Red Wagon', 'The Juniper Caravan', 'The Green Cart', 'The Bell Road Traders', 'The Painted Wagon', 'The Blue Caravan'])
  return depart(t, n, inbound, 'caravan', name, cargo, { good, quantity, price, unit }, duration)
}
function commerce(t, n, trip) {
  const incoming = trip.to === 'town'
  const seller = incoming ? n : t, buyer = incoming ? t : n
  const { good, price, unit } = trip
  // Both ledgers change together at delivery. A bad harvest can reduce an
  // order after the wagons have left, but no one can sell the winter reserve.
  const reserve = good === 'food' ? seller.population * 2 : good === 'wood' ? 16 : 0
  const quantity = Math.min(trip.quantity, seller[good] - reserve, Math.floor(buyer.gold / price))
  if (quantity <= 0) { relations(n, -1); return }
  const cost = quantity * price
  seller[good] -= quantity
  buyer[good] += quantity
  seller.gold += cost
  buyer.gold -= cost
  t.ledger.traded += incoming ? -cost : cost
  post(t,'trade',(incoming?'Bought ':'Sold ')+quantity+' '+unit+(incoming?' from ':' to ')+n.name,
    {shipmentId:trip.id,neighborId:n.id,buildingId:'market'})
  t.region.deliveries++
  n.tradeCount++
  n.prosperity = Math.min(100, n.prosperity + 1)
  if (chance(t.region, .52)) relations(n, 1)
  if (t.time - t.region.lastTrade < 1.45) return
  t.region.lastTrade = t.time
  const load = quantity + (good === 'food' ? ' crates of ' : ' loads of ') + unit
  const title = incoming ? 'A caravan from ' + n.name : 'Goods for ' + n.name
  const text = incoming ? trip.name + ' brought ' + load + ' to market for ' + cost + ' gold.' :
    'The merchants of ' + n.name + ' paid ' + cost + ' gold for ' + load + ' from ' + t.name + '.'
  record(t, 'trade', title, text, 'market', person(t,'Merchant').id, { neighborId:n.id })
}

function diplomacy(t, n) {
  const r = t.region
  r.offers++
  let title, text
  if (n.relation < -12 && chance(r,.35)) {
    relations(n,-7)
    title = 'Talks break down'
    text = 'The council of ' + n.name + ' turned down a proposal to share the road tolls. The envoys left before supper.'
    t.nextWar = Math.min(t.nextWar, t.time + 3)
  } else if (n.relation >= 25 && n.food > 2 * n.population + 10 && (t.war || t.food < 2 * t.population)) {
    n.food -= 10
    t.food += 10
    relations(n,5)
    title = 'A gift from ' + n.name
    text = 'The council sent ten baskets of provisions with the envoys. The inn is serving a free supper.'
    mood(t,2)
  } else {
    const before = n.relation
    relations(n,roll(r,6,11))
    title = before < 0 ? 'An olive branch' : 'An accord with ' + n.name
    text = choose(r, [
      'Delegates from ' + n.name + ' and ' + t.name + ' agreed to keep the roads open through winter.',
      'The two councils will share the cost of repairing the old river crossing near ' + n.name + '.',
      'The reeve and the envoys of ' + n.name + ' exchanged maps and promised safe passage to travellers.',
    ])
    n.prosperity = Math.min(100,n.prosperity+2)
  }
  record(t,'society',title,text,'castle',null,{ neighborId:n.id })
}
function arrivalOfSettler(t,n,trip) {
  if (trip.to !== 'town') {
    if (n.population === n.capacity) {
      n.capacity += 3
      n.gold = Math.max(0,n.gold-20)
    }
    n.population++
    relations(n,1)
    return
  }
  if (t.population >= t.capacity || n.population < 15) return
  const p = settle(t,trip.job)
  n.population--
  p.origin = n.id
  p.story = 'Grew up in ' + n.name + '. ' + choose(t.region,dreams)
  const friend = choose(t.region,t.people.filter(q => q.id !== p.id && q.age > 17))
  connect(p,friend,'Friend')
  relations(n,2)
  const home=t.rebuilding?null:lodging(t,friend)
  if(home)p.homeId=home.id
  record(t,'growth','A new neighbour',p.name + ', a ' + p.job.toLowerCase() + ' from ' + n.name + ', has settled '+(home?'at '+home.name:'on Willow Row')+'.',p.homeId,p.id,{neighborId:n.id})
}

function neighboringEconomies(t) {
  const r = t.region, {season,day} = calendar(t)
  for (const n of r.neighbors) {
    const atWar = n.id === t.war?.neighborId
    n.weather = chance(r, .56) ? t.weather : choose(r, season === 'Winter' ? ['Clear','Mist','Snow'] : ['Clear','Clear','Mist','Rain','Storm'])
    const hardship = (n.weather === 'Storm' ? 4 : 0) + (atWar ? 6 : 0)
    const yieldBonus = n.good === 'food' ? 6 : 0
    n.food = clamp(n.food + yieldBonus + (season === 'Winter' ? -5 : 3) + roll(r,-3,4) - hardship, 0, n.population * 6)
    n.wood = clamp(n.wood + (n.good === 'wood' ? 5 : 0) + roll(r,-1,2) - (atWar ? 4 : 0),0,240)
    n.ore = clamp(n.ore + (n.good === 'ore' ? 2 : 0) - (atWar ? 1 : 0),0,110)
    const prosperity = 70 + (n.food >= n.population * 2 ? 7 : -8) + Math.round(n.relation / 10)
    n.prosperity = clamp(n.prosperity + Math.round((prosperity-n.prosperity)*.22) + roll(r,-3,3) - hardship, 0, 100)
    n.gold = clamp(n.gold + Math.round((540 - n.gold) * .02 + (n.prosperity - 66) * .16) + roll(r,-4,5) - (atWar ? 15 : 0), 0, 2400)
    if (day === 1 && n.population > 20 && chance(r,atWar ? .78 : .31)) n.population--
    if (day%3 === 1 && !atWar && n.population < n.capacity && n.prosperity >= 60 && chance(r,.31)) n.population++
    if (day%4 === 2 && !atWar) relations(n,roll(r,-5,2))
  }
}
function regionStep(t) {
  const r = t.region
  for (const trip of [...r.travelers]) {
    if (trip.arrives > t.time + 1e-8) continue
    r.travelers.splice(r.travelers.indexOf(trip),1)
    const n = neighbor(t,trip.from === 'town' ? trip.to : trip.from)
    if (t.war?.neighborId === n.id && trip.kind !== 'migrants') continue
    if (trip.kind === 'caravan') commerce(t,n,trip)
    if (trip.kind === 'envoy') diplomacy(t,n)
    if (trip.kind === 'migrants') arrivalOfSettler(t,n,trip)
  }
  if (r.travelers.length && t.tick < r.nextDeparture) return
  const available = openRoutes(t)
  const quiet = available.filter(n => !r.travelers.some(v => v.from === n.id || v.to === n.id))
  const n = choose(r,quiet.length ? quiet : available)
  if (t.tick >= r.nextDiplomacy) {
    depart(t,n,chance(r,.5),'envoy',n.name + ' delegation','Letters bearing the council seal',{})
    r.nextDiplomacy = t.tick + roll(r,66,108)
  } else {
    const wantsSupplies = n.good === 'food' ? t.food < t.population*2 : n.good === 'wood' ? t.wood < 55 : t.ore < 6
    sendCargo(t,n,wantsSupplies || chance(r,.38))
  }
  r.nextDeparture = t.tick + roll(r,6,10)
}

function truce(t) {
  const n = neighbor(t,t.war.neighborId)
  n.truceUntil = t.time + 16
  n.relation = Math.max(-13,n.relation + 35)
  record(t, 'war', 'Peace returns', 'The envoys of ' + t.war.enemy + ' signed a truce at Highkeep. The market road is open once more.', 'castle', null, { neighborId:n.id })
  t.war = null
  t.nextWar = t.time + roll(t, 9, 17)
  mood(t, 6)
}
function border(t) {
  if (!t.war) {
    if (t.time < t.nextWar) return
    const r = t.region
    const candidates = r.neighbors.filter(n => n.truceUntil <= t.time)
    const rival = candidates.sort((a,b) => a.relation-b.relation)[0]
    if (!rival) { t.nextWar = t.time+2; return }
    if (rival.relation > 18) {
      // Established friendships can prevent a conflict altogether.
      relations(rival,-10)
      t.nextWar = t.time + 4
      depart(t,rival,false,'envoy','Highkeep envoys','A proposal to settle a border dispute',{})
      return
    }
    const enemy = rival.name
    const reason = choose(r,districts.find(d => d.id===rival.id).disputes)
    relations(rival,-37)
    rival.prosperity = Math.max(0,rival.prosperity-8)
    r.travelers = r.travelers.filter(v => v.kind==='migrants' || (v.from!==rival.id && v.to!==rival.id))
    const name = choose(t, ['The War of Two Banners', 'The Battle of the Ford', 'The War of the Three Hills', 'The Valley War'])
    const description = enemy[0].toUpperCase() + enemy.slice(1) + ' ' + reason + '. Trade suffers while the watch holds the gates.'
    t.war = { name, enemy, description, neighborId:rival.id, strength: roll(t, 7, 11) + Math.floor(rival.prosperity/50), started: t.time }
    t.war.maxStrength = t.war.strength
    mood(t, -6)
    record(t, 'war', name, description, 'castle', null, { neighborId:rival.id })
    t.nextParty = Math.min(t.nextParty, t.time + .25)
    return
  }
  const ward = protectedNow(t)
  const guards = t.people.filter(p => p.job === 'Guard').length
  t.war.strength -= ward ? 6 : 1 + Math.floor(guards / 3) + roll(t, 0, building(t, 'castle').level)
  if (t.war.strength <= 0) return truce(t)
  if (ward) {
    record(t, 'magic', 'A wall of light', 'The ward shimmered above Highkeep. The host of ' + t.war.enemy + ' fell back without a fight.', 'castle', null, { neighborId:t.war.neighborId })
  } else {
    const gold = Math.min(t.gold, roll(t, 8, 15))
    t.gold -= gold
    mood(t, -2)
    record(t, 'war', 'The watch holds firm', 'Highkeep spent ' + gold + ' gold provisioning the watch. Scouts report the enemy is weakening.', 'castle', person(t, 'Guard').id, { neighborId:t.war.neighborId })
  }
}

const expansionLore=[
  'The dyer hangs bolts of cloth beneath a narrow lean-to. Rain makes the cobbles run blue.',
  'A round stone croft with a snug thatched roof. Neighbours say the fire never goes out.',
  'The old hoist over the hayloft still carries sacks of grain up from the road.',
  'An oriel window lights the bookbinder’s desk. A striped awning keeps the sun off the vellum.',
  'Two gables share a chimney and a single hearth. The children have claimed the whole loft.',
  'Oak casks wait outside the cooperage. A little cupola draws steam from the workshop.',
  'Freshly fired jars cool beneath a barrel roof while the potter tends the kiln.',
  'The watch keeps a lamp burning in this tiny stone lookout under a copper spire.',
  'A pair of bent oak beams supports the low eaves. A wagon wheel marks the door.'
]
const cottageNames = ['Applecross', 'Wren House', 'Honeysuckle', 'Fernbank', 'Primrose', 'Thimble End', 'Moon Hollow', 'Bumblebrook', 'Foxglove Cottage']
function growth(t) {
  if (t.time < t.nextBuild || t.war || t.gold < 55 || t.wood < 24 || t.food < t.population * 1.25) return
  const count = t.buildings.filter(b => b.id.startsWith('cottage-')).length
  const makeHouse = count < cottageNames.length && (count < 2 || t.capacity - t.population < 5 || chance(t, .46))
  const upgrade = t.buildings.filter(b => b.type !== 'cottage' && !['ruins', 'cottages'].includes(b.id) && b.level < 4)
  if (makeHouse || (upgrade.length === 0 && count < cottageNames.length)) {
    const id = 'cottage-' + (count + 1)
    const name = choose(t, cottageNames.filter(n => !t.buildings.some(b => b.name === n)))
    t.buildings.push({ id, name, level: 1, type: 'cottage', description: expansionLore[count] })
    t.capacity += 4
    t.gold -= 35
    t.wood -= 20
    const a = settle(t, count % 2 ? 'Farmer' : choose(t, ['Baker', 'Smith', 'Weaver', 'Merchant']), id)
    const b = settle(t, count % 2 ? choose(t, ['Carpenter', 'Guard', 'Ranger', 'Woodcutter']) : 'Farmer', id)
    connect(a, b, 'Spouse')
    record(t, 'growth', name + ' is complete', first(a) + ' and ' + first(b) + ' have moved into a new cottage. The town spent 20 timber and 35 gold on their home.', id, a.id, { otherId: b.id })
    t.nextBuild = t.time + roll(t, 3, 5)
    mood(t, 2)
  } else if (upgrade.length) {
    const b = choose(t, upgrade)
    b.level++
    t.gold -= 45
    t.wood -= 18
    const improvements = {
      castle: 'A new watch post strengthens the town’s defences.', mill: 'New millstones produce more flour each day.',
      farm: 'Freshly cleared fields will yield a bigger harvest.', smithy: 'A better forge helps the watch repel monsters.',
      inn: 'More beds mean more income from travellers.', chapel: 'The dawn bell now restores more favour.',
      market: 'A second row of stalls brings in more coin.', wizard: 'The mages can draw more favour from the stars.',
    }
    record(t, 'growth', b.name + ' expands', improvements[b.id] + ' The builders used 18 timber and 45 gold.', b.id, person(t, 'Carpenter').id)
    t.nextBuild = t.time + roll(t, 3, 5)
  } else t.nextBuild = t.time + 12
}
// Keep event prose readable without links to residents who have moved away.
// Essential trades take on an apprentice. Other vacancies leave room for a
// birth or a new neighbour, even after every house has been built.
function retirement(t) {
  const elder = t.people.find(p => p.age >= 75 + seedNumber(p.name) % 7)
  if (!elder) return
  const { id, name, age, job, homeId, buildingId } = elder
  const host = choose(t.region,openRoutes(t))
  const destination = host.name
  depart(t,host,false,'migrants',name,'Household goods and keepsakes',{})
  t.retired ??= []
  t.retired.unshift({ id, name, age, job, time: t.time, destination })
  if (t.retired.length > 60) t.retired.pop()
  t.people.splice(t.people.indexOf(elder), 1)
  t.population = t.people.length
  for (const p of t.people) {
    if (!p.relations.some(r => r.id === id)) continue
    p.memory = name + ' retired to ' + destination + '. We still write to one another.'
    p.relations = p.relations.filter(r => r.id !== id)
  }
  for (const e of t.events) {
    if (e.personId === id) { e.retiredName = name; delete e.personId }
    if (e.otherId === id) { e.retiredOther = name; delete e.otherId }
  }
  const minimum = job === 'Farmer' ? Math.ceil(t.population / 5) : founders.filter(j => j === job).length
  let text = name + ' retired to ' + destination + ' after a lifetime as ' + (job === 'Innkeeper' ? 'an ' : 'a ') + job.toLowerCase() + '.'
  let apprentice
  if (t.people.filter(p => p.job === job).length < minimum || t.capacity - t.population > 3 || chance(t, .4)) {
    apprentice = settle(t, job, homeId)
    apprentice.age = roll(t, 19, 32)
    apprentice.story = 'Learned the trade from ' + name + '. ' + choose(t, dreams)
    const neighbour = choose(t, t.people.filter(p => p.age >= 18 && p.id !== apprentice.id))
    connect(apprentice, neighbour, 'Friend')
    text += ' The work now falls to ' + apprentice.name + '.'
  }
  record(t, 'society', 'A fond farewell', text, buildingId, apprentice?.id, { retiredName: name, neighborId:host.id })
}

function economy(t) {
  const { season } = calendar(t)
  const workers = {}
  for (const p of t.people) workers[p.job] = (workers[p.job] || 0) + 1
  const level = id => building(t, id).level
  const seasonFactor = { Spring: 1, Summer: 1.1, Autumn: 1.23, Winter: .33 }[season]
  const weatherFactor = { Clear: 1, Rain: 1.13, Storm: .69, Mist: .96, Snow: .86 }[t.weather]
  const crops = (workers.Farmer * 3.65 + level('farm') * 2) * seasonFactor * weatherFactor * (t.ecology.irrigation||1)
  const produced = Math.round(crops * (t.harvestUntil > t.time ? 1.8 : 1) + workers.Fisher * 2 * (t.ecology.fish/100) + workers.Beekeeper * 2 + level('mill') * 1.5)
  const eaten = Math.round(t.population * .86)
  const lumber = Math.round((workers.Woodcutter * 3 + workers.Carpenter * 1.5 + roll(t, 0, 3)) * Math.min(1, t.ecology.forest/74))
  const metal = Math.min(t.ore,workers.Smith)
  const crownDues = Math.round(t.gold * (t.war ? .026 : .011))
  const income = metal*4 + Math.round((workers.Merchant * 5 + workers.Smith * 3 + workers.Weaver * 2 + level('market') * 4 + level('inn') * 2 + t.heroes.length * 2) * (t.war ? .54 : 1))
  const upkeep = t.buildings.reduce((sum, b) => sum + b.level - 1, 0)
  t.ore -= metal
  t.gold += income
  post(t,'trade','Crafts, market stalls and lodging',{buildingId:'market'})
  // Pay for public buildings and dues separately from residents' actual pay.
  const expenses = Math.min(t.gold,Math.round(t.population*.07 + upkeep*.7) + crownDues + (t.war ? 6 : 0))
  t.gold -= expenses
  post(t,'upkeep','Crown dues and public upkeep',{buildingId:'castle'})
  t.wood += lumber
  t.food += produced
  post(t,'harvest','Farm, fishery and woodcutters',{buildingId:'farm'})
  const supply = t.food-eaten
  const price = supply < t.population ? 3 : supply < t.population * 3 ? 2 : 1
  let traded = 0
  if (supply < t.population * 1.9 && t.gold >= price) {
    const bought = Math.min(Math.floor(t.gold / price), Math.ceil(t.population * 2.35) - supply)
    t.gold -= bought * price
    t.food += bought
    traded = -bought * price
    record(t, 'trade', 'Grain from the lowlands', 'The market bought ' + bought + ' food for ' + bought * price + ' gold to keep the larders stocked.', 'market', person(t, 'Merchant').id)
  } else if (!t.war && supply > t.population * 5.5) {
    const sold = Math.min(supply - t.population * 5, roll(t, 12, 28))
    traded = Math.ceil(sold * .65)
    t.gold += traded
    t.food -= sold
    post(t,'trade','Surplus grain sold to a riverboat',{buildingId:'market'})
    if (chance(t, .45)) record(t, 'trade', 'A riverboat calls', 'The market sold ' + sold + ' surplus food to a passing barge for ' + traded + ' gold.', 'market', person(t, 'Merchant').id)
  }
  const served=payHouseholds(t,eaten,price)
  t.ledger = { income:income+t.households.food+t.households.rent, expenses:expenses+t.households.pay,
    produced, eaten:served, lumber, traded, price }
  if (served < eaten) {
    mood(t, -9)
    record(t, 'trade', 'Empty cupboards', 'Supper was thin tonight. The innkeepers have set up a soup kitchen in the square.', 'market')
  }
  if (t.wood > 200) {
    t.gold += Math.floor((t.wood - 200) / 3)
    t.wood = 200
    post(t,'trade','Timber for the shipyards',{buildingId:'market'})
  }
  if(t.food > Math.round(t.population * 6.5)) {
    t.food = Math.round(t.population * 6.5)
    post(t,'harvest','Surplus beyond granary capacity',{buildingId:'mill'})
  }
  if (t.gold > 2000) {
    t.gold -= 150
    mood(t, 3)
    record(t, 'trade', 'A gift to the town', 'With the treasury full, the reeve spent 150 gold repairing bridges and paving old lanes.', 'castle')
  }
  const target = t.food < t.population ? 49 : t.war ? 61 : t.monster ? 70 : 83
  mood(t, Math.round((target - t.happiness) * .22) + roll(t, -2, 1))
  t.favor = Math.min(100, t.favor + 3 + level('chapel') + level('wizard'))
  const incoming = t.region.travelers.filter(v => v.kind === 'migrants' && v.to === 'town').length
  if (t.population + incoming < t.capacity && t.happiness >= 68 && t.food > t.population * 2 && !t.war && t.time > 3 && chance(t, .28)) {
    const from = choose(t.region,openRoutes(t).filter(n => n.population > 16))
    if (from) {
      const job = choose(t.region,['Farmer','Fisher','Merchant','Herbalist','Weaver','Guard','Ranger'])
      depart(t,from,true,'migrants','A ' + job.toLowerCase() + ' from ' + from.name,'A trunk of family belongings',{job})
    }
  }
  growth(t)
}
function weather(t) {
  const { season, day } = calendar(t)
  const last = t.weather
  const options = {
    Spring: ['Clear', 'Clear', 'Clear', 'Rain', 'Rain', 'Mist', 'Storm'],
    Summer: ['Clear', 'Clear', 'Clear', 'Clear', 'Clear', 'Rain', 'Storm'],
    Autumn: ['Clear', 'Clear', 'Rain', 'Rain', 'Mist', 'Mist', 'Storm'],
    Winter: ['Clear', 'Clear', 'Mist', 'Snow', 'Snow', 'Snow'],
  }
  t.weather = t.rebuilding?choose(t, options[season]):forecast(t).weather
  if (day === 1) {
    const note = {
      Spring: 'Green shoots are pushing through the soil. The farmers are back in the fields.',
      Summer: 'Long bright days ripen the barley. The river is busy with traders.',
      Autumn: 'The harvest has begun. The mill will run until long after dark.',
      Winter: 'A hard frost slows the harvest. The town will draw on its grain stores.',
    }[season]
    record(t, 'weather', season + ' arrives', note, 'farm')
    if (season === 'Spring') {
      for (const p of t.people) {
        p.age++
        if (p.job === 'Child' && p.age >= 18) {
          p.job = choose(t, founders)
          p.buildingId = jobs[p.job][0]
        }
      }
    }
  } else if (last !== t.weather && (t.weather !== 'Clear' || last === 'Storm')) {
    const reports = {
      Clear: ['A break in the clouds', 'The storm has passed. Doors open along Willow Row and the market fills again.'],
      Rain: ['A welcome rain', 'Gentle rain falls on the barley. The farm expects a larger harvest.'],
      Storm: ['Thunder in the valley', 'The wind rattles the shutters. The farmers are bringing in what they can before the storm.'],
      Mist: ['Morning mist', 'A silver mist drifts up from the river, softening the bells of Highkeep.'],
      Snow: ['A blanket of snow', 'Snow gathers on the rooftops. The inn is serving hot spiced cider.'],
    }
    if (t.weather === 'Storm') {
      const repairs = Math.min(t.wood, roll(t, 8, 16))
      t.wood -= repairs
      reports.Storm[1] = 'The wind tore tiles from the mill. Carpenters used ' + repairs + ' timber to shore up the roof.'
    }
    record(t, 'weather', ...reports[t.weather], t.weather === 'Storm' ? 'mill' : 'farm')
  }
}
function magic(t) {
  const mage = spellcaster(t)
  const spell = choose(t, ['aurora', 'comet', 'bloom', 'rift', 'lightning'].filter(s => s !== t.lastSpell))
  t.lastSpell = spell
  let title, text, site = 'wizard'
  if (spell === 'aurora') {
    title = 'The sky blooms'
    text = 'Ribbons of violet fire unfurled above Starfall Tower. The chapel gathered 12 favour from the light.'
    t.favor = Math.min(100, t.favor + 12)
  } else if (spell === 'comet') {
    title = 'A star falls to earth'
    text = first(mage) + ' caught a falling star in a glass jar. The guild paid 23 gold for a single spark.'
    t.gold += 23
  } else if (spell === 'bloom') {
    title = 'A midnight harvest'
    text = 'One whispered word from ' + first(mage) + ' turned every blossom to fruit. The farmers gathered 24 food.'
    t.food += 24
    site = 'farm'
  } else if (spell === 'rift') {
    title = 'The old gate opens'
    text = 'A blue rift tore through the Elder Ruins. Something on the other side answered the ringing of the bells.'
    site = 'ruins'
    if (!t.monster) t.nextMonster = Math.min(t.nextMonster, t.time + .5)
  } else {
    title = 'Lightning in a bottle'
    text = first(mage) + ' drew lightning down the spire and lit every lantern in ' + t.name + '. Spirits rose across the valley.'
    mood(t, 5)
  }
  if (!text.includes(first(mage))) text = first(mage) + ' cast a spell from Starfall Tower. ' + text
  record(t, 'magic', title, text, site, mage.id, { spell })
  t.nextSpell = t.time + roll(t, 3, 7)
}
function festival(t) {
  const [name, job, site, story] = {
    Spring: ['The blossom fair', 'Beekeeper', 'farm', 'wove a garland big enough to crown the oldest oak.'],
    Summer: ['Midsummer lights', 'Bard', 'market', 'led a procession of floating lanterns down to the water.'],
    Autumn: ['Harvest supper', 'Baker', 'mill', 'baked a golden loaf long enough to reach across the square.'],
    Winter: ['The longest night', 'Priest', 'chapel', 'lit the first of a hundred candles against the cold.'],
  }[calendar(t).season]
  const host = person(t, job)
  if (t.gold >= 25 && t.food >= t.population * 2 && !t.war) {
    t.gold -= 25
    t.food -= 14
    mood(t, 7)
    t.favor = Math.min(100, t.favor + 7)
    record(t, 'society', name, host.name + ' ' + story + ' The town spent 25 gold and 14 food on the feast.', site, host.id)
  } else {
    mood(t, 3)
    record(t, 'society', name, 'The feast was set aside in these hard times. ' + first(host) + ' gathered the neighbours for songs by the fire instead.', 'inn', host.id)
  }
}
function market(t) {
  const seller = choose(t, t.people.filter(p => ['Baker', 'Smith', 'Merchant', 'Brewer', 'Weaver', 'Beekeeper'].includes(p.job)))
  const wares = { Baker: 'honey cakes', Smith: 'silver buckles', Merchant: 'spiced tea', Brewer: 'amber ale', Weaver: 'woollen blankets', Beekeeper: 'wildflower honey' }
  const profit = t.war ? roll(t, 2, 5) : roll(t, 6, 14)
  t.gold += profit
  record(t, 'trade', choose(t, ['Market day', 'A good day for trade', 'Brisk business']), first(seller) + ' sold the last of the ' + wares[seller.job] + ' to ' + choose(t, ['a passing caravan', 'a band of pilgrims', 'the river merchants', 'a royal courier']) + ' for ' + profit + ' gold.', 'market', seller.id)
}

export function createTown(seed = 1234, name = 'Mossmere', generation=4) {
  const t = {
    name, seed, rng: seedNumber(seed), time: 0, tick: 0, serial: 0, lastPerson: 0, lastParty: 0,
    population: 0, capacity: 40, gold: 315, food: 162, wood: 64, happiness: 86, favor: 80,
    people: [], retired: [], heroes: [], events: [], relics: [], expeditions: 0,
    chronicle: {version:generation, choices:[], seasons:[]},
    ...(generation===2?{rebuilding:true}:{}),
    ...(generation<4?{beforeFourth:true}:{}),
    buildings: core.map(([id, name, description]) => ({ id, type: id.startsWith('home') ? 'cottage' : id, name, description, level: 1 })),
    war: null, monster: null, weather: 'Clear', harvestUntil: 0, wardUntil: 0,
    nextBuild: 1.5, nextSpell: .5, nextParty: 3, nextMonster: 2, nextWar: 6,
    ledger: { income: 25, expenses: 21, produced: 39, eaten: 33, lumber: 10, traded: 0, price: 1 },
  }
  t.nextMonster = roll(t, 3, 6) / 2
  t.nextWar = roll(t, 5, 9)
  const roles = [...founders]
  while (roles.length) settle(t, roles.splice(roll(t, 0, roles.length - 1), 1)[0])
  for (let i = 0; i < t.people.length; i += 2) {
    const a = t.people[i], b = t.people[i + 1]
    const home=['cottages','home0','home1','home2','home3','home4'][(i/2+seedNumber(seed))%6]
    a.homeId=b.homeId=home
    if (i < 14) b.age = clamp(a.age + roll(t, -8, 8), 18, 72)
    connect(a, b, i < 8 ? 'Spouse' : i < 14 ? 'Sweetheart' : i < 18 ? 'Rival' : 'Friend')
    connect(b, t.people[(i + 2) % t.people.length], 'Friend')
  }
  // The opening balances include the morning's actual production, payroll,
  // bread sales and inn receipts. No daily history is invented before play.
  ensureEconomy(t)
  t.food+=39
  t.wood+=10
  post(t,'harvest','Farm, fishery and woodcutters',{time:-2/24,buildingId:'farm'})
  payHouseholds(t,33,1,-2/24)
  const baker = person(t, 'Baker')
  const scholar = person(t, 'Scholar')
  // The chronicle opens at eight, with three entries from earlier that morning.
  record(t, 'growth', 'A new spring', 'The first bells of spring rang out over ' + name + '. Thirty-eight neighbours gathered in the square.', 'castle', null, {time: -2/24})
  record(t, 'magic', 'A light in the ruins', scholar.name + ' spotted a glow beneath the Elder Ruins. The old gates are stirring again.', 'ruins', scholar.id, { spell: 'rift', time: -(95-seedNumber(seed)%27)/1440 })
  t.gold+=12
  record(t, 'trade', 'The market opens', baker.name + ' brought the first honey loaves to market. The stalls earned 12 gold before breakfast.', 'market', baker.id, {time: -(47-seedNumber(seed+'market')%31)/1440})
  arrival(t, true)
  t.ledger.income=t.book.day.income
  t.ledger.expenses=t.book.day.expenses
  t.ledger.traded=t.book.day.trade
  ensureRegion(t)
  ensureLore(t)
  rememberSeason(t)
  return t
}
function rememberSeason(t){
  if(!t.chronicle)return
  const {seasons}=t.chronicle
  const opened=t.harbour.buildings.filter(b=>b.phase==='open').length
  seasons.unshift({
    time:t.time,people:t.population,gold:t.gold,places:t.buildings.length+opened,
    relics:t.depths.relics.length,forest:Math.round(t.ecology.forest),weather:t.weather,
    title:t.war?.name||t.monster?.name||t.events[0]?.title||t.name
  })
  if(seasons.length>100)seasons.length=100
}
export function bless(t, power) {
  ensureRegion(t)
  if (!['harvest', 'ward'].includes(power) || t.favor < powerCost || t[power + 'Until'] > t.time) return false
  t.chronicle?.choices.push([t.time,power])
  t.favor -= powerCost
  t[power + 'Until'] = t.time + 3
  if (power === 'harvest') {
    t.food += 30
    record(t, 'magic', 'Blessing of the harvest', 'Golden light flooded the fields. The granary gained 30 food and the next three days will bring richer harvests.', 'farm', null, { spell: 'harvest' })
  } else {
    record(t, 'magic', 'A ward over ' + t.name, 'A shimmering shield rose over the rooftops. For three days it will turn back monsters and weaken enemy forces.', 'castle', null, { spell: 'ward' })
    if (t.monster) {
      t.monster.health -= 3
      if (t.monster.health <= 0) banish(t, 'The shining ward')
    }
    if (t.war) {
      t.war.strength -= 4
      if (t.war.strength <= 0) truce(t)
    }
  }
  mood(t, 2)
  return true
}
function step(t) {
  ensureEcology(t)
  ensureLore(t)
  const hour = (8 + 2 * t.tick) % 24
  if (hour === 0) {
    closeBooks(t)
    weather(t)
    neighboringEconomies(t)
  }
  if(!t.rebuilding)climateStep(t,hour,record)
  if (hour === 6) {
    if (calendar(t).day % 3 === 1) retirement(t)
    if(!t.rebuilding)rehouse(t,record)
    riverDay(t,calendar(t).season,record)
    economy(t)
  }
  if (hour === 8) border(t)
  if (hour === 12 || (hour === 18 && chance(t, .4))) friendship(t)
  if (hour === 16 && (t.time < 1 || (t.time - t.region.lastTrade > .86 && chance(t, .24)))) market(t)
  if (hour === 20 && t.time >= t.nextSpell) magic(t)
  if (hour === 18 && calendar(t).day === 8) festival(t)
  if (!t.monster && t.time >= t.nextMonster) spawnMonster(t)
  if (t.monster) {
    updateCreature(t,t.monster)
    raid(t)
    updateCreature(t,t.monster)
  }
  regionStep(t)
  heroStep(t)
  routines(t, hour)
  practise(t,hour,record,connect)
  post(t,'magic','Work at Starfall Tower')
  portStep(t,hour,{record,post})
  if(!t.rebuilding)wildStep(t,hour,{record,post,connect})
  livesStep(t,hour,{record,connect,post})
  // Inner lives and emergent tales only read the town and write their own state.
  psycheStep(t,hour)
  talesStep(t,hour)
  if(!t.rebuilding){
    workshopStep(t,hour,{record,connect,post})
    calendarStep(t,hour,{record,connect,post})
    if(!t.beforeFourth)troupeStep(t,hour,{record,connect})
    indoorStep(t,hour,{record,connect,post})
    if(!t.beforeFourth){
      gardenStep(t,hour,{record,connect,post})
      aerieStep(t,hour,{record,activityWindows})
      orchardStep(t,hour)
      guildStep(t,hour)
    }
  }
  stepSoundings(t)
  stepSky(t)
  stepRepairs(t)
  if(t.tick%144===0)rememberSeason(t)
}
export function advance(t, days) {
  if (!t.region?.neighbors || !t.book || !t.harbour || !t.lives || !t.depths || !t.soundings || !t.sky || !t.repairs || (!t.rebuilding&&(!t.climate||!t.indoors||!t.wilds||!t.festivals||!t.workshops||(!t.beforeFourth&&(!t.garden||!t.aerie||!t.troupe||!t.orchard||!t.guilds))))) ensureRegion(t)
  if (!Number.isFinite(days) || days <= 0) return []
  const before = t.serial
  const target = t.time + days
  const targetTick = Math.floor(target * 12 + 1e-8)
  while (t.tick < targetTick) {
    t.time = ++t.tick / 12
    step(t)
  }
  t.time = Math.max(t.tick / 12, target)
  return before < t.serial ? t.events.slice(0, t.serial - before).reverse() : []
}
