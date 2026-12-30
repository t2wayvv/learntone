import test from 'node:test'
import assert from 'node:assert/strict'
import '../public/learning.js'
import '../public/theory.js'
import '../public/session.js'
const L=globalThis.learning
const T=globalThis.theory

test('transposed triads, inversions and octave boundary',()=>{
  assert.deepEqual(L.chord(60,0,1),[64,67,72])
  assert.deepEqual(L.chord(61,1,2),[68,73,76])
  assert.deepEqual(L.spell(3,1),['E♭','G♭','B♭'])
  assert.deepEqual(L.spell(6,0),['F♯','A♯','C♯'])
  assert.deepEqual(L.spell(1,1),['D♭','F♭','A♭'])
  assert.equal(L.degree(65,8),77)
  assert.equal(L.degree(65,10),81)
})

test('all major scales have diatonic letters and correctly spaced notes',()=>{
  const keys=['C','D','E','F','G','A','B']
  for(const name of T.keys) {
    const notes=T.scale(name)
    assert.equal(notes[0],name)
    assert.equal(new Set(notes.map(n=>n[0])).size,7)
    const pitches=notes.map(n=>L.degree(0,keys.indexOf(n[0])+1)+(n.includes('♯')?1:n.includes('♭')?-1:0))
    assert.deepEqual(pitches.map(p=>(p-pitches[0]+12)%12),[0,2,4,5,7,9,11],name)
  }
  assert.equal(T.scale('C♯')[6],'B♯')
  assert.equal(T.scale('C♭')[3],'F♭')
})

test('recall cards work both ways without ordering the notes by degree',()=>{
  const third=T.card('C','note',()=>.32)
  assert.equal(third.answer,'E')
  assert.equal(third.prompt,'What’s the 3rd?')
  assert.notDeepEqual(third.options,T.scale('C'))
  assert.equal(T.card('C','number',()=>.32).answer,'3rd')
})

test('questions vary positions independently, retry exact pitches and reject invalid choices',()=>{
  const q=L.question(-1,()=>.99)
  assert.deepEqual(q,{quality:1,root:11,options:[1,0],plays:0})
  assert.deepEqual(L.question(-1,()=>0,q),{...q,options:[0,1]})
  assert.equal(L.question(4,()=>.1).root,4)
  assert.throws(()=>L.assess(q,3,1))
  assert.equal(L.assess(q,1,1).correct,true)
})

test('progress separates ungraded reveals, practice and tests, persists and restores defaults',()=>{
  const data=L.fresh()
  const q=L.question(4,()=>0)
  q.plays=3
  L.record(data,'practice',L.assess(q,null,4))
  assert.equal(data.practice[0].count,0)
  L.record(data,'practice',L.assess(q,1,4))
  L.complete(data,[L.assess(q,0,3)],false)
  assert.equal(data.practice[0].right,0)
  assert.equal(data.tested[0].right,1)
  assert.equal(data.tested[0].replays,2)
  assert.equal(data.tests,1)
  delete data.settings.theme
  const loaded=L.restore(JSON.stringify(data))
  assert.equal(loaded.settings.theme,'dark')
  assert.equal(loaded.history[0].rows[0].seconds,3)
  assert.throws(()=>L.restore('{"version":2}'))
})

test('mastery depends on scores for both patterns across roots',()=>{
  const data=L.fresh()
  for(let n=0;n<20;n++) {
    const q=L.question(0,()=>(n%2)*.8)
    L.record(data,'tested',L.assess(q,n%2,3))
  }
  assert.equal(L.mastered(data.tested),false)
  for(const quality of [0,1]) {
    const q=L.question(1,()=>quality*.8)
    L.record(data,'tested',L.assess(q,quality,3))
  }
  assert.equal(L.mastered(data.tested),true)
  assert.equal(L.mastered(data.tested,{minimum:30}),false)
})

test('passive and interactive PCM agree across all roots and both qualities',()=>{
  const s=globalThis.listeningSession
  const plan=L.plan({root:-1,repeats:1,pattern:-1},()=>.65)
  assert.equal(plan.duration,45)
  assert.equal(plan.blocks[0].root,plan.blocks[1].root)
  const pcm=new Int16Array(s.render(plan),44)
  assert.equal(pcm.length,45*s.rate)
  assert.deepEqual(pcm.slice(0,2*s.rate),s.sample(7,0))
  assert.deepEqual(pcm.slice(4.5*s.rate,6.5*s.rate),s.sample(7,1))
  for(let root=0;root<12;root++) for(const quality of [0,1]) {
    const samples=s.sample(root,quality)
    assert.ok(samples.every(x=>Math.abs(x)<30000))
    assert.equal(samples.at(-1),0)
  }
})

test('recall covers every degree once per round and balances mixed directions',()=>{
  for(const direction of ['mixed','note','number']) for(const rounds of [2,3]) {
    const cards=T.deck('B♭',direction,rounds)
    assert.equal(cards.length,7*rounds)
    for(let i=0;i<cards.length;i+=7) {
      assert.equal(new Set(cards.slice(i,i+7).map(c=>c.index)).size,7)
      if(i) assert.notEqual(cards[i].index,cards[i-1].index)
    }
    if(direction==='mixed') {
      for(const c of cards.slice(0,7)) {
        assert.notEqual(c.inverse,cards.slice(7,14).find(next=>next.index===c.index).inverse)
      }
    } else assert.ok(cards.every(c=>c.inverse===(direction==='number')))
  }
})

test('older totals stay intact, reveals are neutral and a miss only resets the affected degree',()=>{
  const scores=L.restore(JSON.stringify({version:1,theory:{C:{count:100,right:90}}})).theory
  assert.equal(T.mastery(scores.C).ready,0)
  const deck=T.deck('C','mixed',3)
  deck.forEach((card,i)=>{
    card.choice=card.answer
    T.recordRecall(scores,deck,i)
  })
  assert.equal(scores.C.count,121)
  assert.equal(scores.C.right,111)
  assert.equal(T.mastery(scores.C).mastered,true)
  const next=T.deck('C','note',2)
  next[0].choice=null
  T.recordRecall(scores,next,0)
  assert.equal(T.mastery(scores.C).mastered,true)
  next[1].choice=next[1].options.find(note=>note!==next[1].answer)
  T.recordRecall(scores,next,1)
  const saved=L.restore(JSON.stringify({version:1,theory:scores}))
  const result=T.mastery(saved.theory.C)
  assert.equal(result.ready,6)
  assert.equal(result.streaks[next[1].index],0)
  assert.equal(result.perfect,1)
})

import '../public/progressions.js'
const P=globalThis.progressions

test('the 13 progressions preserve Nashville degrees across keys and registers',()=>{
  assert.equal(P.patterns.length,13)
  assert.equal(P.names(0,2),'C → Am')
  assert.equal(P.names(2,7),'Bm → G → D → A')
  assert.deepEqual(P.triad(0,1,true),[60,64,67])
  assert.deepEqual(P.triad(0,6,false),[69,72,76])
  assert.deepEqual(P.triad(0,6,true),[57,60,64])
  for(let key=0;key<12;key++) {
    for(const lower of [false,true]) {
      const notes=[1,2,3,4,5,6,7].map(n=>P.triad(key,n,lower))
      assert.deepEqual(notes.map(ns=>ns.map(n=>n-ns[0])),[
        [0,4,7],[0,3,7],[0,3,7],[0,4,7],[0,4,7],[0,3,7],[0,3,6]
      ])
      for(const id of [3,4,5]) assert.equal(notes[id][0]<notes[0][0],lower)
      const sequences=P.patterns.map(ns=>ns.map(n=>notes[n-1][0]%12).join(','))
      assert.equal(new Set(sequences).size,13)
    }
  }
})

test('higher and lower 1–6 have identical tonic cues and C4, then A4 or A3',()=>{
  const s=globalThis.listeningSession
  const track=P.plan({level:1,pKey:0,pPattern:2,pRepeats:2})
  const pcm=new Int16Array(s.render(track),44)
  assert.equal(pcm.length,24*s.rate)
  for(const [index,lower] of [false,true,false,true].entries()) {
    const offset=index*6*s.rate
    const clip=pcm.slice(offset,offset+6*s.rate)
    assert.deepEqual(clip,s.phrase({root:0,quality:2,lower}))
    assert.ok(clip.slice(s.rate,2*s.rate).every(x=>x===0))
    assert.deepEqual(clip.slice(0,3.5*s.rate),pcm.slice(0,3.5*s.rate))
    assert.deepEqual(clip.slice(3.5*s.rate,4.5*s.rate),s.sample(lower?-3:9,1).slice(0,s.rate))
    assert.ok(clip.slice(5*s.rate).every(x=>x===0))
  }
})

test('test schedules cover both registers and offer distinct same-level choices',()=>{
  for(const level of [1,2,3,4]) {
    const ids=P.ids(level)
    for(const length of [5,10,15,20]) {
      const deck=P.testDeck(level,length)
      assert.equal(deck.length,length)
      for(const id of ids) {
        const variants=deck.filter(q=>q.quality===id)
        assert.equal(new Set(variants.map(q=>q.lower)).size>= (length>=2*ids.length?2:1),true)
      }
      for(const target of deck) {
        const q=P.question(level,-1,()=>.9,target)
        assert.deepEqual([...q.options].sort((a,b)=>a-b),ids)
        assert.equal(q.lower,target.lower)
        assert.equal(q.quality,target.quality)
        assert.equal(q.root,10)
      }
    }
  }
})
