globalThis.theory = (() => {
  const keys=['C','G','D','A','E','B','F♯','C♯','F','B♭','E♭','A♭','D♭','G♭','C♭']
  const order=['F','C','G','D','A','E','B']
  const letters='CDEFGAB'
  const ordinal=['1st','2nd','3rd','4th','5th','6th','7th']
  function scale(key) {
    const index=keys.indexOf(key)
    if(index<0) throw Error('Unknown key')
    const modified=index<8?order.slice(0,index):order.slice(14-index)
    const start=letters.indexOf(key[0])
    return Array.from({length:7},(_,i)=>{
      const letter=letters[(start+i)%7]
      return letter+(modified.includes(letter)?index<8?'♯':'♭':'')
    })
  }
  function card(key,direction,random=Math.random) {
    const notes=scale(key)
    const index=Math.floor(random()*7)
    const inverse=direction==='number' || (direction==='mixed' && random()<.5)
    const prompt=inverse?'Which degree is '+notes[index]+'?':'What’s the '+ordinal[index]+'?'
    const options=inverse?[...ordinal]:[...notes]
    if(!inverse) for(let i=6;i>0;i--) {
      const j=Math.floor(random()*(i+1))
      ;[options[i],options[j]]=[options[j],options[i]]
    }
    return {key,prompt,options,index,answer:inverse?ordinal[index]:notes[index],inverse}
  }
  return {keys,scale,card,ordinal}
})()
