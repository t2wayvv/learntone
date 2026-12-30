// Plan a single track. The player and renderer share the same group boundaries.
globalThis.listening = (() => {
  const shared=['listenPath','lesson','minutes','thinking','voice','speaker','loop']
  function routine(settings) {
    // Older routines include both paths. Only restore the one being played.
    const fields=settings.listenPath==='progressions'?['level','pKey','pPattern','pRepeats']:
      ['chordLevel','root','pattern','repeats']
    return Object.fromEntries([...shared,...fields].map(key=>[key,settings[key]]))
  }

  function build(settings,random=Math.random) {
    const sequence=settings.listenPath==='progressions'
    const flash=settings.lesson==='flash'
    const base=sequence ? progressions.plan({...settings,pRepeats:flash?1:settings.pRepeats},random)
      : learning.plan({...settings,repeats:flash?1:settings.repeats},random)
    const speaker=flash && settings.speaker==='device'?'builtIn':settings.speaker
    const plan=labels.prepare(base,flash?'after':settings.voice,speaker)
    const clip=sequence?base.step-1:2
    if(flash) {
      plan.flash=true
      plan.thinking=settings.thinking
      plan.answerAt=clip+settings.thinking
      plan.replayAt=plan.answerAt+plan.slot
      plan.group=plan.replayAt+clip+1
    } else if(plan.timing==='after') {
      plan.answerAt=base.group
    }
    const target=settings.minutes*60
    const count=target?Math.floor(target/plan.group):base.blocks.length
    const patterns=sequence?(settings.pPattern===-1?progressions.ids(settings.level):[settings.pPattern])
      :learning.selected(settings)
    const blocks=[]
    const appearances={}
    let order=[],pairedRoot
    for(let i=0;i<count;i++) {
      if(!order.length) {
        order=[...patterns]
        if(flash) {
          // Shuffle across two passes so binary answers don't just alternate.
          order.push(...patterns)
          for(let j=order.length-1;j>0;j--) {
            const k=Math.floor(random()*(j+1))
            ;[order[j],order[k]]=[order[k],order[j]]
          }
        }
      }
      const quality=order.shift()
      const key=sequence?settings.pKey:settings.root
      if(sequence || flash || i%patterns.length===0) pairedRoot=key<0?Math.floor(random()*12):key
      const block={root:pairedRoot,quality}
      if(sequence) {
        const times=appearances[quality]??0
        block.lower=flash?random()<.5:!!(times*plan.repeats%2)
        appearances[quality]=times+1
      }
      blocks.push(block)
    }
    // Distribute spare time as rests. Never truncate a prompt or its replay.
    return {...plan,blocks,group:target?target/count:plan.group,duration:target||plan.group*count}
  }
  function position(track,time) {
    const index=Math.min(track.blocks.length-1,Math.floor(time/track.group))
    const local=time-index*track.group
    const answerAt=track.answerAt??(track.timing==='after'?track.group-track.slot:0)
    const prompt=!!track.slot && local>=answerAt && local<answerAt+track.slot
    const hidden=!!track.flash && local<answerAt
    const thinking=hidden && local>=answerAt-track.thinking
    return {index,local,prompt,hidden,thinking,replaying:!!track.flash && local>=track.replayAt}
  }
  return {routine,build,position}
})()
