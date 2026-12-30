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
  function card(key,direction,random=Math.random,index=Math.floor(random()*7)) {
    const notes=scale(key)
    const inverse=direction==='number' || (direction==='mixed' && random()<.5)
    const prompt=inverse?'Which degree is '+notes[index]+'?':'What’s the '+ordinal[index]+'?'
    const options=inverse?[...ordinal]:[...notes]
    if(!inverse) for(let i=6;i>0;i--) {
      const j=Math.floor(random()*(i+1))
      ;[options[i],options[j]]=[options[j],options[i]]
    }
    return {key,prompt,options,index,answer:inverse?ordinal[index]:notes[index],inverse}
  }
  function deck(key,direction,rounds,random=Math.random) {
    const cards=[]
    const firstDirections=ordinal.map(()=>random()<.5?'note':'number')
    for(let round=0;round<rounds;round++) {
      const order=ordinal.map((_,i)=>i)
      for(let i=order.length-1;i>0;i--) {
        const j=Math.floor(random()*(i+1))
        ;[order[i],order[j]]=[order[j],order[i]]
      }
      if(cards.length && cards[cards.length-1].index===order[0]) {
        [order[0],order[1]]=[order[1],order[0]]
      }
      for(const index of order) {
        // Ask both ways for every note before the optional third pass.
        let mode=direction
        if(direction==='mixed' && round===0) mode=firstDirections[index]
        if(direction==='mixed' && round===1) mode=firstDirections[index]==='note'?'number':'note'
        cards.push(card(key,mode,random,index))
      }
    }
    return cards
  }
  const goal=3
  function mastery(stat) {
    const streaks=stat?.streaks ?? ordinal.map(()=>0)
    const ready=streaks.filter(n=>n>=goal).length
    return {streaks,ready,mastered:ready===ordinal.length,perfect:stat?.perfect??0}
  }
  function recordRecall(scores,deck,cursor) {
    const card=deck[cursor]
    const stat=scores[card.key]??={right:0,count:0}
    const before=mastery(stat)
    if(card.choice!==null) {
      stat.streaks=before.streaks
      stat.count++
      if(card.choice===card.answer) {
        stat.right++
        stat.streaks[card.index]=Math.min(goal,stat.streaks[card.index]+1)
      } else stat.streaks[card.index]=0
    }
    if(cursor===deck.length-1 && deck.every(c=>c.choice===c.answer)) {
      stat.perfect=before.perfect+1
    }
    return !before.mastered && mastery(stat).mastered
  }
  function spellingDeck({studyLength,studyRoot,studyLevel},random=Math.random) {
    return learning.practiceDeck(studyLength,random,studyLevel).map(({quality})=>({
      quality,root:studyRoot<0?Math.floor(random()*12):studyRoot
    }))
  }
  return {spellingDeck,keys,scale,card,deck,ordinal,goal,mastery,recordRecall}
})()
