import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createContext,runInContext} from 'node:vm'

function app() {
  const handlers={}, elements={}, storage={}
  const element=id=>elements[id]??={dataset:{},addEventListener(){},focus(){},querySelector(){return element('input')}}
  const audio=element('audio')
  Object.assign(audio,{paused:true,removeAttribute(){},load(){},currentTime:0,pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()}})
  const document={
    documentElement:element('html'),getElementById:element,querySelector:element,
    addEventListener:(name,fn)=>handlers[name]=fn
  }
  let playing=0
  class AudioContext {
    resume(){return Promise.resolve()}
    createBuffer(_,length){return {getChannelData:()=>new Float32Array(length)}}
    createBufferSource(){return {connect(){},disconnect(){},start(){playing++},stop(){playing--}}}
  }
  const context=createContext({
    window:{AudioContext,scrollTo(){},addEventListener(){}},document,navigator:{},matchMedia:()=>({matches:false}),
    performance,URL,Blob,location:{protocol:'file:'},confirm:()=>true,
    localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v}
  })
  const run=code=>runInContext(code,context)
  const html=readFileSync('public/index.html','utf8')
  for(const [,file] of html.matchAll(/script defer src="([^"]+)"/g)) run(readFileSync('public/'+file,'utf8'))
  return {click:(dataset,id)=>handlers.click({target:{closest:()=>({dataset,id})}}),
    change:(setting,value)=>handlers.change({target:{dataset:{setting},value}}),
    run,screen:()=>element('main').innerHTML,audio,playing:()=>playing}
}
test('navigation, listening, practice with comparison, test, retry and theory drill',()=>{
  const {click,change,run,screen,audio,playing}=app()
  assert.match(screen(),/Start listening/)
  click({start:'listen'})
  assert.equal(audio.paused,false)
  audio.currentTime=15
  audio.ontimeupdate()
  assert.equal(run('data.exposure[1]'),3)
  click({go:'home'})
  assert.equal(audio.paused,true)
  assert.match(screen(),/Resume listening/)
  click({go:'chords'})
  change('length','5')
  click({start:'practice'})
  assert.equal(playing(),1)
  click({},'replay')
  assert.equal(playing(),1)
  click({answer:1-run('data.exercise.q.quality')})
  assert.equal(playing(),0)
  assert.match(screen(),/data-compare/)
  click({compare:'0'})
  click({compare:'1'})
  assert.equal(playing(),1)
  click({},'advance')
  click({},'reveal')
  assert.equal(run('data.reveals'),1)
  click({go:'chords'})
  click({start:'test'})
  for(let i=0;i<5;i++){
    assert.doesNotMatch(screen(),/Reveal|semitones|Correct|data-compare/)
    const quality=run('data.exercise.q.quality')
    click({answer:i===0?1-quality:quality})
  }
  assert.match(screen(),/80%/)
  click({},'retry')
  assert.equal(run('data.exercise.length'),1)
  click({answer:run('data.exercise.q.quality')})
  assert.match(screen(),/100%/)
  click({go:'progress'})
  assert.match(screen(),/Test history/)
  click({go:'theory'})
  change('key','F♯')
  assert.match(screen(),/E♯/)
  click({},'drill')
  click({choice:run('card.options.indexOf(card.answer)')})
  assert.match(screen(),/Correct/)
  assert.equal(run('data.theory["F♯"].right'),1)
  click({go:'theory'})
  click({},'buildScale')
  for(const note of ['F♯','G♯','A♯','B','C♯','D♯','E♯']) {
    click({pick:run('sequence.options.indexOf("'+note+'")')})
  }
  assert.match(screen(),/Correct!/)
  assert.equal(run('data.theory["F♯"].scalesRight'),1)
  assert.equal(run('data.tests'),2)
})

test('theory stops at the selected length and separates reveals from attempts',()=>{
  const {click,change,screen,run}=app()
  click({go:'theory'})
  for(const rounds of [2,3]) {
    if(rounds===3) change('rounds','3')
    click({},'drill')
    for(let i=0;i<rounds*7;i++) {
      assert.ok(screen().includes('Question '+(i+1)+' of '+rounds*7))
      if(i===0) click({},'showCard')
      else click({choice:run('card.options.indexOf(card.answer)')})
      if(i===rounds*7-1) assert.match(screen(),/View results/)
      click({},'nextCard')
    }
    assert.match(screen(),/Session complete/)
    assert.ok(screen().includes((rounds*7-1)+' of '+(rounds*7-1)+' attempts correct · 1 revealed'))
    assert.doesNotMatch(screen(),/Next card/)
    click({go:'theory'})
  }
})

test('theory marks both choices, distinguishes reveals and explains scale errors',()=>{
  const {click,screen,run}=app()
  click({go:'theory'})
  click({},'drill')
  assert.doesNotMatch(screen(),/✕|✓/)
  const wrong=run('card.options.findIndex(x=>x!==card.answer)')
  click({choice:wrong})
  assert.match(screen(),/✕ Incorrect/)
  assert.ok(screen().includes('✕ '+run('card.choice')))
  assert.ok(screen().includes('✓ '+run('card.answer')))
  click({},'nextCard')
  click({},'showCard')
  assert.doesNotMatch(screen(),/✕ Incorrect/)
  assert.match(screen(),/Answer revealed/)
  click({go:'theory'})
  click({},'buildScale')
  for(const note of ['C','D','E','F♯','G','A','B']) {
    click({pick:run('sequence.options.indexOf("'+note+'")')})
  }
  assert.match(screen(),/4 ✕/)
  assert.match(screen(),/4th degree · You chose F♯. Correct answer: F\./)
})

test('three perfect sessions are counted separately from degree streaks across sessions',()=>{
  const {click,run,screen}=app()
  click({go:'theory'})
  for(let n=1;n<=3;n++) {
    click({},'drill')
    for(let i=0;i<14;i++) {
      click({choice:run('card.options.indexOf(card.answer)')})
      if(n===2 && i===6) assert.match(screen(),/C major mastered/)
      click({},'nextCard')
    }
    if(n===1) assert.doesNotMatch(screen(),/C major mastered/)
    else assert.match(screen(),/C major mastered/)
  }
  assert.match(screen(),/every question right in 3 C major sessions/)
  click({go:'progress'})
  assert.match(screen(),/1 of 15 keys mastered/)
  click({key:'D'})
  assert.match(screen(),/0 of 7 degrees mastered/)
  assert.equal(run('data.settings.key'),'D')
})

test('progression sessions, comparisons, tests and retries preserve key and register',()=>{
  const {click,run,change,screen,audio,playing}=app()
  click({go:'progressions'})
  assert.match(screen(),/C → Am/)
  click({preview:'2',low:'1'})
  change('pPattern','2')
  click({start:'sequence'})
  assert.equal(playing(),0)
  assert.equal(audio.paused,false)
  audio.currentTime=7
  audio.ontimeupdate()
  assert.equal(run('data.progressions.exposure[2]'),7)
  assert.equal(run('data.exposure[0]'),0)
  click({start:'practice'})
  assert.match(screen(),/Which progression/)
  const q=run('data.exercise.q')
  click({},'replay')
  assert.equal(run('data.exercise.q.lower'),q.lower)
  click({answer:q.options.find(i=>i!==q.quality)})
  assert.match(screen(),/Incorrect/)
  click({},'opposite')
  assert.equal(run('data.exercise.q.lower'),q.lower)
  click({go:'progressions'})
  change('level','4')
  change('length','5')
  change('pKey','-1')
  click({start:'test'})
  const first=run('data.exercise.q')
  for(let i=0;i<5;i++){
    assert.doesNotMatch(screen(),/Higher|Lower|Reveal|→/)
    const current=run('data.exercise.q')
    click({answer:i?current.quality:current.options.find(id=>id!==current.quality)})
  }
  assert.match(screen(),/80%/)
  assert.equal(run('data.progressions.tests'),1)
  assert.equal(run('data.tested[0].count'),0)
  click({},'retry')
  for(const k of ['root','quality','lower']) assert.equal(run('data.exercise.q')[k],first[k])
  click({answer:first.quality})
  assert.match(screen(),/100%/)
})

test('Ear Training groups both playable paths and keeps Home shortcuts',()=>{
  const {click,run,screen}=app()
  const nav=()=>run("document.querySelector('nav').innerHTML")
  const active=tab=>assert.ok(nav().includes('data-go="'+tab+'" aria-current="page"'))
  active('home')
  assert.equal(nav().match(/<button/g).length,5)
  assert.match(nav(),/Ear Training/)
  assert.doesNotMatch(nav(),/data-go="chords"/)
  for(const path of ['chords','progressions']) {
    assert.ok(screen().includes('data-go="'+path+'"'))
    click({go:'training'})
    active('training')
    assert.match(screen(),/<h1>Ear Training<\/h1>/)
    assert.match(screen(),/class="tile t2" disabled/)
    assert.match(screen(),/Coming soon/)
    assert.ok(screen().includes('data-go="'+path+'"'))
    click({go:path})
    active('training')
    assert.match(screen(),/class="back" data-go="training"/)
    click({start:'practice'})
    active('training')
    click({go:'home'})
  }
  for(const page of ['setup','theory','progress']){
    click({go:page})
    active(page)
  }
})

test('Listen switches paths and announces once per group. Practice waits for feedback and tests stay quiet',()=>{
  const {click,run,change,screen,audio}=app()
  run(`globalThis.spoken=[]
    globalThis.speechSynthesis={speak(line){spoken.push(line.text)},cancel(){}}
    globalThis.SpeechSynthesisUtterance=class {constructor(text){this.text=text}}`)
  click({go:'setup'})
  assert.match(screen(),/Continuous playback/)
  click({path:'progressions'})
  assert.match(screen(),/no extra cue/)
  change('pPattern','2')
  click({start:'sequence'})
  assert.equal(run('spoken.join()'),'One, Six')
  audio.currentTime=.5
  audio.ontimeupdate()
  assert.equal(run('spoken.length'),1)
  click({go:'setup'})
  click({path:'chords'})
  change('voice','after')
  click({start:'listen'})
  assert.equal(run('spoken.length'),1)
  audio.currentTime=12.1
  audio.ontimeupdate()
  assert.equal(run('spoken[1]'),'Major chord')
  click({go:'chords'})
  click({start:'practice'})
  assert.equal(run('spoken.length'),2)
  assert.match(screen(),/Unlimited/)
  click({},'reveal')
  assert.match(run('spoken[2]'),/^(Major|Minor) chord$/)
  click({},'endPractice')
  assert.match(screen(),/Practice complete/)
  click({go:'chords'})
  click({start:'test'})
  click({answer:0})
  assert.equal(run('spoken.length'),3)
})

test('finite practice balances qualities, excludes reveals and completes independently of tests',()=>{
  const {click,run,change,screen}=app()
  click({go:'chords'})
  change('practiceLength','10')
  click({start:'practice'})
  assert.equal(run('data.exercise.schedule.filter(q=>q.quality===0).length'),5)
  for(let i=0;i<10;i++) {
    if(i===0) click({},'reveal')
    else click({answer:run('data.exercise.q.quality')})
    if(i<9) click({},'advance')
  }
  assert.match(screen(),/View summary/)
  click({},'endPractice')
  assert.match(screen(),/9 correct · 0 incorrect · 1 revealed/)
  assert.equal(run('data.tests'),0)
  assert.equal(run('data.exercise'),null)
})
