/*
 * BETWEEN THE LINES — a page that answers.
 * p5.js 1.11.3 / Tone.js 15.1.22. No camera, uploads, analytics or external audio.
 *
 * Edit the archive below. zh is the original excerpt; en is a new translation.
 * Titles, prompts and introductions are present-day interface writing, NOT diary quotes.
 * Dates for the 2026 conversation excerpts use America/New_York.
 * The optional anonymous reply originally responded to a drawing, not to the diary.
 *
 * Audio: one shared synthesized note buffer, four reusable Tone.Samplers,
 * one shared delay/reverb bus. No per-track live FM synth or per-track reverb.
 */
'use strict';

const SETTINGS = {
  bpm: 84,
  maxVoices: 4,
  presentAfter: 3,              // distinct diary fragments opened, including the first
  endingSeconds: 6,
  masterLevel: 0.72,
  sampleSeconds: 1.9,
  frameRate: 30,
  orbitPoints: 128,
  background: '#eeece5',
  past: '#a76252',
  now: '#314bba'
};

const ARCHIVE = {
  desire: {
    date: '2022-04-13', title: {en:'To want',zh:'想要'}, kind:'diary',
    zh:'喜欢、想要、渴望这类词，对我来说可太罕见了。我从很早就学会了如何抑制乃至杀死自己发出的动力，因为漠然会让我显得乖巧、免于责难。',
    en:'Words like liking, wanting, longing are so rare for me. I learned very early to suppress, even kill, my own impulses, because indifference made me seem well-behaved and kept me from being blamed.',
    context:{en:'An excerpt from a private diary. Other thoughts recorded under the same date are omitted.',zh:'私人日记中的一个独立片段。同一天记录的其他话题未展示。'},
    links:[{to:'exam',zh:'乖巧',en:'well-behaved'},{to:'joy',zh:'想要',en:'wanting'},{to:'fear',zh:'动力',en:'impulses'}]
  },
  exam:{
    date:'2022-06-17',title:{en:'To be quiet',zh:'安宁'},kind:'diary',
    zh:'将考试还原成考试本身，将物理还原成物理本身。消除空隙中存在的自我，就能无视加诸高考的所有意义，由此获得安宁。',
    en:'Return the exam to the exam itself, and physics to physics itself. Erase the self that exists in the gaps, and I can disregard all the meanings attached to the college entrance exam, and find peace.',
    context:{en:'A passage about taking an exam and setting aside the meanings attached to it. The excerpt begins partway through that entry.',zh:'关于考试、以及如何暂时放下附加在考试上的意义。此处从该段中途截取。'},
    links:[{to:'wall',zh:'空隙',en:'gaps'},{to:'voice',zh:'自我',en:'self'},{to:'desire',zh:'安宁',en:'peace'}]
  },
  voice:{
    date:'2021-11-03',title:{en:'To leave a voice',zh:'留下声音'},kind:'diary',
    zh:'个人表达因其独特性而天然地具有价值，所以我才如此迫切地想要抓住一切手段，留下自己的声音。若能如愿，便能消解人生无以永恒的遗憾。',
    en:'Personal expression has an inherent value in its uniqueness. That is why I so urgently want to seize every means of leaving my own voice behind. If I could, it might ease the regret that life cannot last forever.',
    context:{en:'The preceding sentences consider people being treated as replaceable resources. This excerpt turns toward personal expression.',zh:'前文讨论人被视作可替代的资源；这个片段转向个人表达的独特性。'},
    links:[{to:'audience',zh:'声音',en:'voice'},{to:'fear',zh:'价值',en:'value'},{to:'future',zh:'永恒',en:'forever'}]
  },
  wall:{
    date:'2022-09-09',title:{en:'Outside the frame',zh:'围墙之外'},kind:'diary',
    zh:'答题框的方正围墙堪堪倒塌，汹涌的信息流急遽重塑孱弱的精神骨架，以至难凝字句，出口哑然。',
    en:'The square walls of the answer box have barely fallen. A torrent of information rapidly reshapes a frail mental skeleton, until words refuse to form, and I fall silent.',
    context:{en:'Written shortly after starting university, while trying to describe a sudden change of environment.',zh:'刚进入大学后，尝试描述环境骤变时的感受。节选自当日较长的一段文字。'},
    links:[{to:'fear',zh:'哑然',en:'silent'},{to:'joy',zh:'倒塌',en:'fallen'},{to:'future',zh:'重塑',en:'reshapes'}]
  },
  joy:{
    date:'2022-04-12',title:{en:'But happiness',zh:'但是快乐'},kind:'diary',
    zh:'没什么含金量\n但是快乐\n拜托，别那么一副看不起的样子\n寻找能让我快乐的事物比找有含金量的事物难多了好吗',
    en:'Not much “merit”.\nBut it makes me happy.\nPlease, don’t look down on it like that.\nFinding something that makes me happy is much harder than finding something with “merit”, okay?',
    context:{en:'A short standalone fragment. “Merit” translates 含金量: a familiar way of judging how impressive or valuable an activity is.',zh:'一则短片段。原来的分行保留；它为快乐本身争取分量。'},
    links:[{to:'audience',zh:'快乐',en:'happy'},{to:'voice',zh:'含金量',en:'merit'},{to:'future',zh:'寻找',en:'Finding'}]
  },
  audience:{
    date:'2022-12-26',title:{en:'Someone, somewhere',zh:'某处的你'},kind:'diary',
    zh:'我的设计，应当是一种诉说和倾听。我预想你见到它时、触碰它时、听到它时的感受。我希望能触及你的何种情绪体验？\n\n是的，我怀着一种祈愿。目之所及，我在设想不知此时身处何方的你。',
    en:'My design should be a way of speaking and listening. I imagine how you will feel when you see it, touch it, hear it. What emotional experience do I hope to reach?\n\nYes, I hold a wish. Wherever I look, I am imagining you, somewhere I cannot know.',
    context:{en:'Two consecutive paragraphs from the diary, addressed to an imagined future audience.',zh:'日记中相邻的两段，写给当时尚未遇见的观众。'},
    links:[{to:'voice',zh:'诉说',en:'speaking'},{to:'joy',zh:'感受',en:'feel'},{to:'future',zh:'祈愿',en:'wish'}]
  },
  future:{
    date:'2021-07-26',title:{en:'Already elsewhere',zh:'早已向前'},kind:'diary',
    zh:'我原以为自己一直生活在过去，可现在才突然发现，自己早已融入了未来。',
    en:'I thought I had been living in the past. Only now do I suddenly realise that I have already become part of the future.',
    context:{en:'Written after revisiting videos I used to follow. This is a 2021 thought about change, not a statement written in 2026.',zh:'重看过去关注的视频后写下。这里的“现在”仍指2021年，不是2026年的声音。'},
    links:[{to:'audience',zh:'未来',en:'future'},{to:'wall',zh:'过去',en:'past'},{to:'desire',zh:'发现',en:'realise'}]
  },
  fear:{
    date:'2022-12-23',title:{en:'To begin again',zh:'重新投入'},kind:'diary',
    zh:'我是否已经丧失了竭尽全力去思考的能力，是否已经恐惧于投入热情？',
    en:'Have I already lost the ability to think with all my strength? Have I become afraid of investing my enthusiasm?',
    context:{en:'A question in an entry about learning design and rebuilding a sense of agency.',zh:'关于学习设计、重建自我效能感的一篇记录中的提问。'},
    links:[{to:'exam',zh:'思考',en:'think'},{to:'joy',zh:'热情',en:'enthusiasm'},{to:'audience',zh:'投入',en:'investing'}]
  }
};

const PRESENT = [
  {date:'2026-12-09',title:{en:'A voice now',zh:'现在的声音'},kind:'conversation',
    zh:'我也希望能捍卫我的创作权力。',
    en:'I hope I can defend my right to create, too.',
    context:{en:'My own words from a private conversation in 2026. “权力” is retained as originally typed in Chinese.',zh:'2026年私人对话中自己的原话。“权力”按当时的输入保留。'}},
  {date:'2026-12-08',title:{en:'Still uncertain',zh:'仍然会担心'},kind:'conversation',
    zh:'我一点都不想这一切只是昙花一现……',
    en:'I don’t want any of this to be just a fleeting bloom…',
    context:{en:'Said while reflecting on a recent period of creating and sharing work. Repeated punctuation is shortened to an ellipsis.',zh:'回顾最近一段持续创作与分享的经历时所说。连续的省略号统一为“……”。'}},
  {date:'2026-12-09',title:{en:'A way to continue',zh:'继续的方式'},kind:'conversation',
    zh:'我可以不断从过去留下的感知和思考习惯里找到想要表达的灵感，但是不必困在过去的痛苦中。只要我能创作。',
    en:'I can keep finding things I want to express in the perceptions and habits of thought the past has left me, without having to remain trapped in its pain. As long as I can create.',
    context:{en:'A continuous excerpt from the same conversation as the first present-day fragment. This voice does not predict the future; it speaks from 2026.',zh:'与第一则现时片段来自同一段对话的连续摘录。这里的声音来自2026年，并不是对未来的预测。'}}
];

const REPLY = {
  en:"Gosh it's a bittersweet feeling but I'll enjoy it no matter what!",
  zh:'天啊，这种感觉真是甜中带苦，但无论如何我都会享受它！',
  date:'2026',
  context:{en:'An anonymous excerpt from a real response to a drawing I made. It originally described the feelings evoked by that drawing.',zh:'一位真实观众对我的画作的回复，匿名节选。原话描述的是那张画带来的感受。'}
};


class CanonAudio {
  constructor(){
    this.ready=false;this.playing=false;this.tick=0;this.lastAt=0;this.frozenTick=0;
    this.transport=null;this.repeatId=null;this.master=null;this.buffers=null;
    this.queue=[];this.ghosts=[];this.visualOrigin=performance.now();this.promise=null;
    this.volume=.65;this.audibleNotes=0;this.generation=0;this.ending=false;this.sessionToken=0;
    this.slots=Array.from({length:SETTINGS.maxVoices},(_,i)=>({
      slot:i,id:null,serial:0,record:null,sampler:null,gate:null,channel:null,
      seq:[...MOTIF],interval:2,octave:[0,-1,1,0][i],pan:[-.26,.25,-.12,.1][i],
      entryTick:0,changed:false,mode:'lap',repeats:0,born:0,hitAt:-100,
      noteStep:0,retiring:false,pending:false,path:null,cacheKey:'',lastNote:null
    }));
  }
  async prepare(){
    if(this.ready){await Tone.start();return;}
    if(this.promise) return this.promise;
    this.promise=(async()=>{
      if(!this.context){
        this.context=new Tone.Context({latencyHint:'playback',lookAhead:.18});
        Tone.setContext(this.context);
      }
      await Tone.start();
      const raw=Tone.getContext().rawContext;
      // Bake the waveform once. Playback uses buffers rather than a live synth
      // for every overlapping note. The sample is generated here, not fetched.
      const bake=(air=false)=>{
        const rate=raw.sampleRate,len=Math.ceil(rate*SETTINGS.sampleSeconds);
        const buffer=raw.createBuffer(1,len,rate),data=buffer.getChannelData(0),f=293.6647679;
        for(let i=0;i<len;i++){
          const s=i/rate,edge=Math.min(1,(SETTINGS.sampleSeconds-s)/.13);
          const envelope=(1-Math.exp(-s/(air?.024:.006)))*Math.exp(-s/(air?.78:.57))*edge;
          const fundamental=Math.sin(2*Math.PI*f*s);
          const partial=air?.07*Math.sin(2*Math.PI*f*2*s):.22*Math.sin(2*Math.PI*f*2.001*s)+.06*Math.sin(2*Math.PI*f*3.002*s);
          data[i]=.68*envelope*(fundamental+partial)/(air?1.07:1.28);
        }
        return buffer;
      };
      this.buffers={thread:bake(false),answer:bake(true)};
      this.master=new Tone.Gain(0);
      this.limiter=new Tone.Limiter(-3).toDestination();this.master.connect(this.limiter);
      this.reverb=new Tone.Reverb({decay:1.7,preDelay:.015,wet:.18}).connect(this.master);
      await this.reverb.ready;
      this.delay=new Tone.FeedbackDelay({delayTime:'8n.',feedback:.16,wet:.14}).connect(this.reverb);
      this.filter=new Tone.Filter({frequency:4100,type:'lowpass',rolloff:-12}).connect(this.delay);
      for(const v of this.slots){
        v.gate=new Tone.Gain(v.id?1:0).connect(this.filter);
        v.channel=new Tone.PanVol(v.pan,-12).connect(v.gate);
        v.sampler=new Tone.Sampler({urls:{D4:this.buffers.thread},attack:.009,release:.28,curve:'exponential'}).connect(v.channel);
      }
      this.transport=Tone.getTransport();this.transport.bpm.value=SETTINGS.bpm;
      this.repeatId=this.transport.scheduleRepeat(time=>this.step(time),'16n',0);
      this.ready=true;
    })();
    try{await this.promise;}catch(error){this.promise=null;throw error;}
  }
  time(){return this.ready?Tone.immediate():performance.now()/1000;}
  clock(){
    if(!this.ready)return (performance.now()-this.visualOrigin)/1000/(60/SETTINGS.bpm/4);
    if(!this.playing)return this.frozenTick;
    return Math.max(0,this.tick-1+(this.time()-this.lastAt)/(60/SETTINGS.bpm/4));
  }
  start(){
    if(!this.ready||this.playing)return;
    this.ending=false;this.playing=true;this.lastAt=Tone.now()+.05;
    this.master.gain.rampTo(this.volume*SETTINGS.masterLevel,.18);
    this.transport.start('+0.05');
  }
  async pauseToggle(){
    if(!this.ready)return;
    if(this.playing){
      this.frozenTick=this.clock();this.playing=false;this.transport.pause();
      this.master.gain.rampTo(0,.08);this.slots.forEach(v=>v.sampler.releaseAll(Tone.now()));this.queue=[];
    }else{await Tone.start();this.start();}
  }
  setVolume(value){
    this.volume=clamp(value,0,1);
    if(this.ready&&this.playing&&!this.ending)this.master.gain.rampTo(this.volume*SETTINGS.masterLevel,.12);
  }
  active(){return this.slots.filter(v=>v.id&&!v.retiring);}
  step(time){
    const tick=this.tick++;this.lastAt=time;
    for(const v of this.slots){
      if(!v.id||v.retiring)continue;
      const age=tick-v.entryTick;if(age<0||age%v.interval!==0)continue;
      const index=(age/v.interval)%v.seq.length,degree=v.seq[index];
      if(degree===null)continue;
      const midi=midiFor(degree,v.octave);
      const seconds=60/SETTINGS.bpm/4*v.interval;
      // Bound both rate and sustain. Even half speed does not keep voices
      // sustaining indefinitely. New samplers are never allocated per fragment.
      const duration=Math.min(.8,seconds*(v.changed?.88:.66));
      const velocity=(v.slot===0?.72:.52)+(index===0?.05:0);
      v.sampler.triggerAttackRelease(Tone.Frequency(midi,'midi').toFrequency(),duration,time,velocity);
      this.audibleNotes++;
      this.queue.push({time,slot:v.slot,serial:v.serial,index,midi});
    }
    if(this.queue.length>96)this.queue.splice(0,this.queue.length-96);
  }
  getEvents(){
    const now=this.time();
    while(this.queue.length&&this.queue[0].time<=now+.012){
      const e=this.queue.shift(),v=this.slots[e.slot];
      if(v&&v.serial===e.serial&&v.id){v.hitAt=now;v.noteStep=e.index;v.lastNote=e.midi;}
    }
    this.ghosts=this.ghosts.filter(g=>now-g.at<3.2);
  }
  snapshot(v){
    if(v.path)this.ghosts.push({path:v.path.map(p=>({...p})),at:this.time(),slot:v.slot});
    if(this.ghosts.length>6)this.ghosts.shift();
  }
  add(id){
    if(this.ending)return 'opened';
    const existing=this.active().find(v=>v.id===id);
    if(existing){
      existing.repeats++;
      if(!existing.changed){
        if(existing.repeats>=1)existing.seq[3]=2;
        if(existing.repeats>=2)existing.seq[7]=3;
        existing.cacheKey='';
      }
      existing.hitAt=this.time();updateVoices();return 'returned';
    }
    let v=this.slots.find(v=>!v.id&&!v.pending);
    if(!v)v=[...this.slots].filter(v=>!v.pending).sort((a,b)=>a.born-b.born)[0];
    if(!v)return 'opened';
    const replacement=!!v.id;
    const token=++v.serial;
    if(replacement){
      this.snapshot(v);v.retiring=true;v.pending=true;
      if(this.ready){v.gate.gain.rampTo(0,.2);v.sampler.releaseAll(Tone.now());}
    }
    const assign=()=>{
      if(v.serial!==token||this.ending)return;
      v.id=id;v.record=ARCHIVE[id];v.seq=[...MOTIF];v.interval=2;v.changed=false;
      v.repeats=0;v.mode='lap';v.retiring=false;v.pending=false;v.cacheKey='';
      v.octave=[0,-1,1,0][v.slot];v.entryTick=this.tick+1;v.born=++this.generation;
      v.hitAt=this.time();v.noteStep=0;
      if(this.ready){v.sampler.add('D4',this.buffers.thread);v.gate.gain.rampTo(1,.35);}
      this.balance();updateVoices();
    };
    if(replacement)setTimeout(assign,230);else assign();
    updateVoices();return 'opened';
  }
  retire(v){
    this.snapshot(v);v.retiring=true;v.pending=true;const token=++v.serial;
    if(this.ready){v.gate.gain.rampTo(0,.8);v.sampler.releaseAll(Tone.now());}
    setTimeout(()=>{
      if(v.serial!==token)return;
      v.id=null;v.record=null;v.pending=false;v.retiring=false;v.path=null;v.cacheKey='';
      this.balance();updateVoices();
    },850);
  }
  transform(action){
    const voices=this.active().sort((a,b)=>a.born-b.born);
    if(!voices.length)return;
    const target=voices.find(v=>!v.changed)||voices[0];
    if(voices.length>1){const departing=voices.find(v=>v!==target);this.retire(departing);}
    target.changed=true;target.mode=action==='room'?'space':action==='slow'?'half':'newEnding';
    target.seq=[...MOTIF];
    if(action==='room'){
      target.seq=target.seq.map((n,i)=>i%4===0||i===13?n:null);
      target.interval=2;
    }else if(action==='slow'){
      target.interval=4;
    }else{
      target.seq=[0,2,1,null,3,4,2,null,1,null,2,3,1,null,0,null];
      target.interval=2;
      if(target.octave<0)target.octave=0;
    }
    target.cacheKey='';target.hitAt=this.time();
    if(this.ready){target.sampler.add('D4',this.buffers.answer);this.filter.frequency.rampTo(5400,2);}
    this.balance();updateVoices();
    return {solo:voices.length===1};
  }
  respond(){
    const v=this.active().find(v=>v.changed)||this.active()[0];if(!v)return;
    v.changed=true;v.mode='answer';v.seq=[0,2,1,null,3,null,2,null,1,3,null,null,1,null,0,null];v.cacheKey='';
    if(this.ready){v.sampler.add('D4',this.buffers.answer);v.channel.pan.rampTo(-v.pan,.8);}
    v.hitAt=this.time();updateVoices();
  }
  balance(){
    const n=Math.max(1,this.active().length),db=-10-3*Math.log2(n);
    if(this.ready)for(const v of this.slots)if(v.channel)v.channel.volume.rampTo(db,.3);
  }
  finish(){
    if(this.ending)return;this.ending=true;
    const sessionToken=++this.sessionToken;
    const voices=this.active().sort((a,b)=>a.born-b.born);
    const keep=voices.find(v=>v.changed)||voices[0];
    for(const v of voices)if(v!==keep)this.retire(v);
    if(keep){keep.changed=true;keep.seq=keep.seq.map((n,i)=>i===0||i===8||i===13?n:null);keep.cacheKey='';}
    if(this.ready){
      this.master.gain.cancelScheduledValues(Tone.now());
      this.master.gain.rampTo(0,SETTINGS.endingSeconds);
    }
    setTimeout(()=>{
      if(!this.ending||this.sessionToken!==sessionToken)return;
      if(this.ready){
        this.frozenTick=this.clock();this.playing=false;this.transport.stop();
        this.slots.forEach(v=>v.sampler.releaseAll(Tone.now()));
      }
      this.queue=[];state.ended=true;setStatus('settled');renderUtilities();
    },SETTINGS.endingSeconds*1000+150);
  }
  reset(){
    this.sessionToken++;
    this.ending=false;this.queue=[];this.ghosts=[];this.tick=0;this.frozenTick=0;this.visualOrigin=performance.now();
    if(this.ready){this.master.gain.cancelScheduledValues(Tone.now());this.master.gain.rampTo(0,.08);this.transport.stop();}
    this.playing=false;
    for(const v of this.slots){
      v.serial++;v.id=null;v.record=null;v.pending=false;v.retiring=false;v.changed=false;v.path=null;v.cacheKey='';v.hitAt=-100;
      if(this.ready){v.sampler.releaseAll(Tone.now());v.gate.gain.value=0;v.channel.pan.value=v.pan;}
    }
  }
}




// V04. Chinese source is never reworded or replaced by an English paraphrase.
// Each displayed unit is a continuous excerpt. Notes below the sheet are new narration.
const MOTIF=[0,2,1,null,3,4,2,null,1,3,2,null,1,0,null,null],SCALE=[0,3,5,7,10];
const midiFor=(n,o=0)=>62+Math.floor(n/5)*12+SCALE[((n%5)+5)%5]+o*12;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mix=(a,b,u)=>a+(b-a)*u;
const ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
const palette=['#cf675a','#285faf','#dfb24b','#517f77'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const STORY=[
 {record:ARCHIVE.desire,id:'desire',part:'past',note:{
  zh:'高中时，学习任务填满了大部分时间。我想画画、写作，却习惯先压下自己的渴望。',
  en:'In high school, schoolwork filled most of my time. I wanted to draw and write, but had learned to hold those desires back.'}},
 {record:ARCHIVE.exam,id:'exam',part:'past',note:{
  zh:'在我就读的高中，手机受到限制，考试规定着日常的节奏。我试着把自己变成一份合格的答案。',
  en:'At my high school, phone use was restricted and exams set the rhythm of everyday life. I tried to turn myself into an acceptable answer.'}},
 {record:ARCHIVE.voice,id:'voice',part:'past',zh:'个人表达因其独特性而天然地具有价值，所以我才如此迫切地想要抓住一切手段，留下自己的声音。',
  en:'Personal expression has an inherent value in its uniqueness. That is why I so urgently want to seize every means of leaving my own voice behind.',note:{
  zh:'课后，我把零碎的念头写进日记。这是时间缝隙里，仍然属于我的一小块创作。',
  en:'After class, I put scattered thoughts into my diary. In those small gaps in time, a little space for making things was still mine.'}},
 {record:ARCHIVE.audience,id:'audience',part:'past',zh:'是的，我怀着一种祈愿。目之所及，我在设想不知此时身处何方的你。',
  en:'Yes, I hold a wish. Wherever I look, I am imagining you, somewhere I cannot know.',note:{
  zh:'我对着不会回应的日记本说话，却一直在设想：有一天，会有另一个人读到它。',
  en:'I was speaking to a diary that could not answer, yet imagining that one day someone else might read it.'}},
 {record:PRESENT[0],part:'now',note:{
  zh:'现在是2026年。后来，我真的开始创作、分享，也仍在学习。第一封回应抵达了——点选它，把它变成一支画笔。',
  en:'It is 2026. I am creating, sharing, and learning. A response has arrived: select it to make a brush.'}},
 {record:PRESENT[2],part:'now',zh:'我可以不断从过去留下的感知和思考习惯里找到想要表达的灵感，但是不必困在过去的痛苦中。',
  en:'I can keep finding things I want to express in the perceptions and habits of thought the past has left me, without having to remain trapped in its pain.',note:{
  zh:'有人认真看了我的作品，把自己的感受告诉我。过去不必被抹去；它可以换一种方式，继续成为创作的一部分。',
  en:'People shared what they felt in my work. The past can become part of creating, without keeping me trapped in it.'}},
 {record:PRESENT[2],part:'now',zh:'只要我能创作。',en:'As long as I can create.',note:{
  zh:'音乐会慢慢停下，但创作不用结束。你仍然可以选择回应，在这张纸上继续留下自己的痕迹。',
  en:'The music settles into silence. Making things does not have to end. Keep choosing responses and leaving your own marks.'}}
];
// Anonymous excerpts from real comments on drawings; not replies to the diary.
// The second and third excerpts came from the same commenter, not two people.
const RESPONSES=[
 {original:REPLY.en,zh:REPLY.zh,brush:'thread',color:'#c66d57',name:{en:'AFTERGLOW / ink ribbon',zh:'余温 / 墨色丝带'},context:{en:'A response to a drawing, on the bittersweet feeling it evoked.',zh:'对画作的真实回应，描述画面带来的苦甜感。'}},
 {original:"it's so inspiring to see how much effort you've put into your work",zh:'看到你为作品投入这么多心力，真的很受鼓舞',brush:'bloom',color:'#bb8640',name:{en:'BLOOM / small flowers',zh:'生长 / 步步生花'},context:{en:'A continuous excerpt from a response to a drawing, about the care invested in making it.',zh:'对画作投入的真实回应，连续节选；中文为译文。'}},
 {original:'the vibes here are immaculate! i truly love everything about this piece!',zh:'这里的氛围太棒了！我真的喜欢这幅作品的一切！',brush:'stars',color:'#366eaa',name:{en:'CONSTELLATION / light dust',zh:'星群 / 微光颗粒'},context:{en:'Another continuous excerpt from the same comment as the second response, on the atmosphere of a drawing.',zh:'与第二条来自同一则评论的另一处连续节选，回应画作的氛围。'}}
];
const TEXT={en:{
 cover:'Before there was an answer, there was a page.',intro:'A diary written in the gaps between things I had to do. Later, someone answered.',begin:'OPEN THE PAGE',loading:'PREPARING SOUND…',label:'ANNOTATION / WRITTEN NOW',
 past:'01 / THE PAST · 2021–2022',now:'02 / THE PRESENT · 2026',next:'+ NEXT PASSAGE',letter:'+ A VOICE FROM 2026',another:'+ CONTINUE INTO THE PRESENT',last:'THE SOUND RESTS. THE PAGE IS STILL YOURS.',
 hintPast:'Draw in the gutters. Click “Next passage” when you are ready; until then, the melody loops.',hintNow:'Choose a response below, then drag anywhere on the paper. Use + to continue the story.',hintEnd:'All three brushes remain available. No more clicks are needed to keep making.',
 source:'ORIGINALS / TRANSLATIONS',sourceTitle:'Words and their sources',close:'CLOSE',pause:'PAUSE',resume:'RESUME',enable:'ENABLE SOUND',end:'LET SOUND REST',restart:'START AGAIN',
 translating:'ENGLISH TRANSLATION · Chinese original remains in the cells',reply:'RESPONSE TO A DRAWING · SELECT TO USE',ready:'DRAG TO LEAVE A MARK',noAudio:'Sound is unavailable. The page still works.',settled:'SOUND OFF / BRUSHES STILL OPEN',endingStatus:'SOUND FADING / YOU CAN KEEP DRAWING',sourceNote:'Chinese on the sheet is quoted directly from the diary or my own 2026 conversation. English is a translation. The large annotation below the sheet is newly written retrospective narration. Dates are source dates; passages are arranged by idea, not chronological order. Responses originally commented on drawings; they did not answer the diary. The last two response cards quote the same comment.',original:'CHINESE ORIGINAL',translated:'ENGLISH TRANSLATION',current:'CURRENT PASSAGE',parts:'SOUND LAYERS',selected:'BRUSH SELECTED',windowHidden:'PAUSED / PRESS RESUME',originalLabel:'DIARY EXCERPT',presentLabel:'MY WORDS / 2026',mode:'INK / GUTTERS ONLY',free:'INK / FREE TO MOVE'},zh:{
 cover:'在回应到来之前，先有一页纸。',intro:'曾经，我在任务之间的缝隙里写日记。后来，有人回应了。',begin:'打开纸页',loading:'正在准备声音…',label:'叙事注释 / 写于现在',
 past:'01 / 过去 · 2021–2022',now:'02 / 现在 · 2026',next:'＋ 下一段原文',letter:'＋ 来自2026年的声音',another:'＋ 继续现在的故事',last:'声音停下了，纸页仍然属于你。',
 hintPast:'在格缝里涂画。准备好后点“下一段原文”；不继续时，旋律会留在原处循环。',hintNow:'点选下方的回应，变成画笔，在纸上自由拖动。点“＋”继续故事。',hintEnd:'三支画笔都可以反复选用。故事到这里，创作可以继续。',
 source:'原句 / 翻译与出处',sourceTitle:'文字与它们的出处',close:'关闭',pause:'暂停',resume:'继续',enable:'开启声音',end:'让声音休息',restart:'重新开始',
 translating:'英文翻译 · 格内保留中文原句',reply:'对画作的真实回应 · 点选变成画笔',ready:'拖动，留下一笔',noAudio:'声音暂时不可用，纸页仍可交互。',settled:'声音已停 / 画笔仍然开放',endingStatus:'声音正在淡出 / 可以继续涂画',sourceNote:'稿纸中的中文直接摘自日记或2026年自己的对话，英文为译文。纸页下方的大字为现在新写的叙事注释。日期为原始记录日期，片段按主题编排，不按时间先后。回应原本是在评论画作，不是在回答日记；后两张回应卡片来自同一则评论。',original:'中文原句',translated:'英文翻译',current:'当前片段',parts:'旋律层数',selected:'已选择画笔',windowHidden:'已暂停 / 点击继续',originalLabel:'日记节选',presentLabel:'自己的话 / 2026',mode:'画笔 / 仅限格缝',free:'画笔 / 自由移动'}};
const state={lang:'en',phase:'cover',index:-1,started:false,busy:false,source:false,silent:false,hasHeardPresent:false,ended:false,ending:false,brush:'thread',unlocked:0,statusKey:'ready'};
const t=k=>TEXT[state.lang][k]??k;
const audio=new CanonAudio();
let paper={},blocks=[],scrollY=0,scrollTarget=0,lightStart=-1,lastTime=0,drawing=null,pointerId=null,hover=null;
const arrivals=[];
const strokes=[],stamps=[],particles=[];
let grainDark=null,grainLight=null,grainW=0;
const current=()=>STORY[state.index];
const sourceText=(entry,lang)=>entry[lang]??entry.record[lang];
const light=now=>lightStart<0?0:ease((now-lightStart)/8);
function setStatus(key){state.statusKey=key;if($('status'))$('status').textContent=t(key)}
function updateVoices(){if($('count'))$('count').textContent=`${t('parts')} / ${audio.active().length} · ${state.hasHeardPresent?t('free'):t('mode')}`}
function renderUtilities(){render()}
function layout(){
 const w=innerWidth,h=innerHeight,footer=$('caption').getBoundingClientRect().height||190;
 const margin=w<700?18:36,cols=w<550?12:w<1000?20:28;
 const width=w-margin*2,pitch=width/cols;
 const top=w<700?88:103,bottom=h-footer-12;
 const transH=state.lang==='en'&&state.started?($('translation').getBoundingClientRect().height||85)+16:0;
 const neededRows=state.started?Math.ceil(Array.from(sourceText(current(),'zh')).length/cols)+1:4;
 const available=Math.max(100,bottom-top-77-transH);
 const normalCell=pitch-Math.max(5,pitch*.12);
 const cell=Math.min(normalCell,Math.max(w<700?19:24,available/neededRows-9)),gx=pitch-cell,gy=Math.max(9,cell*.24),step=cell+gy;
 paper={left:margin,right:w-margin,top,bottom,w:width,h:Math.max(80,bottom-top),cols,pitch,gx,cell,gy,step,textBottom:bottom-77-transH};
 $('next').style.bottom=`${footer+23}px`;$('translation').style.bottom=`${footer+86}px`;
 let row=1;
 blocks=STORY.slice(0,state.index+1).map((entry,i)=>{
  const chars=Array.from(sourceText(entry,'zh')),rows=Math.ceil(chars.length/cols),block={entry,index:i,row,rows,chars};row+=rows+2;return block;
 });
 const active=blocks.at(-1);scrollTarget=active?Math.max(0,(active.row-1)*step):0;
}
function showSource(){
 const entry=current();$('sourceTitle').textContent=t('sourceTitle');$('closeSource').textContent=t('close');
 let html=`<p>${esc(t('sourceNote'))}</p>`;
 if(entry)html+=`<p>${esc(t('current'))} · ${entry.record.date} · ${esc(t(entry.part==='past'?'originalLabel':'presentLabel'))}</p><blockquote>${esc(sourceText(entry,'zh'))}</blockquote><p>${esc(t('translated'))}</p><blockquote>${esc(sourceText(entry,'en'))}</blockquote><p>${esc(entry.record.context[state.lang])}</p>`;
 if(state.unlocked)html+=RESPONSES.slice(0,state.unlocked).map((r,i)=>`<p>${i+1} · ${esc(r.context[state.lang])}</p><blockquote>${esc(r.original)}</blockquote><p>${esc(r.zh)}</p>`).join('');
 $('sourceText').innerHTML=html;$('sourceModal').hidden=!state.source;
}
function render(){
 document.documentElement.lang=state.lang==='zh'?'zh-CN':'en';document.body.classList.toggle('started',state.started);document.body.classList.toggle('present',state.hasHeardPresent);
 $('en').setAttribute('aria-pressed',String(state.lang==='en'));$('zh').setAttribute('aria-pressed',String(state.lang==='zh'));
 $('annotationLabel').textContent=t('label');$('source').textContent=t('source');$('pause').hidden=!state.started||state.ending;$('volume').hidden=!state.started||state.ending;
 $('pause').textContent=t(state.silent?'enable':audio.playing?'pause':'resume');$('end').hidden=!state.started||state.ending;$('end').textContent=t('end');
 $('restart').hidden=!state.started;$('restart').textContent=t('restart');$('start').hidden=state.started;$('start').disabled=state.busy;$('start').textContent=t(state.busy?'loading':'begin');
 $('chapter').textContent=t(state.hasHeardPresent?'now':'past');$('annotation').textContent=state.started?current().note[state.lang]:t('cover');
 $('hint').textContent=state.started?t(state.index===6?'hintEnd':state.hasHeardPresent?'hintNow':'hintPast'):t('intro');
 $('next').hidden=!state.started||state.index>=6;$('next').disabled=state.busy;$('next').textContent=t(state.index===3?'letter':state.hasHeardPresent?'another':'next');$('next').classList.toggle('arrival',state.index===3);
 $('translation').hidden=state.lang!=='en'||!state.started;
 $('translation').innerHTML=state.started?`<small>${esc(t('translating'))}</small>${esc(sourceText(current(),'en'))}`:'';
 $('accessibleText').textContent=state.started?sourceText(current(),'zh')+' '+sourceText(current(),state.lang):t('intro');
 $('replyTray').hidden=!state.unlocked;
 $('replyTray').innerHTML=RESPONSES.slice(0,state.unlocked).map((r,i)=>`<button class="reply" data-reply="${i}" aria-pressed="${state.brush===r.brush}" style="--accent:${r.color}"><span>“${esc(state.lang==='zh'?r.zh:r.original)}”</span><small>${esc(r.name[state.lang])} · ${esc(t('reply'))}</small></button>`).join('');
 $('status').textContent=t(state.statusKey);showSource();updateVoices();layout();
}
async function begin(){
 if(state.busy||state.started)return;state.busy=true;render();
 try{await audio.prepare();state.silent=false}catch(err){console.error(err);state.silent=true}
 state.busy=false;state.started=true;state.phase='past';state.index=0;arrivals[0]=performance.now()/1000;audio.add('desire');if(!state.silent)audio.start();setStatus(state.silent?'noAudio':'ready');render();scrollY=scrollTarget;
}
function advanceBlock(){
 if(!state.started||state.index>=6||state.busy)return;
 state.index++;arrivals[state.index]=performance.now()/1000;drawing=null;pointerId=null;
 if(state.index<4)audio.add(current().id);
 else{
  if(!state.hasHeardPresent){state.hasHeardPresent=true;state.phase='now';lightStart=performance.now()/1000;spawnGridFragments()}
  state.unlocked=state.index-3;audio.transform(['room','slow','grow'][state.index-4]);
  if(state.index===6)restSound();
 }
 setStatus(state.ending?'endingStatus':'ready');render();
}
function restSound(){if(!state.started||state.ending)return;state.ending=true;audio.finish();setStatus('endingStatus');render()}
function restart(){
 audio.reset();Object.assign(state,{phase:'cover',index:-1,started:false,source:false,silent:false,hasHeardPresent:false,ended:false,ending:false,brush:'thread',unlocked:0,statusKey:'ready'});
 drawing=null;pointerId=null;arrivals.length=0;strokes.length=0;stamps.length=0;particles.length=0;scrollY=scrollTarget=0;lightStart=-1;document.body.classList.remove('light');render();
}
function selectReply(i){if(i<0||i>=state.unlocked)return;state.brush=RESPONSES[i].brush;if(!state.ending&&audio.playing)audio.respond();setStatus('selected');render()}

// A constrained mark is stored in grid units, not screen pixels; it stays in
// gutters after resizing. Actual drawing is additionally clipped away from cells.
function mapPoint(x,y,free){
 const px=clamp(x,paper.left,paper.right),py=clamp(y,paper.top,paper.bottom);
 if(free)return {x:(px-paper.left)/paper.w,y:(py-paper.top)/paper.h};
 const col=(px-paper.left)/paper.pitch,row=(py-paper.top+scrollY)/paper.step;
 const hy=Math.round(row-(paper.cell+paper.gy/2)/paper.step)+(paper.cell+paper.gy/2)/paper.step;
 const vx=Math.round(col),dx=Math.abs(col-vx)*paper.pitch,dy=Math.abs(row-hy)*paper.step;
 return dx<dy?{x:vx,y:row}:{x:col,y:hy};
}
function addPoint(x,y){
 if(!drawing)return;const q=mapPoint(x,y,drawing.free),prev=drawing.points.at(-1);
 if(prev&&Math.hypot((q.x-prev.x)*(drawing.free?paper.w:paper.pitch),(q.y-prev.y)*(drawing.free?paper.h:paper.step))<3)return;
 // Connect gutter targets with right-angle turns; clipping is the final safeguard.
 if(prev&&!drawing.free&&Math.abs(prev.x-q.x)>.01&&Math.abs(prev.y-q.y)>.01){
  const horizontal=Math.abs(prev.y-((paper.cell+paper.gy/2)/paper.step+Math.round(prev.y-(paper.cell+paper.gy/2)/paper.step)))<.01;
  drawing.points.push(horizontal?{x:q.x,y:prev.y}:{x:prev.x,y:q.y});
 }
 drawing.points.push(q);
 if(drawing.points.length>300)drawing.points.splice(1,1);
 if(drawing.free){
  if(!prev||Math.hypot((q.x-prev.x)*paper.w,(q.y-prev.y)*paper.h)>3)addStamp(q,drawing.brush);
 }
}
function addStamp(q,brush){
 const prior=stamps.at(-1),distance=prior?Math.hypot((q.x-prior.x)*paper.w,(q.y-prior.y)*paper.h):100;
 const spacing=brush==='bloom'?24:brush==='stars'?10:5;if(prior&&prior.brush===brush&&distance<spacing)return;
 stamps.push({x:q.x,y:q.y,brush,seed:Math.random(),at:performance.now()/1000});if(stamps.length>850)stamps.shift();
}
function pointerDown(e){
 if(!state.started||state.source||e.isPrimary===false||pointerId!==null)return;
 if(e.target.closest('button,input,header,#caption,#translation,.modal'))return;
 const x=e.clientX,y=e.clientY;if(x<paper.left||x>paper.right||y<paper.top||y>paper.bottom)return;
 e.preventDefault();pointerId=e.pointerId??1;$('field').setPointerCapture?.(e.pointerId);
 drawing={points:[],free:state.hasHeardPresent,brush:state.brush,seed:Math.random()};addPoint(x,y);
}
function pointerMove(e){hover={x:e.clientX,y:e.clientY};if(!drawing||(e.pointerId??1)!==pointerId)return;e.preventDefault();addPoint(e.clientX,e.clientY)}
function pointerUp(e){
 if(!drawing||(e?.pointerId??1)!==pointerId)return;const s=drawing;drawing=null;pointerId=null;
 if(s.points.length===1)s.points.push({...s.points[0],x:s.points[0].x+(s.free?.002:.08)});
 strokes.push(s);if(strokes.length>80)strokes.shift();
}
function pointerCancel(){drawing=null;pointerId=null}
document.addEventListener('pointerdown',pointerDown,{passive:false});document.addEventListener('pointermove',pointerMove,{passive:false});document.addEventListener('pointerup',pointerUp);document.addEventListener('pointercancel',pointerCancel);
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.reply!==undefined){selectReply(Number(b.dataset.reply));return}
 if(b.id==='start')await begin();if(b.id==='next')advanceBlock();
 if(b.id==='en'||b.id==='zh'){state.lang=b.id;render()}
 if(b.id==='source'){state.source=true;render();$('closeSource').focus()}
 if(b.id==='closeSource'){state.source=false;render();$('source').focus()}
 if(b.id==='end')restSound();if(b.id==='restart')restart();
 if(b.id==='pause'){try{if(state.silent){await audio.prepare();state.silent=false;audio.start()}else await audio.pauseToggle();render()}catch(err){setStatus('noAudio')}}
});
document.addEventListener('keydown',e=>{
 if(state.source){if(e.key==='Escape'){state.source=false;render();$('source').focus()}if(e.key==='Tab'){e.preventDefault();$('closeSource').focus()}return}
 if(e.target.closest('button,input')||e.repeat)return;
 if(e.code==='Enter'&&state.started){e.preventDefault();advanceBlock()}
 if(e.code==='Space'&&state.started){e.preventDefault();drawing={points:[],free:state.hasHeardPresent,brush:state.brush,seed:Math.random()};pointerId=1;for(let i=0;i<30;i++){const u=i/29;addPoint(paper.left+paper.w*(.15+.7*u),paper.top+paper.h*.5+Math.sin(u*Math.PI*3)*paper.cell)}pointerUp({pointerId:1})}
});
$('volume').addEventListener('input',e=>audio.setVolume(Number(e.target.value)/100));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&audio.playing&&!state.ending)audio.pauseToggle().then(()=>{setStatus('windowHidden');render()})});
window.addEventListener('pagehide',()=>{if(audio.ready){audio.master.gain.value=0;audio.transport.stop()}});

// p5 owns the canvas; Canvas2D draws the paper, typesetting and print marks.
// No generated images or external assets are used for the visual treatment.
function colorMix(a,b,u){const pa=a.match(/\w\w/g).map(x=>parseInt(x,16)),pb=b.match(/\w\w/g).map(x=>parseInt(x,16));return `rgb(${pa.map((x,i)=>Math.round(mix(x,pb[i],u))).join(',')})`}
function makeGrain(ctx,bright){
 const tile=document.createElement('canvas');tile.width=tile.height=170;const c=tile.getContext('2d');
 let seed=123456;for(let i=0;i<7800;i++){seed=(seed*1664525+1013904223)>>>0;const x=seed%170;seed=(seed*1664525+1013904223)>>>0;const y=seed%170;c.fillStyle=bright?'rgba(69,61,40,.065)':'rgba(227,226,202,.043)';c.fillRect(x,y,1,1)}
 return ctx.createPattern(tile,'repeat');
}
function spawnGridFragments(){
 particles.length=0;
 for(let i=0;i<110;i++){
  const col=Math.floor(Math.random()*paper.cols),row=Math.floor(Math.random()*Math.max(2,paper.h/paper.step));
  particles.push({x:(col+.5)/paper.cols,y:clamp((row+.5)*paper.step/paper.h,0,1),dx:(Math.random()-.5)*.22,dy:(Math.random()-.5)*.32,rotation:(Math.random()-.5)*2.7,color:i%4,line:i%3!==0,seed:Math.random()});
 }
}
function clipPaper(c){c.beginPath();c.rect(paper.left,paper.top,paper.w,paper.h);c.clip()}
function gutterClip(c){
 c.beginPath();c.rect(paper.left,paper.top,paper.w,paper.h);
 const first=Math.floor(scrollY/paper.step)-1,last=Math.ceil((scrollY+paper.h)/paper.step)+1;
 for(let row=first;row<=last;row++)for(let col=0;col<paper.cols;col++){
  const x=paper.left+col*paper.pitch+paper.gx/2,y=paper.top+row*paper.step-scrollY;
  c.rect(x-1,y-1,paper.cell+2,paper.cell+2);
 }
 c.clip('evenodd');
}
function strokePoints(c,s){
 c.beginPath();s.points.forEach((q,i)=>{const x=paper.left+q.x*(s.free?paper.w:paper.pitch),y=paper.top+q.y*(s.free?paper.h:paper.step)-(s.free?0:scrollY);if(i)c.lineTo(x,y);else c.moveTo(x,y)});
}
function drawStroke(c,s,now){
 if(!s.points.length)return;c.save();clipPaper(c);
 if(!s.free){gutterClip(c);c.strokeStyle='#b27d78';c.globalAlpha=.9;c.lineWidth=2.6;c.lineJoin='round';c.lineCap='round';strokePoints(c,s);c.stroke()}
 else{
  const color=s.brush==='thread'?'#c66d57':s.brush==='bloom'?'#a37d4e':'#366eaa';
  c.strokeStyle=color;c.lineJoin='round';c.lineCap='round';c.lineWidth=s.brush==='thread'?3.1:1.1;c.globalAlpha=s.brush==='thread'?.55:.15;strokePoints(c,s);c.stroke();
  if(s.brush==='thread'){c.translate(2,-1.5);c.lineWidth=1;c.strokeStyle='#e0b34f';c.globalAlpha=.65;strokePoints(c,s);c.stroke()}
 }
 c.restore();
}
function drawStamp(c,s,now){
 const x=paper.left+s.x*paper.w,y=paper.top+s.y*paper.h,age=now-s.at,glow=Math.max(0,1-age/3),r=4+s.seed*8;
 c.save();c.translate(x,y);c.rotate(s.seed*6.28);c.globalAlpha=.55+.35*glow;
 if(!reduced&&glow>0){c.shadowColor=s.brush==='stars'?'#a9c6e0':'#e2b66a';c.shadowBlur=8*glow}
 if(s.brush==='thread'){
  c.fillStyle=s.seed>.5?'#d4a94a':'#c66d57';c.beginPath();c.ellipse(0,0,1.3,3.5,0,0,6.29);c.fill();
 }else if(s.brush==='bloom'){
  const growth=reduced?1:ease(clamp(age*2+.18,0,1));c.scale(growth,growth);c.lineWidth=1.2;c.strokeStyle=s.seed>.45?'#be6e60':'#668879';
  for(let k=0;k<6;k++){c.rotate(Math.PI/3);c.beginPath();c.ellipse(r*.48,0,r*.7,r*.26,0,0,6.29);c.stroke()}
  c.fillStyle='#dfb24b';c.fillRect(-1.5,-1.5,3,3);
 }else{
  for(let j=0;j<4;j++){c.fillStyle=palette[(j+Math.floor(s.seed*4))%4];const rr=(j+1)*2.5;c.globalAlpha=(.35+.4*glow)*(1-j*.12);c.fillRect(Math.cos(j*2.4+s.seed*8)*rr,Math.sin(j*2.4+s.seed*8)*rr,2+j%2,2+j%2)}
 }
 c.restore();
}
function drawFragments(c,now){
 if(lightStart<0)return;
 for(const a of particles){
  const start=lightStart+(1-a.y)*4.7,u=reduced?light(now):ease((now-start)/7);if(u<=0)continue;
  const x=paper.left+(a.x+a.dx*u)*paper.w,y=paper.top+(a.y+a.dy*u)*paper.h;
  c.save();c.translate(x,y);c.rotate(a.rotation*u);c.globalAlpha=.20*u;c.strokeStyle=palette[a.color];c.fillStyle=palette[a.color];c.lineWidth=.8;
  if(a.line){c.beginPath();c.moveTo(-paper.cell*.32,0);c.lineTo(paper.cell*.32,0);c.lineTo(paper.cell*.32,paper.cell*.45);c.stroke()}
  else{c.globalAlpha=.085*u;c.fillRect(-paper.cell*.2,-paper.cell*.2,paper.cell*.4,paper.cell*.4)}c.restore();
 }
}
function drawPage(c,w,h,now,dt){
 const l=light(now);scrollY=reduced?scrollTarget:mix(scrollY,scrollTarget,1-Math.exp(-dt*3));
 const ground=colorMix('#161817','#f2e9d5',l),ink=colorMix('#e8e7e0','#343931',l),muted=colorMix('#aaa9a0','#60675b',l);
 document.documentElement.style.setProperty('--ground',ground);document.documentElement.style.setProperty('--ink',ink);document.documentElement.style.setProperty('--muted',muted);document.documentElement.style.setProperty('--accent',colorMix('#dca681','#255bab',l));
 c.clearRect(0,0,w,h);c.fillStyle=ground;c.fillRect(0,0,w,h);
 c.save();clipPaper(c);
 const grad=c.createLinearGradient(0,paper.top,0,paper.bottom);
 const wave=lightStart<0?0:clamp((now-lightStart)/8,0,1);
 for(let i=0;i<=8;i++){const v=i/8,local=lightStart<0?0:ease(clamp((wave-(1-v)*.62)/.38,0,1));grad.addColorStop(v,colorMix('#20221f','#f6edd8',local))}
 c.fillStyle=grad;c.fillRect(paper.left,paper.top,paper.w,paper.h);
 if(!grainDark){grainDark=makeGrain(c,false);grainLight=makeGrain(c,true)}c.fillStyle=l>.6?grainLight:grainDark;c.fillRect(paper.left,paper.top,paper.w,paper.h);
 const first=Math.floor(scrollY/paper.step)-1,last=Math.ceil((scrollY+paper.h)/paper.step)+1;
 for(let row=first;row<=last;row++){
  const y=paper.top+row*paper.step-scrollY,v=clamp((y-paper.top)/paper.h,0,1),local=lightStart<0?0:ease(clamp((wave-(1-v)*.62)/.38,0,1));
  for(let col=0;col<paper.cols;col++){
   const x=paper.left+col*paper.pitch+paper.gx/2;
   const noise=((Math.abs(row*17+col*31)%19)/19),fade=1-local*(.76+noise*.24);
   c.strokeStyle=colorMix('#999b8c','#647461',local);c.globalAlpha=.47*fade;c.lineWidth=.65;c.strokeRect(x+.5,y+.5,paper.cell-1,paper.cell-1);
   if(local>0&&fade>.12){c.globalAlpha=.28*local*fade;c.strokeStyle=palette[(row+col+4000)%4];c.strokeRect(x+local*2,y-local*1.5,paper.cell,paper.cell)}
  }
 }
 c.globalAlpha=1;
 for(const b of blocks){
  const y=paper.top+b.row*paper.step-scrollY;
  // A source-date caption occupies the empty row before every quoted block.
  if(y>paper.top-30&&y<paper.bottom+30){c.font=`${w<700?9:10}px Consolas,monospace`;c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle=muted;c.fillText(`${String(b.index+1).padStart(2,'0')} / ${b.entry.record.date} · ${t(b.entry.part==='past'?'originalLabel':'presentLabel')}`,paper.left+paper.gx/2,y-paper.gy*.42)}
  const fontSize=Math.floor(paper.cell*.68);c.font=`400 ${fontSize}px "Noto Serif CJK SC","Songti SC",SimSun,serif`;c.textAlign='center';c.textBaseline='middle';
  b.chars.forEach((ch,j)=>{
   const reveal=reduced||b.index!==state.index?1:clamp((now-(arrivals[b.index]??0))*40-j+1,0,1);if(reveal<=0)return;
   const col=j%paper.cols,row=b.row+Math.floor(j/paper.cols),x=paper.left+col*paper.pitch+paper.gx/2+paper.cell/2,yy=paper.top+row*paper.step-scrollY+paper.cell/2;
   if(yy<paper.top-paper.cell||yy>paper.bottom+paper.cell)return;
   c.fillStyle=ink;c.globalAlpha=(b.index===state.index?1:.42)*reveal;c.fillText(ch,x,yy+fontSize*.035);
  });
 }
 c.globalAlpha=1;
 for(const s of strokes)drawStroke(c,s,now);if(drawing)drawStroke(c,drawing,now);
 drawFragments(c,now);
 for(const s of stamps)drawStamp(c,s,now);
 if(state.started&&hover&&hover.y>paper.top&&hover.y<paper.bottom&&hover.x>paper.left&&hover.x<paper.right){
  const q=mapPoint(hover.x,hover.y,state.hasHeardPresent),x=paper.left+q.x*(state.hasHeardPresent?paper.w:paper.pitch),y=paper.top+q.y*(state.hasHeardPresent?paper.h:paper.step)-(state.hasHeardPresent?0:scrollY);
  c.strokeStyle=state.hasHeardPresent?RESPONSES.find(r=>r.brush===state.brush).color:'#c5958d';c.lineWidth=1;c.globalAlpha=.75;c.beginPath();c.arc(x,y,state.hasHeardPresent?7:4,0,6.29);c.stroke();
 }
 c.restore();
 if(lightStart>=0&&l<1&&!reduced){
  c.save();clipPaper(c);const front=paper.bottom-wave*paper.h;const g=c.createLinearGradient(0,front-45,0,front+45);g.addColorStop(0,'#edd38b00');g.addColorStop(.5,'#edd38b30');g.addColorStop(1,'#edd38b00');c.fillStyle=g;c.fillRect(paper.left,front-45,paper.w,90);c.restore();
 }
}
new p5(p=>{
 p.setup=()=>{p.createCanvas(innerWidth,innerHeight).parent('field');p.pixelDensity(1);p.frameRate(30);render();lastTime=performance.now()/1000};
 p.draw=()=>{const now=performance.now()/1000,dt=clamp(now-lastTime,0,.1);lastTime=now;audio.getEvents();drawPage(p.drawingContext,p.width??innerWidth,p.height??innerHeight,now,dt)};
 p.windowResized=()=>{p.resizeCanvas(innerWidth,innerHeight);layout();scrollY=scrollTarget};
});
if(typeof ResizeObserver!=='undefined')new ResizeObserver(layout).observe($('caption'));
window.BetweenTheLines={
 getState:()=>({phase:state.phase,index:state.index,lang:state.lang,started:state.started,present:state.hasHeardPresent,unlocked:state.unlocked,brush:state.brush,ended:state.ended,ending:state.ending,strokes:strokes.length,stamps:stamps.length}),
 getAudioState:()=>({ready:audio.ready,playing:audio.playing,samplers:audio.slots.filter(v=>v.sampler).length,parts:audio.active().map(v=>({id:v.id,interval:v.interval,mode:v.mode})),notes:audio.audibleNotes})
};
