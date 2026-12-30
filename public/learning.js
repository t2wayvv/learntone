globalThis.learning = (() => {
  const qualities = [
    {name:'Major', intervals:[0,4,7]},
    {name:'Minor', intervals:[0,3,7]}
  ]
  const roots = ['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B']
  const degrees = [0,2,4,5,7,9,11]
  function degree(root, n) {
    return root + degrees[(n-1)%7] + 12*Math.floor((n-1)/7)
  }
  function chord(root, quality, inversion=0) {
    const notes = qualities[quality].intervals.map(i=>root+i)
    for (let i=0;i<inversion;i++) notes.push(notes.shift()+12)
    return notes
  }
  function spell(root, quality) {
    const letter = 'CDEFGAB'.indexOf(roots[root][0])
    return chord(root,quality).map((pitch,i)=>{
      const step = letter + i*2
      const diff = pitch - degree(0,step+1)
      return 'CDEFGAB'[step%7] + ['♭♭','♭','','♯','𝄪'][diff+2]
    })
  }
  const chooseRoot = (root,random) => root === -1 ? Math.floor(random()*12) : root
  function question(root, random=Math.random, retry) {
    const target = retry ?? {root:chooseRoot(root,random),quality:Math.floor(random()*2)}
    return {root:target.root??chooseRoot(root,random),quality:target.quality,options:random()<.5?[0,1]:[1,0],plays:0}
  }
  function practiceDeck(length,random=Math.random) {
    const cards=Array.from({length},(_,i)=>({quality:i%2}))
    for(let i=length-1;i>0;i--) {
      const j=Math.floor(random()*(i+1))
      ;[cards[i],cards[j]]=[cards[j],cards[i]]
    }
    return cards
  }
  function assess(q,answer,seconds) {
    if (!q.options.includes(answer) && answer!==null) throw Error('Invalid choice')
    return {root:q.root,quality:q.quality,answer,correct:answer===q.quality,
      seconds,replays:Math.max(0,q.plays-1)}
  }
  function plan(settings, random=Math.random) {
    const {pattern,root,repeats}=settings
    const group = repeats*2.5+2
    const blocks = []
    for (let i=0;i<10;) {
      const key = chooseRoot(root,random)
      for (const quality of pattern===-1?[0,1]:[pattern]) {
        blocks.push({root:key,quality})
        i++
      }
    }
    return {blocks,group,repeats,duration:group*blocks.length}
  }
  const empty = () => ({count:0,right:0,replays:0,seconds:0,streak:0,roots:[]})
  function accumulate(stat,row) {
    if(row.correct && typeof row.lower==='boolean') {
      stat.registers??=[]
      if(!stat.registers.includes(row.lower)) stat.registers.push(row.lower)
    }
    stat.count++
    stat.right += Number(row.correct)
    stat.streak = row.correct ? stat.streak+1 : 0
    stat.replays += row.replays
    stat.seconds += row.seconds
    if (!stat.roots.includes(row.root)) stat.roots.push(row.root)
    return stat
  }
  const summary = rows => rows.reduce(accumulate, empty())
  const progressionStats=()=>({practice:{},tested:{},exposure:{},tests:0,streak:0,reveals:0})
  const fresh = () => ({
    progressions:progressionStats(),
    version:1, settings:{theme:'dark',listenPath:'chords',voice:'before',feedbackVoice:1,practiceLength:0,key:'C',direction:'mixed',rounds:2,level:1,pKey:0,pPattern:-1,pRepeats:2,root:0,pattern:-1,repeats:4,length:10,loop:false},
    theory:{},listening:0, exposure:[0,0],practice:[empty(),empty()],tested:[empty(),empty()],
    history:[], tests:0, reveals:0, streak:0, activity:[],last:null, track:null, exercise:null
  })
  function restore(json) {
    const data = JSON.parse(json || 'null')
    if (!data) return fresh()
    if (data.version!==1) throw Error('Unknown progress format')
    const restored={...fresh(),...data,settings:{...fresh().settings,...data.settings}}
    // Older practice sessions never had an endpoint.
    if(restored.exercise?.mode==='practice' && !restored.exercise.practiceStats) {
      restored.exercise.length=0
      restored.exercise.practiceStats={count:0,right:0,revealed:0}
    }
    return restored
  }
  function record(data, mode, row) {
    if(row.answer===null) {data.reveals++;return}
    accumulate(data[mode][row.quality]??=empty(),row)
    if(mode==='practice') {
      data.streak = row.correct ? data.streak+1 : 0
      data.lastPractice = Date.now()
    }
  }
  function complete(data,rows,retry,level) {
    const stats=level?data.progressions:data
    rows.forEach(row=>record(stats,'tested',row))
    if(level) stats.tests++
    data.tests++
    data.history.unshift({date:Date.now(),rows,retry,level})
    data.history.length = Math.min(100,data.history.length)
    data.exercise=null
  }
  function mastered(stats,{minimum=20,accuracy=.8,weakest=.7}={}) {
    const count = stats.reduce((sum,s)=>sum+s.count,0)
    return count>=minimum && stats.every(s=>s.roots.length>=2 && s.right/s.count>=weakest)
      && stats.reduce((sum,s)=>sum+s.right,0)/count>=accuracy
  }
  return {qualities,roots,degree,chord,spell,question,practiceDeck,assess,plan,summary,fresh,restore,record,complete,mastered}
})()
