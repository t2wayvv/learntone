import test from 'node:test'
import assert from 'node:assert/strict'
import '../public/learning.js'
import '../public/session.js'
const s = globalThis.listeningSession
const buffer = s.render()
const pcm = new Int16Array(buffer,44)

test('parallel triads differ only by a semitone in the third', () => {
  assert.deepEqual(s.qualities.map(q=>q.intervals),[[0,4,7],[0,3,7]])
  assert.equal(s.frequency(69),440)
  assert.ok(Math.abs(s.frequency(60)-261.626)<0.001)
})
test('mono 16-bit WAV with correct sample count and no clipping', () => {
  const file = Buffer.from(buffer)
  assert.equal(file.toString('ascii',0,4),'RIFF')
  assert.equal(file.toString('ascii',8,16),'WAVEfmt ')
  assert.equal(file.readUInt32LE(4),file.length-8)
  assert.equal(file.readUInt32LE(40),pcm.byteLength)
  assert.equal(file.readUInt32LE(24),22050)
  assert.equal(file.readUInt16LE(22),1)
  assert.equal(file.readUInt16LE(34),16)
  assert.equal(pcm.length,120*22050)
  assert.ok(pcm.every(x=>Math.abs(x)<30000))
})
test('all 40 repetitions match display, with silent tails and alternating groups', () => {
  const examples = [0,2.5,5,7.5,12,14.5,17,19.5].map(t=>pcm.slice(t*s.rate,(t+2)*s.rate))
  assert.ok(examples[0].some((x,i)=>x !== examples[1][i]))
  for(let n=0;n<10;n++) {
    for(let i=0;i<4;i++) {
      const t = n*12 + i*2.5
      const {quality,repeat} = s.position(t)
      assert.equal(quality.name, n%2 ? 'C minor':'C major')
      assert.equal(repeat,i+1)
      assert.deepEqual(pcm.subarray(t*s.rate,(t+2)*s.rate),examples[(n%2)*4+i])
      const end = i===3 ? (n+1)*12 : t+2.5
      assert.ok(pcm.subarray((t+2)*s.rate,end*s.rate).every(x=>x===0))
    }
  }
  assert.equal(s.position(120).quality.name,'C minor')
})
test('rendered pitches contain C4 and G4 plus the correct third', () => {
  function strength(start,midi) {
    let re=0, im=0
    for (let i=0;i<s.rate;i++) {
      const phase = i*2*Math.PI*s.frequency(midi)/s.rate
      const value = pcm[start*s.rate+i]
      re += value*Math.cos(phase)
      im += value*Math.sin(phase)
    }
    return Math.hypot(re,im)/s.rate
  }
  for(const [start,third,absent] of [[0,64,63],[12,63,64]]) {
    for (let n=0; n<4; n++) {
      const t = start + n*2.5
      for(const midi of [60,third,67]) assert.ok(strength(t,midi)>1000)
      assert.ok(strength(t,absent)<100)
    }
  }
})

test('extended piano chords include the seventh and ninth',()=>{
  for(const [id,pitches] of [[6,[60,64,67,71]],[14,[60,64,67,74]],[16,[60,63,67,70,74]]]) {
    const clip=s.sample(0,id)
    for(const midi of pitches) {
      let re=0,im=0
      for(let i=0;i<s.rate;i++) {
        const angle=i*2*Math.PI*s.frequency(midi)/s.rate
        re+=clip[i]*Math.cos(angle)
        im+=clip[i]*Math.sin(angle)
      }
      assert.ok(Math.hypot(re,im)/s.rate>800,'missing MIDI '+midi)
    }
  }
})
