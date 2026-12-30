globalThis.learning = (() => {
  const roots = ['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B']
  const degrees = [0,2,4,5,7,9,11]
  function degree(root, n) {
    return root + degrees[(n-1)%7] + 12*Math.floor((n-1)/7)
  }
  // IDs 0 and 1 belong to the original major/minor sessions and saved scores.
  // Formulas preserve diatonic spelling (e.g. C diminished seventh ends on B♭♭).
  const qualities = [
    ['Major',             '1 3 5',       'major'],
    ['Minor',             '1 ♭3 5',      'minor'],
    ['Diminished',        '1 ♭3 ♭5',     'diminished'],
    ['Augmented',         '1 3 ♯5',      'augmented'],
    ['Sus2',              '1 2 5',       'sus 2'],
    ['Sus4',              '1 4 5',       'sus 4'],
    ['Major 7',           '1 3 5 7',     'major 7'],
    ['Minor 7',           '1 ♭3 5 ♭7',   'minor 7'],
    ['Dominant 7',        '1 3 5 ♭7',    'dominant 7'],
    ['Half-diminished 7', '1 ♭3 ♭5 ♭7',  'half diminished 7'],
    ['Diminished 7',      '1 ♭3 ♭5 ♭♭7', 'diminished 7'],
    ['Minor-major 7',     '1 ♭3 5 7',    'minor major 7'],
    ['Major 6',           '1 3 5 6',     'major 6'],
    ['Minor 6',           '1 ♭3 5 6',    'minor 6'],
    ['Add9',              '1 3 5 9',     'add 9'],
    ['Major 9',           '1 3 5 7 9',   'major 9'],
    ['Minor 9',           '1 ♭3 5 ♭7 9', 'minor 9'],
    ['Dominant 9',        '1 3 5 ♭7 9',  'dominant 9']
  ].map(([name,symbols,voice])=>{
    const formula=symbols.split(' ')
    const steps=formula.map(s=>Number(s.slice(-1)))
    const intervals=formula.map((s,i)=>degree(0,steps[i])+(s.startsWith('♯')?1:1-s.length))
    return {name,formula,steps,intervals,voice:voice.split(' ')}
  })
  const levels=[
    {name:'Major & minor',ids:[0,1],tip:'Lower the third of a major chord by one semitone to make it minor.'},
    {name:'Diminished & augmented',ids:[2,3],tip:'A diminished triad stacks two minor thirds. An augmented triad stacks two major thirds.'},
    {name:'Suspended chords',ids:[4,5],tip:'Replace the third with the second for sus2 or the fourth for sus4.'},
    {name:'Major & minor sevenths',ids:[6,7],tip:'Minor 7 lowers both the third and the seventh of major 7.'},
    {name:'Dominant & half-diminished',ids:[8,9],tip:'Both have a flat seventh. Half-diminished also lowers the third and fifth.'},
    {name:'More sevenths',ids:[10,11],tip:'Diminished 7 stacks minor thirds. Minor-major 7 adds a major seventh to a minor triad.'},
    {name:'Sixths & add9',ids:[12,13,14],tip:'Sixth chords add the sixth to a triad. Add9 adds the second an octave up, without a seventh.'},
    {name:'Ninth chords',ids:[15,16,17],tip:'All three add a ninth. Listen for the third and seventh to tell them apart.'}
  ]
  const levelInfo=(n=1)=>levels[n-1]
  function selected({chordLevel,pattern}) {
    const {ids}=levelInfo(chordLevel)
    return ids.includes(pattern)?[pattern]:ids
  }
  function chord(root, quality, inversion=0) {
    const notes = qualities[quality].intervals.map(i=>root+i)
    for (let i=0;i<inversion;i++) notes.push(notes.shift()+12)
    return notes
  }
  function spell(root, quality) {
    const letter = 'CDEFGAB'.indexOf(roots[root][0])
    return chord(root,quality).map((pitch,i)=>{
      const step = letter + qualities[quality].steps[i]-1
      const diff = pitch - degree(0,step+1)
      return 'CDEFGAB'[step%7] + ['♭♭','♭','','♯','𝄪'][diff+2]
    })
  }
  const chooseRoot = (root,random) => root === -1 ? Math.floor(random()*12) : root
  function question(root, random=Math.random, retry, chordLevel=1) {
    const options=[...levelInfo(chordLevel).ids]
    const key=retry?.root??chooseRoot(root,random)
    const quality=retry?.quality??options[Math.floor(random()*options.length)]
    for(let i=options.length-1;i>0;i--) {
      const j=i-Math.floor(random()*(i+1))
      ;[options[i],options[j]]=[options[j],options[i]]
    }
    return {root:key,quality,options,plays:0}
  }
  function practiceDeck(length,random=Math.random,chordLevel=1) {
    const {ids}=levelInfo(chordLevel)
    const start=Math.floor(random()*ids.length)
    const cards=Array.from({length},(_,i)=>({quality:ids[(i+start)%ids.length]}))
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
    const {root,repeats,chordLevel=1}=settings
    const patterns=selected(settings)
    const group = repeats*2.5+2
    const blocks = []
    for (let i=0;i<Math.floor(10/patterns.length)*patterns.length;) {
      const key = chooseRoot(root,random)
      for (const quality of patterns) {
        blocks.push({root:key,quality})
        i++
      }
    }
    return {blocks,chordLevel,group,repeats,duration:group*blocks.length}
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
    routines:[],progressions:progressionStats(),
    version:1, settings:{chordLevel:1,studyLevel:1,studyRoot:0,studyLength:5,theme:'dark',lesson:'listen',minutes:0,thinking:4,speaker:'builtIn',listenPath:'chords',voice:'before',feedbackVoice:1,practiceLength:0,key:'C',direction:'mixed',rounds:2,level:1,pKey:0,pPattern:-1,pRepeats:2,root:0,pattern:-1,repeats:4,length:10,loop:false},
    theory:{},chordHistory:[],listening:0, exposure:qualities.map(()=>0),practice:qualities.map(empty),tested:qualities.map(empty),
    history:[], tests:0, reveals:0, streak:0, activity:[],last:null, track:null, exercise:null
  })
  function restore(json) {
    const data = JSON.parse(json || 'null')
    if (!data) return fresh()
    if (data.version!==1) throw Error('Unknown progress format')
    const restored={...fresh(),...data,settings:{...fresh().settings,...data.settings}}
    for(const key of ['practice','tested','exposure']) {
      restored[key]=qualities.map((_,i)=>restored[key][i]??(key==='exposure'?0:empty()))
    }
    for(const {settings} of restored.routines) {
      if(settings.listenPath==='chords') settings.chordLevel??=1
    }
    // Keep an old personal recording preference when that voice was in use.
    if(!data.settings?.speaker && data.track?.embedded) restored.settings.speaker='personal'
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
  function complete(data,rows,retry,level,chordLevel) {
    const stats=level?data.progressions:data
    rows.forEach(row=>record(stats,'tested',row))
    if(level) stats.tests++
    data.tests++
    data.history.unshift({date:Date.now(),rows,retry,level,chordLevel})
    data.history.length = Math.min(100,data.history.length)
    data.exercise=null
  }
  function mastered(stats,{minimum=20,accuracy=.8,weakest=.7}={}) {
    const count = stats.reduce((sum,s)=>sum+s.count,0)
    return count>=minimum && stats.every(s=>s.roots.length>=2 && s.right/s.count>=weakest)
      && stats.reduce((sum,s)=>sum+s.right,0)/count>=accuracy
  }
  return {qualities,levels,levelInfo,selected,roots,degree,chord,spell,question,practiceDeck,assess,plan,summary,fresh,restore,record,complete,mastered}
})()
