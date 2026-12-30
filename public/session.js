// Classic script so that the desktop player also works from file://.
globalThis.listeningSession = (() => {
  const rate = 22050
  const root = 60
  const qualities = learning.qualities.map((q,i)=>({
    ...q, name:'C '+q.name.toLowerCase(), notes:learning.spell(0,i).join(' · ')
  }))
  const repeats = 4
  const spacing = 2.5
  const group = repeats * spacing + 2
  const duration = group * 10
  const frequency = midi => 440 * 2 ** ((midi - 69) / 12)

  function position(seconds) {
    const time = Math.min(duration - 0.001, Math.max(0, seconds))
    return {
      quality: qualities[Math.floor(time / group) % qualities.length],
      repeat: Math.min(repeats, Math.floor(time % group / spacing) + 1)
    }
  }

  // Each partial is a damped oscillator. Its recurrence avoids per-sample
  // trigonometry, so the required keys can be rendered once on a phone.
  function addPartial(output, hz, gain, decay) {
    const angle = 2 * Math.PI * hz / rate
    const radius = Math.exp(-decay / rate)
    const a = 2 * radius * Math.cos(angle)
    const b = radius * radius
    let previous = -gain * Math.sin(angle) / radius
    let current = 0
    for (let i = 0; i < output.length; i++) {
      output[i] += current
      const next = a * current - b * previous
      previous = current
      current = next
    }
  }

  function pianoKey(midi) {
    const sound = new Float32Array(rate * 2)
    // Slightly different string tunings give a moving sustain. String
    // stiffness stretches upper partials while leaving the first in tune.
    const fundamental = frequency(midi)
    const spectrum = [1, .52, .31, .12, .09, .055, .018, .012, .023, .013]
    spectrum.forEach((gain, index) => {
      const n = index + 1
      const hz = fundamental * n * Math.sqrt(1 + .00024 * (n*n - 1))
      const decay = .82 + .44 * index + .055 * index * index
      addPartial(sound, hz, gain * .58, decay)
      addPartial(sound, hz * .9991, gain * .22, decay + .38)
      addPartial(sound, hz * 1.0012, gain * .20, decay + .26)
    })
    // Short, muted soundboard response to the hammer strike.
    addPartial(sound, 112, .21, 33)
    addPartial(sound, 186, .12, 45)
    for (let i = 0; i < sound.length; i++) {
      sound[i] *= 1 - Math.exp(-i / (rate * .004))
    }
    return sound
  }

  // Use the same touch variations for both qualities to keep comparisons fair.
  const touches = [
    { delays: [0, 7, 11], gains: [1, .98, .93], release: 1.47 },
    { delays: [3, 0, 6], gains: [.91, .95, .88], release: 1.33 },
    { delays: [0, 4, 8], gains: [.97, 1, .94], release: 1.42 },
    { delays: [5, 2, 0], gains: [.94, .94, .91], release: 1.55 }
  ]

  function triad(notes, touch) {
    const mix = new Float32Array(rate * 2)
    notes.forEach((note, index) => {
      const offset = Math.round(touch.delays[index] * rate / 1000)
      for (let i = offset; i < mix.length; i++) {
        mix[i] += note[i - offset] * touch.gains[index]
      }
    })
    const samples = new Int16Array(mix.length)
    for (let i = 0; i < mix.length; i++) {
      const t = i / rate
      const damper = Math.exp(-9 * Math.max(0, t - touch.release))
      const fade = Math.min(1, (mix.length - 1 - i) / (.06 * rate))
      samples[i] = Math.round(5350 * mix[i] * damper * fade)
    }
    return samples
  }

  function sample(key,quality,variant=0,keys=new Map()) {
    return pianoChord(learning.chord(root+key,quality),variant,keys)
  }

  function pianoChord(pitches,variant,keys) {
    const notes = pitches.map(midi => {
      if (!keys.has(midi)) keys.set(midi, pianoKey(midi))
      return keys.get(midi)
    })
    return triad(notes,touches[variant % touches.length])
  }

  function phrase(block,keys=new Map(),clips=new Map()) {
    const P=progressions
    const {root,quality,lower}=block
    const pcm=new Int16Array(P.spacing(quality)*rate)
    function play(pitches,start,seconds) {
      const id=pitches.join()
      if(!clips.has(id)) clips.set(id,pianoChord(pitches,0,keys))
      const sound=clips.get(id)
      const length=Math.round(seconds*rate)
      const offset=Math.round(start*rate)
      for(let i=0;i<length;i++) {
        const fade=Math.min(1,(length-i-1)/(.14*rate))
        pcm[offset+i]=Math.round(sound[i]*fade)
      }
    }
    const cue=P.cue(quality)
    if(cue) {
      const midi=P.triad(root,1,false)[0]+12
      if(!keys.has(midi)) keys.set(midi,pianoKey(midi))
      const sound=keys.get(midi)
      for(let i=0;i<rate*.55;i++) {
        pcm[i]=Math.round(6500*sound[i]*Math.min(1,(rate*.55-i)/(.14*rate)))
      }
    }
    P.patterns[quality].forEach((degree,i)=>{
      play(P.triad(root,degree,lower),cue+i*P.beat,P.beat-.1)
    })
    return pcm
  }

  function render(track) {
    const length = track ? track.duration : duration
    const bytes = length * rate * 2
    const buffer = new ArrayBuffer(44 + bytes)
    const header = new DataView(buffer)
    const label = (offset, text) => [...text].forEach((c,i) => header.setUint8(offset+i,c.charCodeAt(0)))
    label(0,'RIFF')
    header.setUint32(4, bytes + 36, true)
    label(8,'WAVEfmt ')
    header.setUint32(16, 16, true)
    header.setUint16(20, 1, true)
    header.setUint16(22, 1, true)
    header.setUint32(24, rate, true)
    header.setUint32(28, rate * 2, true)
    header.setUint16(32, 2, true)
    header.setUint16(34, 16, true)
    label(36,'data')
    header.setUint32(40, bytes, true)
    const keys = new Map()
    const clips = new Map()
    const blocks = track?.blocks ?? Array.from({length:10},(_,i)=>({root:0,quality:i%2}))
    for (const [index,block] of blocks.entries()) {
      const start = index * (track?.group ?? group)
      if(track?.embedded) {
        const voice=labels.recording(track.level,block.quality)
        if(!voice || voice.length>track.slot*rate) throw Error('Voice prompts changed. Start a new session.')
        const at=start+(track.timing==='after'?track.group-track.slot:0)
        for(let i=0;i<voice.length;i++) header.setInt16(44+2*(at*rate+i),voice[i],true)
      }
      const musicStart=start+(track?.timing==='before'?track.slot:0)
      for (let n = 0; n < (track?.repeats ?? repeats); n++) {
        let clip
        if(track?.level) {
          clip=phrase(progressions.variation(block,n),keys,clips)
        } else {
          const id = [block.root,block.quality,n%4].join()
          if (!clips.has(id)) clips.set(id,sample(block.root,block.quality,n,keys))
          clip = clips.get(id)
        }
        const offset = (musicStart + n * (track?.step ?? spacing)) * rate
        for (let i = 0; i < clip.length; i++) header.setInt16(44 + 2*(offset+i), clip[i], true)
      }
    }
    return buffer
  }
  return { rate, duration, repeats, group, qualities, position, render, frequency, sample, phrase }
})()
