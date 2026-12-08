import {
  blank, loadState, migrate, key, tabs, makeModel, journey, tasks, complete, questDone, zoneOpen, inZone,
  albumIds, has, labels, effort, shortlist, buildPlan, multiplier, availability
} from './logik.js';
import { story, wish, rotation } from './geschichte.js';

const $ = id=>document.getElementById(id);
const esc = value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const get = async name=>{
  const response=await fetch('./'+name);
  if(!response.ok) throw Error(name+' konnte nicht geladen werden');
  return response.json();
};
const capWords=['Einstieg','Süden','Westen','Osten','Wüste und Minen','Schmierhain','Berge','Alte Macht','Norden','Zone Null'];
const titles=['Chronik','Pokédex','Sammelalben','Team','Questbuch','Was spiele ich heute?'];
const colors=['','#c5b7a9','#eab5aa','#bcccff','#d7a2eb','#e4ba89','#dfcc98','#c5d585','#b7a2e8','#bbccd9','#ffa991','#a2ccff','#a2d7a1','#f8df7b','#f2a6ca','#b3e4eb','#baa4f6','#b9acbd','#ffc4e1'];
const zmap='https://www.gamerguides.com/pokemon-scarlet-and-violet/maps/paldea-region-map';
let model,state,pool,protect=false, filter={q:'',type:'',status:'',page:0,album:0,edit:'',dexZone:false,questAll:false}, selected=0;
const mon = id=>model.dex.get(Number(id));
const zoneName = zone=>model.zones[zone]?.[0]||'Überall';
const tag = type=>'<span class="type" style="--type:'+colors[type]+'">'+esc(model.data.types[type])+'</span>';
const sprite = (id,shiny=false)=>'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/'+(shiny?'shiny/':'')+id+'.png';
const img = (id,shiny=false,cls='')=>'<img class="'+cls+'" loading="lazy" decoding="async" alt="" src="'+sprite(id,shiny)+'">';
const option=(id,title,match)=>'<option value="'+esc(id)+'"'+(String(id)===String(match)?' selected':'')+'>'+esc(title)+'</option>';
const check=(action,text,value)=>'<label><input type="checkbox" data-act="'+action+'"'+(value?' checked':'')+'> '+esc(text)+'</label>';
const button=(action,text,cls='')=>'<button type="button" class="'+cls+'" data-act="'+action+'">'+esc(text)+'</button>';
const stat=(title,n,total)=>'<article class="card"><small>'+esc(title)+'</small><div><strong>'+n+' / '+total+'</strong></div><progress aria-label="'+esc(title)+'" max="'+Math.max(total,1)+'" value="'+n+'"></progress></article>';
const titleLink = p=>button('open:'+p.id,p.name,'link');
const note = text=>'<p class="muted">'+esc(text)+'</p>';
const legacyTask=id=>model.oldTasks.get(id)||model.questTasks.flatMap(q=>q.tasks).find(t=>t.id===id);
const taskById=id=>pool.find(t=>t.id===id)||legacyTask(id);

function save() {
  if(protect) return;
  try {
    localStorage.setItem(key,JSON.stringify(state));
    $('status').textContent=state.legacy ? 'Lokal gespeichert · Version 2.0 übernommen' : 'Lokal gespeichert';
  } catch {
    $('status').textContent='Speicherung fehlgeschlagen. Bitte exportiere eine Sicherung.';
  }
}

function render() {
  pool=tasks(model,state);
  $('nav').innerHTML=tabs.map((id,i)=>'<button data-act="tab:'+id+'"'+(state.tab===id?' aria-current="page"':'')+'>'+titles[i]+'</button>').join('');
  const zones=Object.entries(model.zones).sort((a,b)=>a[1][0].localeCompare(b[1][0],'de'));
  $('filters').innerHTML='<label>Gebiet <select data-act="zone">'+option('','Ganz Paldea',state.zone)+zones.map(([id,[name]])=>option(id,name,state.zone)).join('')+'</select></label>'
    +check('nearby','Nachbarzonen',state.nearby)+check('global','Überall verfügbare Aufgaben',state.global)+check('locked','Spätere Ziele anzeigen',state.locked);
  const expanded=[...$('view').querySelectorAll('details[open][id]')].map(e=>e.id);
  $('view').innerHTML=({chronik:dashboard,dex:dexPage,alben:albumPage,team:teamPage,quests:questPage,plan:planPage})[state.tab]();
  expanded.forEach(id=>{if($(id)) $(id).open=true;});
}

function counts() {
  const dex=model.data.dex;
  return [dex.filter(p=>has(state,p.id)).length,dex.filter(p=>state.records[p.id]?.shiny).length];
}

function taskLine(t, locked=false) {
  const done=complete(t,state);
  return '<div class="goal">'+(locked?'<mark>Später</mark>':check('done:'+t.id,'Erledigt',done))
    +'<span>'+esc(t.title)+' <small>'+esc(t.zone?zoneName(t.zone):'')+'</small>'
    +(t.why?'<br><small>'+esc(t.why)+'</small>':'')+'</span></div>';
}

function dashboard() {
  const travel=journey(state);
  const [n,s]=counts();
  const catches=pool.filter(t=>t.kind==='s' && (state.locked||t.ready) && !t.id.startsWith('shiny-') && inZone(t.zone,state) && !complete(t,state));
  const distinct=catches.filter((t,i)=>catches.findIndex(x=>x.pokemon===t.pokemon)===i);
  const active=model.questTasks.filter(q=>state.quests[q.id]==='active' && q.tasks.some(t=>!questDone(t,state,model)));
  const newQuests=model.questTasks.filter(q=>!state.quests[q.id] && q.tasks.some(t=>!questDone(t,state,model)) && questReady(q));
  const dex=model.data.dex;
  const zoneDex=dex.filter(p=>p.locations.some(([z])=>state.zone===z));
  const statsByType=Object.entries(model.data.types).map(([id,name])=>{
    const same=dex.filter(p=>p.types.includes(+id));
    return stat(name,same.filter(p=>has(state,p.id)).length,same.length);
  });
  const statByEdition=['Grundspiel Purpur','Karmesin-exklusiv'].map((name,i)=>{
    const entries=dex.filter(p=>(p.obtainable==='scarlet')===Boolean(i));
    return stat(name,entries.filter(p=>has(state,p.id)).length,entries.length);
  });
  const storyList=pool.filter(t=>t.kind==='h' && inZone(t.zone,state) && (t.ready || state.locked || complete(t,state)));
  const roster=state.slots.filter(slot=>mon(slot.id)).map(slot=>'<div class="mon">'+img(mon(slot.id).sprite,Boolean(state.records[slot.id]?.shiny),'team-sprite')+titleLink(mon(slot.id))+'</div>').join('');
  return '<h2>Deine Reise</h2><section class="panel"><div class="row"><strong>'+esc(capWords[travel.stage])+'</strong><small>Orientierung bis Lv. '+travel.cap+'</small><label>Reiseabschnitt <select data-act="stage">'+option(-1,'Automatisch',state.stage)+capWords.map((p,i)=>option(i,p,state.stage)).join('')+'</select></label></div>'
    +'<p>'+(travel.next?'Nächstes Hauptziel · '+esc(travel.next.title)+' (Lv. '+travel.next.level+')':'Hauptgeschichte und Reiseziele abgeschlossen')+'</p><div class="grid">'+stat('Paldea-Pokédex',n,400)+stat('Shinys',s,400)+stat('Arenen, Herrscher & Team Star',travel.done,18)+(state.zone?stat(zoneName(state.zone),zoneDex.filter(p=>has(state,p.id)).length,zoneDex.length):'')+'</div>'
    +(state.legacyDex!==null?note('Pokédex-Zähler aus 2.0: '+state.legacyDex+' · separat von den nachvollziehbaren Einzelfängen'):'')+'</section>'
    +'<section class="panel"><h3>Aktuelles Team</h3>'+(roster?'<div class="row">'+roster+'</div>':note('Trage deine Reisegefährten im Team-Reiter ein.'))+quickAnalysis()+'</section>'
    +'<section class="panel"><h3>Hauptziele</h3>'+(storyList.map(t=>taskLine(t,!t.ready&&!complete(t,state))).join('')||note('Im gewählten Gebiet ist derzeit kein Hauptziel sichtbar.'))+'</section>'
    +'<section class="panel"><h3>Offene Fangziele · '+esc(state.zone?zoneName(state.zone):'Paldea')+'</h3>'+(distinct.slice(0,8).map(t=>taskLine(t,!t.ready)).join('')||note('Für diesen Filter sind keine offenen Fangziele mit belegtem Gebiet verfügbar.'))+'</section>'
    +'<section class="panel"><h3>Questbuch</h3>'+note(active.length?'Aktiv · '+active.map(q=>q.title).join(', '):'Keine aktive Quest')+(newQuests.length?note('Neu verfügbar · '+newQuests.map(q=>q.title).join(', ')):'')+'</section>'
    +'<section class="panel"><h3>Sammelalben</h3><div class="grid">'+model.data.albums.map((a,i)=>{const ids=albumIds(model,state,i);return stat(a.title,ids.filter(id=>has(state,id)).length,ids.length);}).join('')+'</div></section>'
    +'<section class="panel"><h3>Spielsession</h3>'+note(state.plan.length?state.plan.map(id=>taskById(id)?.title).filter(Boolean).join(' · '):'Noch keine Spielsession')+button('tab:plan','Spielplaner öffnen')+'</section>'
    +'<details id="more-stats"><summary>Statistiken nach Typ, Edition und Gebiet</summary><div class="grid">'+statByEdition.join('')+statsByType.join('')
    +Object.keys(model.zones).map(z=>{const entries=dex.filter(p=>p.locations.some(([id])=>id===z));return entries.length?stat(zoneName(z),entries.filter(p=>has(state,p.id)).length,entries.length):'';}).join('')+'</div></details>'
    +(state.legacy?'<details id="old-reise"><summary>Reisetagebuch aus Version 2.0</summary>'+model.legacy.chapters.map((c,i)=>'<details id="old-'+i+'"><summary>'+esc(c[0])+'</summary>'+c[5].map((x,j)=>taskLine(model.oldTasks.get('c-'+i+'-'+j))).join('')+'</details>').join('')+'</details>':'');
}

const evoFields={minimum_level:'Level',trigger_item_id:'Item',held_item_id:'Getragenes Item',known_move_id:'Bekannte Attacke',known_move_type_id:'Attackentyp',used_move_id:'Einsetzen',minimum_move_count:'Anzahl',minimum_steps:'Schritte',minimum_happiness:'Freundschaft',time_of_day:'Zeit',gender_id:'Geschlecht',needs_multiplayer:'Mitspieler nötig',party_species_id:'Im Team',required_pokemon_form_id:'Ausgangsform (ID)',evolved_pokemon_form_id:'Zielform (ID)'};
const evoKinds={'level-up':'Levelaufstieg','use-item':'Item anwenden','trade':'Tausch','gimmighoul-coins':'999 Gierspenst-Münzen und Levelaufstieg'};
const evoNotes={
  196:'Hohe Freundschaft, tagsüber aufsteigen. Für Psiana darf Evoli keine Fee-Attacke beherrschen.',
  197:'Hohe Freundschaft, nachts aufsteigen. Für Nachtara darf Evoli keine Fee-Attacke beherrschen.',
  700:'Evoli bei hoher Freundschaft und mit bekannter Fee-Attacke ein Level aufsteigen lassen.',
  937:'In Pinchores 10 Fatalitee-Splitter gegen die Fluchrüstung tauschen und sie auf Knarbon anwenden.',
  979:'Mit Rasaff Zornesfaust 20-mal einsetzen. Danach ein Level aufsteigen.',
  849:'Toxel entwickelt sich ab Level 30. Das Wesen bestimmt Hoch- oder Tief-Form.',
  983:'Mit Caesurio drei wilde Caesurio besiegen, die ein Anführerwappen tragen. Danach ein Level aufsteigen.',
  1000:'999 Gierspenst-Münzen sammeln. Danach Gierspenst ein Level aufsteigen lassen.'
};
function evoText(e) {
  return [evoKinds[e.trigger]||e.trigger,...Object.entries(e).filter(([k])=>k!=='trigger').map(([k,v])=>(evoFields[k]||k)+' '+(({day:'tagsüber',night:'nachts'})[v]||v))].join(' · ');
}

function dexCard(p, reason='') {
  const record=state.records[p.id]||{};
  const selectedZone=p.locations.filter(([zone])=>inZone(zone,state));
  const displayLocations=state.zone && selectedZone.length ? selectedZone : p.locations;
  const reachable=displayLocations.filter(([zone,level])=>zoneOpen(zone,state) && (level===null||level<=journey(state).cap));
  const shown=state.locked?displayLocations:reachable;
  const children=model.data.dex.filter(child=>child.parent===p.id);
  return '<details id="mon-'+p.id+'"'+(selected===p.id?' open':'')+'><summary><span class="mon">'+img(p.sprite,Boolean(record.shiny))+'<span><small>#'+String(p.no).padStart(3,'0')+'</small> <strong>'+esc(p.name)+'</strong> '+(record.shiny?'<mark aria-label="Shiny">✦</mark> ':'')+(record.heart?'<mark aria-label="Favorit">♥</mark> ':'')+(has(state,p.id)?'<small>✓</small>':'')+'<br>'+p.types.map(tag).join('')+'</span></span></summary>'
    +(reason?note(reason):'')+'<p>'+esc(availability[p.obtainable])+(p.id===194?' · Paldea-Form':p.id===128?' · Paldea-Form, Kampfvariante':'')+'</p>'
    +'<div class="row">'+check('rec:'+p.id+':caught','Erhalten',record.caught)+check('rec:'+p.id+':shiny','Shiny erhalten',record.shiny)+check('rec:'+p.id+':heart','Liebling ♥',record.heart)+check('rec:'+p.id+':target','Shiny-Wunschziel',record.target)
    +'<label>Sterne <select data-act="rating:'+p.id+'">'+[0,1,2,3,4,5].map(n=>option(n,n?'★'.repeat(n):'Unbewertet',record.rating||0)).join('')+'</select></label></div>'
    +'<div class="compare"><figure>'+img(p.sprite)+'<figcaption>Normal</figcaption></figure><figure>'+img(p.sprite,true)+'<figcaption>Shiny</figcaption></figure></div>'
    +(p.shinyLock?note(p.obtainable==='starter'?'Das Startergeschenk ist shiny-gesperrt. Zucht ist möglich.':'Die reguläre Grundspielbegegnung ist shiny-gesperrt.'):'')
    +'<p>'+esc(p.abilities.join(' · ')||'Fähigkeiten fehlen')+'</p><small>'+p.stats.map((v,i)=>['KP','Angriff','Verteidigung','Sp.-Angriff','Sp.-Verteidigung','Initiative'][i]+' '+v).join(' · ')+'</small>'
    +(p.parent?'<p>Vorentwicklung · '+titleLink(mon(p.parent))+'</p>':'')
    +(evoNotes[p.id]?note(evoNotes[p.id]):p.evo.map(e=>note(evoText(e))).join(''))+(children.length?'<div class="row">Entwicklungen · '+children.map(titleLink).join('')+'</div>':'')
    +'<h3>Fundorte in Purpur</h3>'+(shown.length?'<ul>'+shown.map(([z,lo,hi,tags,name,source])=>'<li><a href="'+esc(source||model.zones[z][1])+'" target="_blank" rel="noopener">'+esc(zoneName(z))+'</a>'+(lo===null?' · Level nicht belegt':' · Lv. '+lo+(lo!==hi?'–'+hi:''))+(tags.length?' · '+esc(tags.join(', ')):'')+(name!==p.name?' · '+esc(name):'')+'</li>').join('')+'</ul>':note(displayLocations.length?'Bekannte Begegnungen liegen außerhalb des aktuellen Reiseabschnitts.':p.parent?'Kein Wildfundort im lokalen Datensatz belegt. Entwicklungsbedingungen siehe oben.':'Kein Wildfundort im lokalen Datensatz belegt.'))
    +'<div class="row"><a href="'+zmap+'" target="_blank" rel="noopener">Interaktive Paldea-Karte</a><a href="https://www.serebii.net/pokedex-sv/'+esc(p.slug)+'/" target="_blank" rel="noopener">Fundort- und Attackenquelle</a></div>'
    +(p.locations.length?note('Für reguläre Wildspawns: Begegnungskraft für '+p.types.map(i=>model.data.types[i]).join(' oder ')+' wählen. Quellenlevel können artspezifische Gesamtspannen sein. Spawnraten fehlen.'): '')
    +(p.forms.length?'<details id="forms-'+p.id+'"><summary>Freiwillige Formensammlung</summary>'+p.forms.map(([id,name])=>check('form:'+id,name,state.forms[id])).join(' ')+'</details>':'')
    +'</details>';
}

function dexPage() {
  const [n,s]=counts();
  const query=filter.q.toLocaleLowerCase('de');
  const matches=model.data.dex.filter(p=>{
    const r=state.records[p.id]||{};
    const status={caught:has(state,p.id),missing:!has(state,p.id),shiny:r.shiny,heart:r.heart,target:r.target,scarlet:p.obtainable==='scarlet'};
    return (!selected || p.id===selected) && (!query || p.name.toLocaleLowerCase('de').includes(query) || model.find(query)===p.id || String(p.no).padStart(3,'0')===query)
      &&(!filter.type||p.types.includes(+filter.type))&&(!filter.status||status[filter.status])
      &&(!filter.dexZone||!state.zone||p.locations.some(([z,l])=>inZone(z,state)&&(state.locked||zoneOpen(z,state)&&(l===null||l<=journey(state).cap))));
  });
  const pageSize=20;
  const maxPage=Math.max(0,Math.ceil(matches.length/pageSize)-1);
  filter.page=Math.min(filter.page,maxPage);
  return '<h2>Paldea-Pokédex</h2><div class="panel grid">'+stat('Erhalten',n,400)+stat('Shiny-Übersicht',s,400)+stat('Shiny-Wunschziele erledigt',model.data.dex.filter(p=>state.records[p.id]?.target&&state.records[p.id]?.shiny).length,model.data.dex.filter(p=>state.records[p.id]?.target).length)+'</div>'
    +'<div class="row filters"><label>Suche <input type="search" data-act="search" value="'+esc(filter.q)+'" placeholder="Name oder Nr."></label><label>Typ <select data-act="type">'+option('','Alle',filter.type)+Object.entries(model.data.types).map(([id,title])=>option(id,title,filter.type)).join('')+'</select></label>'
    +'<label>Sammlung <select data-act="dexStatus">'+Object.entries({'':'Alle',caught:'Erhalten',missing:'Offen',shiny:'Shinys',target:'Shiny-Wünsche',heart:'Lieblinge',scarlet:'Karmesin-exklusiv'}).map(([id,name])=>option(id,name,filter.status)).join('')+'</select></label>'
    +check('dexZone','Nur belegte Treffer im Reisefilter',filter.dexZone)+(selected?button('all','Alle Pokémon'):'')+'</div>'
    +'<p class="muted">'+matches.length+' Treffer</p>'+matches.slice(filter.page*pageSize,(filter.page+1)*pageSize).map(p=>dexCard(p)).join('')
    +(maxPage?'<div class="row">'+(filter.page?button('page:-1','Zurück'):'')+'<span>Seite '+(filter.page+1)+' / '+(maxPage+1)+'</span>'+(filter.page<maxPage?button('page:1','Weiter'):'')+'</div>':'');
}

function albumPage() {
  const ids=albumIds(model,state,filter.album);
  const a=model.data.albums[filter.album];
  return '<h2>Sammelalben</h2><div class="panel"><label>Album <select data-act="album">'+model.data.albums.map((p,i)=>option(i,p.title,filter.album)).join('')+'</select></label><p>'+ids.filter(id=>has(state,id)).length+' / '+ids.length+' gesammelt</p>'
    +'<label>Mitglied bearbeiten <input list="names" data-act="albumName" value="'+esc(filter.edit)+'"></label> '+button('albumAdd','Hinzufügen')+' '+button('albumRemove','Entfernen')
    +'</div>'+nameList()+ids.map(id=>dexCard(mon(id),a.members[id]||'Persönlich hinzugefügt')).join('');
}

function nameList() {
  return '<datalist id="names">'+model.data.dex.map(p=>'<option value="'+esc(p.name)+'"></option>').join('')+'</datalist>';
}

function defensive() {
  const ids=state.slots.filter(slot=>mon(slot.id)).map(slot=>mon(slot.id));
  return Object.keys(model.data.types).map(Number).map(t=>[t,ids.filter(p=>multiplier(model,t,p.types)>1).length,ids.filter(p=>multiplier(model,t,p.types)<1).length])
    .filter(([,n])=>n).sort((a,b)=>b[1]-a[1]||a[2]-b[2]);
}

function quickAnalysis() {
  const first=defensive()[0];
  return first?note(first[1]+' Teamplätze anfällig gegen '+model.data.types[first[0]]+' · '+first[2]+' Resistenzen oder Immunitäten'):'';
}

function moveInput(p,slot,i,j) {
  const id=slot.moves?.[j];
  return '<label class="stack">Attacke '+(j+1)+'<input list="moves-'+i+'" aria-label="Attacke '+(j+1)+'" data-act="move:'+i+':'+j+'" value="'+esc(model.data.moves[id]?.[0]||'')+'" '+(p?'':'disabled')+'></label>';
}

function teamPage() {
  const weaknesses=defensive();
  const first=weaknesses[0]?.[0];
  const roster=state.slots.filter(slot=>mon(slot.id));
  const possible=first?model.data.dex.filter(p=>!roster.some(x=>x.id===p.id)&&multiplier(model,first,p.types)<1
    &&(has(state,p.id)||pool.some(t=>t.pokemon===p.id&&t.ready&&inZone(t.zone,state)))):
    [];
  possible.sort((a,b)=>Number(has(state,b.id))-Number(has(state,a.id)) || multiplier(model,first,a.types)-multiplier(model,first,b.types)
    || Number(b.id===rotation)-Number(a.id===rotation) || affinity(b.id)-affinity(a.id));
  const battles=story.filter(t=>t.opponents.length&&pool.find(x=>x.id===t.id)?.ready&&!state.checks[t.id]&&inZone(t.zone,state));
  return '<h2>Aktuelles Team</h2>'+nameList()+'<div class="grid">'+state.slots.map((slot,i)=>{
    const p=mon(slot.id);
    return '<article class="card"><label class="stack">Platz '+(i+1)+'<input list="names" data-act="name:'+i+'" value="'+esc(p?.name||slot.old||'')+'" placeholder="Pokémon wählen"></label>'
      +(p?'<div class="mon">'+img(p.sprite,Boolean(state.records[p.id]?.shiny),'team-sprite')+'<span>'+p.types.map(tag).join('')+(state.records[p.id]?.shiny?' <mark>✦</mark>':'')+'</span></div>':'')
      +'<label class="stack">Level <input type="number" min="1" max="100" data-act="level:'+i+'" value="'+esc(slot.level)+'"></label>'
      +'<label class="stack">Fähigkeit <select data-act="ability:'+i+'">'+option('','Unbekannt',slot.ability)+(p?.abilities||[]).map(a=>option(a,a,slot.ability)).join('')+'</select></label>'
      +'<label class="stack">Tera-Typ <select data-act="tera:'+i+'">'+option('','Unbekannt',slot.tera)+Object.entries(model.data.types).map(([id,name])=>option(id,name,slot.tera)).join('')+'</select></label>'
      +'<div class="team-moves">'+[0,1,2,3].map(j=>moveInput(p,slot,i,j)).join('')+'</div>'
      +(p?'<datalist id="moves-'+i+'">'+p.moves.map(id=>'<option value="'+esc(model.data.moves[id][0])+'"></option>').join('')+'</datalist>':'')+'</article>';
  }).join('')+'</div><section class="panel"><h3>Taktische Einschätzung</h3>'+quickAnalysis()
    +(possible.length?'<p>Rotation gegen '+esc(model.data.types[first])+' · '+possible.slice(0,5).map(p=>titleLink(p)+(has(state,p.id)?' (erhalten)':' (erreichbar)')).join(' · ')+'</p>':'')
    +'<details id="type-analysis"><summary>Typen, Attacken und Entwicklungen</summary>'
    +weaknesses.map(([id,count,resist])=>'<p>'+tag(id)+' '+count+' anfällig · '+resist+' resistent oder immun</p>').join('')
    +'<p>Angriffstypen im eingetragenen Set · '+[...new Set(roster.flatMap(slot=>(slot.moves||[]).map(id=>model.data.moves[id]).filter(m=>m?.[2]>0).map(m=>m[1])))].map(tag).join('')+'</p>'
    +roster.map(slot=>{const p=mon(slot.id);const children=model.data.dex.filter(x=>x.parent===p.id&&x.obtainable!=='scarlet');return children.length?'<p>'+esc(p.name)+' → '+children.map(titleLink).join(' / ')+'</p>':'';}).join('')
    +note('Typenvergleich für Grundformen. Tera-Typ, Fähigkeiten und variable Attacken können Matchups im Kampf verändern.')+'</details></section>'
    +'<section class="panel"><h3>Vorbereitung auf Hauptziele</h3>'+(battles.map(t=>battle(t,roster)).join('')||note('Keine offene Begegnung in diesem Reisefilter.'))+'</section>'
    +'<section class="panel"><h3>Wunschteam</h3><div class="row">'+wish.map(id=>titleLink(mon(id))).join(' · ')+'</div><p>Bevorzugte Rotation · '+titleLink(mon(rotation))+'</p></section>';
}

function affinity(id) {
  const r=state.records[id]||{};
  return (r.heart?8:0)+(r.rating||0)+(model.wished.has(id)?3:0);
}
function battle(t,roster) {
  const defenders=t.opponents.map(([id,,override])=>id===429&&override===13 ? [] : override?[override]:mon(id).types);
  const recommended=new Map();
  const opponentsForScore=defenders.filter(types=>types.length);
  const score=p=>opponentsForScore.filter(types=>p.types.some(t=>multiplier(model,t,types)>1)).length;
  const rosterIds=new Set(roster.map(slot=>slot.id));
  const alternatives=model.data.dex.filter(p=>!rosterIds.has(p.id)&&score(p)>0&&
    (has(state,p.id)||pool.some(t=>t.pokemon===p.id&&t.ready&&inZone(t.zone,state))));
  alternatives.sort((a,b)=>score(b)-score(a)||Number(has(state,b.id))-Number(has(state,a.id))||affinity(b.id)-affinity(a.id));
  for(const slot of roster) {
    const p=mon(slot.id);
    const good=p.moves.map(id=>model.data.moves[id]).filter(m=>m[2]>0)
      .map(m=>[m,defenders.filter(types=>multiplier(model,m[1],types)>1).length])
      .filter(([,n])=>n).sort((a,b)=>b[1]-a[1]||b[0][2]-a[0][2]);
    if(good.length) recommended.set(p.name,good.slice(0,3).map(([m])=>m[0]+' ('+model.data.types[m[1]]+')'));
  }
  return '<details id="battle-'+t.id+'"><summary>'+esc(t.title)+' · Lv. '+t.level+'</summary>'
    +'<p>Angriffstypen mit Vorteil · '+Object.keys(model.data.types).map(Number).filter(x=>defenders.some(d=>multiplier(model,x,d)>1)).map(tag).join('')+'</p>'
    +[...recommended].map(([name,moves])=>note(name+' · '+moves.join(', '))).join('')+(alternatives.length?'<div class="row">Mögliche Rotation · '+alternatives.slice(0,3).map(p=>titleLink(p)+(has(state,p.id)?' (erhalten)':' (erreichbar)')).join(' · ')+'</div>':'')+note('Attackenvorschläge aus dem Gen-9-Lernset. Level, MT-Besitz und individuelle Freischaltung im Spiel prüfen.')
    +'<details id="spoiler-'+t.id+'"><summary>Gegnerteam anzeigen</summary><ul>'+t.opponents.map(([id,l,override])=>'<li>'+esc(id===966&&override?'Starmobil':mon(id).name)+' · Lv. '+l+' '+(override?[override]:mon(id).types).map(tag).join('')+'</li>').join('')+'</ul></details></details>';
}

function questReady(q) {
  if(q.id==='3') return Boolean(state.checks['c-9-5']);
  return journey(state).stage>=(q.id==='0'?2:1);
}

function questPage() {
  const [n,s]=counts();
  const quests=model.questTasks.map(q=>{
    const mode=state.quests[q.id]||'available';
    const done=q.tasks.every(t=>questDone(t,state,model));
    if(!filter.questAll && (done||mode==='hidden'||(!questReady(q)&&!state.locked))) return '';
    return '<details id="q-'+q.id+'"'+(mode==='active'?' open':'')+'><summary>'+esc(q.title)+' · '+q.tasks.filter(t=>questDone(t,state,model)).length+' / '+q.tasks.length+'</summary>'
      +'<p>'+esc(q.intro)+'</p><select aria-label="Queststatus" data-act="quest:'+q.id+'">'+Object.entries({available:'Verfügbar',active:'Aktiv',paused:'Pausiert',hidden:'Ausgeblendet'}).map(([id,name])=>option(id,name,mode)).join('')+'</select>'
      +(questReady(q)||done?q.tasks.map(t=>'<p>'+check('done:'+t.id,t.title,questDone(t,state,model))+'</p>').join(''):note('Später im Reiseverlauf verfügbar.'))+'</details>';
  }).join('');
  const medals=model.data.albums.map((a,i)=>[a.title,albumIds(model,state,i)]).filter(([,ids])=>ids.length&&ids.every(id=>has(state,id))).map(([title])=>title);
  const milestones=[...medals,...[1,10,25,50,100].filter(i=>s>=i).map(i=>i+' Shinys'),...[25,100,200,300,400].filter(i=>n>=i).map(i=>i+' Pokédex-Einträge'),
    ...model.questTasks.filter(q=>q.tasks.every(t=>questDone(t,state,model))).map(q=>q.title)];
  const visited=Object.keys(state.checks).filter(id=>id.startsWith('visit-')).length;
  if(visited>=5) milestones.push('Fünf Gebiete erkundet');
  if(state.checks['s-2-2']||state.checks['s-2-3']) milestones.push('Besondere Entwicklung');
  const mini=state.plan.filter(id=>id.startsWith('mini-')).map(id=>note('Mini-Expedition · '+zoneName(id.slice(5)))).join('');
  return '<h2>Questbuch</h2><div class="row filters">'+check('questAll','Auch erledigte und ausgeblendete Quests',filter.questAll)+'</div>'
    +(quests||note('Mit dem Reisefortschritt werden weitere Questlinien verfügbar.'))
    +'<section class="panel"><h3>Abzeichen</h3>'+note(milestones.length?milestones.join(' · '):'Noch keine Abzeichen')+'</section>'
    +'<section class="panel"><h3>Wiederholbare Expedition</h3>'+mini+button('mini','Mini-Challenge auslosen')+'</section>';
}

function planEntry(id) {
  const t=taskById(id);
  if(id.startsWith('mini-')) return '<section class="panel">'+taskLine({id,title:'Mini-Expedition · '+zoneName(id.slice(5)),why:'Entdecke einen neuen Aussichtspunkt oder Schnellreisepunkt.'})+button('skip:'+id,'Überspringen')+'</section>';
  if(!t) return '';
  const locked=t.ready===false;
  return '<section class="panel">'+taskLine(t,locked)+button('swap:'+id,'Austauschen')+' '+button('skip:'+id,'Überspringen')+'</section>';
}

function planPage() {
  return '<h2>Was spiele ich heute?</h2><section class="panel"><div class="row"><label>Spielzeit <select data-act="minutes">'+[15,30,60,120].map(i=>option(i,i===120?'Open End':i+' Minuten',state.minutes)).join('')+'</select></label>'
    +Object.entries(labels).map(([key,label])=>check('interest:'+key,label,state.interests.includes(key))).join('')+check('teamFirst','Aktuelles Team bevorzugen',state.teamFirst)+'</div><p class="row">'
    +button('new','Spielsession erstellen','primary')+button('random','Überraschungsexpedition')+button('more','Aufgabe nachladen')+'</p></section>'
    +(state.plan.map(planEntry).join('')||note('Die nächste Spielsession erscheint hier. Wähle eine Spielzeit und die gewünschten Aktivitäten.'))
    +'<label class="stack">Notizen für das nächste Mal<textarea data-act="notes">'+esc(state.notes)+'</textarea></label>';
}

function setTask(id,value) {
  const t=taskById(id);
  if(t?.pokemon) {
    state.records[t.pokemon]||={};
    const field=t.id.startsWith('shiny-')?'shiny':'caught';
    state.records[t.pokemon][field]=value;
    if(!value && field==='caught') state.records[t.pokemon].shiny=false;
  } else if(value) state.checks[id]=true;
  else delete state.checks[id];
}

function replaceTask(old) {
  const current=state.plan.map(taskById).filter(Boolean);
  const candidates=shortlist(model,state,pool).filter(t=>!state.plan.includes(t.id)
    &&(!t.zone||!current.some(c=>c.id!==old&&c.zone)||current.some(c=>c.id!==old&&c.zone===t.zone)));
  const candidate=candidates.find(t=>t.kind===taskById(old)?.kind)||candidates[0];
  if(!candidate) {
    $('status').textContent='Keine weitere passende Aufgabe verfügbar.';
    return false;
  }
  state.plan=old?state.plan.map(id=>id===old?candidate.id:id):[...state.plan,candidate.id];
  return true;
}

function act(target) {
  const [op,id,field]=target.dataset.act.split(':');
  const value=target.value;
  const on=target.checked;
  if(op==='tab'){state.tab=id;selected=0;}
  if(op==='stage')state.stage=+value;
  if(op==='zone'){state.zone=value;filter.page=0;}
  if(['nearby','global','locked','teamFirst'].includes(op))state[op]=on;
  if(op==='open'){state.tab='dex';selected=+id;filter.q='';filter.type='';filter.status='';filter.dexZone=false;filter.page=0;}
  if(op==='all')selected=0;
  if(op==='search'){filter.q=value;selected=0;filter.page=0;}
  if(op==='type'){filter.type=value;selected=0;filter.page=0;}
  if(op==='dexStatus'){filter.status=value;selected=0;filter.page=0;}
  if(op==='dexZone'){filter.dexZone=on;selected=0;filter.page=0;}
  if(op==='page')filter.page+=+id;
  if(op==='album'){filter.album=+value;filter.edit='';}
  if(op==='albumName'){filter.edit=value;return;}
  if(['albumAdd','albumRemove'].includes(op)) {
    const match=model.find(filter.edit);
    if(!match){$('status').textContent='Bitte einen Pokémon-Namen aus dem Paldea-Pokédex eingeben.';return;}
    state.album[filter.album+'-'+match]=op==='albumAdd';
    filter.edit='';
  }
  if(op==='form') { if(on)state.forms[id]=true;else delete state.forms[id]; }
  if(['rec','rating'].includes(op)) {
    state.records[id]||={};
    state.records[id][field||'rating']=field?on:+value;
  }
  if(op==='name') {
    const match=model.find(value);
    if(value.trim()&&!match){$('status').textContent='Bitte einen Namen aus dem Paldea-Pokédex wählen.';return;}
    if(state.slots[id].id!==match) state.slots[id]={id:match||null,old:''};
  }
  if(op==='level')state.slots[id].level=+value>=1&&+value<=100?Math.floor(+value):null;
  if(op==='tera')state.slots[id].tera=+value||null;
  if(op==='ability')state.slots[id].ability=value;
  if(op==='move') {
    const p=mon(state.slots[id].id);
    const move=p?.moves.find(n=>model.data.moves[n][0].toLowerCase()===value.trim().toLowerCase());
    if(value.trim()&&!move){$('status').textContent='Bitte eine Attacke aus dem Lernset wählen.';return;}
    state.slots[id].moves||=Array(4).fill(null);
    state.slots[id].moves[field]=move||null;
  }
  if(op==='quest') {if(value==='available')delete state.quests[id];else state.quests[id]=value;}
  if(op==='questAll')filter.questAll=on;
  if(op==='done')setTask(id,on);
  if(op==='minutes')state.minutes=+value;
  if(op==='interest')state.interests=on?[...state.interests,id]:state.interests.filter(x=>x!==id);
  if(op==='notes'){state.notes=value;save();return;}
  if(op==='new'||op==='random'){
    const plan=buildPlan(model,{...state,skipped:[]},pool,op==='random');
    if(!plan.length){$('status').textContent='Keine passenden offenen Aufgaben. Prüfe Reisefilter und Interessen.';return;}
    state.skipped=[];
    state.plan=plan;
  }
  if(op==='skip'){state.skipped.push(id);state.plan=state.plan.filter(x=>x!==id);}
  if(op==='swap'||op==='more'){if(!replaceTask(op==='swap'?id:null))return;}
  if(op==='mini'){
    const available=Object.keys(model.zones).filter(z=>zoneOpen(z,state)&&inZone(z,state));
    const zone=available[Math.floor(Math.random()*available.length)];
    if(zone){
      const task='mini-'+zone;
      delete state.checks[task];
      state.plan=[...state.plan.filter(t=>!t.startsWith('mini-')),task];
      state.tab='plan';
    } else {$('status').textContent='Keine erreichbare Zone für diese Expedition.';return;}
  }
  save();
  render();
  if(['tab','open','page','mini'].includes(op)) $('view').scrollIntoView({block:'start'});
  else {
    const matching=[...document.querySelectorAll('[data-act]')].find(e=>e.dataset.act===target.dataset.act);
    matching?.focus({preventScroll:true});
  }
}

try {
  const [data,legacy,zones]=await Promise.all([get('daten.json'),get('legacy.json'),get('zonen.json')]);
  model=makeModel(data,legacy,zones);
  try {state=loadState(localStorage,model);}
  catch {
    state=blank();
    protect=true;
    $('status').textContent='Vorhandene Sicherung konnte nicht gelesen werden. Sie bleibt im Browser erhalten. Importiere eine gültige Datei, um wieder zu speichern.';
  }
  render();
  save();
  document.addEventListener('click',event=>{const el=event.target.closest('button[data-act]');if(el)act(el);});
  document.addEventListener('input',event=>{
    if(event.target.matches('textarea[data-act="notes"]'))act(event.target);
  });
  document.addEventListener('change',event=>{if(event.target.matches('select[data-act], input[data-act], textarea[data-act]'))act(event.target);});
  $('export').onclick=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));
    const a=Object.assign(document.createElement('a'),{href:url,download:'Paldea-3-Sicherung.json'});
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  };
  $('import').onclick=()=>$('file').click();
  $('file').onchange=async e=>{
    try {
      const file=e.target.files[0];
      if(!file)return;
      if(file.size>5000000)throw Error('Datei ist größer als 5 MB');
      const imported=migrate(JSON.parse(await file.text()),model);
      if(!confirm('Diese Sicherung laden? Der aktuelle Fortschritt wird als vorherige Sicherung im Browser abgelegt.'))return;
      const previous=localStorage.getItem(key);
      if(previous!==null)localStorage.setItem(key+'-vor-import',previous);
      localStorage.setItem(key,JSON.stringify(imported));
      protect=false;
      state=imported;
      save();
      render();
    } catch (error) {$('status').textContent='Import abgebrochen · '+error.message;}
    finally {e.target.value='';}
  };
  window.addEventListener('storage',event=>{
    if(event.key!==key || !event.newValue || protect)return;
    try {
      state=migrate(JSON.parse(event.newValue),model);
      render();
    } catch {}
  });
  if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{
    $('status').textContent+=' · Offline-Aktivierung fehlgeschlagen';
  });
} catch(error) {
  $('view').textContent=error.message+' · Öffne die App über HTTPS oder einen lokalen Webserver.';
}
