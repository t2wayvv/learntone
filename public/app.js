const L = learning
const P = progressions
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
player.credit=(index,seconds,level)=>{
  data.listening+=seconds
  const exposure=level?data.progressions.exposure:data.exposure
  exposure[index]=(exposure[index]||0)+seconds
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
  training:'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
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
  const tabs={home:'Home',training:'Ear Training',setup:'Listen',theory:'Theory',progress:'Progress'}
  const parentTab={
    chords:'training',progressions:'training',exercise:'training',results:'progress',
    chordStudy:'theory',chordQuiz:'theory',chordScore:'theory',recall:'theory',buildScale:'theory',routines:'setup',listen:'setup',voices:'setup',practiceDone:'training'
  }
  const active=parentTab[page] ?? page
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
  const all=type=>data[type].concat(Object.values(data.progressions[type]))
  const total=type=>all(type).reduce((n,s)=>n+s.count,0)
  const right=all('tested').reduce((n,s)=>n+s.right,0)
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
const learningPaths=[
  {page:'chords',name:'Chords',summary:'8 levels · 18 qualities',description:'From major and minor to suspended chords and ninths.'},
  {page:'progressions',name:'Progressions',summary:'4 levels · 13 patterns',description:'Identify chord sequences by ear.'},
  {name:'Melodies',summary:'Coming soon',description:'Recognise sequences of notes.'}
]
function pathCards(expanded=false) {
  return `<div class="${expanded?'training-paths':'paths'}">${learningPaths.map((path,i)=>
    `<button class="tile t${i}" ${path.page?'data-go="'+path.page+'"':'disabled'}>
      ${print(i)}<small>0${i+1}</small><b>${path.name}</b>
      ${expanded?'<span>'+path.description+'</span>':''}
      <span>${path.summary}</span>${path.page?icon('arrow'):''}
    </button>`).join('')}</div>`
}
function training() {
  return title('Ear Training')+pathCards(true)
}
function home() {
  const offset=data.track?.offset??0
  const partial=offset>0 && offset<data.track.duration
  const resume=data.exercise && (data.last==='exercise'||!partial)
  const current=resume?data.exercise:partial?data.track:null
  const sequence=current?!!current.level:data.settings.listenPath==='progressions'
  const path=sequence?'progressions':'chords'
  const level=current?(current.level||current.chordLevel||1):data.settings[sequence?'level':'chordLevel']
  const single=partial && !resume && data.track.blocks.every(b=>b.quality===data.track.blocks[0].quality)
  const heading=sequence?'Progressions':single?nameOf(data.track.blocks[0].quality)+' chords':L.levelInfo(level).name
  const other=resume?data.track:data.exercise
  const prompt=resume?(data.exercise.mode==='test'?'Resume test':'Resume practice'):partial?'Resume listening':data.settings.lesson==='flash'?'Start flashcards':'Start listening'
  const start=resume?'resume':partial?'continue':sequence?'sequence':'listen'
  const duration=listeningPlan(data.settings.listenPath).duration
  return `<article class="hero">
    <small><i></i>${resume||partial?'Continue learning':sequence?'Progression recognition':'Chord recognition'} &nbsp; / &nbsp; Level 0${level}</small>
    <h1>${heading}</h1>
    <p>${resume?'Pick up where you left off.':partial?time(offset)+' of '+time(data.track.duration)+(sequence?' · Electric piano':' · Piano'):
      time(duration)+' · '+(sequence?data.settings.pPattern<0?'Entire level':P.label(data.settings.pPattern):
      data.settings.pattern<0?'Entire level':nameOf(data.settings.pattern))}</p>
    <div class="actions"><button class="bright" data-start="${start}">${icon('play')}${prompt}</button>
    <button class="glass" data-open-path="${path}" data-level="${level}">Explore level</button></div>
    </article>
    ${partial && data.exercise?`<button class="strip" data-start="${resume?'continue':'resume'}">
      ${icon(resume?'setup':'practice')}<span><b>Resume ${resume?'listening':data.exercise.mode}</b>
      <span>${other.level?'Progressions':'Chords'} · Level ${(other.level||other.chordLevel||1)}</span></span>${icon('arrow')}</button>`:''}
    ${savedRoutines(true)}
    <h2>Ear training</h2>
    ${pathCards()}
    <button class="strip" data-go="setup">${icon('setup')}<span><b>Hands-free listening</b><span>${time(duration)} · ${data.settings.listenPath==='chords'?'Chords':'Progressions'} · Customise session</span></span>${icon('arrow')}</button>
    <h2>Music theory</h2>
    <div class="study-links">
      <button class="strip" data-go="theory">${icon('theory')}<span><b>Scales</b><span>${data.settings.key} major</span></span></button>
      <button class="strip" data-go="chordStudy">${icon('test')}<span><b>Chord spelling</b><span>Level ${data.settings.studyLevel}</span></span></button>
    </div>
    <div class="row"><h2>Your progress</h2><button class="link" data-go="progress">View all</button></div>${stats()}${recent()}`
}
const levelField=()=>select('Level','level',P.levels.map((_,i)=>[i+1,'Level '+(i+1)]))
const keyField=()=>select('Major key','pKey',[[-1,'Random'],...L.roots.map((name,i)=>[i,name])])
const practiceFields=()=>select('Practice length','practiceLength',[[0,'Unlimited'],[10,'10 questions'],[20,'20 questions']])+
  select('Speak answers','feedbackVoice',[[1,'After answering'],[0,'Off']])
const cueHelp=level=>level===1?'Each pattern starts on 1, with no extra cue.':
  'A short, high note gives you the key. Count the chords after the pause.'
const chordLevelField=(key='chordLevel')=>select('Chord level',key,L.levels.map((l,i)=>[i+1,(i+1)+' · '+l.name]))
const currentChords=()=>L.levelInfo(data.settings.chordLevel)
function levelReport(path,level) {
  const sequence=path==='progressions'
  const source=sequence?data.progressions:data
  const ids=sequence?P.ids(level):L.levelInfo(level).ids
  const rows=ids.map(id=>({
    label:sequence?P.label(id):nameOf(id),
    exposure:source.exposure[id]||0,
    practice:source.practice[id],
    tested:source.tested[id]
  }))
  const scores=rows.map(r=>r.tested)
  const mastered=scores.every(s=>s && (!sequence || s.registers?.length===2)) && L.mastered(scores)
  const count=scores.reduce((n,s)=>n+(s?.count||0),0)
  const right=scores.reduce((n,s)=>n+(s?.right||0),0)
  const name=sequence?rows.map(r=>r.label).join(' · '):L.levelInfo(level).name
  const status=mastered?'✓ Mastered':count?percent(right,count)+' · '+count+' tested':
    rows.some(r=>r.practice?.count||r.exposure)?'In progress':'Open'
  return {name,rows,status,mastered}
}
function trainingControls(path) {
  const sequence=path==='progressions'
  const {level,chordLevel,practiceLength,length}=data.settings
  const n=sequence?level:chordLevel
  const ex=data.exercise
  const resume=ex && Boolean(ex.level)===sequence
  return `<div class="panel training-controls">
    ${sequence?levelField()+keyField():chordLevelField()+rootField()}
    <details id="exerciseOptions"><summary>Practice &amp; test settings</summary>
      ${practiceFields()}${lengthField()}
    </details>
  </div>
  ${resume?`<button class="secondary wide" data-start="resume">${icon('play')}Resume ${ex.mode==='test'?'test':'practice'} · Level ${ex.level||ex.chordLevel||1}</button>`:''}
  <div class="mode-grid">
    <button class="primary" data-go="setup">${icon('setup')}Listen<span>Set up</span></button>
    <button class="secondary" data-start="practice">${icon('practice')}Practise<span>${practiceLength?practiceLength+' questions':'Unlimited'}</span></button>
    <button class="secondary" data-start="test">${icon('test')}Test<span>${length} questions</span></button>
  </div>
  <div class="row"><h2>Level ${n}</h2><button class="link" aria-label="View progress for level ${n}" data-report="${path}">${levelReport(path,n).status} ${icon('arrow')}</button></div>`
}
function chords() {
  return title('Chords','training','Ear Training')+trainingControls('chords')+`
    <h3>${currentChords().name}</h3><p>${currentChords().tip}</p>
    <div class="chord-options">${currentChords().ids.map(i=>`<button class="secondary" data-demo="${i}">${icon('play')}${nameOf(i)}</button>`).join('')}</div>
    <p id="demo" aria-live="polite"></p><button class="link wide" id="learnNotes">Learn these notes in Theory</button>`
}
function progressionPage() {
  const {level,pKey}=data.settings
  const ids=P.ids(level)
  const key=pKey<0?0:pKey
  const stats=data.progressions
  return title('Progressions','training','Ear Training')+trainingControls('progressions')+`
    <p>${cueHelp(level)} Follow the bass for the numbers. The upper notes move to the nearest chord tones.</p>
    <p>${pKey<0?'Preview in C major. Sessions use random keys.':'Preview in '+L.roots[key]+' major.'} Compare higher and lower bass movement.</p>
    ${ids.map(id=>{
      const score=stats.tested[id]
      return `<div class="panel preview">
        <h3>${P.label(id)} · ${P.names(key,id)}</h3>
        <div class="choices">${['Higher','Lower'].map((label,i)=>`<button class="secondary" data-preview="${id}" data-low="${i}">${icon('play')}${label}</button>`).join('')}</div>
        ${score?`<p>Tests · ${score.right} / ${score.count} correct</p>`:''}
      </div>`
    }).join('')}`
}
function progressionFeedback(q,row) {
  const options=row.answer===null?q.options:[...new Set([q.quality,row.answer])]
  return `${row.answer===null?'<p>Answer revealed</p>':verdict(row.correct,row.correct?'':'You chose '+P.label(row.answer)+'.')}
    <h2>${P.label(q.quality)} · ${L.roots[q.root]} major</h2>
    <p>${P.names(q.root,q.quality)} · ${q.lower?'Lower':'Higher'} register</p>
    <div class="answers sequences">${options.map(id=>`<button data-compare="${id}" class="secondary">${icon('play')}${P.label(id)}</button>`).join('')}</div>
    <button class="secondary wide" id="opposite">${icon('play')}Hear ${P.label(q.quality)} ${q.lower?'higher':'lower'}</button>
`
}
function listeningPlan(path) {
  return listening.build({...data.settings,listenPath:path},()=>0)
}
function routines() {
  return title('Saved routines','setup','Listen')+(savedRoutines()||'<p>Save a session in Listen to play it again here.</p>')
}
function savedRoutines(homePage=false) {
  if(!data.routines.length) return ''
  const items=homePage?data.routines.slice(0,2):data.routines
  const header=homePage?'<div class="row"><h2>Saved routines</h2><button class="link" data-go="routines">View all</button></div>':''
  return header+items.map(({name,settings},i)=>{
    const text=name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    const category=settings.listenPath==='chords'?'Chords · Level '+settings.chordLevel:'Progressions · Level '+settings.level
    const duration=settings.minutes?settings.minutes+' min':'Short'
    return `<div class="routine">
      <button class="strip" data-routine="${i}">${icon('play')}<span><b>${text}</b>
      <span>${category} · ${settings.lesson==='flash'?'Flashcards':'Listen'} · ${duration}${settings.loop?' · Loop':''}</span></span></button>
      ${homePage?'':`<button class="link" data-delete="${i}">Delete</button>`}</div>`
  }).join('')
}
function setup() {
  const s=data.settings
  const sequence=s.listenPath==='progressions'
  const flash=s.lesson==='flash'
  const track=listeningPlan(s.listenPath)
  const missing=labels.missing(track)
  const speaking=flash || s.voice!=='off'
  const speakers=[['builtIn','Built-in'],['personal','My recordings']]
  if(!flash && labels.supported()) speakers.push(['device','Device · Live'])
  const hint=track.speaker==='personal'?'Your recordings are included in the WAV.':
    track.speaker==='device'?'Live speech requires an open page. Choose Built-in for the lock screen.':
    s.speaker==='personal'?'Built-in voice will play until all selected labels are recorded.':
    'Voice is included in the audio, even offline.'
  return title('Listen')+`
    <div class="row">
      ${data.track && data.track.offset<data.track.duration?'<button class="link" data-start="continue">Resume session</button>':''}
      ${data.routines.length?`<button class="link" data-go="routines">Saved routines (${data.routines.length}) ${icon('arrow')}</button>`:''}
    </div>
    <div class="switcher" role="group" aria-label="Listening category">
    ${['Chords','Progressions'].map((name,i)=>`<button data-path="${name.toLowerCase()}" aria-pressed="${sequence===!!i}">${name}</button>`).join('')}</div>
    <div class="switcher lesson" role="group" aria-label="Listening mode">
      <button data-lesson="listen" aria-pressed="${!flash}">Guided listening</button>
      <button data-lesson="flash" aria-pressed="${flash}">Audio flashcards</button>
    </div>
    <p>${flash?'Listen, guess during the pause, then hear the answer and the same example again.':'Hear each pattern several times before moving on.'}</p>
    <div class="panel">
    ${sequence?`${levelField()}
      ${select('Pattern','pPattern',[[-1,'Entire level'],...P.ids(s.level).map(id=>[id,P.label(id)])])}
      ${keyField()}`:
      `${chordLevelField()}${select('Pattern','pattern',[[-1,'Entire level'],...currentChords().ids.map(i=>[i,nameOf(i)])])}${rootField()}`}
    ${flash?select('Thinking time','thinking',[2,3,4,5,8,10].map(n=>[n,n+' seconds'])):
      select('Repeats per group',sequence?'pRepeats':'repeats',Array.from({length:sequence?4:8},(_,i)=>[i+1,i+1]))}
    ${select('Duration','minutes',[[0,'Short session'],...[5,10,20,30].map(n=>[n,n+' minutes'])])}
    </div>
    <button class="primary wide" data-start="${sequence?'sequence':'listen'}">${icon('play')}Start ${flash?'flashcards':'listening'} · ${time(track.duration)}${s.loop?' loop':''}</button>
    <p>${speaking?(flash?'Spoken answers':s.voice==='before'?'Voice before each group':'Voice after each group'):'Voice off'} · ${track.blocks.length} ${flash?'cards':'groups'} · ${sequence?cueHelp(s.level):flash?'Answers stay hidden until the reveal.':'Chords in each set share a root.'}</p>
    <button class="secondary wide" id="saveRoutine">Save routine</button>
    <h2>Playback options</h2>
    <div class="panel">
      ${flash?'':select('Announce','voice',[['before','Before group'],['after','After group'],['off','Off']])}
      ${speaking?select('Voice','speaker',speakers):''}
      <label class="row field">Continuous playback<input type="checkbox" id="continuous" ${s.loop?'checked':''}></label>
      ${speaking?`<p>${hint}</p>
      <div class="row"><button id="previewVoice" class="link">${icon('play')}Preview voice</button>
      ${s.speaker==='personal'?`<button class="link" data-go="voices">${missing.length?'Record '+missing.length+' labels':'Manage labels'}</button>`:''}</div>`:''}
    </div>`
}
function voices() {
  const track=listeningPlan(data.settings.listenPath)
  const required=new Set(track.blocks.flatMap(b=>labels.ids(track.level,b.quality)))
  const available=!!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder)
  return title('Voice labels','setup','Listen')+`
    <p>Record each label once. LearnTone adds the recordings to your audio file for hands-free listening. They stay in this browser unless you share the WAV.</p>
    <p>${available?'Tap Record, then speak when prompted. Recording stops after 2.4 seconds.':'Recording needs a browser with microphone support and HTTPS or localhost.'}</p>
    <p role="status" id="recordStatus"></p>
    ${Object.entries(labels.words).filter(([id])=>required.has(id)).map(([id,word])=>
      `<div class="voice-row record"><b>${word}</b>
      ${labels.clips[id]?`<button data-hear="${id}" aria-label="Play ${word}">${icon('play')}</button><button data-remove="${id}">Delete</button>`:
        `<button class="link" data-record="${id}" ${available?'':'disabled'}>Record</button>`}</div>`).join('')}
    <button class="wide secondary" data-go="setup">Back to Listen</button>`
}
let recording=false
async function recordLabel(id) {
  if(recording) return
  recording=true
  player.stop()
  const status=find('recordStatus')
  status.textContent='Waiting for microphone…'
  try {
    await labels.capture(id,message=>{status.textContent=message})
    if(page==='voices' && labels.clips[id]) {
      paint()
      find('recordStatus').textContent='Saved “'+labels.words[id]+'”. Tap play to check it.'
    }
  } catch(error) {
    status.textContent=error.name==='NotAllowedError'?'Microphone access was denied.':error.message
  } finally {recording=false}
}
function reportLevels(path) {
  const sequence=path==='progressions'
  const levels=sequence?P.levels:L.levels
  const score=s=>s?.count?s.right+'/'+s.count+' · '+percent(s.right,s.count):'—'
  return levels.map((_,i)=>{
    const level=i+1
    const {name,rows,status,mastered}=levelReport(path,level)
    const active=level===(sequence?data.settings.level:data.settings.chordLevel)
    return `<details class="level-report" ${active?'open':''}>
      <summary><span>Level ${level} · ${name}</span><b class="${mastered?'complete':''}">${status}</b></summary>
      ${rows.map(r=>`<div class="record"><b>${r.label}</b>
        <div class="row">Listened <span>${time(r.exposure)}</span></div>
        <div class="row">Practice <span>${score(r.practice)}</span></div>
        <div class="row">Tests <span>${score(r.tested)}</span></div></div>`).join('')}
      <button class="link wide" data-open-path="${path}" data-level="${level}">Train level ${level} ${icon('arrow')}</button>
    </details>`
  }).join('')
}
let reportTab='chords'
function progress() {
  const tabs={chords:'Chords',progressions:'Progressions',theory:'Theory',history:'History'}
  return title('Your progress')+'<h2>Ear training totals</h2>'+stats()+`
    <div class="switcher reports" role="group" aria-label="Progress by topic">
      ${Object.entries(tabs).map(([id,label])=>`<button data-report="${id}" aria-pressed="${id===reportTab}">${label}</button>`).join('')}
    </div>`+reportContent()
}
function reportContent() {
  if(reportTab==='theory') return `<h2>Chord spelling</h2>
    ${spellingHistory(false)||'<p>Complete a spelling test to see your scores here.</p>'}
    <button class="secondary wide" data-go="chordStudy">Study chords</button>${keyOverview()}`
  if(reportTab==='history') return `<h2>Test history</h2>
    ${data.history.length?data.history.map((h,i)=>{
      const s=L.summary(h.rows)
      return `<button class="record row" data-result="${i}">${when(h.date)} · ${h.level?'Progressions '+h.level:'Chords '+(h.chordLevel||1)} · ${h.retry?'Retry':'Test'}<span>${s.right}/${s.count} · ${percent(s.right,s.count)}</span></button>`
    }).join(''):'<p>Completed ear training tests will appear here.</p>'}${recent()}`
  const sequence=reportTab==='progressions'
  return `<p>Master a level with 80% over at least 20 test answers and 70% on each ${sequence?'pattern across two keys, with correct answers in both registers':'quality across two roots'}.</p>
    <p>${sequence?data.progressions.tests:data.tests-data.progressions.tests} tests · Practice streak · ${(sequence?data.progressions:data).streak} correct in a row</p>
    ${reportLevels(reportTab)}`
}
function settings() {
  return title('Settings')+`<div class="panel">${select('Appearance','theme',[['dark','Dark'],['light','Light'],['auto','System']])}${rootField()}${lengthField()}</div>
    <p>Your progress stays in this browser on this device. Clearing site data can erase it.</p>
    <button class="secondary wide" id="reset">Reset progress</button>`
}

function scaleTable(key,active=-1) {
  return `<div class="scale">${theory.scale(key).map((note,i)=>`<div class="${i===active?'highlight':''}"><span>${i+1}</span><b>${note}</b></div>`).join('')}</div>`
}
function keyOverview() {
  const keys=theory.keys.map(key=>({key,...theory.mastery(data.theory[key])}))
  return `<h2>Major scales</h2><p>${keys.filter(k=>k.mastered).length} of ${keys.length} keys mastered</p>
  <div class="key-list">${keys.map(({key,mastered,ready})=>
    `<button data-key="${key}" class="secondary ${mastered?'highlight':''}">${key} major
    <span>${mastered?'✓ Mastered':ready+' / 7 degrees'}</span></button>`).join('')}</div>`
}
function masteryPanel(key) {
  const {streaks,ready,mastered,perfect}=theory.mastery(data.theory[key])
  const notes=theory.scale(key)
  return `<section class="mastery">
    ${mastered?`<div class="verdict highlight"><strong>✓ ${key} major mastered</strong>You got every degree right three times in a row.</div>`:
      `<h3>${ready} of 7 degrees mastered</h3><p>Get each degree right three times in a row. A miss resets only that degree. Reveals leave streaks unchanged.</p>`}
    <div class="scale">${notes.map((note,i)=>`<div class="${streaks[i]>=theory.goal?'highlight':''}">
      <span>${i+1}</span><b>${note}</b><span>${streaks[i]}/${theory.goal}</span></div>`).join('')}</div>
    ${perfect?`<p>You got every question right in ${perfect} ${key} major ${perfect===1?'session':'sessions'}.</p>`:''}
  </section>`
}
let card, sequence, deck, cursor
function theoryTabs(chords) {
  return `<div class="switcher" role="group" aria-label="Theory topic">
    <button data-go="theory" aria-pressed="${!chords}">Scales</button>
    <button data-go="chordStudy" aria-pressed="${chords}">Chords</button></div>`
}
const chordName=({root,quality})=>L.roots[root]+' '+nameOf(quality).toLowerCase()
function chordStudy() {
  const {studyLevel,studyRoot}=data.settings
  const level=L.levelInfo(studyLevel)
  const root=Math.max(0,studyRoot)
  return title('Music theory')+theoryTabs(true)+`
    <div class="panel">${chordLevelField('studyLevel')}
    ${select('Root note','studyRoot',[...L.roots.map((n,i)=>[i,n]),[-1,'Random in test']])}</div>
    <h2>${level.name}</h2><p>${level.tip}</p>
    ${level.ids.map(quality=>`<button class="strip" data-study="${quality}">
      ${icon('play')}<span><b>${chordName({root,quality})}</b>
      <span class="tones">${L.spell(root,quality).join(' · ')}</span>
      <span>${L.qualities[quality].formula.join(' · ')}</span></span></button>`).join('')}
    <p>Count from 1 in the ${L.roots[root]} major scale. ♭ lowers a note by one semitone and ♯ raises it. ♭♭ and 𝄪 move it by two.</p>
    <div class="panel">${select('Test length','studyLength',[5,10,20].map(n=>[n,n+' questions']))}
    <button class="primary wide" id="startSpelling">Test chord spelling</button></div>
    ${spellingHistory()}`
}
function spellingHistory(heading=true) {
  return data.chordHistory.length?`${heading?'<h2>Chord spelling</h2>':''}${data.chordHistory.slice(0,5).map(h=>
    `<div class="record row">${when(h.date)} · Level ${h.level} · ${h.root<0?'Mixed':L.roots[h.root]}${h.retry?' · Retry':''}<b>${h.right}/${h.count}</b></div>`).join('')}`:''
}
let spelling
function startSpelling(retry=false) {
  const {studyLevel:level,studyRoot:root}=data.settings
  const cards=retry?spelling.rows.filter(r=>!r.correct).map(({quality,root})=>({quality,root})):theory.spellingDeck(data.settings)
  spelling={level,root,cards,rows:[],picks:[],retry}
  go('chordQuiz')
}
function chordQuiz() {
  const {cards,rows,picks}=spelling
  const card=cards[rows.length]
  const size=L.qualities[card.quality].formula.length
  const keys=signs=>`<div class="note-bank">${signs.flatMap(sign=>[...'CDEFGAB'].map(letter=>
    `<button class="secondary" data-tone="${letter+sign}" ${picks.length===size?'disabled':''}>${letter+sign}</button>`)).join('')}</div>`
  return title(chordName(card),'chordStudy','Chord spelling')+`
    <small>Question ${rows.length+1} of ${cards.length}</small>
    <progress max="${cards.length}" value="${rows.length}"></progress>
    <p>Enter the notes in order, starting with the root. Spelling counts.</p>
    <div class="row"><b class="tones" aria-live="polite">${[...picks,...Array(size-picks.length).fill('–')].join(' · ')}</b>
    <button class="link" id="undoTone" ${picks.length?'':'disabled'}>Undo</button></div>
    ${keys(['','♭','♯'])}
    <details><summary>Double flats and sharps</summary>${keys(['♭♭','𝄪'])}</details>
    <button class="primary wide" id="submitChord" ${picks.length===size?'':'disabled'}>${rows.length+1===cards.length?'See results':'Next chord'}</button>`
}
function submitChord() {
  const {level,root,cards,rows,picks,retry}=spelling
  const card=cards[rows.length]
  const answer=L.spell(card.root,card.quality)
  if(picks.length!==answer.length) return
  rows.push({...card,picks,answer,correct:answer.every((n,i)=>picks[i]===n)})
  spelling.picks=[]
  if(rows.length<cards.length) return go('chordQuiz')
  const right=rows.filter(r=>r.correct).length
  data.chordHistory.unshift({date:Date.now(),level,root,right,count:rows.length,retry})
  data.chordHistory=data.chordHistory.slice(0,100)
  activity('Chord spelling · '+right+'/'+rows.length)
  go('chordScore')
}
function chordScore() {
  const {rows}=spelling
  const right=rows.filter(r=>r.correct).length
  return title('Chord spelling','chordStudy','Study chords')+`
    <h2>${percent(right,rows.length)} · ${right} of ${rows.length} correct</h2>
    ${right<rows.length?'<button class="primary wide" id="retrySpelling">Retry incorrect</button>':''}
    <button class="secondary wide" id="startSpelling">New test</button>
    ${rows.map(r=>`<h3>${chordName(r)}</h3>${verdict(r.correct,
      (r.correct?'':'You entered '+r.picks.join(' · ')+'<br>Answer · ')+r.answer.join(' · '))}`).join('')}`
}
function theoryPage() {
  const key=data.settings.key
  const score=data.theory[key] || {right:0,count:0}
  return title('Music theory')+theoryTabs(false)+`<p>Major scales · Learn the notes and their numbers without audio.</p>
    <div class="panel">${select('Major scale','key',theory.keys.map(k=>[k,k+' major']))}
    ${select('Recall','direction',[['note','Find the note'],['number','Find the degree'],['mixed','Both ways']])}
    ${select('Each note','rounds',[[2,'Twice'],[3,'Three times']])}</div>
    <h2>${key} major</h2>${masteryPanel(key)}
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
    ${masteryPanel(card.key)}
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
  ${card.earnedMastery?`<div role="status" class="verdict highlight"><strong>✓ ${card.key} major mastered</strong>Three correct answers in a row for every degree.</div>`:''}
  ${scaleTable(card.key,card.index)}<button class="wide primary" id="nextCard">${cursor===deck.length-1?'View results':'Next card'}</button>`:'<button class="wide link" id="showCard">Reveal answer</button>'}`
}

let started=0, resultIndex=0, demoRoot=0
function exercise() {
  const ex=data.exercise
  const q=ex.q
  const test=ex.mode==='test'
  const row=ex.feedback
  const index=test?ex.rows.length+1:ex.practiceStats.count+ex.practiceStats.revealed+Number(!row)
  const finished=!test && row && ex.length && index>=ex.length
  const label=ex.level?P.label:nameOf
  const subject=ex.level?'progression':'chord'
  const feedback=ex.level && row?progressionFeedback(q,row):row?`
    ${row.answer===null?'<h2>Answer revealed</h2>':verdict(row.correct,row.correct?'':'You chose '+nameOf(row.answer)+'.')}
    <h2>${L.roots[q.root]} ${nameOf(q.quality).toLowerCase()}</h2>
    <p>${L.spell(q.root,q.quality).join(' · ')}<br>${L.qualities[q.quality].formula.join(' · ')} · ${L.levelInfo(ex.chordLevel).tip}</p>
    <div class="chord-options">${[q.quality,...q.options.filter(i=>i!==q.quality)].map(i=>`<button class="secondary" data-compare="${i}">${icon('play')}${nameOf(i)}</button>`).join('')}</div>
`:''
  return `<button class="back" data-go="${ex.level?'progressions':'chords'}">${icon('back')}${ex.level?'Progressions':'Chords'}</button>
    <div class="row"><small>${test?'Test':'Practise'} · Level 0${ex.level||ex.chordLevel||1}</small><span>${ex.length?index+' / '+ex.length:'Unlimited · '+index}</span></div>
    ${ex.length?`<progress value="${index-1+Number(!!row)}" max="${ex.length}"></progress>`:''}
    <div class="focus"><h1>Which ${subject}?</h1>
    <button class="sound" id="replay" aria-label="Replay ${subject}">${icon('practice')}</button>
    <p>Replay ${subject}</p></div>
    ${row?feedback+`<button class="primary wide" id="${finished?'endPractice':'advance'}">${finished?'View summary':'Next '+subject}</button>`:`<div class="${ex.level?'answers sequences':'chord-options'}">${q.options.map(i=>`<button data-answer="${i}" class="secondary">${label(i)}</button>`).join('')}</div>
    ${test?'':'<button class="link wide" id="reveal">Reveal answer</button>'}`}
    ${!test && !finished?'<button class="link wide" id="endPractice">End practice</button>':''}`
}
let finishedPractice
function practiceDone() {
  const {count,right,revealed,level}=finishedPractice
  const path=level?'progressions':'chords'
  return title('Practice complete',path,level?'Progressions':'Chords')+`
    <div class="panel"><h2>${count?percent(right,count):'No guesses'}</h2>
    <p>${right} correct · ${count-right} incorrect · ${revealed} revealed</p></div>
    <button class="primary wide" data-go="${path}">Back to ${path}</button>`
}
function results() {
  const h=data.history[resultIndex]
  const s=L.summary(h.rows)
  const label=h.level?P.label:nameOf
  const previous=data.history.slice(resultIndex+1).find(t=>t.level===h.level && (t.chordLevel||1)===(h.chordLevel||1) && t.retry===h.retry && t.rows.length===s.count)
  const miss=s.count-s.right
  const ids=h.level?P.ids(h.level):L.levelInfo(h.chordLevel).ids
  const byQuality=ids.map(i=>L.summary(h.rows.filter(r=>r.quality===i)))
  const missed=i=>byQuality[i].count-byQuality[i].right
  const weak=ids.reduce((best,_,i)=>missed(i)>missed(best)?i:best,0)
  return title('Test results','progress','Progress')+`<p>${h.level?'Progressions · Level '+h.level:'Chords · Level '+(h.chordLevel||1)+' · '+L.levelInfo(h.chordLevel).name}</p><div class="panel">
  <h1>${percent(s.right,s.count)}</h1><p>${s.right} correct · ${miss} incorrect<br>${(s.seconds/s.count).toFixed(1)}s average response · ${s.replays} replays</p>
  ${byQuality.map((r,i)=>`<div class="row">${label(ids[i])} <span>${r.right} / ${r.count}</span></div>`).join('')}
  <p>${previous?'Previous score · '+percent(L.summary(previous.rows).right,s.count):'First attempt at this length'}</p></div>
  <p>${h.level?(miss?'Compare the missed patterns in both registers.':'Try another key or level.') :miss?'Listen again to '+nameOf(ids[weak]).toLowerCase()+' chords, then retry your misses.':'Try another root or move to the next level.'}</p>
  ${miss?'<button class="primary wide" id="retry">Retry incorrect ('+miss+')</button>':''}
  <button class="secondary wide" data-go="${h.level?'progressions':'chords'}">Back to ${h.level?'progressions':'chords'}</button>
  <h2>Answer review</h2>${h.rows.map((r,i)=>`<div class="row record">${i+1}. ${L.roots[r.root]} ${label(r.quality)} <span>${r.correct?'Correct':'Chose '+label(r.answer)} · ${r.seconds.toFixed(1)}s</span></div>`).join('')}`
}
const pages={routines,chordStudy,chordQuiz,chordScore,home,training,voices,practiceDone,chords,progressions:progressionPage,setup,settings,progress,exercise,results,theory:theoryPage,recall,buildScale,
  listen:()=>'<button class="back" data-go="setup">'+icon('back')+'Listening session</button>'}
function paint() {
  document.documentElement.dataset.theme=data.settings.theme
  navigation()
  main.className=page==='home'?'':'narrow'
  main.innerHTML=pages[page]()
  find('player').hidden=page!=='listen'
  save()
}
function selectLevel(path,n) {
  const [level,pattern]=path==='progressions'?['level','pPattern']:['chordLevel','pattern']
  if(data.settings[level]!==n) {
    data.settings[level]=n
    data.settings[pattern]=-1
  }
}
function go(next) {
  if(next!==page) {
    if(writable) find('warning').textContent=''
    if(page==='voices') labels.stop()
    if(next==='chords' || next==='progressions') {
      const source=page==='results'?data.history[resultIndex]:page==='exercise'?data.exercise:
        page==='practiceDone'?finishedPractice:null
      if(source && Boolean(source.level)===(next==='progressions')) selectLevel(next,source.level||source.chordLevel||1)
    }
    if(next==='progress') {
      if(page==='results') reportTab='history'
      if(['theory','chordStudy','chordQuiz','chordScore','recall','buildScale'].includes(page)) reportTab='theory'
      if(page==='chords'||page==='progressions') reportTab=page
    }
    if(next==='setup') {
      if(page==='progressions' || page==='chords') data.settings.listenPath=page
      if(page==='listen') data.settings.listenPath=data.track.level?'progressions':'chords'
    }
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
function note(root,quality,lower) {
  if(writable) find('warning').textContent=''
  try {player.playNote(root,quality,lower).catch(warn)} catch {warn()}
}
function replay() {
  const q=data.exercise.q
  if(!data.exercise.feedback) q.plays++
  note(q.root,q.quality,q.lower)
  save()
}
function nextQuestion() {
  const ex=data.exercise
  ex.feedback=null
  const index=ex.mode==='test'?ex.rows.length:ex.practiceStats.count+ex.practiceStats.revealed
  const retry=ex.retry?.[index] ?? ex.schedule?.[index]
  ex.q=ex.level?P.question(ex.level,ex.root,Math.random,retry):L.question(ex.root,Math.random,retry,ex.chordLevel)
  go('exercise')
  started=performance.now()
  replay()
}
function start(mode,retry,level,chordLevel) {
  if(['sequence','listen','continue'].includes(mode)) {
    if(mode!=='continue') {
      const listenPath=mode==='sequence'?'progressions':'chords'
      const settings={...data.settings,listenPath}
      data.track={...listening.build(settings),offset:0}
      activity((data.track.flash?'Flashcards':'Listening')+' · '+(data.track.level?'Progressions':'Chords'))
    }
    if(data.track.embedded && data.track.speaker!=='builtIn' && labels.missing(data.track).length) {
      find('warning').textContent='Voice labels changed. Start a new listening session.'
      return
    }
    data.last='listen'
    go('listen')
    try {player.load(data.track,data.track.offset,data.settings.loop).catch(warn)}
    catch {find('warning').textContent='Could not load this track. Open Listen and start a new session.'}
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
    if(!retry) level=page==='progressions'?data.settings.level:page==='listen'?data.track.level:undefined
    const root=level?(page==='listen'?data.track.key:data.settings.pKey):data.settings.root
    if(!level && !retry) chordLevel=(page==='listen'?data.track:data.settings).chordLevel||1
    data.exercise={mode,retry,root,level,chordLevel,length:retry?.length||data.settings.length,rows:[]}
    if(mode==='practice') {
      data.exercise.length=data.settings.practiceLength
      data.exercise.practiceStats={right:0,count:0,revealed:0}
    }
    if(!level && data.exercise.length && !retry) data.exercise.schedule=L.practiceDeck(data.exercise.length,Math.random,chordLevel)
    if(level && data.exercise.length && !retry) data.exercise.schedule=P.testDeck(level,data.exercise.length)
    activity((mode==='test'?'Test':'Practice')+' · '+(level?'Progressions':'Chords'))
    nextQuestion()
  }
}
function answer(value) {
  const ex=data.exercise
  if(ex.feedback) return
  const row=L.assess(ex.q,value,(performance.now()-started)/1000)
  if(ex.level) row.lower=ex.q.lower
  player.stop()
  if(ex.mode==='practice') {
    L.record(ex.level?data.progressions:data,'practice',row)
    const stats=ex.practiceStats
    if(row.answer===null) stats.revealed++
    else {stats.count++;stats.right+=Number(row.correct)}
    ex.feedback=row
    paint()
    if(data.settings.feedbackVoice) {
      const clip=labels.recording(ex.level,row.quality)
      if(clip) player.playPCM(clip).catch(warn)
      else labels.speak(ex.level,row.quality)
    }
    const done=ex.length && stats.count+stats.revealed>=ex.length
    find(done?'endPractice':'advance').focus({preventScroll:true})
  } else {
    ex.rows.push(row)
    if(ex.rows.length<ex.length) return nextQuestion()
    L.complete(data,ex.rows,!!ex.retry,ex.level,ex.chordLevel)
    activity('Test · '+L.summary(ex.rows).right+'/'+ex.rows.length)
    resultIndex=0
    data.last=null
    go('results')
  }
}
document.addEventListener('change',event=>{
  const field=event.target
  if(field.id==='loop' || field.id==='continuous') {
    audio.loop=data.settings.loop=field.checked
    if(field.id==='continuous') paint()
    save()
    return
  }
  const key=field.dataset.setting
  if(!key) return
  data.settings[key]=typeof data.settings[key]==='number'?Number(field.value):field.value
  if(key==='chordLevel') data.settings.pattern=-1
  if(key==='level') data.settings.pPattern=-1
  if(key==='root') demoRoot=data.settings.root<0?Math.floor(Math.random()*12):data.settings.root
  paint()
  if((page==='chords'||page==='progressions') && ['practiceLength','feedbackVoice','length'].includes(key)) find('exerciseOptions').open=true
  main.querySelector('[data-setting="'+key+'"]').focus()
})
document.addEventListener('click',event=>{
  const button=event.target.closest('button')
  if(!button || button.disabled) return
  const d=button.dataset
  if(d.report) {
    reportTab=d.report
    if(page!=='progress') return go('progress')
    paint()
    return main.querySelector('[data-report="'+reportTab+'"]').focus({preventScroll:true})
  }
  if(d.openPath) {
    selectLevel(d.openPath,Number(d.level))
    return go(d.openPath)
  }
  if(d.lesson) {
    data.settings.lesson=d.lesson
    if(d.lesson==='flash' && data.settings.speaker==='device') data.settings.speaker='builtIn'
    return paint()
  }
  if(d.routine!==undefined) {
    const saved=data.routines[Number(d.routine)].settings
    Object.assign(data.settings,listening.routine(saved))
    return start(saved.listenPath==='progressions'?'sequence':'listen')
  }
  if(d.delete!==undefined) {
    if(confirm('Delete this saved routine?')) {
      data.routines.splice(Number(d.delete),1)
      paint()
    }
    return
  }
  if(d.path) {
    data.settings.listenPath=d.path
    return paint()
  }
  if(d.record) return recordLabel(d.record)
  if(d.hear && !recording) return player.playPCM(labels.clips[d.hear]).catch(warn)
  if(d.remove && !recording) {
    labels.remove(d.remove)
    return paint()
  }
  if(d.study!==undefined) return note(Math.max(0,data.settings.studyRoot),Number(d.study))
  if(d.tone) {
    spelling.picks.push(d.tone)
    paint()
    const submit=find('submitChord')
    if(!submit.disabled) submit.focus({preventScroll:true})
    else {
      if(d.tone.length>2) main.querySelector('details').open=true
      main.querySelector('[data-tone="'+d.tone+'"]').focus({preventScroll:true})
    }
    return
  }
  if(d.key) {
    data.settings.key=d.key
    return go('theory')
  }
  if(d.go) return go(d.go)
  if(d.start) return start(d.start)
  if(d.answer!==undefined) return answer(Number(d.answer))
  if(d.compare!==undefined) return note(data.exercise.q.root,Number(d.compare),data.exercise.q.lower)
  if(d.preview!==undefined) return note(Math.max(0,data.settings.pKey),Number(d.preview),d.low==='1')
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
    card.earnedMastery=theory.recordRecall(data.theory,deck,cursor)
    if(card.earnedMastery) activity(card.key+' major mastered')
    return paint()
  }
  switch(button.id) {
    case 'previewVoice': {
      player.stop()
      const track=listeningPlan(data.settings.listenPath)
      const id=track.blocks[0].quality
      if(track.embedded) return player.playPCM(labels.recording(track.level,id,track.speaker)).catch(warn)
      return labels.speak(track.level,id)
    }
    case 'saveRoutine': {
      const name=prompt('Name this routine')?.trim().slice(0,48)
      if(!name) return
      const settings=listening.routine(data.settings)
      const i=data.routines.findIndex(r=>r.name===name)
      if(i>=0) {
        if(!confirm('Replace the saved routine with this name?')) return
        data.routines.splice(i,1)
      }
      data.routines.unshift({name,settings})
      paint()
      find('saveRoutine').textContent='Saved · '+name
      return
    }
    case 'learnNotes':
      data.settings.studyLevel=data.settings.chordLevel
      data.settings.studyRoot=data.settings.root
      return go('chordStudy')
    case 'startSpelling':return startSpelling()
    case 'retrySpelling':return startSpelling(true)
    case 'undoTone':spelling.picks.pop();return paint()
    case 'submitChord':return submitChord()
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
    case 'opposite': {
      const {root,quality,lower}=data.exercise.q
      return note(root,quality,!lower)
    }
    case 'replay':return replay()
    case 'reveal':return answer(null)
    case 'endPractice': {
      const {practiceStats,level}=data.exercise
      finishedPractice={...practiceStats,level,chordLevel:data.exercise.chordLevel}
      activity('Practice · '+practiceStats.right+'/'+practiceStats.count+' correct')
      data.exercise=null
      data.last=null
      return go('practiceDone')
    }
    case 'advance':return nextQuestion()
    case 'retry':return start('test',data.history[resultIndex].rows.filter(r=>!r.correct),data.history[resultIndex].level,data.history[resultIndex].chordLevel)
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
