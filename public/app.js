const L = learning
const main = document.querySelector('main')
const storageKey='learntone.progress'
let data, writable=true, page='home', lastSave=0
function storageError() {
  writable=false
  find('warning').textContent='Storage unavailable. Changes will only last for this visit.'
}
try {data=L.restore(localStorage.getItem(storageKey))}
catch {data=L.fresh();storageError()}
function save() {
  if(!writable) return
  try {localStorage.setItem(storageKey,JSON.stringify(data));lastSave=Date.now()}
  catch {storageError()}
}
player.credit=(index,seconds)=>{
  data.listening+=seconds
  data.exposure[index]+=seconds
}
player.savePosition=time=>{
  if(page!=='listen' || !data.track) return
  data.track.offset=time
  if(Date.now()-lastSave>3000 || audio.paused) save()
}
window.addEventListener('pagehide',()=>{player.tick();save()})
document.addEventListener('visibilitychange',()=>{if(document.hidden) save()})
const paths={
  theory:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
  home:'M3 10 12 3l9 7v11h-6v-8H9v8H3Z',
  setup:'M3 16v-4a9 9 0 0 1 18 0v4M3 14h4v7H5a2 2 0 0 1-2-2ZM21 14h-4v7h2a2 2 0 0 0 2-2Z',
  chords:'M3 7l9-4 9 4-9 4ZM3 12l9 4 9-4M3 17l9 4 9-4',
  progress:'M4 20v-6m7 6V4m7 16V9',
  settings:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  play:'M6 4v16l14-8Z',back:'M15 5l-7 7 7 7',arrow:'M9 5l7 7-7 7',
  prev:'M5 5v14M19 5v14L8 12Z',next:'M19 5v14M5 5v14l11-7Z',
  practice:'M3 10v4m5-9v14m5-17v20m5-15v10m4-7v4',
  test:'M4 12l5 5L20 6'
}
function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}
for(const id of ['settings','prev','next']) find(id).innerHTML=icon(id)
const nameOf=i=>L.qualities[i].name
const percent=(right,count)=>count?Math.round(right/count*100)+'%':'—'
const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const when=date=>new Date(date).toLocaleDateString(undefined,{day:'numeric',month:'short'})
const rootLabel=(root=data.settings.root)=>root===-1?'Random roots':L.roots[root]+' root'
function activity(label) {
  data.activity.unshift({label,date:Date.now()})
  data.activity.length=Math.min(6,data.activity.length)
}
function navigation() {
  const tabs={home:'Home',chords:'Chords',setup:'Listen',theory:'Theory',progress:'Progress'}
  const active=['recall','buildScale'].includes(page)?'theory':page==='listen'?'setup':['exercise','results'].includes(page)?'chords':page
  document.querySelector('nav').innerHTML=Object.entries(tabs).map(([id,label])=>
    `<button data-go="${id}" ${active===id?'aria-current="page"':''}>${icon(id)}${label}</button>`).join('')
}
function title(text,parent='home',back='Home') {
  return `<button class="back" data-go="${parent}">${icon('back')}${back}</button><h1>${text}</h1>`
}
function select(label,key,choices) {
  return `<label class="row field">${label}<select data-setting="${key}">${choices.map(([value,name])=>
    `<option value="${value}" ${value===data.settings[key]?'selected':''}>${name}</option>`).join('')}</select></label>`
}
const rootField=()=>select('Root note','root',[[-1,'Random'],...L.roots.map((name,i)=>[i,name])])
const lengthField=()=>select('Test length','length',[5,10,15,20].map(n=>[n,n+' questions']))
function stats() {
  const total=type=>data[type].reduce((n,s)=>n+s.count,0)
  const right=data.tested.reduce((n,s)=>n+s.right,0)
  return `<div class="stats">${[[time(data.listening),'Listened'],[total('practice'),'Practised'],[data.tests,'Tests'],[percent(right,total('tested')),'Test accuracy']].map(([value,label])=>
    `<div><b>${value}</b><span>${label}</span></div>`).join('')}</div>`
}
function recent() {
  return data.activity.length?`<h2>Recent activity</h2>${data.activity.map(a=>`<div class="row record">${a.label}<span>${when(a.date)}</span></div>`).join('')}`:''
}
function print(index) {
  // Three line studies for the curriculum covers.
  let lines=''
  for(let n=0;n<40;n++) {
    const d=[
      `M${85+n*5} 175 Q${105+n*3} ${35-n} 390 ${12+n*3}`,
      `M${100+n*5} 180 v-55 h34 v-40 h34 v-40 h34 v-60`,
      `M100 ${50+n*3} Q190 ${230-n*2} 245 ${75-n} T400 ${90+n*2}`
    ][index]
    lines+=`<path d="${d}"/>`
  }
  return `<svg class="print" viewBox="0 0 360 170" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" aria-hidden="true">${lines}</svg>`
}
function home() {
  const resume=data.last==='exercise' && data.exercise
  const offset=data.track?.offset??0
  const partial=offset>0 && offset<data.track.duration
  const prompt=resume?(data.exercise.mode==='test'?'Resume test':'Resume practice'):partial?'Resume listening':'Start listening'
  const start=resume?'resume':partial?'continue':'pair'
  const duration=10*(2.5*data.settings.repeats+2)
  return `<article class="hero">
    <small><i></i>${resume||partial?'Continue learning':'Chord recognition'} &nbsp; / &nbsp; Level 01</small>
    <h1>${!resume && partial && data.track.blocks.every(b=>b.quality===data.track.blocks[0].quality)?nameOf(data.track.blocks[0].quality)+' chords':'Major <em>&amp;</em> minor'}</h1>
    <p>${resume?'Pick up where you left off.':partial?time(offset)+' of '+time(data.track.duration)+' · Piano':'Hear how one note changes a chord.'}</p>
    <div class="actions"><button class="bright" data-start="${start}">${icon('play')}${prompt}</button>
    <button class="glass" data-go="chords">Explore level</button></div>
    </article>
    <h2>Learning paths</h2>
    <div class="paths">${['Chords','Progressions','Melodies'].map((name,i)=>
    `<button class="tile t${i}" ${i?'disabled':'data-go="chords"'}>${print(i)}<small>0${i+1}</small><b>${name}</b>
    <span>${i?'Coming soon':'Level 1 · 2 patterns'}</span>${i?'':icon('arrow')}</button>`).join('')}</div>
    <button class="strip" data-go="setup">${icon('setup')}<span><b>Hands-free listening</b><span>${time(duration)} · ${rootLabel()} · Customise session</span></span>${icon('arrow')}</button>
    <button class="strip" data-go="theory">${icon('theory')}<span><b>Music theory</b><span>Major scales · Notes &amp; degrees</span></span>${icon('arrow')}</button>
    <div class="row"><h2>Your progress</h2><button class="link" data-go="progress">View all</button></div>${stats()}${recent()}`
}
function chords() {
  return title('Chords')+`<p>Level 1 · Major &amp; minor · ${L.mastered(data.tested)?'Mastered':'Open level'}</p>
    <div class="panel">${rootField()}${lengthField()}</div>
    ${data.exercise?'<button class="wide primary" data-start="resume">Resume '+(data.exercise.mode==='test'?'test':'practice')+'</button>':''}
    ${[['setup','Listen','Learn both sounds at your own pace.'],['practice','Practise','Guess, reveal and compare.'],['test','Test','Check your recognition without hints.']].map(([id,name,desc])=>
      `<button class="strip" ${id==='setup'?'data-go="setup"':'data-start="'+id+'"'}>${icon(id)}<span><b>${name}</b><span>${desc}</span></span>${icon('arrow')}</button>`).join('')}
    <h2>Meet the chords</h2><p>The middle note moves down one semitone from major to minor. Compare them on the same root.</p>
    <div class="choices">${[0,1].map(i=>`<button class="secondary" data-demo="${i}">${icon('play')}${nameOf(i)}</button>`).join('')}</div>
    <p id="demo"></p>`
}
function setup() {
  return title('Listening session','chords','Chords')+`<p>Ten groups of piano chords. When you select both, each pair shares a root.</p>
  <div class="panel">${select('Patterns','pattern',[[-1,'Major & minor'],[0,'Major'],[1,'Minor']])}
  ${rootField()}${select('Repetitions','repeats',Array.from({length:8},(_,i)=>[i+1,i+1]))}</div>
  <button class="primary wide" data-start="listen">${icon('play')}Start listening · ${time(10*(data.settings.repeats*2.5+2))}</button>
  ${data.track && data.track.offset<data.track.duration?'<button class="secondary wide" data-start="continue">Resume previous session</button>':''}
  <p>Lock your screen after playback starts. Background controls depend on your browser.</p>`
}
function progress() {
  return title('Your progress')+stats()+`<h2>Level 1 · ${L.mastered(data.tested)?'Mastered':'In progress'}</h2>
    <p>Aim for 80% over 20 test answers, with at least 70% on each quality across two or more roots each.</p>
    <div class="panel">${[0,1].map(i=>{
      const score=stat=>stat.count?stat.right+'/'+stat.count+' · '+percent(stat.right,stat.count):'—'
      return `<h3>${nameOf(i)}</h3><div class="row">Listened <span>${time(data.exposure[i])}</span></div>
      <div class="row">Practice <span>${score(data.practice[i])}</span></div><div class="row">Tests <span>${score(data.tested[i])}</span></div>`
    }).join('')}</div><p>Practice streak · ${data.streak} correct in a row</p>
    ${data.history.length?'<h2>Test history</h2>'+data.history.map((h,i)=>{
      const s=L.summary(h.rows)
      return `<button class="record row" data-result="${i}">${when(h.date)} · ${h.retry?'Retry':'Test'}<span>${s.right}/${s.count} · ${percent(s.right,s.count)}</span></button>`
    }).join(''):''}${recent()}`
}
function settings() {
  return title('Settings')+`<div class="panel">${select('Appearance','theme',[['dark','Dark'],['light','Light'],['auto','System']])}${rootField()}${lengthField()}</div>
    <p>Your progress stays in this browser on this device. Clearing site data can erase it.</p>
    <button class="secondary wide" id="reset">Reset progress</button>`
}

function scaleTable(key,active=-1) {
  return `<div class="scale">${theory.scale(key).map((note,i)=>`<div class="${i===active?'highlight':''}"><span>${i+1}</span><b>${note}</b></div>`).join('')}</div>`
}
let card, sequence, deck, cursor
function theoryPage() {
  const key=data.settings.key
  const score=data.theory[key] || {right:0,count:0}
  return title('Music theory')+`<p>Major scales · Learn the notes and their numbers without audio.</p>
    <div class="panel">${select('Major scale','key',theory.keys.map(k=>[k,k+' major']))}
    ${select('Recall','direction',[['note','Find the note'],['number','Find the degree'],['mixed','Both ways']])}
    ${select('Each note','rounds',[[2,'Twice'],[3,'Three times']])}</div>
    <h2>${key} major</h2>${scaleTable(key)}
    <p>Count from ${key} as 1. The 3rd is ${theory.scale(key)[2]} and the 5th is ${theory.scale(key)[4]}.</p>
    <button class="primary wide" id="drill">Practise recall · ${7*data.settings.rounds} questions</button>
    <button class="secondary wide" id="buildScale">Build the whole scale</button>
    <p>Recall · ${score.right} correct out of ${score.count} attempts<br>Whole scales · ${score.scalesRight||0} correct out of ${score.scales||0}</p>`
}
function verdict(correct,detail) {
  return `<div role="status" class="verdict ${correct?'highlight':'incorrect'}">
    <strong>${correct?'✓ Correct!':'✕ Incorrect'}</strong>${detail}</div>`
}
function buildScale() {
  const {key,picks,options}=sequence
  const notes=theory.scale(key)
  const done=picks.length===7
  const errors=notes.flatMap((note,i)=>note===picks[i]?[]:
    [`${theory.ordinal[i]} degree · You chose ${picks[i]}. Correct answer: ${note}.`])
  return title(key+' major','theory','Music theory')+`
    <p>Choose the seven notes in ascending order, starting with ${key}. Use each letter once.</p>
    <div class="scale">${notes.map((note,i)=>`<div class="${!done?'':picks[i]===note?'highlight':'incorrect'}"><span>${i+1}${!done?'':picks[i]===note?' ✓':' ✕'}</span><b>${picks[i]||'–'}</b></div>`).join('')}</div>
    ${done?`${verdict(!errors.length,errors.join('<br>'))}
      ${errors.length?scaleTable(key):''}<button class="wide primary" id="buildScale">Try again</button>`:
      `<div class="answers">${options.map((note,i)=>`<button class="secondary" data-pick="${i}" ${picks.includes(note)?'disabled':''}>${note}</button>`).join('')}</div>
      <button class="link wide" id="undo" ${picks.length?'':'disabled'}>Undo last note</button>`}
    `
}
function pick(index) {
  const {options,picks,key}=sequence
  picks.push(options[index])
  if(picks.length===7) {
    const stat=data.theory[key]??={right:0,count:0}
    stat.scales=(stat.scales||0)+1
    stat.scalesRight=(stat.scalesRight||0)+Number(theory.scale(key).every((note,i)=>picks[i]===note))
  }
  paint()
}
function recap() {
  const revealed=deck.filter(c=>c.choice===null).length
  const right=deck.filter(c=>c.choice===c.answer).length
  const attempts=deck.length-revealed
  const notes=theory.scale(card.key)
  const review=notes.map((note,index)=>deck.some(c=>c.index===index && c.choice!==c.answer)
    ?theory.ordinal[index]+' · '+note:null).filter(Boolean)
  return title('Session complete','theory','Music theory')+`
    <div class="panel"><h2>${card.key} major · ${deck.length} questions</h2>
    <p>${attempts?right+' of '+attempts+' attempts correct':'All answers revealed'} · ${revealed} revealed</p>
    ${scaleTable(card.key)}
    <p>${review.length?'Review these degrees<br>'+review.join(' &nbsp; / &nbsp; '):'You recognised every degree in every round.'}</p></div>
    <button class="wide primary" id="drill">Practise again</button>
    <button class="wide secondary" data-go="theory">Back to music theory</button>`
}
function recallOption(option,i) {
  const done=card.choice!==undefined
  const right=done && option===card.answer
  const wrong=!right && option===card.choice
  const style=right?'highlight':wrong?'incorrect':''
  const mark=right?'✓':wrong?'✕':''
  return `<button class="secondary ${style}" data-choice="${i}" ${done?'disabled':''}>${mark} ${option}</button>`
}
function recall() {
  if(cursor===deck.length) return recap()
  const done=card.choice!==undefined
  const notes=theory.scale(card.key)
  return title(card.key+' major','theory','Music theory')+`<div class="row"><small>Round ${Math.floor(cursor/7)+1} of ${deck.length/7}</small><span>Question ${cursor+1} of ${deck.length}</span></div>
  <progress aria-label="Questions completed" max="${deck.length}" value="${cursor+Number(done)}"></progress>
  <h2>${card.prompt}</h2>
  <div class="answers">${card.options.map(recallOption).join('')}</div>
  ${done?`${card.choice===null?'<p role="status">Answer revealed</p>':
    verdict(card.choice===card.answer,card.choice===card.answer?'':`You chose <b>${card.choice}</b>. The correct answer is <b>${card.answer}</b>.`)}
  <p>The ${theory.ordinal[card.index]} of ${card.key} major is ${notes[card.index]}.</p>
  ${scaleTable(card.key,card.index)}<button class="wide primary" id="nextCard">${cursor===deck.length-1?'View results':'Next card'}</button>`:'<button class="wide link" id="showCard">Reveal answer</button>'}`
}

let started=0, resultIndex=0, demoRoot=0
function exercise() {
  const ex=data.exercise
  const q=ex.q
  const test=ex.mode==='test'
  const row=ex.feedback
  const index=ex.rows.length+1
  const feedback=row?`<h2 role="status">${row.answer===null?'Answer revealed':row.correct?'Correct!':'It was '+nameOf(row.quality).toLowerCase()}</h2>
    <p>${L.roots[q.root]} ${nameOf(q.quality).toLowerCase()} · ${L.spell(q.root,q.quality).join(' · ')}<br>The third is ${q.quality?'three':'four'} semitones above the root.</p>
    <div class="choices">${[q.quality,1-q.quality].map(i=>`<button class="secondary" data-compare="${i}">${icon('play')}${nameOf(i)}</button>`).join('')}</div>
    <button class="primary wide" id="advance">Next chord</button>`:''
  return `<button class="back" data-go="chords">${icon('back')}Chords</button>
    <div class="row"><small>${test?'Test':'Practise'} · Level 01</small><span>${test?index+' / '+ex.length:rootLabel(ex.root)}</span></div>
    ${test?`<progress value="${index-1}" max="${ex.length}"></progress>`:''}
    <div class="focus"><h1>Which chord?</h1>
    <button class="sound" id="replay" aria-label="Replay chord">${icon('practice')}</button>
    <p>Replay chord</p></div>
    ${row?feedback:`<div class="choices">${q.options.map(i=>`<button data-answer="${i}" class="secondary">${nameOf(i)}</button>`).join('')}</div>
    ${test?'':'<button class="link wide" id="reveal">Reveal answer</button>'}`}`
}
function results() {
  const h=data.history[resultIndex]
  const s=L.summary(h.rows)
  const previous=data.history.slice(resultIndex+1).find(t=>t.retry===h.retry && t.rows.length===s.count)
  const miss=s.count-s.right
  const byQuality=L.qualities.map((q,i)=>L.summary(h.rows.filter(r=>r.quality===i)))
  const weak=byQuality[0].count-byQuality[0].right>byQuality[1].count-byQuality[1].right?0:1
  return title('Test results','progress','Progress')+`<div class="panel">
  <h1>${percent(s.right,s.count)}</h1><p>${s.right} correct · ${miss} incorrect<br>${(s.seconds/s.count).toFixed(1)}s average response · ${s.replays} replays</p>
  ${byQuality.map((r,i)=>`<div class="row">${nameOf(i)} <span>${r.right} / ${r.count}</span></div>`).join('')}
  <p>${previous?'Previous score · '+percent(L.summary(previous.rows).right,s.count):'First attempt at this length'}</p></div>
  <p>${miss?'Listen for the third in '+nameOf(weak).toLowerCase()+' chords, then retry your misses.':'Try random roots to recognise these chords in different positions.'}</p>
  ${miss?'<button class="primary wide" id="retry">Retry incorrect ('+miss+')</button>':''}
  <button class="secondary wide" data-go="chords">Back to chords</button>
  <h2>Answer review</h2>${h.rows.map((r,i)=>`<div class="row record">${i+1}. ${L.roots[r.root]} ${nameOf(r.quality)} <span>${r.correct?'Correct':'Chose '+nameOf(r.answer)} · ${r.seconds.toFixed(1)}s</span></div>`).join('')}`
}
const pages={home,chords,setup,settings,progress,exercise,results,theory:theoryPage,recall,buildScale,
  listen:()=>'<button class="back" data-go="setup">'+icon('back')+'Listening session</button>'}
function paint() {
  document.documentElement.dataset.theme=data.settings.theme
  navigation()
  main.className=page==='home'?'':'narrow'
  main.innerHTML=pages[page]()
  find('player').hidden=page!=='listen'
  save()
}
function go(next) {
  if(next!==page) {
    if(writable) find('warning').textContent=''
    player.tick()
    player.stop(page==='listen')
    page=next
    if(page==='chords') demoRoot=data.settings.root<0?Math.floor(Math.random()*12):data.settings.root
  }
  paint()
  main.focus({preventScroll:true})
  window.scrollTo(0,0)
}
function warn() {find('warning').textContent='Playback paused. Tap play or replay to try again.'}
function note(root,quality) {
  if(writable) find('warning').textContent=''
  try {player.playNote(root,quality).catch(warn)} catch {warn()}
}
function replay() {
  const q=data.exercise.q
  if(!data.exercise.feedback) q.plays++
  note(q.root,q.quality)
  save()
}
function nextQuestion() {
  const ex=data.exercise
  ex.feedback=null
  ex.q=L.question(ex.root,Math.random,ex.retry?.[ex.rows.length])
  go('exercise')
  started=performance.now()
  replay()
}
function start(mode,retry) {
  if(['listen','continue','pair'].includes(mode)) {
    if(mode!=='continue') {
      data.track={...L.plan(mode==='pair'?{...data.settings,pattern:-1}:data.settings),offset:0}
      activity('Listening · Chords')
    }
    data.last='listen'
    go('listen')
    player.load(data.track,data.track.offset,data.settings.loop).catch(warn)
    return
  }
  if(mode!=='resume' && data.exercise?.mode==='test' &&
     !confirm('End the unfinished test and discard its answers?')) return
  data.last='exercise'
  if(mode==='resume') {
    go('exercise')
    started=performance.now()
    replay()
  } else {
    data.exercise={mode,retry,root:data.settings.root,length:retry?.length||data.settings.length,rows:[]}
    activity(mode==='test'?'Test started':'Practice · Chords')
    nextQuestion()
  }
}
function answer(value) {
  const ex=data.exercise
  if(ex.feedback) return
  const row=L.assess(ex.q,value,(performance.now()-started)/1000)
  player.stop()
  if(ex.mode==='practice') {
    L.record(data,'practice',row)
    ex.feedback=row
    paint()
    find('advance').focus({preventScroll:true})
  } else {
    ex.rows.push(row)
    if(ex.rows.length<ex.length) return nextQuestion()
    L.complete(data,ex.rows,!!ex.retry)
    activity('Test · '+L.summary(ex.rows).right+'/'+ex.rows.length)
    resultIndex=0
    data.last=null
    go('results')
  }
}
document.addEventListener('change',event=>{
  const field=event.target
  if(field.id==='loop') {
    audio.loop=data.settings.loop=field.checked
    save()
    return
  }
  const key=field.dataset.setting
  if(!key) return
  data.settings[key]=typeof data.settings[key]==='number'?Number(field.value):field.value
  if(key==='root') demoRoot=data.settings.root<0?Math.floor(Math.random()*12):data.settings.root
  paint()
  main.querySelector('[data-setting="'+key+'"]').focus()
})
document.addEventListener('click',event=>{
  const button=event.target.closest('button')
  if(!button || button.disabled) return
  const d=button.dataset
  if(d.go) return go(d.go)
  if(d.start) return start(d.start)
  if(d.answer!==undefined) return answer(Number(d.answer))
  if(d.compare!==undefined) return note(data.exercise.q.root,Number(d.compare))
  if(d.demo!==undefined) {
    note(demoRoot,Number(d.demo))
    find('demo').textContent=L.spell(demoRoot,Number(d.demo)).join(' · ')
    return
  }
  if(d.result!==undefined) {resultIndex=Number(d.result);return go('results')}
  if(d.pick!==undefined) return pick(Number(d.pick))
  if(d.choice!==undefined || button.id==='showCard') {
    if(card.choice!==undefined) return
    card.choice=d.choice===undefined?null:card.options[Number(d.choice)]
    if(card.choice!==null) {
      const stat=data.theory[card.key]??={right:0,count:0}
      stat.count++
      if(card.choice===card.answer) stat.right++
    }
    return paint()
  }
  switch(button.id) {
    case 'buildScale': {
      const key=data.settings.key
      const letters='CDEFGAB'
      const signs=theory.keys.indexOf(key)>7?'♭':'♯'
      sequence={key,picks:[],options:[...letters].flatMap(letter=>[letter,letter+signs])}
      return go('buildScale')
    }
    case 'undo': sequence.picks.pop();return paint()
    case 'drill':
      deck=theory.deck(data.settings.key,data.settings.direction,data.settings.rounds)
      cursor=0
      card=deck[cursor]
      return go('recall')
    case 'nextCard':
      if(card.choice===undefined || cursor>=deck.length) return
      cursor++
      if(cursor<deck.length) card=deck[cursor]
      return go('recall')
    case 'replay':return replay()
    case 'reveal':return answer(null)
    case 'advance':return nextQuestion()
    case 'retry':return start('test',data.history[resultIndex].rows.filter(r=>!r.correct))
    case 'reset':
      if(confirm('Clear all listening, practice, test and theory progress on this device?')) {
        const settings=data.settings
        data=L.fresh()
        data.settings=settings
        go('home')
      }
  }
})
paint()
