// Classic script so that the desktop player also works from file://.
globalThis.listeningSession = (() => {
  const rate = 22050
  const root = 60
  const qualities = [
    { name: 'C major', notes: 'C · E · G', intervals: [0, 4, 7] },
    { name: 'C minor', notes: 'C · E♭ · G', intervals: [0, 3, 7] }
  ]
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

  // Render each triad once. A brief hammer attack, decaying partials and
  // a soft damper release approximate a piano without external recordings.
  function triad(intervals) {
    const samples = new Int16Array(rate * 2)
    for (let i = 0; i < samples.length; i++) {
      const t = i / rate
      const envelope = (1 - Math.exp(-260*t)) * Math.min(1, (2-t)/0.38) ** 2
      let value = 0
      for (const interval of intervals) {
        const phase = 2 * Math.PI * frequency(root + interval) * t
        value += Math.sin(phase) * Math.exp(-1.35*t)
          + 0.42 * Math.sin(2.001*phase) * Math.exp(-2.2*t)
          + 0.18 * Math.sin(3.004*phase) * Math.exp(-3.3*t)
          + 0.09 * Math.sin(4.01*phase) * Math.exp(-6*t)
          + 0.05 * Math.sin(6.03*phase) * Math.exp(-14*t)
      }
      samples[i] = Math.round(5000 * envelope * value)
    }
    return samples
  }

  function render() {
    const bytes = duration * rate * 2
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
    const clips = qualities.map(q => triad(q.intervals))
    for (let start = 0; start < duration; start += group) {
      const clip = clips[(start / group) % clips.length]
      for (let n = 0; n < repeats; n++) {
        const offset = (start + n * spacing) * rate
        for (let i = 0; i < clip.length; i++) header.setInt16(44 + 2*(offset+i), clip[i], true)
      }
    }
    return buffer
  }
  return { rate, duration, repeats, group, qualities, position, render, frequency }
})()
