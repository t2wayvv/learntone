import test from 'node:test'
import assert from 'node:assert/strict'
import '../public/learning.js'
import '../public/theory.js'
import '../public/session.js'
import '../public/voice.js'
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
  assert.equal(L.mastered(data.tested.slice(0,2)),false)
  for(const quality of [0,1]) {
    const q=L.question(1,()=>quality*.8)
    L.record(data,'tested',L.assess(q,quality,3))
  }
  assert.equal(L.mastered(data.tested.slice(0,2)),true)
  assert.equal(L.mastered(data.tested.slice(0,2),{minimum:30}),false)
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

test('inversions preserve all chord tones with stepwise upper voices and a separate root bass',()=>{
  const pitchClasses=notes=>notes.map(n=>n%12).sort((a,b)=>a-b)
  for(let key=0;key<12;key++) {
    for(const [quality,pattern] of P.patterns.entries()) {
      for(const lower of [false,true]) {
        const chords=P.voicings(key,quality,lower)
        assert.equal(chords.length,pattern.length)
        chords.forEach(({bass,upper},i)=>{
          const triad=P.triad(key,pattern[i],lower)
          assert.equal(bass,triad[0]-12)
          assert.ok(bass<upper[0] && upper[0]<upper[1] && upper[1]<upper[2])
          assert.deepEqual(pitchClasses(upper),pitchClasses(triad))
          if(i) upper.forEach((n,j)=>assert.ok(Math.abs(n-chords[i-1].upper[j])<=2))
        })
      }
    }
  }
})

test('1–6 sustains into the change with bass C3 to A3 or A2 and an identical interactive replay',()=>{
  const s=globalThis.listeningSession
  const track=P.plan({level:1,pKey:0,pPattern:2,pRepeats:2})
  const pcm=new Int16Array(s.render(track),44)
  assert.equal(pcm.length,16*s.rate)
  for(const [index,lower] of [false,true,false,true].entries()) {
    const offset=index*4*s.rate
    const clip=pcm.slice(offset,offset+4*s.rate)
    assert.deepEqual(clip,s.phrase({root:0,quality:2,lower}))
    const strength=(start,midi)=>{
      let re=0,im=0
      for(let i=0;i<s.rate*.5;i++) {
        const angle=i*2*Math.PI*s.frequency(midi)/s.rate
        const value=clip[start*s.rate+i]
        re+=value*Math.cos(angle)
        im+=value*Math.sin(angle)
      }
      return Math.hypot(re,im)/(s.rate*.5)
    }
    assert.ok(strength(0,48)>1200)
    assert.ok(strength(1.5,lower?45:57)>1200)
    assert.ok(clip.slice(1.46*s.rate,1.5*s.rate).some(x=>Math.abs(x)>500))
    assert.ok(clip.every(x=>Math.abs(x)<32000))
    assert.equal(clip[3*s.rate-1],0)
    assert.ok(clip.slice(3*s.rate).every(x=>x===0))
  }
})

test('higher levels use a consistent short tonic note regardless of starting degree',()=>{
  const s=globalThis.listeningSession
  for(const id of P.ids(1)) assert.equal(P.cue(id),0)
  const clips=[3,4,7,9].map(quality=>s.phrase({root:0,quality,lower:false}))
  for(const clip of clips) {
    assert.ok(clip.slice(0,s.rate*.55).some(x=>x!==0))
    assert.ok(clip.slice(s.rate*.55+1,s.rate*1.5).every(x=>x===0))
    assert.deepEqual(clip.slice(0,s.rate*1.5),clips[0].slice(0,s.rate*1.5))
  }
})

test('local labels play in order once per group, before or after, without overwriting piano',()=>{
  const s=globalThis.listeningSession
  const voice=globalThis.labels
  const base=P.plan({level:1,pKey:0,pPattern:2,pRepeats:2})
  assert.deepEqual(voice.missing(base),['1','6'])
  assert.deepEqual(voice.ids(3,7),['6','4','1','5'])
  voice.clips[1]=new Int16Array(2000).fill(123)
  voice.clips[6]=new Int16Array(2500).fill(456)
  const words=voice.recording(1,2)
  assert.equal(words[0],123)
  assert.equal(words[2000+Math.round(.12*s.rate)],456)
  const bare=new Int16Array(s.render(base),44)
  for(const timing of ['before','after']) {
    const track=voice.prepare(base,timing)
    assert.ok(track.embedded)
    const pcm=new Int16Array(s.render(track),44)
    assert.equal(pcm.length,track.duration*s.rate)
    for(let i=0;i<base.blocks.length;i++) {
      const start=i*track.group*s.rate
      const spoken=start+(timing==='before'?0:base.group*s.rate)
      const piano=start+(timing==='before'?track.slot*s.rate:0)
      assert.deepEqual(pcm.slice(spoken,spoken+words.length),words)
      assert.deepEqual(pcm.slice(piano,piano+base.group*s.rate),bare.slice(i*base.group*s.rate,(i+1)*base.group*s.rate))
    }
  }
  assert.equal(voice.prepare(base,'off'),base)
  assert.deepEqual(voice.ids(null,0),['major'])
  assert.deepEqual(voice.ids(null,1),['minor'])
})

test('voice conversion handles silence and resamples microphone input',()=>{
  const voice=globalThis.labels
  assert.throws(()=>voice.convert(new Float32Array(4000),48000),/quiet/)
  const input=new Float32Array(48000)
  input.fill(.3,12000,36000)
  const converted=voice.convert(input,48000)
  assert.ok(converted.length>11025 && converted.length<22050)
  assert.equal(Math.max(...converted),18500)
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

import '../public/speech.js'
import '../public/listening.js'

test('offline voice covers all numbers and chord qualities with finite, bounded samples',()=>{
  const keys=new Set(P.patterns.flat().map(String))
  for(const id of ['major','minor',...keys]) {
    const samples=cueVoice.word(id)
    assert.ok(samples.length>6000)
    assert.ok(samples.every(x=>Math.abs(x)<=18400))
    assert.ok(samples.some(x=>x>2000))
    assert.equal(samples.at(-1),0)
  }
})

test('flashcards hide the answer, pause, announce and replay identical PCM for both paths',async()=>{
  for(const path of ['chords','progressions']) {
    const settings={...L.fresh().settings,lesson:'flash',listenPath:path,level:3,pPattern:7,thinking:5,pKey:-1,root:-1}
    const track=listening.build(settings,()=>.4)
    assert.ok(track.embedded)
    const s=listeningSession
    const wav=s.file(track)
    const clip=new Int16Array(await wav.arrayBuffer(),44)
    const attack=(track.answerAt-5)*s.rate
    const answer=track.answerAt*s.rate
    const replay=track.replayAt*s.rate
    assert.ok(clip.subarray(0,attack).some(x=>x!==0))
    assert.ok(clip.subarray(attack,answer).every(x=>x===0))
    const label=labels.recording(track.level,track.blocks[0].quality,'builtIn')
    assert.deepEqual(clip.subarray(answer,answer+label.length),label)
    assert.deepEqual(clip.subarray(replay,replay+attack),clip.subarray(0,attack))
    assert.ok(listening.position(track,0).hidden)
    assert.ok(listening.position(track,track.answerAt-.5).thinking)
    assert.ok(listening.position(track,track.answerAt).prompt)
    assert.ok(listening.position(track,track.replayAt).replaying)
    assert.equal(listening.position(track,track.replayAt).hidden,false)
    assert.ok(listening.position(track,track.group).hidden)
  }
})

test('5–30 minute WAVs have exact lengths with complete groups, including fractional start times',async()=>{
  for(const minutes of [5,10,20,30]) {
    for(const lesson of ['flash','listen']) {
      const track=listening.build({...L.fresh().settings,minutes,lesson,thinking:8,listenPath:minutes%10?'chords':'progressions',level:4,pKey:-1})
      const wav=listeningSession.file(track)
      const bytes=minutes*60*22050*2
      assert.equal(wav.size,bytes+44)
      const header=new DataView(await wav.slice(0,44).arrayBuffer())
      assert.equal(header.getUint32(40,true),bytes)
      assert.ok(track.group>= (track.flash?track.replayAt+track.answerAt-track.thinking:track.repeats*(track.step??2.5)+track.slot))
      assert.equal(listening.position(track,track.duration-.01).index,track.blocks.length-1)
      assert.ok(new Int16Array(await wav.slice(-2000).arrayBuffer()).every(v=>v===0))
    }
  }
})

test('all chord levels match their intervals and spell all 12 roots',()=>{
  const expected=[
    [0,4,7],[0,3,7],[0,3,6],[0,4,8],[0,2,7],[0,5,7],
    [0,4,7,11],[0,3,7,10],[0,4,7,10],[0,3,6,10],[0,3,6,9],[0,3,7,11],
    [0,4,7,9],[0,3,7,9],[0,4,7,14],[0,4,7,11,14],[0,3,7,10,14],[0,4,7,10,14]
  ]
  assert.deepEqual(L.levels.flatMap(l=>l.ids),expected.map((_,i)=>i))
  assert.deepEqual(L.spell(0,10),['C','E♭','G♭','B♭♭'])
  assert.deepEqual(L.spell(6,3),['F♯','A♯','C𝄪'])
  for(const [id,intervals] of expected.entries()) {
    assert.ok(labels.recording(undefined,id,'builtIn').some(x=>x))
    for(let root=0;root<12;root++) {
      const pitches=intervals.map(i=>root+i)
      assert.deepEqual(L.chord(root,id),pitches)
      assert.deepEqual(L.spell(root,id).map(note=>{
        const offset=['♭♭','♭','','♯','𝄪'].indexOf(note.slice(1))
        assert.ok(offset>=0)
        return ('C D EF G A B'.indexOf(note[0])+offset+10)%12
      }),pitches.map(p=>p%12))
    }
  }
})

test('old progress retains original quality IDs and defaults to level one',()=>{
  const legacy=L.fresh()
  for(const key of ['practice','tested','exposure']) legacy[key].length=2
  legacy.tested[1].count=6
  legacy.routines=[{settings:{pattern:1}}]
  delete legacy.settings.chordLevel
  delete legacy.chordHistory
  const updated=L.restore(JSON.stringify(legacy))
  assert.deepEqual(updated.chordHistory,[])
  assert.equal(updated.tested[1].count,6)
  assert.equal(updated.tested[17].count,0)
  assert.equal(updated.settings.chordLevel,1)
  assert.deepEqual(L.selected(updated.routines[0].settings),[1])
})

test('level sets stay together on the same root, and spelling questions cover every quality',()=>{
  for(let n=1;n<=8;n++) {
    const {ids}=L.levelInfo(n)
    const s={...L.fresh().settings,chordLevel:n,root:-1,studyLevel:n,studyRoot:-1}
    const track=listening.build(s)
    assert.deepEqual(track.blocks.slice(0,ids.length).map(b=>b.quality),ids)
    assert.ok(track.blocks.slice(0,ids.length).every(b=>b.root===track.blocks[0].root))
    const deck=T.spellingDeck(s,()=>.99)
    assert.deepEqual(new Set(deck.map(c=>c.quality)),new Set(ids))
    assert.ok(deck.every(c=>c.root===11))
    s.pattern=ids.at(-1)
    assert.ok(listening.build(s).blocks.every(b=>b.quality===s.pattern))
  }
})

test('progressions strike the bass and three upper notes together once per change',()=>{
  const s=globalThis.listeningSession
  const block={root:0,quality:2,lower:true}
  const keys=new Map()
  s.phrase(block,keys)
  // Isolate each attack with a single impulse in the dry note cache.
  for(const id of keys.keys()) {
    for(const sound of keys.values()) sound.fill(0)
    keys.get(id)[0]=1
    const attacks=[]
    const pcm=s.phrase(block,{
      has:key=>keys.has(key),
      get:key=>{attacks.push(key);return keys.get(key)}
    })
    assert.equal(attacks.length,8)
    const first=attacks.indexOf(id)
    assert.equal(pcm.findIndex(x=>x!==0),Math.floor(first/4)*P.beat*s.rate)
  }
})
