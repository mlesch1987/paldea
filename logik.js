import { story, wish, rotation, neighbors, zoneStage, stageCaps } from './geschichte.js';

export const oldKey = 'paldea-chronistin-v1';
export const key = 'paldea-chronistin-v3';
export const tabs = ['chronik','dex','alben','team','quests','plan'];
export const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const integer = (value,min,max,fallback) => Number.isInteger(value) && value>=min && value<=max ? value : fallback;
const str = (value,max=200) => typeof value === 'string' ? value.slice(0,max) : '';
const list = value => Array.isArray(value) ? value : [];
const flags = (value, predicate) => Object.fromEntries(Object.entries(object(value)?value:{}).filter(([id,v])=>predicate(id) && v===true));

export function blank() {
  return {version:3, records:{}, checks:{}, forms:{}, album:{}, quests:{}, slots:Array.from({length:6},()=>({})),
    tab:'chronik', stage:-1, zone:'', nearby:false, global:true, locked:false, notes:'',
    interests:['s','d','e','h','q'], minutes:30, teamFirst:false, plan:[], skipped:[], legacy:null, legacyDex:null};
}

export function makeModel(data, legacy, zones) {
  const dex = new Map(data.dex.map(p=>[p.id,p]));
  const names = new Map(data.dex.map(p=>[normalize(p.name),p.id]));
  Object.entries(data.aliases).forEach(([name,id])=>names.set(name,id));
  const find = name => names.get(normalize(name));
  const oldPokemon = new Map(legacy.wanted.flatMap(([entry],i)=>entry.split(',').map((name,j)=>['p-'+i+'-'+j,find(name)])));
  const oldTasks = new Map();
  legacy.chapters.forEach((chapter, i) => {
    chapter[5].forEach(([kind, title], j) => {
      const id = ['c', i, j].join('-');
      oldTasks.set(id, {id, kind, title:title.replaceAll('Mimikma','Mimigma'), stage:i});
    });
  });
  const questTasks = legacy.sides.map(([title,intro,tasks],i)=>({
    id:String(i),title,intro,tasks:tasks.map((title,j)=>({id:['s',i,j].join('-'),title}))
  }));
  const wished = new Set([...wish, rotation]);
  for (const id of wished) if (dex.get(id)?.parent) wished.add(dex.get(id).parent);
  const albumMembers = new Set(data.albums.flatMap(a=>Object.keys(a.members).map(Number)));
  return {data,dex,find,zones,legacy,oldPokemon,oldTasks,questTasks,wished,albumMembers};
}

const validTask = id => /^(?:[cpsm]-\d{1,2}-\d{1,2}|(?:catch|shiny)-\d{1,4}-[a-z0-9-]+|evo-\d{1,4}|visit-[a-z0-9-]+|area|picnic|mini-[a-z0-9-]+)$/.test(id);
export function migrate(raw, model) {
  if (!object(raw) || !object(raw.checks) || ('version' in raw && raw.version!==3)) throw Error('Unbekanntes Sicherungsformat');
  const next=blank();
  if (raw.version!==3) {
    next.legacy=structuredClone(raw);
    next.checks=flags(raw.checks,validTask);
    for(const id of Object.keys(next.checks)) {
      const match=model.oldPokemon.get(id);
      if (match) next.records[match]={caught:true};
    }
    next.legacyDex=Number.isFinite(Number(raw.dex)) ? Math.max(0,Math.min(400,Number(raw.dex))) : null;
    next.notes=str(raw.notes,100000);
    next.slots=next.slots.map((_,i)=>({id:model.find(raw.slots?.[i])||null,old:str(raw.slots?.[i])}));
    next.minutes=[15,30,60,120][raw.mode]||30;
    next.plan=list(raw.plan).filter(id=>typeof id==='string' && validTask(id)).slice(0,8);
    next.interests=[...new Set(list(raw.interests).map(x=>['secret','eevee'].includes(x)?'q':x).filter(x=>['s','d','e','h','q'].includes(x)))];
    next.tab=({journey:'chronik',collection:'alben',team:'team',side:'quests',session:'plan'})[raw.tab]||'chronik';
    next.stage=integer(raw.planChapter,-1,9,-1);
    return next;
  }
  for(const [id,p] of Object.entries(object(raw.records)?raw.records:{})) if(model.dex.has(Number(id)) && object(p)) {
    next.records[id]={caught:p.caught===true,shiny:p.shiny===true,heart:p.heart===true,target:p.target===true,rating:integer(p.rating,0,5,0)};
  }
  next.checks=flags(raw.checks,validTask);
  const allForms=new Set(model.data.dex.flatMap(p=>p.forms.map(([id])=>String(id))));
  next.forms=flags(raw.forms,id=>allForms.has(id));
  next.album=Object.fromEntries(Object.entries(object(raw.album)?raw.album:{}).filter(([k,v])=>/^\d{1,2}-\d{1,4}$/.test(k) && typeof v==='boolean' && Number(k.split('-')[0])<12 && model.dex.has(Number(k.split('-')[1]))));
  next.quests=Object.fromEntries(Object.entries(object(raw.quests)?raw.quests:{}).filter(([k,v])=>/^[0-4]$/.test(k) && ['active','paused','hidden'].includes(v)));
  next.slots=next.slots.map((_,i)=>{
    const slot=raw.slots?.[i]||{};
    return {id:model.dex.has(slot.id)?slot.id:null,level:integer(slot.level,1,100,null),old:str(slot.old),
      moves:list(slot.moves).slice(0,4).map(n=>integer(n,1,10000,null)).map(n=>model.data.moves[n]?n:null),
      ability:str(slot.ability),tera:integer(slot.tera,1,18,null)};
  });
  for (const pref of ['nearby','global','locked','teamFirst']) if(typeof raw[pref]==='boolean') next[pref]=raw[pref];
  next.tab=tabs.includes(raw.tab)?raw.tab:'chronik';
  next.zone=Object.hasOwn(model.zones,raw.zone)?raw.zone:'';
  next.stage=integer(raw.stage,-1,9,-1);
  next.minutes=[15,30,60,120].includes(raw.minutes)?raw.minutes:30;
  next.interests=[...new Set(list(raw.interests).filter(x=>['s','d','e','h','q'].includes(x)))];
  for (const prop of ['plan','skipped']) next[prop]=[...new Set(list(raw[prop]).filter(id=>typeof id==='string' && validTask(id)))].slice(0,100);
  next.notes=str(raw.notes,100000);
  next.legacy=object(raw.legacy)?structuredClone(raw.legacy):null;
  next.legacyDex=integer(raw.legacyDex,0,400,null);
  return next;
}

export function loadState(storage,model) {
  if(storage.getItem(key)!==null) return migrate(JSON.parse(storage.getItem(key)),model);
  const original=storage.getItem(oldKey);
  if(original===null) return blank();
  const next=migrate(JSON.parse(original),model);
  storage.setItem(key,JSON.stringify(next));
  return next;
}

export function journey(state) {
  const main=story.slice(0,18);
  const done=main.filter(t=>state.checks[t.id]);
  const next=main.find(t=>!state.checks[t.id])||story.slice(18).find(t=>!state.checks[t.id]);
  const fromStory=Math.max(0,...done.map(t=>Math.max(0,stageCaps.findIndex(cap=>cap>=t.level))));
  const team=state.slots.filter(p=>p.id && p.level).map(p=>p.level).sort((a,b)=>a-b);
  const median=team.length ? team[Math.floor((team.length-1)/2)] : 0;
  const fromTeam=median ? stageCaps.findIndex(cap=>cap>=median) : 0;
  const stage=state.stage>=0?state.stage:done.length===18?9:Math.min(9,Math.max(fromStory,Math.min(fromStory+1,fromTeam<0?9:fromTeam)));
  const limit=stage===9&&state.checks['c-9-5']?Math.max(72,median):stageCaps[stage];
  return {stage, cap:Math.min(limit,median && state.stage<0 ? Math.max(median+5,stageCaps[Math.max(0,stage-1)]) : 100),
    next, done:done.length};
}

export function zoneOpen(zone,state,travel=journey(state)) {
  if(zone==='zone-null' || zone==='hoehlensystem-null') return areaOpen(state);
  if(zone.includes('-meer-') && !state.checks['c-2-0']) return false;
  if(zone==='caldero-see' && !state.checks['c-2-0']) return false;
  return (zoneStage[zone]??10)<=travel.stage+1;
}

export function areaOpen(state) {
  return ['c-9-0','c-9-1','c-9-3'].every(id=>state.checks[id]) || state.checks['c-9-5']===true;
}

export function inZone(zone,state) {
  return !state.zone || (zone===null ? state.global : zone===state.zone || state.nearby && neighbors(state.zone).includes(zone) && zoneOpen(zone,state));
}

export const has = (state,id) => Boolean(state.records[id]?.caught || state.records[id]?.shiny);
export const effort = {s:10,d:10,e:5,h:20,q:15};
export const labels = {s:'Fangen',d:'Entwickeln',e:'Erkunden',h:'Geschichte',q:'Quest'};
export function storyOpen(task,state,travel=journey(state)) {
  if(task.id==='area' ||task.id==='c-9-5') return Boolean(areaOpen(state));
  const kindByFinale={'c-9-0':'Herrscher','c-9-1':'Team Star','c-9-2':'Arena'};
  if(kindByFinale[task.id] && story.some(t=>t.kind===kindByFinale[task.id] && !state.checks[t.id])) return false;
  if(task.id==='c-9-3' && !state.checks['c-9-2']) return false;
  return zoneOpen(task.zone,state,travel) && task.level<=travel.cap+2;
}

export function albumIds(model,state,index) {
  const members=model.data.albums[index].members;
  return model.data.dex.filter(p=>state.album[index+'-'+p.id] ?? Object.hasOwn(members,p.id)).map(p=>p.id);
}

export function complete(task,state) {
  if(task.id.startsWith('shiny-'))return Boolean(state.records[task.pokemon]?.shiny);
  return task.id.startsWith('catch-') || task.id.startsWith('evo-') ? has(state,task.pokemon) : Boolean(state.checks[task.id]);
}

export function questDone(task,state,model) {
  const tied={'s-0-1':1001,'s-0-2':1002,'s-0-3':1003,'s-0-4':1004,'s-1-0':999,'s-1-3':1000,'s-3-0':993,'s-3-1':994,
    's-4-0':133,'s-4-1':134,'s-4-2':197,'s-4-3':196,'s-4-4':700,'s-4-5':470,'s-4-6':471,'s-4-7':136,'s-4-8':135};
  if(task.id==='s-3-2') return [990,991,992,993,994,995,1006].every(id=>has(state,id)) || Boolean(state.checks[task.id]);
  return has(state,tied[task.id]) || Boolean(state.checks[task.id]);
}

export const availability = {regular:'Grundspiel',violet:'Purpur-exklusiv',scarlet:'Karmesin-exklusiv · manuell erfassbar',
  raid:'5-Sterne-Raid im Grundspiel · alternativ Tausch/Mehrspieler',starter:'Starterfamilie · abhängig von der Starterwahl'};

export function tasks(model,state) {
  const travel=journey(state);
  const result=story.map(t=>({...t,kind:'h',ready:storyOpen(t,state,travel),why:'Offenes Hauptziel · empfohlenes Level '+t.level}));
  for(const p of model.data.dex) {
    if(p.obtainable==='scarlet') continue;
    const fav=state.records[p.id]||{};
    for(const [zone,lo,hi,tags] of p.locations) {
      const safe=lo!==null && lo<=travel.cap && zoneOpen(zone,state,travel)
        && (p.id!==1008 || state.checks['c-9-5']);
      const id='catch-'+p.id+'-'+zone;
      const prior=result.findIndex(t=>t.id===id);
      if(prior>=0 && (!safe || result[prior].level<=lo)) continue;
      if(prior>=0) result.splice(prior,1);
      result.push({id,title:p.name+' fangen',kind:'s',pokemon:p.id,zone,ready:safe,level:lo,
        why:(model.wished.has(p.id)?'Wunschteam oder Vorentwicklung · ':'')+(lo===null?'Level nicht belegt':'Quellbereich Lv. '+lo+'–'+hi)+(tags.length?' · '+tags.join(', '):''),
        rank:(model.wished.has(p.id)?12:0)+(fav.heart?10:0)+(fav.target?3:0)+(fav.rating||0)+(model.albumMembers.has(p.id)?2:0)});
      if(safe && fav.target && !p.shinyLock) {
        const shinyId='shiny-'+p.id+'-'+zone;
        if(!result.some(t=>t.id===shinyId)){
          result.push({id:shinyId,title:'Shiny-Wunsch verfolgen · '+p.name,kind:'s',pokemon:p.id,zone,ready:true,level:lo,
            why:'Persönliches Shiny-Wunschziel · belegtes Wildgebiet',rank:19+(fav.rating||0)});
        }
      }
    }
    const levelOnly=p.evo.find(e=>e.trigger==='level-up' && e.minimum_level && Object.keys(e).length===2);
    if(p.parent && levelOnly && p.obtainable!=='raid') {
      result.push({id:'evo-'+p.id,title:p.name+' entwickeln',kind:'d',pokemon:p.id,zone:null,
        ready:has(state,p.parent)&&Number(levelOnly.minimum_level)<=travel.cap,
        why:model.dex.get(p.parent).name+' ab Lv. '+levelOnly.minimum_level,rank:model.wished.has(p.id)?12:0});
    }
  }
  if(travel.stage>=1 || state.checks['c-0-7']) result.push({id:'picnic',title:'Ein Picknick mit dem Team machen',kind:'e',zone:null,ready:true,why:'Kurze Teamaufgabe unterwegs'});
  for(const [zone,[title]] of Object.entries(model.zones)) if(Object.hasOwn(zoneStage,zone)) {
    result.push({id:'visit-'+zone,title:title+' erkunden',kind:'e',zone,ready:zoneOpen(zone,state,travel),why:'Kurzer Erkundungsschritt in diesem Gebiet'});
  }
  for(const quest of model.questTasks) {
    if (state.quests[quest.id]!=='active') continue;
    const ready=quest.id==='3'?Boolean(state.checks['c-9-5']):travel.stage>=(quest.id==='0'?2:1);
    const task=quest.tasks.find(t=>!questDone(t,state,model));
    if(task && ['s-0-0','s-1-1','s-3-3'].includes(task.id)) result.push({...task,kind:'q',zone:null,ready,why:'Nächster Schritt aus „'+quest.title+'“'});
  }
  return result;
}

export function shortlist(model,state,pool,random=false) {
  const travel=journey(state);
  const poolScore=t=>(t.rank||0)+(t.zone===state.zone && state.zone?15:0)+(t.id===travel.next?.id?15:0)
    +(state.teamFirst && state.slots.some(p=>t.pokemon && [t.pokemon,model.dex.get(t.pokemon)?.parent].includes(p.id))?8:0);
  return pool.filter(t=>t.ready && inZone(t.zone,state) && !complete(t,state) && !state.skipped.includes(t.id) && state.interests.includes(t.kind))
    .map(t=>[t,random?Math.random():poolScore(t)]).sort((a,b)=>b[1]-a[1]).map(([t])=>t);
}

export function buildPlan(model,state,pool,random=false) {
  const available=shortlist(model,state,pool,random).filter(t=>effort[t.kind]<=state.minutes);
  const first=available.find(t=>t.kind==='e')||available.find(t=>t.kind==='s')||available[0];
  if(!first) return [];
  let budget=state.minutes-effort[first.kind];
  const result=[first.id];
  const others=available.filter(t=>t.id!==first.id && (!first.zone || !t.zone || t.zone===first.zone || neighbors(first.zone).includes(t.zone) && zoneOpen(t.zone,state)));
  const ordered=[...others.filter(t=>t.kind!==first.kind),...others.filter(t=>t.kind===first.kind)];
  const chosenPokemon=new Set(first.pokemon?[first.pokemon]:[]);
  for(const t of ordered) {
    if(result.length>=8 || effort[t.kind]>budget || chosenPokemon.has(t.pokemon)) continue;
    budget-=effort[t.kind];
    result.push(t.id);
    if(t.pokemon) chosenPokemon.add(t.pokemon);
  }
  return result;
}

export const multiplier = (model,attack,types) => types.reduce((a,t)=>a*(model.data.chart[attack+'-'+t]??1),1);
