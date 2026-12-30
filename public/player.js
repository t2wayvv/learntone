const find = id => document.getElementById(id)
const audio = document.querySelector('audio')
const session = globalThis.listeningSession
const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches
find('mode').textContent = installed ? 'Home Screen' : 'Browser'

for (let n = 0; n < 62; n++) {
  const line = document.createElementNS('http://www.w3.org/2000/svg','path')
  const y = 55 + n * 2
  line.setAttribute('d',`M-20 ${y} C120 ${y-180+n*4} 160 ${y+220-n*6} 265 ${y+4-n*1.7} S370 ${y-160+n*5} 440 ${y+20}`)
  find('waves').append(line)
}

function update() {
  const {quality, repeat} = session.position(audio.currentTime)
  find('quality').textContent = quality.name
  find('notes').textContent = quality.notes
  const state = audio.ended ? 'Finished' : audio.paused ? 'Paused' : 'Playing'
  const text = audio.error ? 'Playback failed. Try saving the WAV.' :
    `${state} · Repeat ${repeat} of ${session.repeats}`
  if (find('status').textContent !== text) find('status').textContent = text
}
for (const event of ['timeupdate','playing','pause','ended','error','seeked']) audio.addEventListener(event,update)
document.addEventListener('visibilitychange',update)
audio.src = find('save').href = URL.createObjectURL(new Blob([session.render()], {type:'audio/wav'}))
update()

if ('mediaSession' in navigator) {
  const media = navigator.mediaSession
  const seek = t => { audio.currentTime = Math.max(0, Math.min(session.duration,t)) }
  const actions = {
    play: () => audio.play().catch(() => { find('status').textContent = 'Press play in the player to resume.' }),
    pause: () => audio.pause(),
    seekto: e => seek(e.seekTime),
    seekbackward: e => seek(audio.currentTime - (e.seekOffset || 12)),
    seekforward: e => seek(audio.currentTime + (e.seekOffset || 12))
  }
  audio.addEventListener('play', () => {
    if ('MediaMetadata' in window) media.metadata = new MediaMetadata({
      title:'Major & minor', artist:'LearnTone', album:'Chord recognition',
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
