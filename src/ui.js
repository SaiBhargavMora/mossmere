import {skyPanel,skyLink} from './skyLifePanel.js'
import {instrumentPanel,playCall} from './skySanctumPanel.js'
import {repairsPanel,repairLink} from './reweavePanel.js'
import {vaultHeading,vaultLife,vaultPanel} from './tidePanel.js'
import {treasures} from './tideVault.js'
import {seaPlan} from './soundings.js'
import {soundingsPanel,voyageStatus} from './soundingsPanel.js'
import {guildOf,guildRoster} from './guildLife.js'
import {guildPanel,guildLink,artisanLink,guildHeading,guildVisitors} from './guildLifePanel.js'
import {denPanel,denLinks} from './denmarksPanel.js'
import {orchardPanel} from './heirloomPanel.js'
import {calendarPanel} from './calendarPanel.js'
import {entriesFor} from './personalJournal.js'
import {climatePanel,updateEclipseWatch} from './weatherPanel.js'
import {workshopPanel,workshopSummary,craftSummary} from './workshopPanel.js'
import {wildsPanel} from './wildsPanel.js'
import {places,roomHeading,roomLife,roomPanel} from './roomsPanel.js'
import {DoorOpen,Beer,CalendarDays,Cake,Music,PartyPopper,CloudSnow,FlaskConical,Spool,Drama} from 'lucide'
import {magicSchool} from './magicSchool.js'
import {memoryCode,canRevisit,historyPanel} from './memories.js'
import {Watch} from './watch.js'
import {Aperture,SkipForward,SkipBack,Bookmark,Shuffle,ListVideo} from 'lucide'
import {livesPanel,lifeSummary} from './livesPanel.js'
import {talesPanel,mindsPanel,innerLife} from './talesPanel.js'
import {portPanel} from './portPanel.js'
import {makePerson} from './actors.js'
import {depthPanel,roomIcon,expeditions} from './depthPanel.js'
import {Orbit,Anchor,Droplets,ArrowDownToLine,ArrowUpToLine,Ship,BookHeart,Castle as Tower} from 'lucide'
import {landscapePanel} from './ecology.js'
import { createElement, Hammer, Castle, UsersRound, Heart, Coins, Wheat, Trees, Sun, Moon, CloudRain, CloudLightning, CloudFog, ArrowRight, Star, Snowflake, CloudSun, MoonStar, Sunrise, Sunset, Sparkles, Hand, ChevronsRight, MountainSnow, BadgeCheck, CircleHelp, House, Wind, Leaf, Sword, ScrollText, BookOpen, Store, Church, Anvil, Flower2, Bird, TentTree, LandPlot, Shield, ShieldCheck, ShieldPlus, Swords, Crown, Settings, X, Play, Pause, Plus, Minus, ChevronRight, ChevronDown, ChevronLeft, ChevronUp, Focus, LocateFixed, Compass, Volume2, VolumeX, RotateCcw, ZoomIn, ZoomOut, Gem, Coins as Coin, PawPrint, MapPinned, Eye, EyeOff, SlidersHorizontal, ArrowLeft, Dice5, Search, Check, LockKeyhole, Maximize, Minimize, WandSparkles, Landmark, Hourglass, HandCoins, SunMedium, Flame, Scroll, Sprout, Map, Footprints, Sparkle, ShieldAlert } from 'lucide'
import {calendar,bless,powerCost} from './sim.js'
import {portrait} from './portrait.js'
import './style.css'
import {archivePanel,bindArchive} from './townArchivePanel.js'
import {Camera,Link2,Feather,Telescope} from 'lucide'
import {vistaControls,vistaStatus,directory,atlasPanel,postcard} from './scenery.js'
import {gardenPanel} from './gardenPanel.js'
import {troupePanel} from './troupePanel.js'
import {aeriePanel} from './aeriePanel.js'
import {relationshipPanel} from './relationships.js'
import {economyPanel} from './economy.js'
import {legends,connections,illustrate} from './legends.js'
import {speciesLabel} from './lore.js'
import {behavior} from './species.js'
const icons={SkipBack,Bookmark,Shuffle,ListVideo,Telescope,Camera,Link2,Feather,DoorOpen,Beer,CalendarDays,Cake,Music,PartyPopper,CloudSnow,FlaskConical,Spool,Drama,Aperture,SkipForward,Orbit,Anchor,Droplets,ArrowDownToLine,ArrowUpToLine,Ship,BookHeart,Tower,Hammer,Castle,UsersRound,Heart,Coins,Wheat,Trees,Sun,Moon,CloudRain,CloudLightning,CloudFog,Star,Snowflake,CloudSun,MoonStar,Sunrise,Sunset,Sparkles,Hand,ChevronsRight,MountainSnow,BadgeCheck,CircleHelp,House,Wind,Leaf,Sword,ScrollText,BookOpen,Store,Church,Anvil,Flower2,Bird,TentTree,LandPlot,Shield,ShieldCheck,ShieldPlus,Swords,Crown,Settings,X,Play,Pause,Plus,Minus,ChevronRight,ChevronDown,ChevronLeft,ChevronUp,Focus,LocateFixed,Compass,Volume2,VolumeX,RotateCcw,ZoomIn,ZoomOut,Gem,Coin,PawPrint,MapPinned,Eye,EyeOff,SlidersHorizontal,ArrowLeft,Dice5,Search,Check,LockKeyhole,Maximize,Minimize,WandSparkles,Landmark,Hourglass,HandCoins,SunMedium,Flame,Scroll,Sprout,Map,Footprints,Sparkle,ShieldAlert,ArrowRight}
const icon=(i,size=19,cls='')=>createElement(icons[i]||Star,{width:size,height:size,'stroke-width':1.65,class:cls,'aria-hidden':'true'}).outerHTML
const skyKinds=['whale','calf','airship','skyport','skycity']
const skyName=(s,key)=>({whale:s.name,calf:s.childName,skyport:s.portName,skycity:s.cityName,airship:s.ship})[key]
function choirNav(){
  return `<button class="outside" data-act="surface">${icon('ArrowLeft',17)}Town</button>
    <button class="choose-room" data-act="instrument">${icon('Music',19)}<span>Choir of Tides</span>${icon('ChevronDown',14)}</button>
    <button data-act="sky" data-tip="The sky post" aria-label="The sky post">${icon('Wind',19)}</button>`
}
function choirLife(t,room){
  const jobs=[['voices','BookOpen'],['organ','Music'],['sphere','Orbit'],['atlas','Map']]
  const objects=jobs.map(([key,mark])=>{
    const o=room.exhibits.get(key)?.userData
    return o?`<button data-act="instrument:${key}">${icon(mark,17)}<span><b>${escape(o.name)}</b><small>${escape(t.sky.keepers[o.keeper].name)}</small></span>${icon('ChevronRight',14)}</button>`:''
  })
  const n=t.sky.songs.length
  return `<button class="room-title" data-act="instrument">${icon('Wind',17)}<span>${escape(room.era.name)}</span>${icon('ChevronRight',14)}</button>
   <div class="room-names">${objects.join('')}</div>
   <button class="floor-switch" data-act="${n?'hearCall:'+(n-1):'sky'}">${icon(n?'Volume2':'Wind',16)}${n?'Hear the latest song':'The sky post'}<i>${n} ${n===1?'song':'songs'}</i></button>`
}
const badge={society:'Heart',magic:'Sparkles',growth:'House',trade:'Coins',weather:'CloudSun',heroes:'Swords',war:'ShieldAlert',monster:'PawPrint'}
const placeIcon={castle:'Castle',farm:'Wheat',mill:'Wind',inn:'House',market:'Store',smithy:'Anvil',wizard:'WandSparkles',ruins:'Landmark',chapel:'Church'}
const escape=v=>String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
export const bookTools={icon,escape}
const date=c=>c.season+' '+c.day+' <i>·</i> Year '+c.year
const time=c=>String(c.hour).padStart(2,'0')+':'+String(c.minute).padStart(2,'0')
const $=id=>document.getElementById(id)
const button=(id,symbol,label,cls='')=>`<button type="button" class="icon-btn ${cls}" data-act="${id}" aria-label="${label}" data-tip="${label}">${icon(symbol,20)}</button>`
const item=(act,symbol,title,meta='',role='')=>`<button class="entry ${role}" data-act="${act}">${icon(symbol,19)}<span>${title}${meta?'<small>'+meta+'</small>':''}</span>${icon('ChevronRight',15)}</button>`
const stat=(left,right)=>`<div class="ledger"><span>${left}</span><strong>${right}</strong></div>`
const sigil=`<svg viewBox="0 0 68 78" class="sigil" aria-hidden="true"><defs><linearGradient id="brass" x2=".2" y2="1"><stop stop-color="#fff0b3"/><stop offset=".55" stop-color="#c89a53"/><stop offset="1" stop-color="#f5d891"/></linearGradient><linearGradient id="teal" x2=".85" y2="1"><stop stop-color="#245750"/><stop offset="1" stop-color="#102d2b"/></linearGradient></defs><path d="M6 14L18 12 34 5 50 12 62 14 60 43Q59 59 34 72Q9 59 8 43Z" fill="#201b13" stroke="url(#brass)" stroke-width="2"/><path d="M10 17L22 15 34 9 46 15 58 17 56 42Q55 57 34 67Q13 57 12 42Z" fill="url(#teal)" stroke="#bb995e"/><g stroke="#f0cb82" stroke-linejoin="round"><path d="M34 13V22M34 15L42 17 34 19M20 30V24M48 30V24" fill="#f5c475"/><path fill="url(#brass)" d="M18 48V33H16L21 25 26 33H24V38H28V29H26L34 19 42 29H40V38H44V33H42L47 25 52 33H50V48H38V44A4 4 0 0 0 30 44V48Z"/><path d="M20 51Q34 54 48 51M24 55Q34 58 44 55M34 61L36 59 34 57 32 59Z" fill="none"/></g><g fill="#19413a"><path d="M32.5 34V30A1.5 1.5 0 0 1 35.5 30V34ZM20 39V35H22V39ZM46 39V35H48V39Z"/></g></svg>`
const seasons={Spring:'Sprout',Summer:'Sun',Autumn:'Leaf',Winter:'Snowflake'}
const spaces={people:'Townsfolk',town:'Town overview',buildings:'Buildings',journal:'Town chronicle',economy:'Economy',adventure:'Beyond the walls',settings:'Settings',seeds:'Generate a town',blessings:'Blessings',guide:'Field guide'}
const resourceButtons=[['people','UsersRound','population','Townsfolk'],['economy','Coins','gold','Gold'],['economy','Wheat','food','Food'],['economy','Trees','wood','Timber'],['town','Heart','happiness','Happiness']]
const hotkeyHints='<b>Drag</b> to orbit &nbsp;·&nbsp; <b>Scroll</b> to zoom &nbsp;·&nbsp; <b>Shift + drag</b> to pan'
const personTitle=(p)=>p?escape(p.name):'Former resident'
export class Interface {
 constructor(world,game){
   this.world=world;this.game=game;this.t=game.town
   this.route='';this.back=[];this.lastSerial=-1;this.lastMinute=-1;this.filter='All';this.collapsed=false
   this.query='';this.memo=new WeakMap()
   const hud=$('hud')
   hud.innerHTML=`
    <div id="shading"></div>
    <button data-act="town" class="plaque identity" aria-label="Town overview">${sigil}<span><strong>${escape(this.t.name)}</strong><span id="date"></span></span>${icon('ChevronDown',16)}</button>
    <section class="plaque resources" aria-label="Town resources">${resourceButtons.map(([a,ic,k,n])=>`<button data-act="${a}" aria-label="${n}" class="r-${k}" data-tip="${n}">${icon(ic,21)}<strong id="${k}"></strong></button>`).join('')}</section>
    <nav class="plaque explore" aria-label="Explore the world">
      <button data-act="moments" data-tip="Moments · O">${icon('Sparkles',16)}Moments</button>
      <button data-act="sky" id="sky-button" data-tip="The sky post · A">${icon('Wind',16)}Sky</button>
      <button data-act="vista:shore" data-tip="Explore scenic views and walk the streets · V">${icon('Telescope',17)}Vistas</button>
      <button data-act="enter:inn" data-tip="Step inside the inn · I">${icon('DoorOpen',16)}Inside</button>
      <button data-act="descend" data-tip="Explore the underground ruins · D">${icon('Landmark',16)}Ruins</button>
      <button data-act="port" data-tip="Ships and the waterfront · P">${icon('Anchor',16)}Harbour</button>
      <button data-act="lives" data-tip="Follow town stories · S">${icon('BookHeart',16)}Stories</button>
    </nav>
    <nav class="plaque deep-nav" aria-label="The ruins below">
      <button data-act="surface" data-tip="Return to the valley · D">${icon('ArrowUpToLine',17)}Surface</button>
      <button data-act="depths" data-tip="Chambers and passages">${icon('Landmark',17)}Ruins <span id="discovered"></span></button>
      <button data-act="dive" data-tip="Sail the Sunless Sea · U">${icon('Ship',17)}Sea</button>
      <button class="on-sea" data-act="descend">${icon('Landmark',17)}Ruins</button>
      <button class="on-sea" data-act="soundings">${icon('Map',17)}Chart</button>
      <button class="on-sea" data-act="ferry">${icon('Ship',17)}Crew</button>
      <button class="on-sea" data-act="vault">${icon('Gem',17)}Vault</button>
      <button data-act="guild" data-tip="Adventurers’ guild">${icon('Swords',17)}Guild</button>
      <button data-act="relics" data-tip="Relics brought home">${icon('Gem',17)}Relics</button>
    </nav>
    ${game.visiting?'<button id="return-town" class="plaque" data-act="returnTown">'+icon('ArrowLeft',16)+'Replay · Return to town</button>':''}
    ${vistaControls({icon,button})}
    <nav id="roomNav" class="plaque" aria-label="Visit a building"></nav>
    <section id="roomLife" class="plaque" aria-label="Current occupants"></section>
    <div id="placenames"></div>
    <section id="watch" aria-label="Watch the valley"></section>
    <section id="expeditions" class="plaque" aria-label="Underground expeditions"></section>
    <section class="utilities">${button('watch','Aperture','Watch the valley · F','round')}${button('regionMap','Map','View region','round')}${button('audio','VolumeX','Turn on sound','round')}${button('settings','Settings','Settings','round')}</section>
    <div id="alerts"></div>
    <div class="cam plaque">${button('zoomIn','Plus','Zoom in')}${button('reset','Focus','Recenter town')}${button('zoomOut','Minus','Zoom out')}</div>
    <section class="plaque chronicle" aria-label="Recent events">
       <div class="heading"><button data-act="journal">${icon('BookOpen',20)}<span>Chronicle</span>${icon('ChevronRight',15)}</button><em></em>${button('collapse','ChevronDown','Collapse chronicle')}</div>
       <div id="feed"></div>
       <nav class="shortcuts" aria-label="Town records">
         <button data-act="economy">${icon('Coins',16)}Economy</button>
         <button data-act="relationships" aria-label="Relationships">${icon('Heart',16)}Bonds</button>
         <button data-act="legends">${icon('Sparkles',16)}Legends</button>
         <button data-act="tales" data-tip="Living stories · W">${icon('BookHeart',16)}Stories</button>
       </nav>
    </section>
    <div class="plaque clock"><button id="sky" data-act="environment" aria-label="Seasons, river and woodland"></button><div class="speeds">${button('pause','Pause','Pause time')}<button aria-label="Normal speed" data-act="speed:1">1×</button><button aria-label="Double speed" data-act="speed:2">2×</button><button aria-label="Quadruple speed" data-act="speed:4">4×</button><button aria-label="Twelve times speed" data-act="speed:12" data-tip="12× · Four seconds per day">12×</button></div><button class="years" data-act="timelapse" data-tip="Watch three years pass · Y" aria-label="Time-lapse">${icon('Hourglass',15)}<span>Years</span></button></div>
    <div class="powers"><button class="favor" data-act="blessings" aria-label="Blessings and favour">${icon('Sparkles',16)}<strong id="favor"></strong><span>Favour</span></button>
      ${[['harvest','Wheat','Harvest'],['ward','Shield','Ward']].map(([id,s,name])=>`<button class="power ${id}" data-act="bless:${id}" aria-label="Blessing of ${name}"><span class="charm">${icon(s,31)}${icon('Sparkle',13,'shine')}</span><span class="spell-title">${name}</span></button>`).join('')}
    </div>
    <div id="tooltip" hidden></div><div id="notice" role="status"></div>
    <aside id="panel" class="plaque" aria-live="off" hidden></aside>
    <button data-act="show" aria-label="Show interface" id="show">${icon('Eye',17)}</button>`
   this.watch=new Watch(this,icon)
   hud.addEventListener('click',e=>{const btn=e.target.closest('[data-act]');if(btn)this.action(btn.dataset.act)})
   hud.addEventListener('pointerover',e=>{
     if(e.pointerType==='touch')return
     const n=e.target.closest('[data-tip]')
     this.tip(n?.dataset.tip,e.clientX,e.clientY)
   })
   hud.addEventListener('pointerout',e=>{if(e.target.closest('[data-tip]'))this.tip()})
   hud.addEventListener('input',e=>{if(e.target.id==='search'){this.query=e.target.value;this.fillPeople()}})
   hud.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='seedForm')this.game.changeSeed($('seedField').value.trim())})
   document.addEventListener('keydown',e=>{
     if(game.lapse?.active||game.book?.active||game.book?.playing)return
     if(e.key==='Escape'){this.watch.live?this.watch.stop():this.route?this.close():document.body.classList.contains('clean')?this.show(true):this.world.below||this.world.room||this.world.vistas.active?this.action('surface'):this.show(true);return}
     if(e.target.matches('input,textarea,select')||e.ctrlKey||e.altKey||e.metaKey)return
     if(world.vistas.active){
       const walk=({ArrowUp:'ahead',ArrowDown:'back',KeyW:'ahead',KeyS:'back',KeyA:'left',KeyD:'right'})[e.code]
       if(walk){e.preventDefault();this.action('walk:'+walk);return}
       if(['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();world.vistas.turn(e.code==='ArrowLeft'?125:-125);return}
       if(['BracketLeft','BracketRight'].includes(e.code)){e.preventDefault();this.action('viewStep:'+(e.code==='BracketLeft'?'prev':'next'));return}
     }
     const action=({KeyA:'sky',KeyU:world.atSea?'descend':'dive',KeyQ:'guilds',KeyY:'timelapse',KeyO:'moments',KeyK:'postcard',KeyV:world.vistas.active?'surface':'vista:shore',KeyJ:'atlas',Space:'pause',Digit1:'speed:1',Digit2:'speed:2',Digit3:'speed:4',Digit4:'speed:12',KeyF:'watch',KeyI:world.room?'surface':'enter:inn',KeyG:'workshops',KeyN:'wilds',KeyT:'festivals',KeyD:world.below?'surface':'descend',KeyP:'port',KeyS:'lives',KeyM:'audio',KeyH:'hide',KeyR:'reset',KeyC:'journal',KeyE:'economy',KeyB:'relationships',KeyL:'legends',KeyW:'tales',Equal:'zoomIn',Minus:'zoomOut'})[e.code]
     if(world.room&&!this.watch.live&&['BracketLeft','BracketRight'].includes(e.code)){e.preventDefault();this.action('adjacent:'+(e.code==='BracketLeft'?'prev':'next'));return}
     if(this.watch.live&&e.code==='ArrowRight'){e.preventDefault();this.watch.next();return}
     if(action && !(e.code==='Space'&&e.target.tagName==='BUTTON')){e.preventDefault();this.action(action)}
     if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();world.orbit.turn(e.key==='ArrowLeft'?100:-100)}
   })
   this.update(true);this.updateClock()
 }
 updateClock(){
    const speed=this.game.speed
    const p=document.querySelector('.speeds [data-act="pause"]')
    p.innerHTML=icon(speed===0?'Play':'Pause',17)
    p.dataset.tip=speed===0?'Resume time':'Pause time';p.setAttribute('aria-label',p.dataset.tip)
    for(const b of document.querySelectorAll('.speeds button')){
      const on=(speed===0?b===p:b.dataset.act==='speed:'+speed)
      b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)
    }
 }
 update(force=false){
   const t=this.t,c=calendar(t)
   if(force||this.lastMinute!==c.minute||this.lastHour!==c.hour){
     this.lastMinute=c.minute;this.lastHour=c.hour
     if(this.route==='environment')updateEclipseWatch(t,calendar)
     const w={Mist:'CloudFog',Rain:'CloudRain',Storm:'CloudLightning',Snow:'Snowflake'}[t.weather]||(c.hour<5||c.hour>20?'MoonStar':c.hour<8?'Sunrise':c.hour>=18?'Sunset':'Sun')
     $('sky').innerHTML=icon(w,21)+'<span>'+time(c)+'</span>'
     $('sky').dataset.tip='Environment · '+t.weather+' · '+Math.round(t.climate.temperature)+'°C · '+date(c).replace(/<\/?i>/g,'')
   }
   if(!force&&this.lastTick===t.tick&&this.lastSerial===t.serial&&this.lastSea===this.world.atSea)return
   this.lastSea=this.world.atSea
   this.lastTick=t.tick
   $('date').innerHTML=icon(seasons[c.season],15)+date(c)
   for(const [,,k] of resourceButtons)$(k).textContent=format(t[k])+(k==='happiness'?'%':'')
   const company=expeditions(t).find(p=>p.chamberId)
   const room=t.depths.chambers.find(r=>r.id===company?.chamberId)
   $('expeditions').innerHTML=this.world.atSea?
     '<button data-act="ferry">'+icon('Ship',20)+'<span>'+escape(t.soundings.ship)+'<small>'+escape(voyageStatus(t))+'</small></span></button><button class="trail" data-act="soundings:log" data-tip="Read the ship’s log" aria-label="Read the ship’s log">'+icon('BookOpen',18)+'</button>':company?
     '<button data-act="party:'+company.id+'">'+icon('Swords',20)+'<span>'+escape(company.name)+'<small>'+escape(room.name)+'</small></span></button><button class="trail" data-act="trail:'+company.id+'" data-tip="Follow this expedition" aria-label="Follow this expedition">'+icon('LocateFixed',18)+'</button>':
     '<button data-act="delveLog">'+icon('BookOpen',19)+'<span>Expedition journal<small>'+escape(t.depths.history[0]?.title||'All parties above ground')+'</small></span>'+icon('ChevronRight',15)+'</button>'
   $('sky-button').classList.toggle('travelling',t.sky.active)
   $('sky-button').dataset.tip=(t.sky.active?t.sky.name+' above the valley':'The sky post')+' · A'
   $('discovered').textContent=t.depths.chambers.filter(c=>c.explored).length+'/7'
   $('favor').textContent=Math.floor(t.favor)
   for(const p of ['harvest','ward']){
     const a=t[p+'Until']-t.time,b=document.querySelector('.power.'+p)
     b.classList.toggle('cast',a>0);b.classList.toggle('empty',a<=0&&t.favor<powerCost)
     b.dataset.tip=a>0?'Active for '+a.toFixed(1)+' more days':(p==='harvest'?'Enrich the harvest':'Protect the town')+' · '+powerCost+' favour'
     b.setAttribute('aria-label',p==='harvest'?'Bless the harvest':'Ward the town')
   }
   if(force||this.lastSerial!==t.serial||this.lastFestival!==t.festivals.active?.id){
     this.lastSerial=t.serial
     this.lastFestival=t.festivals.active?.id
     $('feed').innerHTML=t.events.slice(0,3).map(ev=>`<button class="story ${ev.type}" data-act="event:${ev.id}">${icon(badge[ev.type],17)}<span>${escape(ev.title)}</span><time>${time(calendar(t,ev.time))}</time></button>`).join('')
     const fair=t.festivals.active
     $('alerts').innerHTML=(fair?`<button class="plaque festival-banner" data-act="festivals:${fair.id}" data-tip="Festival calendar · T">${icon('Flower2',17)}<span>${escape(fair.name)}</span>${icon('ChevronRight',14)}</button>`:'')+(t.monster?`<button class="alert" data-act="monster">${icon('PawPrint',16)}${t.monster.name}</button>`:'')+(t.war?`<button class="alert" data-act="war">${icon('Swords',16)}${t.war.name}</button>`:'')
   }
   if(this.route&&!['seeds','settings','transfer','guide','people'].includes(this.route))this.renderPanel(true)
 }
 title(o){
   const {id,kind,person,key}=o.userData
   if(kind==='instrument')return o.userData.name
   if(skyKinds.includes(kind))return skyName(this.t.sky,kind)
   if(kind==='fruit')return this.t.orchard.trees.find(o=>o.id===id)?.name||'Cottage orchard'
   if(kind==='troupe')return this.t.troupe.name
   if(kind==='garden')return this.t.garden.name
   if(kind==='aerie')return this.t.aerie.drakes.find(d=>d.id===id)?.name||this.t.aerie.name
   if(kind==='herd')return this.t.wilds.families.find(f=>f.id===id)?.name
   if(kind==='ferry')return this.t.soundings.ship
   if(kind==='boarding')return 'Ferry to the Sunless Sea'
   if(kind==='treasure')return this.t.soundings.sites[id]?.treasure?.deliveredAt!=null?treasures[id][0]:'Empty setting'
   if(kind==='den')return this.world.denmarks.records.find(d=>d.id===id)?.title
   if(kind==='isle')return seaPlan(this.t.seed).sites.find(s=>s.id===id)?.name
   if(kind==='quarter'||kind==='junction')return o.name
   if(kind==='chamber')return this.t.depths.chambers.find(c=>c.id===id)?.name
   if(kind==='ship')return this.t.harbour.ships.find(s=>s.id===id)?.name
   if(kind==='harbour')return this.t.harbour.buildings.find(b=>b.id===id)?.name
   if(kind==='party')return expeditions(this.t).find(p=>p.id===id)?.name
   if(kind==='weir')return 'The mill weir · River and woodland'
   if(kind==='neighbor')return this.t.region.neighbors.find(n=>n.id===id)?.name
   if(kind==='traveler')return this.t.region.travelers.find(v=>v.id==id)?.name
   if(kind==='person')return person.name+' · '+person.job
   if(kind==='hero')return (person?.name||o.name)+' · Adventurer'
   if(kind==='war')return this.t.war?.name
   if(kind==='monster')return this.t.monster?.name
   return this.t.buildings.find(b=>b.id===id)?.name||'Willow Row'
 }
 select(o){
   if(this.watch.live){if(!o)return;this.watch.stop(true);return}
   if(!o){this.close();return}
   if(document.body.classList.contains('clean'))return
   const {kind,id,key,person}=o.userData
   if(kind==='instrument'||skyKinds.includes(kind))return this.action(key)
   if(kind==='boarding')return this.action('dive')
   if(['treasure','isle','den','ferry'].includes(kind))return this.action(key)
   let target=key
   if(kind==='fruit')target='orchard:'+id
   if(kind==='war')target='war'
   if(kind==='hero')target=person?.id?'adventurer:'+person.id:'party:'+key.split(':')[1]
   this.open(target,true)
 }
 tip(s,x=0,y=0){
   const tt=$('tooltip');tt.hidden=!s
   if(!s)return
   tt.textContent=s
   tt.style.left=Math.max(10,Math.min(x+13,innerWidth-tt.offsetWidth-12))+'px'
   tt.style.top=(y>innerHeight-90?y-45:Math.min(innerHeight-tt.offsetHeight-18,y+18))+'px'
 }
 notify(s){
   $('notice').textContent=s;$('notice').classList.add('visible')
   clearTimeout(this.toast);this.toast=setTimeout(()=>$('notice').classList.remove('visible'),3100)
 }
 open(route,fresh=false){
   if(fresh||!this.route)this.back=[]
   else if(route!==this.route){
     const tab=route.split(':')[0]
     if(!(['legends','economy'].includes(tab)&&this.route.split(':')[0]===tab))this.back.push(this.route)
     if(this.back.length>80)this.back.shift()
   }
   this.route=route;this.query='';this.tip()
   this.game.sound.cue('select');this.renderPanel()
   const panel=$('panel');panel.hidden=false;document.body.classList.add('inspecting')
   panel.scrollTop=0
 }
 close(){
   if(this.route)this.game.sound.cue('close')
   $('panel').hidden=true;this.route='';this.back=[];document.body.classList.remove('inspecting')
   if(this.world.orbit.tracking)this.world.orbit.reset()
   this.tip()
 }
 show(on){document.body.classList.toggle('clean',!on)}
 async action(a){
   this.tip()
   const [action,id]=a.split(':'),{game,world,t}=this
   if(action==='saga'){game.book.tab='Sagas';game.book.selectedId=id;game.book.scroll=0;game.book.open();return}
   if(action==='roofMemory'){
     const e=t.repairs.sites[id]?.notes.find(r=>r.id===Number(a.split(':')[2]))
     const code=e&&memoryCode(t,e.time)
     if(!code)return
     game.book.navigate({title:e.title,text:e.text,category:'Townsfolk',time:e.time,seed:t.seed,town:t.name,focus:'building:'+id,
       code,art:['breach','derrick','tealroof','beacon'][e.stage],pace:.31,seconds:12},false,false,true)
     return
   }
   if(action==='lesson'){
     const e=t.events.find(e=>e.lesson&&e.id===Number(id))
     if(!e)return
     const code=memoryCode(t,e.time),school=magicSchool(e)
     if(!code||!school)return
     const m={title:'A first spell in '+school,text:e.text,category:'Magic',time:e.time,seed:t.seed,town:t.name,view:'lesson',code,art:school.toLowerCase(),pace:.45,seconds:16}
     game.book.navigate(m,false,false,true)
     return
   }
   if(action==='timelapse'){
     const room=world.room?.id
     const view=id||(world.vistas.active&&world.vistas.site.sky?'sky':world.atSea?'sea':world.below?'depths':room?.startsWith('cottage-')?'home1':room||'town')
     game.timeLapse(view,view.startsWith('guild-')?Math.min(144,Math.floor(t.time)):0)
     return
   }
   if(action==='previewHall'){game.timeLapse('guild-'+id,96,true);return}
   if(action==='moments'){game.book.open();return}
   if(action==='watch'){this.watch.live?this.watch.stop():this.watch.start();return}
   if(this.watch.live){
     if(action==='next'){this.watch.next();return}
     if(action==='look'||action==='stop'){this.watch.stop(action==='look');return}
     if(!['speed','pause','audio'].includes(action))this.watch.stop()
   }
   if(action==='skyRide')return this.action('vista:cloudwake')
   if(action==='hearCall'){
     const song=t.sky.songs[Number(id)]
     if(!song)return
     if(!game.sound.enabled)await this.action('audio')
     if(game.sound.enabled){playCall(game.sound,song,world.room);this.notify(song)}
     else this.notify('Enable audio to hear the song.')
     return
   }
   if(action==='instrument'){
     if(id)world.focus(a)
     else if(world.room?.id!=='sanctum')world.setLayer(false,'sanctum')
     this.open(a,!this.route)
     return
   }
   if(skyKinds.includes(action)){
     const active=action==='whale'||action==='skycity'?t.sky.active:action==='calf'?t.sky.calf&&t.sky.active:true
     if(active)world.focus(a)
     this.open(a,!this.route);return
   }
   if(action==='ride'){
     const d=t.aerie.drakes.find(d=>d.airborne)
     return this.action(d?'vista:flight-'+d.id:'aerie')
   }
   if(action==='vista'||action==='viewStep'||action==='walk'){
     this.close()
     if(action==='vista')world.vista(id)
     else if(action==='viewStep')world.vistas.cycle(id==='next'?1:-1)
     else if(!world.vistas.trip){
       world.vistas.walk(({left:-Math.PI/2,right:Math.PI/2,back:Math.PI})[id]||0)
       if(world.vistas.trip)game.sound.footsteps(world.vistas.trip.duration)
     }
     this.project();return
   }
   if(action==='postcard'){
     try{await postcard(world,calendar(t));this.notify('Postcard saved · PNG')}catch{this.notify('The picture could not be saved in this browser.')}
     return
   }
   if(action==='trail'){this.open('party:'+id,true);world.focus('expedition:'+id);return}
   if(action==='close'){this.close();return}
   if(action==='back'){
     this.route=this.back.pop()||'town'
     if(this.route==='port')world.focus('port')
     else if(skyKinds.includes(this.route))world.focus(this.route)
     else if(/^(ferry$|(chamber|junction|quarter|den|isle|treasure|instrument):)/.test(this.route))world.focus(this.route)
     else if(this.route==='depths'&&world.below)world.orbit.reset()
     this.renderPanel();return
   }
   if(action==='collapse'){
     this.collapsed=!this.collapsed;document.querySelector('.chronicle').classList.toggle('closed',this.collapsed)
     const b=document.querySelector('[data-act="collapse"]')
     b.innerHTML=icon(this.collapsed?'ChevronUp':'ChevronDown',19);b.dataset.tip=this.collapsed?'Expand chronicle':'Collapse chronicle';b.setAttribute('aria-label',b.dataset.tip);return
   }
   if(action==='hide'||action==='show'){this.close();this.show(action==='show'||document.body.classList.contains('clean'));return}
   if(action==='pause'||action==='speed'){
     game.setSpeed(action==='speed'?Number(id):game.speed?0:game.lastSpeed||1)
     this.updateClock();return
   }
   if(action==='audio'){
     const active=await game.sound.setEnabled(!game.sound.enabled)
     for(const b of document.querySelectorAll('[data-act="audio"]')){
       b.dataset.tip=active?'Mute sound':'Turn on sound';b.setAttribute('aria-label',b.dataset.tip)
       if(b.classList.contains('round'))b.innerHTML=icon(active?'Volume2':'VolumeX',20)
     }
     if(this.route==='settings')this.renderPanel()
     if(active)game.sound.cue('select')
     return
   }
   if(action==='zoomIn'||action==='zoomOut'){(world.vistas.active?world.vistas:world.orbit).magnify(action==='zoomIn'?1.34:1/1.34);return}
   if(action==='beds'){
     this.close();world.loftPage(+id);this.roomTick=-1;this.project();return
   }
   if(action==='enter'||action==='adjacent'||action==='loft'){
     const list=places(t),i=list.findIndex(b=>b.id===world.room?.id)
     const dest=action==='adjacent'?list[(i+(id==='prev'?-1:1)+list.length)%list.length].id:id
     this.close()
     world.setLayer(false,dest,action==='loft')
     world.orbit.reset()
     game.sound.cue('select')
     this.project()
     return
   }
   if(action==='hall'||action==='vault'||action==='enterSanctum'){
     if(action==='hall'&&!t.guilds[id]?.open){this.open('society:'+id,!this.route);return}
     this.close()
     world.setLayer(false,action==='enterSanctum'?'sanctum':action==='vault'?'vault':'guild-'+id)
     world.orbit.reset()
     this.project()
     return
   }
   if(action==='descend'||action==='surface'||action==='dive'){
      this.close()
      world.setLayer(action==='dive'?'sea':action==='descend')
      world.orbit.reset()
      this.game.sound.cue(action==='surface'?'close':'magic')
      this.project()
      return
   }
   if(action==='port'){
      this.open(a,!this.route);world.focus('port');return
   }
   if(action==='regionMap'){
     world.setLayer(false)
     if(innerWidth/innerHeight<1.23 && world.orbit.zoom>=.76 && this.route!=='region'){
       this.open('region',true)
       return
     }
     this.close()
     if(world.orbit.zoom<.76)world.orbit.reset()
     else world.orbit.region()
     return
   }
   if(action==='reset'){this.close();if(world.vistas.active)world.setLayer(false);world.orbit.reset();return}
   if(action==='see'){
     const key=a.slice(4)
     if(!world.focus(key))this.notify('No longer in view. Check the latest entry for their whereabouts.')
     return
   }
   if(['chamber','junction','quarter','isle','ferry','treasure','den'].includes(action)){
     this.open(a,!this.route);world.focus(a);return
   }
   if(action==='filter'){this.filter=id;this.renderPanel();return}
   if(action==='roll'){$('seedField').value=String(crypto.getRandomValues(new Uint32Array(1))[0]);return}
   if(action==='fullscreen'){
      try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();this.renderPanel()}catch{this.notify('Fullscreen unavailable in this browser.')}return
   }
   if(action==='lens'||action==='pan'){if(action==='lens')world.lens=!world.lens;else world.panMode=!world.panMode;this.renderPanel();return}
   if(action==='save'){game.changeSeed(game.saves()[Number(id)].seed);return}
   if(action==='returnTown'){game.book.scene||game.lapse?game.returnTown():game.changeSeed(t.seed);return}
   if(action==='revisit'){game.revisit(+id,a.split(':')[2]);return}
   if(action==='share'||action==='shareMoment'){
     const url=game.link(action==='share'?null:t.time,world.room?.id,world.room?.loft,world.vistas.active?world.vistas:null,world.atSea?'sea':world.below?'depths':null)
     if(!url){this.notify('This town is beyond the replay window.');return}
     try{await navigator.clipboard.writeText(url);this.notify(action==='share'?'Link to this seed copied':'Replay link copied · Opens at this moment')}catch{window.prompt('Copy this link',url)}
     return
   }
   if(action==='bless'){
     const active=t[id+'Until']-t.time
     if(active>0){this.notify('Already active for '+active.toFixed(1)+' more days');return}
     const n=t.serial
     if(!bless(t,id)){this.notify('You need '+powerCost+' favour. The chapel restores it at dawn.');return}
     world.sync();for(const ev of t.events.filter(ev=>ev.id>n))world.event(ev)
     game.sound.cue(id);game.save();this.update(true)
     this.notify(id==='harvest'?'Harvest blessed · +30 food and three days of plenty':'Ward raised · Three days of protection')
     return
   }
   this.open(a,!this.route)
 }
 project(){
   const layer=$('placenames'), far=this.world.orbit.zoom<.76
   if(this.world.vistas.active){
     if(this.far!=='vista'){this.far='vista';layer.innerHTML=''}
     vistaStatus(this.world.vistas)
     return
   }
   if(this.world.room){
     const {id,loft}=this.world.room,layerKey='room:'+id+(loft?':loft':'')
     if(this.far!==layerKey){
       this.far=layerKey;this.roomTick=-1;layer.innerHTML=''
       $('roomNav').innerHTML=id==='sanctum'?choirNav():id==='vault'?vaultHeading({icon}):this.world.room.guildId?guildHeading(this.t,id,{icon,escape}):roomHeading(this.t,id,{icon,escape},loft)
       const trigger=document.querySelector('button[data-act="regionMap"]')
       trigger.dataset.tip='View region';trigger.setAttribute('aria-label',trigger.dataset.tip)
     }
     if(this.roomTick!==this.t.tick){
       this.roomTick=this.t.tick
       $('roomLife').innerHTML=id==='sanctum'?choirLife(this.t,this.world.room):id==='vault'?vaultLife(this.t,{icon,escape}):this.world.room.guildId?guildVisitors(this.t,id,{icon,escape},this.world):roomLife(this.t,id,{icon,escape},this.world.room,this.world)
     }
     return
   }
   if(this.world.below){
     const overview=this.world.orbit.zoom<1.52
     const sea=this.world.atSea
     const state=(sea?'sea-':'under-')+overview+'-'+this.t.tick+'-'+this.t.serial
     if(this.far!==state){
       this.far=state
       const trigger=document.querySelector('button[data-act="regionMap"]')
       trigger.dataset.tip='View region';trigger.setAttribute('aria-label',trigger.dataset.tip)
       if(sea){
         layer.innerHTML=overview?seaPlan(this.t.seed).sites.map(s=>'<button data-loc="'+s.id+'" class="place chamber-tag '+(this.t.soundings.sites[s.id].stage===4?'active':'')+'" data-act="isle:'+s.id+'" aria-label="'+escape(s.name)+'">'+icon(treasures[s.id][1],14)+'<span>'+escape(s.name.replace(/^The /,''))+'</span></button>').join(''):''
       }else layer.innerHTML=overview?this.t.depths.chambers.map(c=>'<button data-loc="'+c.id+'" class="place chamber-tag '+(c.occupants.length?'active':!c.unlocked?'sealed':'')+'" data-act="chamber:'+c.id+'" aria-label="'+escape(c.name)+'">'+icon(roomIcon(c),14)+'<span>'+escape(c.name.replace(/^The /,''))+'</span></button>').join(''):''
     }
     for(const button of layer.children){
       const room=this.world.get((sea?'isle:':'chamber:')+button.dataset.loc)
       if(!room)continue
       const [x,y]=this.world.screen(room,sea?-.95:-1.25)
       button.style.left=x+'px';button.style.top=y+24+'px'
     }
     return
   }
   if(this.far!==far){
     this.far=far
     const trigger=document.querySelector('button[data-act="regionMap"]')
     trigger.dataset.tip=far?'Return to town':'View region';trigger.setAttribute('aria-label',trigger.dataset.tip)
     layer.innerHTML=far?[...this.t.region.neighbors,{id:'town',name:this.t.name}].map(n=>'<button data-loc="'+n.id+'" class="place" data-act="'+(n.id==='town'?'reset':'neighbor:'+n.id)+'">'+icon(n.id==='town'?'Crown':'Castle',15)+escape(n.name)+'</button>').join(''):''
   }
   if(!far)return
   for(const button of layer.children){
     const id=button.dataset.loc
     const [x,y]=this.world.screen(this.world.get(id==='town'?'building:castle':'neighbor:'+id),id==='town'?10.6:6.6)
     button.style.left=x+'px';button.style.top=y+'px'
   }
 }
 fillPeople(){
   const q=this.query.trim().toLowerCase()
   const subset=this.t.people.filter(p=>(p.name+' '+p.job+' '+p.trait).toLowerCase().includes(q)).sort((a,b)=>a.name.localeCompare(b.name))
   $('roster').innerHTML=subset.map(p=>item('person:'+p.id,'UsersRound',personTitle(p),p.job+' · '+p.trait)).join('')||'<p>No matching residents.</p>'
 }
 renderPanel(quiet=false){
   const t=this.t,[view,id]=this.route.split(':'),panel=$('panel'),c=calendar(t)
   const last=quiet?panel.querySelector('.inside')?.scrollTop||0:0
   const building=bid=>t.buildings.find(b=>b.id===bid)
   const villager=pid=>t.people.find(p=>p.id===Number(pid))
   const group=pid=>expeditions(t).find(p=>p.id===Number(pid))
   const personLink=(p,note)=>p?item('person:'+p.id,'UsersRound',personTitle(p),note||p.job):''
   const bLink=b=>b?item('building:'+b.id,placeIcon[b.type]||'House',b.name,b.type==='ruins'?'Ancient site':'Level '+b.level):''
   const titleLine=s=>'<h3>'+s+'</h3>'
   const empty='<p>This entry has passed into local legend.</p>'+item('journal','BookOpen','Read the chronicle')
   const logRows=arr=>arr.map(e=>item('event:'+e.id,badge[e.type],escape(e.title),date(calendar(t,e.time))+' · '+time(calendar(t,e.time)),e.type)).join('')
   const locate=(key,label='View in town')=>`<button class="primary" data-act="see:${key}">${icon('LocateFixed',16)}${label}</button>`
   const helpers={item,stat,titleLine,icon,format,sign,escape,personLink,bLink,building,locate,calendar,date}
   let title=spaces[view],sub='',html='',modelKey=null,kind='building',heroModel=null
   if(view==='atlas'){
     ;({title,sub,html}=atlasPanel(t,this.world,helpers))
   }else if(view==='orchard'){
     ;({title,sub,html}=orchardPanel(t,helpers,id))
   }else if(view==='garden'||view==='troupe'||view==='aerie'){
     const render={garden:gardenPanel,troupe:troupePanel,aerie:aeriePanel}[view]
     ;({title,sub,html}=render(t,id,helpers))
     if(view==='garden'&&!id)html=item('orchard','Sprout','The cottage orchards','See what the neighbours grow and share')+html
     if(view==='troupe'&&!id&&this.world.vistas.stageOpen())html=item('vista:square','Telescope','Join the audience','See the stage from the square')+html
     if(view==='aerie'&&t.aerie.drakes.some(d=>d.id===id&&d.age>=0))html=item('vista:flight-'+id,'Telescope','Ride alongside','Follow the wyvern in 3D')+html
     if((!id||id==='spire')&&view!=='troupe')html+=item('vista:'+({garden:'glass',aerie:'aerie',troupe:'square'})[view],'Telescope','Open scenic view')
   }else if(view==='room'||view==='rooms'){
     ;({title,sub,html}=roomPanel(t,id,{...helpers,workshopSummary},view,this.world.room?.id,this.world))
   }else if(view==='workshops'||view==='good'||view==='craftsman'){
     ;({title,sub,html}=workshopPanel(t,id,helpers,view))
   }else if(view==='festivals'){
     ;({title,sub,html}=calendarPanel(t,id,helpers))
   }else if(view==='wilds'||view==='herd'){
     ;({title,sub,html}=wildsPanel(t,id,helpers,view))
   }else if(view==='tales'||view==='tale'){
     ;({title,sub,html}=talesPanel(t,view==='tale'?id:null,helpers))
   }else if(view==='minds'){
     ;({title,sub,html}=mindsPanel(t,helpers))
   }else if(view==='lives'){
     ;({title,sub,html}=livesPanel(t,id,helpers))
   }else if(['port','ship','harbour'].includes(view)){
     ;({title,sub,html}=portPanel(t,id,helpers,view))
   }else if(view==='sky'||skyKinds.includes(view)){
     ;({title,sub,html}=skyPanel(t,id,helpers,view,this.world))
     if(view==='sky'&&!id){
       const act=t.sky.active?'vista:whalesong':'vista:mooring'
       html='<button class="primary" data-act="'+act+'">'+icon('Wind',17)+(t.sky.active?'Fly beside '+escape(t.sky.name.split(' ')[0]):'Visit '+escape(t.sky.portName))+'</button>'+html
     }
   }else if(view==='instrument'){
     ;({title,sub,html}=instrumentPanel(t,id,helpers,this.world))
   }else if(view==='repairs'){
     ;({title,sub,html}=repairsPanel(t,id,helpers,view,this.world))
     if(!id)html+=item('timelapse:roof','Hourglass','Watch Willow House','Three years on one rooftop')
   }else if(['soundings','isle','ferry'].includes(view)){
     ;({title,sub,html}=soundingsPanel(t,id,helpers,view))
   }else if(['guilds','society','artisan'].includes(view)){
     ;({title,sub,html}=guildPanel(t,id,helpers,view,this.world))
   }else if(['dens','den'].includes(view)){
     ;({title,sub,html}=denPanel(t,id,helpers,view,this.world))
   }else if(['collection','treasure'].includes(view)){
     ;({title,sub,html}=vaultPanel(t,id,helpers,view))
   }else if(['depths','party','chamber','junction','guild','adventurer','delveLog','relics'].includes(view)){
     ;({title,sub,html,heroModel}=depthPanel(t,id,helpers,view,this.world))
   }else if(view==='environment'){
     title='River &amp; woodland';sub='Environment · '+escape(t.name)
     html=denLinks(t,helpers,this.world)+climatePanel(t,helpers)+item('vista:lilies','Flower2','The lily pool','Watch the water garden at the falls')+item('wilds','Bird','Wetland families','Nests, migrations and keepers')+landscapePanel(t,this.world.forest.stats,helpers)
   }else if(view==='relationships'){
     ;({title,sub,html}=relationshipPanel(t,id,helpers))
   }else if(view==='legends'||view==='beast'||view==='animal'){
     ;({title,sub,html}=legends(t,view,id,helpers))
     if(view!=='animal')html+=denLinks(t,helpers,this.world)
     if(view==='legends')html+=item('aerie','Feather',escape(t.aerie.name),'Meet the wyverns and their riders')+item('wilds','Bird','Beyond the bestiary','The birds of the estuary')
   }else if(view==='quarters'||view==='quarter'){
     const districts=[...this.world.quarters.entries.values()].map(m=>m.userData.district)
     const district=districts.find(d=>d?.id===id)
     title=district?escape(district.name):'New districts'
     sub=escape(t.name)+' · '+date(c)
     html=''
     if(district){
       const d=district
       html=titleLine(escape(d.stage))+'<p>'+escape(d.summary)+'</p>'+stat('Speciality',escape(d.trade))+stat('Finished buildings',d.structures)+stat('Under construction',d.works)
       if(t.guilds[d.id]?.open)html+=item('hall:'+d.id,'DoorOpen','Step inside',escape(t.guilds[d.id].name))
       html+=guildLink(t,d.id,helpers)
       if(d.level)html+=item('see:quarter:'+d.id,'Focus','Find in town')
     }
     html+=item('guilds','Spool','Guilds & apprentices','Visit three working halls')+titleLine('Beyond the first streets')+districts.filter(d=>d&&d!==district).map(d=>item('quarter:'+d.id,'House',escape(d.name),escape(d.stage)+' · '+escape(d.trade))).join('')+item('timelapse:town','Hourglass','See the districts grow')
   }else if(view==='town'){
     title=escape(t.name);sub=date(c)+' · '+t.weather
     html=stat('Population',t.population+' / '+t.capacity)+stat('Happiness',t.happiness+'%')+stat('Adventures completed',t.expeditions)
       +titleLine('Beyond the old town')+item('sky','Wind','The sky post',escape(t.sky.active?t.sky.name+' over the valley':'The high mooring'))+item('repairs','Hammer','The roof builders','Raid damage, repairs and new landmarks')+item('dive','Ship','The Sunless Sea','Board the ferry · U')+item('guilds','Spool','Guilds & apprentices','Explore the district halls · Q')+denLinks(t,helpers,this.world)
       +titleLine('In the valley')+item('timelapse:town','Hourglass','Watch three years pass','See the same place each morning in a separate replay')+item('quarters','LandPlot','New districts','From the first scaffold to the last spire')+item('saga:magic','WandSparkles','The four schools','Replay the first spells of four apprentices')+item('atlas','Compass','Valley atlas','Twelve views and a walk through town')+directory(t,helpers)+item('rooms','DoorOpen','Inside the buildings','Visit homes, workshops and public rooms')+item('workshops','Hammer','Workshops','Production, commissions and apprentices')+item('festivals','CalendarDays','Festival calendar','Customs and celebrations')+item('wilds','Bird','Wetland families','Nests, migrations and wardens')+titleLine('Town records')+item('tales','BookHeart','Living stories','Dramas that grow out of the simulation · W')+item('lives','BookHeart','Town stories','Promises, hardships and legacies')+item('port','Anchor','Harbour','Shipping, construction and trade')+item('depths','Landmark','Ruins below','Expeditions, chambers and relics')+item('people','UsersRound','Townsfolk',t.population+' residents')+item('relationships','Heart','Relationships','Family, friendships and rivalries')+item('legends','Sparkles','Legends','Bestiary, magic and quests')+item('buildings','House','Buildings',t.buildings.length+' places')+item('economy','Coins','Economy','Harvests, trade and upkeep')
       +item('orchard','Sprout','Cottage orchards','Family trees, keepers and gifts')
       +item('environment','Leaf','Environment','Seasons, woodland, water and pollution')+item('region','Map','The surrounding realm','Settlements, alliances and trade')+item('adventure','Swords','Beyond the walls',t.heroes.length+' visiting parties')+item('journal','BookOpen','Town chronicle')+item('blessings','Sparkles','Blessings')+item('guide','Compass','Field guide')
   }else if(view==='people'){
     sub=t.population+' residents · '+t.capacity+' beds'
     html='<label class="find">'+icon('Search',18)+'<input autocomplete="off" aria-label="Search residents" id="search" placeholder="Name, trade or trait" value="'+escape(this.query)+'"></label><div id="roster"></div>'
   }else if(view==='buildings'){
     html=item('repairs','Hammer','The roof builders','Repairs and restorations')+item('quarters','LandPlot','New districts','The ridge and the two trade roads')+t.buildings.map(bLink).join('')
   }else if(view==='history'){
     title='A history of '+escape(t.name);sub='The seasonal archive'
     html=historyPanel(t,helpers,this.game.visiting)
   }else if(view==='journal'){
     const arr=t.events.filter(e=>this.filter==='All'||e.type===this.filter)
     html=item('history','Hourglass','Seasonal archive','Revisit the valley as it was')+'<div class="tags">'+['All','society','trade','growth','heroes','magic','monster','war','weather'].map(type=>`<button class="${type===this.filter?'chosen':''}" data-act="filter:${type}">${type}</button>`).join('')+'</div>'+(logRows(arr)||'<p>No entries yet this season.</p>')
   }else if(view==='event'){
     const ev=t.events.find(e=>e.id===Number(id))
     title=ev?escape(ev.title):'Older entry'
     if(!ev)html=empty
     else{
       sub=date(calendar(t,ev.time))+' · '+time(calendar(t,ev.time))
       html='<p class="quote">'+escape(ev.text)+'</p>'
       if(ev.type==='war'||ev.type==='monster')html+=item('repairs','Hammer','Inspect the rooftops','From the first breach to the final tile')
       if(ev.lesson&&magicSchool(ev)&&canRevisit(t,ev.time))html+=item('lesson:'+ev.id,'WandSparkles','Watch the lesson',magicSchool(ev)+' · In the teaching court')
       if(canRevisit(t,ev.time)&&ev.time<t.time)html+=item('revisit:'+ev.time+(ev.indoorId?':'+ev.buildingId:''),'Hourglass','Revisit this moment','Open a paused replay · Your save is safe')
       if(ev.aerieId)html+=item('aerie:'+ev.aerieId,'Feather','Wyvern and rider')
       if(ev.gardenId)html+=item('garden:'+ev.gardenId,'Flower2','Visit the planting')
       if(ev.troupeId)html+=item('troupe','Drama','Meet the players')
       if(ev.indoorId&&ev.buildingId)html+=item('room:'+ev.buildingId,'BookOpen','Room journal')+item('enter:'+ev.buildingId,'DoorOpen','Visit the room')
       if(ev.goodId)html+=item('good:'+ev.goodId,'Hammer','Trace the goods')
       if(ev.herdId)html+=item('herd:'+ev.herdId,'Bird','Wetland family')
       if(ev.festivalId)html+=item('festivals:'+ev.festivalId,'CalendarDays','Celebration in town')
       if(ev.storyId)html+=item('lives:'+ev.storyId,'BookHeart','Follow this story')
       if(ev.shipId)html+=item('ship:'+ev.shipId,'Ship','Ship and captain')
       if(ev.harbourId)html+=item('harbour:'+ev.harbourId,'Anchor','On the waterfront')
       if(ev.chamberId)html+=item('chamber:'+ev.chamberId,'Landmark','Explore this chamber')
       if(ev.heroId)html+=item('adventurer:'+ev.heroId,'Swords','Meet the adventurer')
       const trail=ev.creature&&this.world.denmarks.records.find(r=>r.c.name===ev.creature)
       if(trail)html+=item('den:'+trail.id,'PawPrint',escape(trail.title),trail.phase)
       if(ev.landscape||ev.den)html+=item('environment','Leaf','River &amp; woodland')
       if(ev.species)html+=item('beast:'+(ev.kind||ev.species),'PawPrint',speciesLabel(t,ev.kind||ev.species),'Bestiary')
       if(ev.species&&t.monster&&t.monster.name===ev.creature)html+=item('monster','LocateFixed',t.monster.name,'In the valley now')
       if(ev.type==='magic')html+=item('legends:magic','Sparkles','Magic in town')
       if(ev.neighborId)html+=item('neighbor:'+ev.neighborId,'Map',t.region.neighbors.find(n=>n.id===ev.neighborId)?.name||'Nearby settlement')
       if(ev.type==='war'&&t.war)html+=item('war','Shield',t.war.name)
       if(ev.partyId&&group(ev.partyId))html+=item('party:'+ev.partyId,'Swords',group(ev.partyId).name)
       html+=personLink(villager(ev.personId))+personLink(villager(ev.otherId))+bLink(building(ev.buildingId))+item('journal','BookOpen','All entries')
     }
   }else if(view==='diary'){
     const p=villager(id)
     title=p?escape(p.name):'Former resident';sub='Personal journal'
     if(!p)html=empty
     else{
       const rows=entriesFor(t,p.id)
       const home=building(p.homeId)
       html=personLink(p,'Return to profile')+stat('Savings',format(p.wallet.coins)+' gold')+
        stat('Pay · Food · Rent',[p.wallet.pay,p.wallet.food,p.wallet.rent].join(' · '))+
        (home?item('room:'+p.homeId,'House',escape(home.name),'Household and room journal'):'')+
        titleLine('Recent memories')
       html+=rows.map(row=>{
         const at=calendar(t,row.time)
         const replay=canRevisit(t,row.time)?`<button class="memory-step" data-act="revisit:${row.time}${row.room?':'+row.room:''}">${icon('Hourglass',14)}Revisit</button>`:''
         return `<article class="journal-line">${icon(row.icon,17)}<small>${date(at)} · ${time(at)}</small><b>${escape(row.title)}</b><p>${escape(row.text)}</p><footer><button class="memory-step" data-act="${row.route}">${escape(row.label)} ${icon('ChevronRight',13)}</button>${replay}</footer></article>`
       }).join('')||'<p>Meals, friendships, commissions and stories will appear here as they happen.</p>'
     }
   }else if(view==='person'){
     const p=villager(id);title=personTitle(p)
     if(!p)html=empty
     else{
       modelKey=this.route;kind='person'
       sub=p.job+' · '+p.age+' years old · '+p.trait
       const guild=guildOf(t,p.id)
       const duty=this.world.roomPeople?.activity(p.id)||(guild&&guildRoster(t,guild).find(row=>row.id===p.id)?.activity)
       const shift=this.world.get(modelKey)?.userData.shift
       html='<div class="activity">'+icon('Footprints',16)+escape(p.flightId?'Flying over the valley':p.chamberId?'Surveying the ruins':duty||p.indoorActivity||shift?.activity||p.activity)+'</div>'
       html+=artisanLink(t,p.id,helpers)+skyLink(t,p,helpers)
       for(const r of Object.values(t.repairs.sites))if(p.id===r.master||p.id===r.owner)html+=item('repairs:'+r.id,'Hammer',escape(building(r.id).name),r.master===p.id?'Master builder':'Commissioned the work')
       if(shift)html+=item('harbour:'+shift.harbourId,'Anchor','Working at the harbour')
       const mount=t.aerie.drakes.find(d=>d.riderId===p.id)
       if(mount)html+=item('aerie:'+mount.id,'Feather',escape(mount.name),'Rider’s bond · '+mount.bond+'%')
       const tree=t.orchard.trees.find(b=>b.keeperId===p.id||b.ids?.includes(p.id))
       if(tree)html+=item('orchard:'+tree.id,'Sprout',escape(tree.name),tree.keeperId===p.id?'Keeper of the tree':'Planted by '+escape(tree.names.join(' and ')))
       const rose=t.garden.beds.find(b=>b.keeper===p.id)
       if(rose)html+=item('garden:'+rose.id,'Flower2',escape(rose.name),'Keeper of '+escape(rose.site.toLowerCase()))
       if(t.troupe.performing&&t.troupe.play.guests.includes(p.id))html+=item('vista:square','Drama','Watch the puppet show','In the audience')
       if(t.troupe.play?.patronId===p.id)html+=item('troupe','Drama',escape(t.troupe.play.title),'Patron of the players')
       if(p.flightId)html+=locate(modelKey,'Follow the flight')
       else if(p.chamberId)html+=item('chamber:'+p.chamberId,'Landmark','Surveying the ruins')
       else if(guild)html+=item('hall:'+guild,'DoorOpen','At work in '+escape(t.guilds[guild].name))+locate(modelKey,'Follow '+escape(p.name))
       else if(p.insideId){
         const at=building(p.insideId)
         const loft=this.world.upstairs(p)
         html+=item((loft?'loft:':'enter:')+p.insideId,'DoorOpen','Inside '+escape(at.name),loft?'Visit the sleeping loft':'Visit the room')
         html+=locate(modelKey,'Follow '+escape(p.name.split(' ')[0]))
       }else if(this.world.get(modelKey)?.visible)html+=locate(modelKey,'Follow '+p.name.split(' ')[0])
       html+='<p>'+escape(p.story)+'</p>'
       html+=item('diary:'+p.id,'BookOpen','Personal journal','Memories, earnings and life at home')
       if(p.memory)html+=titleLine('Latest memory')+'<p>'+escape(p.memory)+'</p>'
       const pupil=t.indoors.learners[p.id]
       if(pupil)html+=titleLine(pupil.graduated?'Trained as a '+pupil.trade:'Apprenticeship')+stat('Trade',pupil.trade)+stat('Lessons',pupil.lessons)+personLink(villager(pupil.mentorId),'Mentor')
       html+=craftSummary(t,p,helpers)
       for(const f of t.wilds.families)if(f.keeperId===p.id)html+=item('herd:'+f.id,'Bird',escape(f.name),'Keeper of the flock')
       html+=lifeSummary(t,p,helpers)
       html+=innerLife(t,p,helpers)
       if(p.heroRelations?.length)html+=titleLine('Visiting adventurers')+p.heroRelations.map(r=>item('adventurer:'+r.id,'Swords',escape(r.name),r.type+' · '+sign(r.score))).join('')
       html+=titleLine('Relationships')+item('relationships:'+p.id,'Heart','Explore connections','Friends, family and rivals')+(p.relations.map(r=>personLink(villager(r.id),r.type)).join('')||'<p>Still getting to know the neighbours.</p>')
       html+=connections(t,p,helpers)
       for(const r of this.world.denmarks.records){
         const friend=r.c.friendId===p.id
         if(friend||r.c.history.some(v=>v.id===p.id))html+=item('den:'+r.id,friend?'Heart':'PawPrint',escape(r.title),friend?'Made peace · '+r.phase:'Witness · '+r.phase)
       }
       html+=titleLine('Daily life')+bLink(building(p.buildingId))
       if(p.homeId!==p.buildingId)html+=bLink(building(p.homeId))
       html+=item('people','UsersRound','All townsfolk')
     }
   }else if(view==='building'){
     const b=building(id)||building('cottages')
     title=b.name; modelKey=this.route
     sub=b.id==='ruins'?'Ancient site':b.id==='cottages'?'Willow Row · Cottage':('Level '+b.level+' · '+({inn:'Travellers’ inn',wizard:'Arcane tower',market:'Trading post',castle:'Seat of the realm',chapel:'Sanctuary',mill:'Windmill',farm:'Farmstead',smithy:'Forge'}[b.id]||'Cottage'))
     html='<p>'+b.description+'</p>'+locate(modelKey)
     if(b.id!=='ruins'){
       const visitors=t.indoors.present[b.id]?.length||0
       html+='<button class="primary enter" data-act="enter:'+b.id+'">'+icon('DoorOpen',17)+'Step inside'+(visitors?' · '+visitors+' here':'')+'</button>'
       html+=item('room:'+b.id,'BookOpen','Room journal',t.indoors.rooms[b.id]?.lastTitle||'Visitors and daily life')+workshopSummary(t,b,helpers)
     }
     html+=repairLink(t,b,helpers)
     if(['mill','farm','smithy'].includes(b.id))html+=item('environment','Leaf','River &amp; woodland','Water quality, forest and field yields')
     if(b.id==='castle')html+=item('vault','Gem','Visit the Tide Vault','See the treasures of the Sunless Sea')
     if(b.id==='ruins')html+=item('dive','Ship','Ferry to the Sunless Sea')+item('descend','ArrowDownToLine','Descend into the ruins','Seven chambers beneath the valley')+item('depths','Map','Expedition map')+item('legends','PawPrint','Bestiary')
     for(const tree of t.orchard.trees.filter(x=>x.homeId===b.id))html+=item('orchard:'+tree.id,'Sprout',escape(tree.name),'The household orchard')
     if(b.id==='wizard')html+=item('saga:magic','WandSparkles','The four schools','Watch four apprentices learn magic')+item('vista:orrery','Orbit','Visit the Starfall Orrery','Watch for the alignment at 22:00')+item('legends:magic','WandSparkles','Magic and apprentices')
     if(b.id==='ruins'||b.id==='inn'||b.id==='castle')html+=item('adventure','Swords','Adventures and threats')
     if(['mill','smithy','farm','market'].includes(id))html+=item('economy','Coins','Town economy')
     const staff=t.people.filter(p=>p.buildingId===b.id)
     if(staff.length)html+=titleLine('At work here')+staff.map(p=>personLink(p)).join('')
     const tenants=t.people.filter(p=>p.homeId===b.id&&p.buildingId!==b.id)
     if(tenants.length)html+=titleLine('Residents')+tenants.map(p=>personLink(p)).join('')
     const story={inn:'tavern',home1:'hearth',ruins:'crossings'}[b.id]
     if(story)html+=item('saga:'+story,'BookOpen','Then and now','Compare four dates in Mossmere')
     html+=item('timelapse:'+(b.id==='ruins'?'depths':b.id.startsWith('cottage-')?'town':b.id),'Hourglass','Watch three years pass','Independent replay · Y')+item('buildings','Castle','All buildings')
   }else if(view==='economy'){
     sub='Live accounts · Daily close at midnight'
     html=item('sky:trade','Wind','The sky post','Cargo and pearl accounts')+item('guilds','Spool','The guilds','Commissions, apprentices and independent makers')+item('workshops','Hammer','Workshops & orders','Follow a batch from field to buyer')+item('orchard','Sprout','Cottage orchards','The household fruit trade')+economyPanel(t,id||'overview',helpers)+item('port','Anchor','Harbour trade','Cargo manifests, captains and construction')+item('environment','Leaf','Environment','River flow, pollution and forestry')
   }else if(view==='region'||view==='neighbor'||view==='traveler'){
     const arrivals=t.region.travelers
     const towns=t.region.neighbors, find=n=>towns.find(v=>v.id===n)
     const destination=id=>find(id)?.name||t.name
     const state=n=>t.war?.neighborId===n.id?'At war':n.relation<-20?'Hostile':n.relation<0?'Wary':n.relation<25?'Neutral':n.relation<55?'Friendly':'Allied'
     const road=v=>item('traveler:'+v.id,v.kind==='caravan'?'Store':'Footprints',v.name,destination(v.from)+' → '+destination(v.to))
     if(view==='region'){
       title='The surrounding realm';sub=t.region.deliveries+' deliveries · '+towns.length+' neighbours'
       html='<button class="primary" data-act="regionMap">'+icon('Map',18)+(this.world.orbit.zoom<.76?'Return to town':'View region')+'</button>'
       html+=titleLine('Settlements')+towns.map(n=>item('neighbor:'+n.id,'Castle',n.name,n.specialty+' · '+state(n))).join('')+titleLine('On the road')+(arrivals.map(road).join('')||'<p>The roads are quiet.</p>')
     }else if(view==='neighbor'){
       const n=find(id)
       title=n.name;sub=n.specialty+' · '+n.weather
       html='<p>'+n.description+'</p>'+locate(this.route,'Visit '+n.name)+stat('Inhabitants',n.population)+stat('Relations',state(n)+' ('+sign(n.relation)+')')+stat('Prosperity',n.prosperity+'%')+stat('Gold',format(n.gold))+stat('Trade missions',n.tradeCount)
       const visits=arrivals.filter(q=>q.from===n.id||q.to===n.id)
       if(visits.length)html+=titleLine('On the road')+visits.map(road).join('')
       if(t.war?.neighborId===n.id)html+=item('war','Swords',t.war.name)
       html+=item('region','Map','Regional affairs')
     }else{
       const v=arrivals.find(v=>v.id===+id)
       title=v?.name||'Journey complete'
       if(v){
         sub=destination(v.from)+' → '+destination(v.to)
         html='<p>'+escape(v.cargo)+'</p>'+stat('Time remaining',Math.max(0,Math.round((v.arrives-t.time)*24))+' hours')+item('vista:wagon-'+v.id,'Telescope','Travel alongside','Follow the road in 3D')+locate(this.route,'Follow travellers')
       }
       html+=item('region','Map','Regional affairs')
     }
   }else if(view==='adventure'){
     sub=t.expeditions+' completed expeditions'
     html+=item('depths','Landmark','Explore the ruins')+item('guild','Swords','Adventurers’ guild')+item('relics','Gem','The reliquary')+item('region','Map','Regional affairs')
     if(t.war)html+=item('war','ShieldAlert',t.war.name,'War','war')
     if(t.monster)html+=item('monster','PawPrint',t.monster.name,'Creature sighting','monster')
     html+=titleLine('Visiting companies')+(t.heroes.map(h=>item('party:'+h.id,'Swords',h.name,h.status+' · '+h.quest)).join('')||'<p>The road is quiet. The inn awaits its next company.</p>')+bLink(building('ruins'))
     if(t.relics.length)html+=titleLine('Treasures brought home')+t.relics.map(r=>'<p>'+icon('Gem',14)+' '+escape(r)+'</p>').join('')
   }else if(view==='monster'||view==='war'){
     const m=t[view];title=m?.name||'Peace returns'
     if(!m)html='<p>The valley is safe again.</p>'+item('journal','BookOpen','Read the chronicle')
     else{
       modelKey=view==='monster'?'monster':'war:0';kind=view==='monster'?'monster':'person'
       const value=m.health??m.strength,total=m.maxHealth??m.maxStrength
       sub=view==='monster'?(m.speciesName||m.species):'At war with '+m.enemy
       html='<p>'+escape(m.description)+'</p>'+stat('Strength',value+' / '+total)+'<progress value="'+value+'" max="'+total+'"></progress>'+locate(modelKey,view==='monster'?'Follow '+m.name:'Locate threat')+item('blessings','Shield','Town ward',t.wardUntil>t.time?'Active':'40 favour')+item('adventure','Swords','Beyond the walls')
       if(view==='monster'){
         html+=denLinks(t,helpers,this.world)
         html='<div class="activity">'+icon('PawPrint',16)+escape(m.activity||m.temperament||'Roaming the valley')+'</div>'+html
         html+=item('beast:'+(m.kind||m.species),'BookOpen',speciesLabel(t,m.kind||m.species),'View in the bestiary')
         if(m.temperament)html+=titleLine(m.temperament[0].toUpperCase()+m.temperament.slice(1))+'<p>'+escape(behavior[m.temperament])+' '+escape(m.quirk||'')+'</p>'
         if(m.guardian)html+=titleLine('Local ties')+personLink(villager(m.guardian),'Wants to offer shelter')+personLink(villager(m.opponent),'Called the watch')
       }
     }
   }else if(view==='blessings'){
     sub=Math.floor(t.favor)+' of 100 favour'
     html='<p>The chapel restores favour each dawn. Each blessing costs 40 favour and lasts three days.</p>'
     for(const [key,label,desc] of [['harvest','Harvest','Add 30 food now and increase farm yields by 80%.'],['ward','Ward','Weaken enemy forces and protect the valley from raids.']]){
       const timeLeft=t[key+'Until']-t.time
       html+=titleLine(label)+'<p>'+desc+'</p><button class="primary" data-act="bless:'+key+'">'+icon(key==='ward'?'Shield':'Wheat',17)+(timeLeft>0?'Active · '+timeLeft.toFixed(1)+' days':label+' · 40 favour')+'</button>'
     }
   }else if(view==='guide'){
     html=item('sky','Wind','The sky post · A','Fly alongside a migrating city')+item('repairs','Hammer','The roof builders','Damage and rebuilding')+item('dive','Ship','Sunless Sea · U','Follow the divers beyond the water stair')+item('guilds','Spool','The guilds · Q','Trade ledgers and working halls')+denLinks(t,helpers,this.world)+titleLine('Explore the miniature')+'<p>Drag to orbit, scroll to zoom, and hold Shift while dragging to pan. On touchscreens, pinch to zoom and move two fingers to pan. Select a building or a person to see their story.</p>'+item('atlas','Compass','Valley atlas','V opens the first viewpoint · J opens the atlas')+'<p>In a vista, drag to look around. Use the square brackets to change views. Walk follows the town’s paths. W moves ahead, S turns back, and A or D takes the nearest left or right road. K saves a postcard. V returns to the diorama.</p>'+titleLine('Let time pass')+'<p>Space pauses the town. Keys 1–4 choose 1×, 2×, 4× and 12× speed. I opens the inn. Use the arrows beside the building name to tour the rooms. Press T for festivals, G for workshops and N for nesting families. F opens a guided camera tour. Use the right arrow to skip a scene, or Escape to exit. D switches between the town and the ruins, P visits the harbour and S opens town stories. R returns to the opening view. H hides the interface. E opens the economy, B shows relationships and L opens the bestiary. Select the clock face to check the river and forest.</p>'+titleLine('Guide the town')+'<p>Villagers trade, form relationships and build on their own. Bless the harvest when stores run low, or save favour for a ward when danger approaches.</p>'+item('blessings','Sparkles','Blessings')+item('journal','BookOpen','Town chronicle')
   }else if(view==='settings'){
     sub=this.game.visiting?'Replay · Changes are temporary':'Saved automatically in this browser'
     html=item('timelapse','Hourglass','Time-lapse · Y','Three years in an independent run of this seed')+item('moments','Sparkles','Moments','Discover scenes and save a view · O')+item('saga:years','BookOpen','Sagas','Watch a story unfold across the years')+item('transfer','ArrowDownToLine','Move a town','Save to a file or restore a town from a link')+item('atlas','Compass','Valley atlas','Explore the valley up close · J')+item('postcard','Camera','Save a postcard','Download a framed picture · K')+item('watch','Aperture','Watch the valley','Follow stories and events automatically · F')+item('guide','CircleHelp','Field guide','Camera controls and shortcuts')+item('audio',this.game.sound.enabled?'Volume2':'VolumeX','Music and ambience',this.game.sound.enabled?'On':'Off')+item('lens','Focus','Miniature lens',this.world.lens?'On':'Off')+item('pan','Hand','Drag to '+(this.world.panMode?'pan':'orbit'),'Switch camera controls')+item('hide','EyeOff','Hide interface','Press H or use the eye to return')
     if(document.fullscreenEnabled)html+=item('fullscreen',document.fullscreenElement?'Minimize':'Maximize',document.fullscreenElement?'Exit full screen':'Full screen')
     html+=titleLine('This world')+stat('Seed',escape(t.seed))+item('history','Hourglass','Seasonal archive','Revisit earlier seasons')+(canRevisit(t)?item('shareMoment','MapPinned','Copy this moment','Share a playable replay of the town'):'')+item('share','MapPinned','Copy seed link','Start the same world from day one')+item('seeds','Dice5','Generate a town','Your current world stays saved')
   }else if(view==='transfer'){
     ;({title,sub,html}=archivePanel(this.game,helpers))
   }else if(view==='seeds'){
     html='<p>A new seed reshapes the valley and changes its people, architecture and history. Return to a previous seed to resume its saved town.</p><form id="seedForm"><label for="seedField">World seed</label><div class="seedrow"><input id="seedField" maxlength="32" required value="'+crypto.getRandomValues(new Uint32Array(1))[0]+'">'+button('roll','Dice5','Roll a seed')+'</div><button type="submit" class="primary">'+icon('Sparkles',17)+'Open world</button></form>'
     const saves=this.game.saves()
     if(saves.length)html+=titleLine('Saved towns')+saves.map((s,i)=>item('save:'+i,'Castle',escape(s.name),'Seed '+escape(s.seed)+' · '+date(calendar(s)))).join('')
   }
   panel.innerHTML=`<header>${this.back.length?button('back','ArrowLeft','Back'):''}<div><h2>${title}</h2>${sub?'<div class="sub">'+sub+'</div>':''}</div>${button('close','X','Close')}</header><div class="inside"><div id="portrait"></div>${html}</div>`
   if(view==='people')this.fillPeople()
   if(view==='transfer')bindArchive(panel,this.game)
   if(['legends','beast','animal'].includes(view))illustrate(panel,t)
   if(heroModel){
     let print=this.memo.get(heroModel)
     if(!print){
       const figure=makePerson(heroModel,t.seed,true)
       print=portrait(figure,'hero')
       this.memo.set(heroModel,print)
     }
     $('portrait').append(print)
   }else if(modelKey){
      const model=this.world.get(modelKey)
      if(model){
       let print=this.memo.get(model)
       if(!print){print=portrait(model,kind);this.memo.set(model,print)}
       $('portrait').append(print)
      }
   }
   panel.querySelector('.inside').scrollTop=last
 }
}
function sign(v){return (v>0?'+':'')+v}
function format(n){return n>=10000?(n/1000).toFixed(1)+'k':Math.floor(n).toLocaleString('en-US')}
