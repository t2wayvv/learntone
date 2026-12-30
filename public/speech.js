// Small offline English cue synthesizer. Durations are in milliseconds.
// Voiced segments use a pulse train and three moving vowel resonances.
// Unvoiced segments use filtered noise for stops and fricatives.
globalThis.cueVoice=(()=>{
  const hz=22050
  const phones={
    // first three resonances, gain, noise mix, pitch
    m:[240,950,2200,.65,0,125], n:[275,1680,2450,.74,0,123],
    w:[300,700,2210,.62,0,128], uh:[685,1250,2480,1,0,136],
    oo:[345,993,2250,.92,0,136], ow:[485,850,2350,1,0,138],
    ah:[765,1170,2490,1,0,143], eh:[520,1840,2540,1,0,142],
    ih:[385,2100,2680,.88,0,126], ee:[292,2230,2900,.73,0,121],
    er:[455,1320,1620,.76,0,110], schwa:[480,1430,2500,.68,0,108],
    s:[4100,5700,7300,.23,1,0], f:[2600,4200,5800,.125,1,0],
    v:[280,1400,3700,.44,.28,102], dj:[1520,2350,2980,.21,.76,118],
    t:[2900,4520,6100,.25,1,0], k:[1400,2100,3300,.25,1,0],
    h:[450,1350,2480,.17,1,0], gap:[300,1400,2500,0,0,0]
  }
  const scripts={
    major:'m100 eh135 ee68 gap27 dj86 schwa65 er135',
    minor:'m100 ah128 ih90 n118 schwa65 er135',
    diminished:'t23 ih85 m74 ih120 n66 ih75 dj80 s28 t25',
    augmented:'ow154 gap35 k25 m76 eh118 n73 gap25 t30 ih80 t25',
    sus:'s95 uh142 s110',dominant:'t24 ah132 m68 ih66 n73 schwa79 n72 t31',
    half:'h70 ah180 f100',add:'ah165 gap42 t28',
    7:'s100 eh142 v84 schwa78 n100',9:'n96 ah151 ih103 n110',
    1:'w96 uh155 n125',2:'t29 h58 oo290',
    4:'f105 ow195 er145',5:'f105 ah160 ih115 v100',
    6:'s105 ih129 gap49 k25 s110'
  }
  const cache=new Map()
  function word(id) {
    if(cache.has(id)) return cache.get(id)
    const frames=scripts[id].split(' ').map(item=>{
      const [,name,ms]=item.match(/^([a-z]+)(\d+)$/)
      return {phone:phones[name],samples:Math.round(Number(ms)*hz/1000)}
    })
    const size=frames.reduce((n,f)=>n+f.samples,0)
    const out=new Float32Array(size)
    const a=[0,0,0],b=[0,0,0]
    let phase=0,seed=43,offset=0,peak=0,source=0,filtered=0
    for(const [index,{phone,samples}] of frames.entries()) {
      const prev=frames[index-1]?.phone??phone
      const voiced=phone[4]<.5 && prev[4]<.5 && prev[3] && phone[3]
      const cross=Math.min(samples,voiced?1080:230)
      const currents=[]
      for(let i=0;i<samples;i++) {
        const t=Math.min(1,i/cross)
        for(let j=0;j<6;j++) currents[j]=phone[j]*t+prev[j]*(1-t)
        const [,,,volume,noise,pitch]=currents
        seed=(Math.imul(seed,1664525)+1013904223)>>>0
        const hiss=seed/2147483648-1
        phase=(phase+pitch*(1.06-.18*offset/size)/hz)%1
        const pulse=phase<.45?Math.sin(phase*Math.PI*2/.45):0
        source=source*.77+(phase<pitch/hz?6:0)
        let value=0
        for(let j=0;j<3;j++) {
          const freq=currents[j]
          const bw=[80,105,145][j]+noise*850
          const r=Math.exp(-Math.PI*bw/hz)
          const angle=2*Math.PI*freq/hz
          const signal=(1-noise)*source+hiss*(noise*2+.042)
          const sample=(1-r)*signal + 2*r*Math.cos(angle)*a[j]-r*r*b[j]
          b[j]=a[j]
          a[j]=sample
          value+=sample*Math.sin(angle)*[1,.82,.59][j]*((phone===phones.n||phone===phones.m)&&j>0?1-.94*t:1)
        }
        filtered=.4*filtered+.6*value
        value=(filtered+.48*pulse*(1-noise))*volume*Math.min(1,offset/180,(size-offset-1)/500)
        peak=Math.max(peak,Math.abs(value))
        out[offset++]=value
      }
    }
    const pcm=Int16Array.from(out,v=>Math.round(18400*v/peak))
    cache.set(id,pcm)
    return pcm
  }
  return {word}
})()
