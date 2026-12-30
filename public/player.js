const find = id => document.getElementById(id)
const audio = document.querySelector('audio')
const session = globalThis.listeningSession
const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches
find('mode').textContent = installed ? 'Home Screen' : 'Browser'

const player = (() => {
  let track, context, source, url, last=0, seeking=false
  let spoken=-1
  const blockAt = t => Math.min(track.blocks.length-1, Math.floor(t/track.group))
  function update() {
    if (!track) return
    const time = audio.currentTime
    const {index,local,hidden,thinking,prompt,replaying}=listening.position(track,time)
    const block=track.blocks[index]
    const {root,quality}=block
    const leading=track.timing==='before'?track.slot:0
    const repeat=Math.min(track.repeats,1+Math.floor(Math.max(0,local-leading)/(track.step??2.5)))
    if(!prompt) spoken=-1
    if(prompt && !track.embedded && !audio.paused && !audio.ended && spoken!==blockAt(time)) {
      spoken=blockAt(time)
      labels.speak(track.level,quality)
    }
    if(hidden) {
      find('quality').textContent=track.level?'Which progression?':'Which chord?'
      find('notes').textContent=thinking?'Think of your answer':'Listen closely'
    } else if(track.level) {
      const lower=progressions.variation(block,repeat-1).lower
      find('quality').textContent=progressions.label(quality)
      find('notes').textContent=learning.roots[root]+' major · '+progressions.names(root,quality)+(lower?' · Lower':' · Higher')
    } else {
      find('quality').textContent = learning.roots[root]+' '+learning.qualities[quality].name.toLowerCase()
      find('notes').textContent = learning.spell(root,quality).join('   ·   ')
    }
    find('status').textContent = audio.error ? 'Audio unavailable' : audio.ended ? 'Session complete' :
      track.flash?(thinking?'Think · '+Math.ceil(track.answerAt-local)+'s':prompt?'Answer':replaying?'Replay':'Card '+(index+1)+' of '+track.blocks.length):
      prompt?'Spoken label':'Repeat '+repeat+' of '+track.repeats
  }
  function tick() {
    if (!track || seeking || audio.seeking) return
    const time=audio.currentTime
    // Split elapsed media time at pattern boundaries, including after a lock.
    if(time>last) {
      while(last<time && last<track.duration) {
        const index=blockAt(last)
        const end=Math.min(time,index===track.blocks.length-1?track.duration:(index+1)*track.group)
        if(end<=last) break
        player.credit(track.blocks[index].quality,end-last,track.level)
        last=end
      }
    }
    last=time
    player.savePosition(time)
    update()
  }
  audio.onseeking=()=>{seeking=true;spoken=-1;labels.cancel()}
  audio.onplaying=update
  audio.onseeked=()=>{seeking=false; last=audio.currentTime;tick()}
  audio.ontimeupdate=tick
  audio.onpause=()=>{spoken=-1;labels.cancel();tick()}
  audio.onended=tick
  audio.onerror=update
  document.addEventListener('visibilitychange',tick)
  function stop(unload=false) {
    labels.cancel()
    if (source) {source.stop(); source.disconnect(); source=null}
    audio.pause()
    if (track && unload) {
      track=null
      audio.removeAttribute('src')
      audio.load()
      URL.revokeObjectURL(url)
      url=null
    }
  }
  function playNote(root,quality,lower) {
    return playPCM(lower===undefined?session.sample(root,quality):session.phrase({root,quality,lower}))
  }
  function playPCM(pcm) {
    stop()
    context ??= new (window.AudioContext || window.webkitAudioContext)()
    const ready=context.resume()
    const buffer=context.createBuffer(1,pcm.length,session.rate)
    const channel=buffer.getChannelData(0)
    for (let i=0;i<pcm.length;i++) channel[i]=pcm[i]/32768
    source=context.createBufferSource()
    source.buffer=buffer
    source.connect(context.destination)
    source.start()
    return ready
  }
  function load(next,offset,loop) {
    stop()
    track=null
    if(url) URL.revokeObjectURL(url)
    url=URL.createObjectURL(session.file(next))
    track=next
    find('pathLabel').textContent=track.level?'PROGRESSIONS / LEVEL 0'+track.level:'CHORDS / LEVEL 0'+(track.chordLevel||1)
    spoken=-1
    find('voiceInfo').textContent=track.embedded?(track.speaker==='builtIn'?'Offline voice':'Recorded voice')+' · Included in the WAV.':
      track.slot?'Device voice · Keep LearnTone open for speech. Saved WAV contains piano only.':'Voice off'
    find('playPractice').textContent=track.level?'Practise this level':'Practise these chords'
    find('prev').ariaLabel=track.level?'Previous progression':'Previous chord'
    find('next').ariaLabel=track.level?'Next progression':'Next chord'
    last=offset
    seeking=false
    audio.src=find('save').href=url
    audio.loop=find('loop').checked=loop
    audio.currentTime=offset
    update()
    const playing=audio.play()
    update()
    return playing
  }
  find('prev').onclick=()=>{audio.currentTime=Math.max(0,blockAt(audio.currentTime)-1)*track.group}
  find('next').onclick=()=>{audio.currentTime=((blockAt(audio.currentTime)+1)%track.blocks.length)*track.group}
  return {playNote,playPCM,load,stop,tick}
})()
if ('mediaSession' in navigator) {
  const media = navigator.mediaSession
  const seek = t => { audio.currentTime = Math.max(0, Math.min(audio.duration || session.duration,t)) }
  const actions = {
    play: () => !find('player').hidden && audio.play().catch(() => { find('status').textContent = 'Press play in the player to resume.' }),
    pause: () => audio.pause(),
    seekto: e => seek(e.seekTime),
    seekbackward: e => seek(audio.currentTime - (e.seekOffset || 12)),
    seekforward: e => seek(audio.currentTime + (e.seekOffset || 12))
  }
  audio.addEventListener('play', () => {
    if ('MediaMetadata' in window) media.metadata = new MediaMetadata({
      title:find('pathLabel').textContent, artist:'LearnTone', album:'Ear training',
      artwork:[{src:new URL('icon-512.png',location.href).href, sizes:'512x512',type:'image/png'}]
    })
    for (const [action,handler] of Object.entries(actions)) {
      try { media.setActionHandler(action,handler) } catch { /* Optional on some devices. */ }
    }
  })
}

const offline = find('offline')
if (location.protocol !== 'file:' && isSecureContext && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready)
    .then(() => { offline.textContent = 'Offline ready' })
    .catch(() => { offline.textContent = 'Offline setup failed' })
} else offline.textContent = 'Offline cache unavailable'
