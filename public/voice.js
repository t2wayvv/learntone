// Device speech is live. Offline prompts and personal recordings can be embedded.
globalThis.labels = (() => {
  const words={major:'Major',minor:'Minor',1:'One',2:'Two',4:'Four',5:'Five',6:'Six',7:'Seven',9:'Nine',
    diminished:'Diminished',augmented:'Augmented',sus:'Sus',dominant:'Dominant',half:'Half',add:'Add'}
  const ids=(level,id)=>level?progressions.patterns[id].map(String):learning.qualities[id].voice
  const prefix='learntone.voice.'
  const clips={}
  const rate=22050
  const gap=Math.round(rate*.12)
  const supported=()=>!!(globalThis.speechSynthesis && globalThis.SpeechSynthesisUtterance)
  function read() {
    for(const id of Object.keys(words)) {
      try {
        const value=localStorage.getItem(prefix+id)
        if(value) clips[id]=new Int16Array(Uint8Array.from(atob(value),c=>c.charCodeAt(0)).buffer)
      } catch { /* Missing or disabled storage leaves live speech available. */ }
    }
  }
  function text(level,id) {
    if(level) return ids(level,id).map(k=>words[k]).join(', ')
    return ids(level,id).map(k=>k==='sus'?'Suspended':words[k]).join(' ')+' chord'
  }
  function cancel() { if(supported()) speechSynthesis.cancel() }
  function speak(level,id) {
    if(!supported()) return
    cancel()
    const line=new SpeechSynthesisUtterance(text(level,id))
    line.lang='en-GB'
    line.rate=.94
    line.onerror=e=>{
      if(!['canceled','interrupted'].includes(e.error)) {
        document.getElementById('warning').textContent='Device speech unavailable. Save your own voice prompts in Listen.'
      }
    }
    speechSynthesis.speak(line)
  }
  function missing(track) {
    return [...new Set(track.blocks.flatMap(b=>ids(track.level,b.quality)))].filter(id=>!clips[id])
  }
  function recording(level,quality,speaker) {
    const parts=ids(level,quality).map(id=>speaker==='builtIn'?cueVoice.word(id):clips[id])
    if(parts.some(part=>!part)) return null
    const out=new Int16Array(parts.reduce((size,part)=>size+part.length+gap,0))
    let start=0
    for(const part of parts) {
      out.set(part,start)
      start+=part.length+gap
    }
    return out
  }
  function prepare(track,timing,speaker) {
    if(!timing || timing==='off') return track
    const personal=missing(track).length===0
    if(speaker==='personal' && !personal || speaker==='device' && !supported()) speaker='builtIn'
    const embedded=speaker?speaker!=='device':personal
    if(!embedded && !supported()) return track
    const lengths=track.blocks.map(({quality})=>embedded?
      recording(track.level,quality,speaker).length/rate+.35:Math.max(1.9,ids(track.level,quality).length*.75+.7))
    const slot=Math.ceil(Math.max(...lengths)*2)/2
    const group=track.group+slot
    return {...track,timing,speaker,embedded,slot,group,duration:group*track.blocks.length}
  }
  function remove(id) {
    localStorage.removeItem(prefix+id)
    delete clips[id]
  }
  function saveClip(id,pcm) {
    let binary=''
    for(const byte of new Uint8Array(pcm.buffer)) binary+=String.fromCharCode(byte)
    localStorage.setItem(prefix+id,btoa(binary))
    clips[id]=pcm
  }
  // Trim silent margins, resample to the piano renderer's rate and limit peak gain.
  function convert(samples,hz) {
    let peak=0
    for(const s of samples) peak=Math.max(peak,Math.abs(s))
    if(peak<.01) throw Error('Too quiet. Move closer and try again.')
    const threshold=Math.max(.004,peak*.035)
    let first=0,last=samples.length-1
    while(Math.abs(samples[first])<threshold) first++
    while(Math.abs(samples[last])<threshold) last--
    first=Math.max(0,first-Math.floor(hz*.07))
    last=Math.min(samples.length-1,last+Math.floor(hz*.1))
    const out=new Int16Array(Math.floor((last-first)*rate/hz))
    if(out.length<rate*.18) throw Error('Try again and say the full word.')
    for(let i=0;i<out.length;i++) {
      const t=first+i*hz/rate
      const j=Math.floor(t)
      const value=samples[j]+(samples[j+1]-samples[j])*(t-j)
      out[i]=Math.round(value*18500/peak*Math.min(1,i/150,(out.length-1-i)/150))
    }
    return out
  }
  let recorder,stream,generation=0
  function stop() {
    generation++
    if(recorder?.state==='recording') recorder.stop()
    stream?.getTracks().forEach(t=>t.stop())
  }
  async function capture(id,status) {
    stop()
    const current=generation
    const input=await navigator.mediaDevices.getUserMedia({audio:true})
    if(current!==generation) {input.getTracks().forEach(t=>t.stop());return}
    stream=input
    let context
    try {
      const chunks=[]
      recorder=new MediaRecorder(stream)
      const active=recorder
      const blob=await new Promise((resolve,reject)=>{
        active.ondataavailable=e=>chunks.push(e.data)
        active.onerror=()=>reject(Error('Recording failed.'))
        active.onstop=()=>resolve(new Blob(chunks,{type:active.mimeType}))
        active.start()
        status('Say “'+words[id]+'” now')
        setTimeout(()=>{if(active.state==='recording') active.stop()},2400)
      })
      input.getTracks().forEach(t=>t.stop())
      if(current!==generation) return
      context=new (window.AudioContext||window.webkitAudioContext)()
      const decoded=await context.decodeAudioData(await blob.arrayBuffer())
      if(current===generation) saveClip(id,convert(decoded.getChannelData(0),decoded.sampleRate))
    } finally {
      input.getTracks().forEach(t=>t.stop())
      if(context) await context.close()
    }
  }
  read()
  return {words,ids,clips,prepare,recording,missing,capture,stop,remove,supported,speak,cancel,convert}
})()
