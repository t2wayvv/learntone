const find = id => document.getElementById(id)
const audio = document.querySelector('audio')
const session = globalThis.listeningSession
const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches
find('mode').textContent = installed ? 'Home Screen' : 'Browser'

const player = (() => {
  let track, context, source, url, last=0, seeking=false
  const blockAt = t => Math.min(track.blocks.length-1, Math.floor(t/track.group))
  function update() {
    if (!track) return
    const time = audio.currentTime
    const {root,quality} = track.blocks[blockAt(time)]
    const repeat = Math.min(track.repeats,1+Math.floor(time%track.group/2.5))
    find('quality').textContent = learning.roots[root]+' '+learning.qualities[quality].name.toLowerCase()
    find('notes').textContent = learning.spell(root,quality).join('   ·   ')
    find('status').textContent = audio.error ? 'Audio unavailable' : audio.ended ? 'Session complete' :
      'Repeat '+repeat+' of '+track.repeats
  }
  function tick() {
    if (!track || seeking || audio.seeking) return
    const time=audio.currentTime
    // Split elapsed media time at pattern boundaries, including after a lock.
    if(time>last) {
      while(last<time && last<track.duration) {
        const index=blockAt(last)
        const end=Math.min(time,(index+1)*track.group)
        if(end<=last) break
        player.credit(track.blocks[index].quality,end-last)
        last=end
      }
    }
    last=time
    player.savePosition(time)
    update()
  }
  audio.onseeking=()=>{seeking=true}
  audio.onseeked=()=>{seeking=false; last=audio.currentTime;tick()}
  audio.ontimeupdate=tick
  audio.onpause=tick
  audio.onended=tick
  audio.onerror=update
  document.addEventListener('visibilitychange',tick)
  function stop(unload=false) {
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
  function playNote(root,quality) {
    stop()
    context ??= new (window.AudioContext || window.webkitAudioContext)()
    const ready=context.resume()
    const pcm=session.sample(root,quality)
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
    url=URL.createObjectURL(new Blob([session.render(next)],{type:'audio/wav'}))
    track=next
    last=offset
    seeking=false
    audio.src=find('save').href=url
    audio.loop=find('loop').checked=loop
    audio.currentTime=offset
    update()
    return audio.play()
  }
  find('prev').onclick=()=>{audio.currentTime=Math.max(0,blockAt(audio.currentTime)-1)*track.group}
  find('next').onclick=()=>{audio.currentTime=((blockAt(audio.currentTime)+1)%track.blocks.length)*track.group}
  return {playNote,load,stop,tick}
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
      title:'Chord listening', artist:'LearnTone', album:'Chord recognition',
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
