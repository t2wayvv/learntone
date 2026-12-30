// Classic script so that the desktop player also works from file://.
globalThis.listeningSession = (() => {
  const rate = 22050
  const root = 60
  const qualities = learning.qualities.slice(0,2).map((q,i)=>({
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
    if(hz>=rate/2) return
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

  function mixChord(notes, touch) {
    const mix = new Float32Array(rate * 2)
    notes.forEach((note, index) => {
      const slot=index%touch.delays.length
      const offset = Math.round(touch.delays[slot] * rate / 1000)
      for (let i = offset; i < mix.length; i++) {
        mix[i] += note[i - offset] * touch.gains[slot]
      }
    })
    const gain=5350*Math.sqrt(3/notes.length)
    const samples = new Int16Array(mix.length)
    for (let i = 0; i < mix.length; i++) {
      const t = i / rate
      const damper = Math.exp(-9 * Math.max(0, t - touch.release))
      const fade = Math.min(1, (mix.length - 1 - i) / (.06 * rate))
      samples[i] = Math.max(-32000,Math.min(32000,Math.round(gain * mix[i] * damper * fade)))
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
    return mixChord(notes,touches[variant % touches.length])
  }

  // A soft tine attack above a slowly blooming pair of detuned strings.
  // Cache dry notes so the two registers and all repeats share synthesis.
  function electricKey(midi,bass) {
    const dry=new Float32Array(2*rate)
    const hz=frequency(midi)
    if(bass) {
      addPartial(dry,hz,1,.62)
      addPartial(dry,hz*2,.37,1.3)
      addPartial(dry,hz*3,.13,2.1)
    } else {
      addPartial(dry,hz,.72,1.28)
      addPartial(dry,hz*2,.19,2.6)
      addPartial(dry,hz*3,.09,4.2)
      addPartial(dry,hz*4.012,.11,11)
      const pad=new Float32Array(dry.length)
      addPartial(pad,hz*.9984,.24,.34)
      addPartial(pad,hz*1.0016,.24,.34)
      addPartial(pad,hz*2.002,.08,.54)
      let attack=1
      const step=Math.exp(-1/(.105*rate))
      for(let i=0;i<dry.length;i++) {
        dry[i]+=pad[i]*(1-attack)
        attack*=step
      }
    }
    let attack=1
    const step=Math.exp(-1/((bass ? .014:.007)*rate))
    for(let i=0;i<dry.length;i++) {
      dry[i]*=1-attack
      attack*=step
    }
    return dry
  }

  // Two gentle low-pass stages and four short, unequal, damped room returns.
  function finishPhrase(mix,pcm,start,end) {
    const wet=new Float32Array(end-start)
    for(const delay of [661,823,997,1153]) {
      const line=new Float32Array(delay)
      let damped=0
      for(let i=delay;i<wet.length;i++) {
        const tap=i%delay
        const input=mix[start+i-delay]+line[tap]*.58
        damped+=.38*(input-damped)
        line[tap]=damped
        wet[i]+=damped
      }
    }
    const alpha=1-Math.exp(-2*Math.PI*2350/rate)
    const fade=Math.round(.21*rate)
    const {round,max,min}=Math
    let low=0,out=0
    for(let i=start;i<end;i++) {
      low+=alpha*(mix[i]*5100+wet[i-start]*270-low)
      out+=alpha*(low-out)
      const remaining=end-i-1
      const gain=remaining>=fade?1:remaining/fade
      pcm[i]=round(max(-32000,min(32000,out*gain)))
    }
  }

  function phrase({root,quality,lower},keys=new Map()) {
    const P=progressions
    const pcm=new Int16Array(P.spacing(quality)*rate)
    const mix=new Float32Array(pcm.length)
    const cue=P.cue(quality)
    function play(midi,start,seconds,velocity,bass=false) {
      const id=(bass?'bass':'ep')+midi
      if(!keys.has(id)) keys.set(id,electricKey(midi,bass))
      const sound=keys.get(id)
      const offset=Math.round(start*rate)
      const length=Math.min(sound.length,Math.round(seconds*rate),mix.length-offset)
      const release=Math.round((bass ? .13:.32)*rate)
      for(let i=0;i<length;i++) {
        const remaining=length-i-1
        const gain=remaining>=release?1:remaining/release
        mix[offset+i]+=sound[i]*velocity*gain
      }
    }
    if(cue) {
      play(P.triad(root,1,false)[0]+12,0,.5,1.05)
      finishPhrase(mix,pcm,0,Math.floor(.55*rate))
    }
    // One attack per change. Let the upper voices ring into the next chord.
    P.voicings(root,quality,lower).forEach(({bass,upper},i)=>{
      const start=cue+i*P.beat
      const touch=[1,.91,.97,.88][i]
      const [low,mid,high]=upper
      play(bass,start,P.beat,.99*touch,true)
      play(low,start,P.beat+.24,.86*touch)
      play(mid,start,P.beat+.19,.74*touch)
      play(high,start,P.beat+.22,.83*touch)
    })
    // Keep the entire last second silent for flashcards and spoken cues.
    finishPhrase(mix,pcm,Math.round(cue*rate),pcm.length-rate)
    return pcm
  }

  function headerFor(length) {
    const bytes = Math.round(length*rate)*2
    const buffer = new ArrayBuffer(44)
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
    return buffer
  }

  // Reuse immutable blobs for repeated phrases, words and rests. Even a long
  // session has only a small vocabulary of clips. Safari gets one seekable URL.
  function assemble(track,asBlob) {
    const keys=new Map(), pieces=new Map()
    const length=track?.duration??duration
    const parts=[headerFor(length)]
    let frame=0
    function append(id,create) {
      if(!pieces.has(id)) {
        const pcm=create()
        const part=asBlob?new Blob([pcm]):pcm
        pieces.set(id,{part,frames:pcm.length})
      }
      const {part,frames}=pieces.get(id)
      parts.push(part)
      frame+=frames
    }
    function until(at) {
      const remaining=Math.round(at*rate)-frame
      if(remaining<0) throw Error('Overlapping session audio')
      if(remaining) append('rest'+remaining,()=>new Int16Array(remaining))
    }
    const blocks=track?.blocks??Array.from({length:10},(_,i)=>({root:0,quality:i%2}))
    for(const [index,block] of blocks.entries()) {
      const start=index*(track?.group??group)
      function prompt() {
        if(!track?.embedded) return
        append('voice'+block.quality,()=>{
          const voice=labels.recording(track.level,block.quality,track.speaker)
          if(!voice || voice.length>track.slot*rate) throw Error('Voice prompts changed. Start a new session.')
          return voice
        })
      }
      function play(n) {
        if(track?.level) {
          const variant=progressions.variation(block,n)
          append([block.root,block.quality,variant.lower].join(),()=>{
            const pcm=phrase(variant,keys)
            return track.flash?pcm.subarray(0,pcm.length-rate):pcm
          })
        } else {
          append([block.root,block.quality,n%4].join(),()=>sample(block.root,block.quality,n,keys))
        }
      }
      until(start)
      if(track?.timing==='before') prompt()
      const musicStart=start+(track?.timing==='before'?track.slot:0)
      for(let n=0;n<(track?.repeats??repeats);n++) {
        until(musicStart+n*(track?.step??spacing))
        play(n)
      }
      if(track?.timing==='after') {
        until(start+(track.answerAt??track.group-track.slot))
        prompt()
      }
      if(track?.flash) {
        until(start+track.replayAt)
        play(0)
      }
    }
    until(length)
    if(asBlob) return new Blob(parts,{type:'audio/wav'})
    const buffer=new ArrayBuffer(44+frame*2)
    const out=new Uint8Array(buffer)
    let offset=0
    for(const part of parts) {
      const bytes=part instanceof ArrayBuffer?new Uint8Array(part):new Uint8Array(part.buffer,part.byteOffset,part.byteLength)
      out.set(bytes,offset)
      offset+=bytes.length
    }
    return buffer
  }
  const render=track=>assemble(track,false)
  const file=track=>assemble(track,true)
  return { rate, duration, repeats, group, qualities, position, render, file, frequency, sample, phrase }
})()
