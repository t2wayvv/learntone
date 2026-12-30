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
