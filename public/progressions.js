globalThis.progressions = (() => {
  const levels = [
    ['14','15','16'],
    ['145','251','156'],
    ['1451','6415','1564'],
    ['4156','1645','1625','1465']
  ]
  const patterns=levels.flat().map(pattern=>Array.from(pattern,Number))
  const ids=level=>levels[level-1].map(code=>levels.flat().indexOf(code))
  const label=id=>patterns[id].join('–')
  const rootMidi=key=>60+(key>5?key-12:key)
  // Move an entire triad together. Degrees 4–6 can sit on either side
  // of the tonic, without altering the key, scale degree or inversion.
  function triad(key,degree,lower) {
    const shift=lower && degree>=4 ? -12 : 0
    return [0,2,4].map(step=>learning.degree(rootMidi(key),degree+step)+shift)
  }
  // Keep the left hand on the Nashville root. Invert only the right hand,
  // minimising movement while keeping it in a comfortable, separate register.
  function voicings(key,id,lower) {
    const tonic=rootMidi(key)
    let previous=[tonic+4,tonic+7,tonic+12]
    return patterns[id].map(degree=>{
      const notes=triad(key,degree,false)
      const bass=triad(key,degree,lower)[0]-12
      let upper,best=Infinity
      for(let inversion=0;inversion<3;inversion++) {
        for(const shift of [-12,0,12]) {
          const candidate=notes.map(n=>n+shift)
          if(candidate[0]<tonic || candidate[2]>tonic+17) continue
          const cost=candidate.reduce((sum,n,i)=>sum+(n-previous[i])**2,0)
          if(cost<best) {best=cost;upper=candidate}
        }
        notes.push(notes.shift()+12)
      }
      previous=upper
      return {bass,upper}
    })
  }
  function names(key,id) {
    const scale=theory.scale(learning.roots[key])
    return patterns[id].map(n=>scale[n-1]+(['','m','m','','','m','°'][n-1])).join(' → ')
  }
  function shuffle(items,random) {
    for(let i=items.length-1;i>0;i--) {
      const j=Math.floor(random()*(i+1))
      ;[items[i],items[j]]=[items[j],items[i]]
    }
    return items
  }
  function testDeck(level,length,random=Math.random) {
    const cards=[]
    while(cards.length<length) {
      const first=ids(level).map(quality=>({quality,lower:random()<.5}))
      const second=first.map(({quality,lower})=>({quality,lower:!lower}))
      const left=length-cards.length
      const pair=left>=2*first.length ? [...first,...second] :
        [...first,...shuffle(second,random).slice(0,Math.max(0,left-first.length))]
      cards.push(...shuffle(pair,random).slice(0,left))
    }
    return cards
  }
  function question(level,key,random=Math.random,retry) {
    const options=ids(level)
    const quality=retry?.quality ?? options[Math.floor(random()*options.length)]
    const root=retry?.root ?? (key<0?Math.floor(random()*12):key)
    const lower=retry?.lower ?? random()<.5
    shuffle(options,random)
    return {options,root,quality,lower,plays:0}
  }
  // All first-level patterns establish their own tonic. Keep the same cue
  // across each higher level so its presence cannot identify the answer.
  const beat=1.5
  const cue=id=>ids(1).includes(id)?0:1.5
  const spacing=id=>cue(id)+patterns[id].length*beat+1
  function plan({level,pKey,pPattern,pRepeats},random=Math.random) {
    const selected=pPattern<0?ids(level):[pPattern]
    const blocks=[]
    for(let pass=0;pass<2;pass++) {
      for(const quality of selected) {
        const root=pKey<0?Math.floor(random()*12):pKey
        blocks.push({root,quality,lower:!!(pass && pRepeats%2)})
      }
    }
    const step=spacing(selected[0])
    const group=step*pRepeats
    return {level,key:pKey,blocks,step,group,repeats:pRepeats,duration:blocks.length*group}
  }
  function variation(block,n) {
    return n%2 ? {...block,lower:!block.lower} : block
  }
  return {levels,patterns,ids,label,triad,voicings,names,question,testDeck,plan,variation,spacing,beat,cue}
})()
