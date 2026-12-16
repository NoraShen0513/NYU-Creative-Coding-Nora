/* AFTERTONE V  •  My words, your rhythm, our song.
   Open Final.html. See README for the class archive and controls.
   p5 runs one canvas across three views so the audio context survives a transition. */
(() => {
'use strict';
const $=id=>document.getElementById(id), all=sel=>Array.from(document.querySelectorAll(sel));
const {sin,cos,PI,abs,max,min,floor,round,hypot,random}=Math, TAU=2*PI;
const now=()=>performance.now()/1000, clip=(x,a=0,b=1)=>max(a,min(b,x)),lerp=(a,b,u)=>a+(b-a)*u;
const rand=(l,r)=>lerp(l,r,random()), pad=n=>String(n).padStart(2,'0');
const ink='#161625',blue='#233de0',red='#eb4926',paper='#f9f7ef';
const routes=['type','space','enter'],files=['Final.html','Space.html','Enter.html'];
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rows=['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'], abc='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const scale='D2 F2 G2 A2 C3 D3 F3 G3 A3 C4 D4 F4 G4 A4 C5 D5 F5 G5 A5 C6 D6 F6 G6'.split(' ');
const pitch=k=>{const j=rows.findIndex(r=>r.includes(k));return 5+(2-j)*4+rows[j].indexOf(k)};
const octave=n=>n-5;   // always one octave lower, same contour
const held=new Map(), fingers=new Map();
let zh=false, room=0, W,H,unit,T=0,dt=0,C,P,rects={},cursor={x:0,y:0},time=0;
let tape=[],  revision=0, delay=2, speed=1, sample=false, lastKey='E', serial='';
let poemLines=[],marks=[],grid=[],figure=null,solo=0,cycle=false,playing=false,span=0,elapsed=0;
const tr=(en,cn)=>zh?cn:en;
const local={
 get(k){try{return localStorage.getItem('aftertone5-'+k)}catch{return null}},
 set(k,v){try{localStorage.setItem('aftertone5-'+k,v);return true}catch{return false}}
};
function flash(msg){
 $('alert').textContent=msg;clearTimeout(flash.timer);flash.timer=setTimeout(()=>$('alert').textContent='',2900)
}
function download(blob,name){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function hash(s){
 let h=2166136261;
 for(const c of s)h=Math.imul(h^c.codePointAt(0),16777619);
 return h>>>0
}
// A pitch is a key location. Horizontal neighbours are one pentatonic step apart.
// Each distinct token has a fixed pitch. Hits reference it by id.
// The cue word stays the same for one held key. 
const entries=[
 'air again answer afterglow atlas awake ash afternoon',
 'bell blue breath bird book begin border beyond',
 'clock colour chalk class continue close corridor cloud',
 'draw desk dawn dream distance dust door dark',
 'echo evening erase edge exam empty elsewhere envelope',
 'fold flight freedom field find floor first feather',
 'glass grade garden gate gold grow grey goodbye',
 'home hand hush heart hallway hide hear horizon',
 'ink I imagine inside island invisible invent image',
 'June journal joy jasmine jump journey January jacket',
 'key keep kite kitchen kind knot knock know',
 'love light letter line leave lake listen late',
 'margin moon memory morning music make map mirror',
 'note night name notebook never next narrow noise',
 'outside open ocean other orbit October old once',
 'paper pencil page pause poem play pocket promise',
 'quiet question quartz quite quiver queue quilt quill',
 'rain room rest rule remember read reach return',
 'save sleep sky secret school still spring silence',
 'time tomorrow trace table test turn train teacher',
 'until under unsent us unfold unfinished uniform unlearn',
 'voice violet visit vanish view verse velvet vast',
 'window write wait wind wish wake wall white',
 'x-ray xylophone xenon x-axis xylem X xerox x-height',
 'yesterday you yellow year yet young yes yours',
 'zero zone zip zenith zigzag zinc zinnia zoom'
].flatMap(s=>s.split(' '));

// hits are independent of the lexicon: sixteen eighth notes in two bars.
let hits=[],bpm=90,silver=false,current=0,lastInput=-1,bank=0;
const swatches=['#91e6ff','#ffaacf','#ffe294','#b4a5ff','#7ff6cf','#ffb290','#a1bdff','#f7baff'];
const tint=i=>swatches[i%8];
const lags=[1,2,4],rates=[.5,1,2],stepSec=()=>30/bpm;
const pages=()=>1+floor(hits.reduce((m,h)=>max(m,h.step),0)/16);
function choose(k){
 const fav={L:'light',S:'sleep',T:'tomorrow',A:'air',R:'rain',B:'bell',Y:'yesterday'};
 return bank?entries[abc.indexOf(k)*8+bank]:fav[k]||entries[abc.indexOf(k)*8]
}
function infer(w){return w.match(/[a-z]/i)?.[0].toUpperCase()||abc[w.codePointAt(0)%26]}
// TYPE stores eight distinct words and a single sixteen-slot musical phrase.
// A repeated key refreshes its age without changing its pitch.
let recency=[],historyKeys=[],baseline=null,editor=null;
function snapshot(){return structuredClone({tape,hits,recency,current,bpm,revision})}
function recall(s){
 ({tape,hits,recency,current,bpm,revision}=structuredClone(s));
 lastInput=-1;lastKey=tape[current]?.k||'E'
}
function saveUndo(){
 historyKeys.push(snapshot());if(historyKeys.length>45)historyKeys.shift();
 baseline=null;editor=null
}
function tidy(){
 const ids=tape.map(v=>v.id);
 hits=hits.filter(h=>ids.includes(h.id));
 for(const h of hits)h.id=ids.indexOf(h.id);
 tape.forEach((v,i)=>v.id=i);
 recency=recency.filter(k=>tape.some(v=>v.k===k));
 current=max(0,tape.findIndex(v=>v.k===recency.at(-1)));
 lastKey=tape[current]?.k||'E'
}
function removeWord(i){
 saveUndo();tape.splice(i,1);tidy();paintType()
}
function undo(){if(historyKeys.length){editor=baseline=null;recall(historyKeys.pop());paintType()}}
function screenKey(k,id){
 const a=tape.find(v=>v.k===k);
 if(a)removeWord(a.id);else press(k,id)
}
function insert(k,word,force=false){
 saveUndo();
 let a=tape.find(v=>v.word===word);
 if(!a){
  if(tape.length===8){
   tape=tape.filter(v=>v.k!==recency[0]);tidy()
  }
  if(tape.some(v=>v.k===k))k=Array.from(abc).find(c=>!tape.some(v=>v.k===c));
  const n=pitch(k);
  a={k,n,word,id:tape.length,b:octave(n),gap:0};tape.push(a);revision=0
 }
 recency=recency.filter(v=>v!==a.k).concat(a.k);
 const diff=lastInput<0||force?2:clip(round((now()-lastInput)/stepSec()),1,4);
 lastInput=now();current=a.id;lastKey=a.k;
 hits.sort((x,y)=>x.step-y.step);
 const step=hits.length?hits.at(-1).step+diff:0;
 hits.push({id:a.id,step,len:1});
 // Discard an old repetition first, keeping at least one attack for each word.
 if(hits.length>16)hits.splice(hits.findIndex((x,i)=>hits.some((y,j)=>j>i&&x.id===y.id)),1);
 if(step>15){
  const start=hits[0].step;
  hits.forEach((h,i)=>h.step=max(i,min(16-hits.length+i,round(15*(h.step-start)/max(1,step-start)))));
  for(let i=1;i<hits.length;i++)hits[i].step=max(hits[i].step,hits[i-1].step+1)
 }
 return a
}
function empty(){
 tape=[];hits=[];recency=[];historyKeys=[];baseline=editor=null;
 sample=false;revision=0;solo=0;speed=1;delay=2;cycle=false;bpm=90;
 current=0;lastInput=-1;lastKey='E';bank=(bank+1)%8
}
function useSample(){
 if(tape.length)return;
 sample=true;
 for(const w of 'bell draw window margin light ink voice tomorrow'.split(' '))insert(infer(w),w,true)
}
// Only sounding words are sent to the poem. Silent pads stay available in SPACE.
function enterRoom(target){
 if(room===1&&target!==1){
  if(!hits.length&&target===2){flash(tr('Place a note on the ring first.','先在圆环上放一个音。'));return false}
  if(!hits.length&&target===0&&baseline)recall(baseline);
  else{
   editor=snapshot();
   tape=tape.filter(v=>hits.some(h=>h.id===v.id));tidy()
  }
 }
 if(target!==0)useSample();
 if(target===1&&room!==1){
  if(editor){const rev=revision;recall(editor);revision=rev}
  if(!baseline)baseline=snapshot();
  undoWheel=[];glide.clear()
 }
 return true
}

const voice={muted:false,ready:false,lastFx:-1,lastHeld:-1,
 start(){
  if(this.muted)return;
  try{
   if(!this.ready){
    if(!this.offline)Tone.start().catch(()=>this.warn());
    const end=new Tone.Limiter(-6).toDestination();
    this.master=new Tone.Gain(.9).connect(end);
    this.bus=new Tone.Gain(1.2).connect(this.master);
    const echo=new Tone.FeedbackDelay({delayTime:.345,feedback:.28,wet:1}).connect(this.master);
    this.delay=new Tone.Gain(.19).connect(echo);this.bus.connect(this.delay);
    const roomFX=this.roomFX=new Tone.Reverb({decay:2.9,preDelay:.02,wet:1}).connect(this.master);
    this.send=new Tone.Gain(.31).connect(roomFX);this.bus.connect(this.send);
    // A little stereo distance leaves the centre open for the shared reverb.
    this.left=new Tone.Panner(-.24).connect(this.bus);
    this.right=new Tone.Panner(.30).connect(this.bus);
    const poly=(klass,n,v,opts,channel=this.left)=>{
     const inst=new Tone.PolySynth(klass,opts).connect(channel);
     inst.maxPolyphony=n;inst.volume.value=v;return inst;
    };
    // A short glass attack, a round wooden pluck and a softer distant reply.
    this.bell=poly(Tone.FMSynth,14,-14,{harmonicity:3.01,modulationIndex:1.7,
      oscillator:{type:'sine'},modulation:{type:'sine'},
      envelope:{attack:.004,decay:.25,sustain:.17,release:.78},
      modulationEnvelope:{attack:.002,decay:.105,sustain:.025,release:.16}});
    this.pluck=poly(Tone.Synth,10,-16,{oscillator:{type:'triangle'},
      envelope:{attack:.007,decay:.125,sustain:.13,release:.45}});
    this.reply=poly(Tone.Synth,16,-12,{oscillator:{type:'custom',partials:[1,.27,.095,.03]},
      envelope:{attack:.032,decay:.22,sustain:.42,release:.94}},this.right);
    this.out=end;
    this.meters=[new Tone.Waveform(256),new Tone.Waveform(256)];
    this.bell.connect(this.meters[0]);this.pluck.connect(this.meters[0]);this.reply.connect(this.meters[1]);
    this.ready=true;
   }else if(Tone.getContext().state!=='running')Tone.start().catch(()=>this.warn());
   
  }catch(e){console.error(e);this.warn()}
 },
 warn(){$('alert').textContent=tr('Audio paused · tap the speaker','声音暂停 · 请点喇叭')},
 mix(){if(!this.ready)return;this.send.gain.rampTo([.28,.64,.46][room],.35);this.delay.gain.rampTo([.14,.27,.16][room],.3)},
 level(){if(this.ready)this.master.gain.rampTo(!this.offline&&(this.muted||document.hidden)?0:.9,.045)},
 note(n,kind='hand',v=.75,len=.19,wait=0){
   if(!this.ready||!this.offline&&(this.muted||document.hidden))return;
   const when=Tone.immediate()+.012+wait;
   if(kind==='fx'){if(when-this.lastFx<.074)return;this.lastFx=when}
   const synth=kind==='reply'||kind==='air'?this.reply:kind==='fx'||(kind==='hand'&&n<10)?this.pluck:this.bell;
   const vol=v*(n>17?.68:n<6?1.16:1)/Math.sqrt(1+held.size*.16);
   synth.triggerAttackRelease(scale[clip(n,0,scale.length-1)],len,when,vol);
 }
};
function wake(){const initial=!voice.ready;voice.start();if(initial){voice.mix();voice.level()}}

// LANGUAGE • classroom, margin, the distance to another reader.
// Authored fragments, not diary quotations. Each numbered slot becomes one
// highlighted token. RiTa is given placeholders only, never executable user input.
const set=s=>new Set(s.split(' '));
const mass=set('air ash blue chalk colour dawn dust distance dusk freedom glass gold grass home ink june joy jasmine january love light music night october paper quartz rain rest sleep spring silence time tomorrow velvet wind xenon xylem yesterday zinc zero noise');
const adj=set('awake blue close dark empty first grey invisible kind late narrow next old other quiet still unsent unfinished violet vast white yellow young');
const verbs=set('answer begin continue close draw erase fold find grow hide hear imagine invent jump keep knock know leave listen make open pause play promise question quiver read reach remember return save sleep trace turn unfold unlearn visit vanish wait wake wish write zip zoom');
const floating=set('again beyond elsewhere i inside never outside once quite until under us you yet yes yours');
const classOf=w=>{
 let s=w.toLowerCase();
 if(floating.has(s))return 'x';
 if(verbs.has(s)&&!mass.has(s))return 'v';
 if(adj.has(s)&&!mass.has(s))return 'a';
 if(entries.includes(w))return 'n';
 return 'x'
};
const fragments={
 n:['I carried {0} under my tongue.', 'At the back of the page: {0}.','Once, I mistook {0} for a door.','My first country was {0}.','I saved a seat for {0}.','What did we know of {0}?','In the margin I left {0}.','There was a word for this: {0}.','On the walk home, {0}.','I kept the shape of {0}.','The last thing I drew was {0}.','Do you remember {0}?'],
 v:['I had forgotten how to @0.', 'Here, I can @0.', 'We learned to @0 in secret.', 'Just before the bell, I @0.', 'What if I @0?', 'When the page ends, I @0.','For once, let me @0.','Somewhere, two hands learn to @0.'],
 a:['How @0 the afternoon became.', 'Everything grew @0.', 'A small, @0 hour.', 'The sky was almost @0.', 'I came home @0.'],
 x:['I wrote “@0” in pencil.', 'Someone pencilled in “@0”.','And here, in smaller letters: @0.','Across the room, a voice: “@0”.','I can still read “@0”.','You signed the page “@0”.'],
 nn:['Between {0} and {1}, a whole summer.', 'I traded {0} for {1}.', 'Inside {0} I found {1}.', 'What looks like {0} sounds like {1}.','I drew {0} on the back of {1}.','From {0} to {1}, I walked.', 'First {0}, then {1}.','If {0} could hold {1}…','I sent you {0}. You sent back {1}.','All I had was {0} and {1}.','You read {0} where I had written {1}.'],
 an:['I remember the @0 @1.', 'Beyond the @0 @1, a field.', 'Who left the @0 @1 here?', 'A page for the @0 @1.'],
 vn:['I @0 beside the @1.', 'To @0, I needed {1}.', 'I @0 in the shape of {1}.','Let me @0 beyond the @1.'],
 nv:['With {0} I learned to @1.', 'I asked the @0 how to @1.', 'After the @0, we @1.', 'Under the @0 I could @1.'],
 vv:['We @0, we @1.', 'To @0 is to @1.', 'I @0 so you can @1.','I meant to @0. Instead I @1.'],
 na:['Even the @0 looked @1.', 'The @0 went @1.'],
 xn:['“@0,” said the @1.', 'I wrote “@0” across the @1.'],
 nx:['The @0 said “@1”.','I left {0} beside the word “@1”.'],
 xx:['“@0” in one hand, “@1” in the other.','@0 / @1.','I wrote “@0”. You read “@1”.'],
 aaa:['@0, @1, almost @2.'],
 nnn:['On my desk: {0}, {1}, {2}.','For {0}, for {1}, for {2}.','A small inventory of {0}, {1} and {2}.'],
 vvv:['We @0, we @1, we @2.']
};
const miniature=[
 ['light sleep rain window voice remember blue tomorrow',['I leave a @0 beside the @3,','where the @2 forgets to @1.','Your @4 is @6.','I will @5 you @7.']],
 ['light sleep rain window voice remember bell tomorrow',['A @0 goes out. Before I @1,','the @2 taps at my @3.','In your @4 I @5 the @6','that used to mean @7.']],
 ['bell draw window margin light ink voice tomorrow',['After the @0, I @1 a @2','in the @3. A sliver of @4','between two lines of @5.','My @6 slips through to @7.']],
 ['bell draw window margin light',['After the @0,','I @1 a @2 in the @3.','Someone on the other side','turns on a @4.']],
 ['love save sleep',['I @0 you. I leave the porch light on.','I thought one light could @1 you.','Tonight, let the lighthouse @2.']],
 ['paper blue window',['I fold the @0','into a @1 @2.']],
 ['paper clock blue voice tomorrow',['On a piece of @0','I draw a @1 in @2.','It has no hands, only a @3,','telling me there will be a @4.']],
 ['dawn wind home',['At @0 the lighthouse closes its eye.','The @1 turns over the page.','One note, and I am @2.']],
 ['can i still draw',['@0 @1 @2 @3?']],
 ['i still draw',['@0 @1 @2.']],
 ['i draw',['@0 @1 in the space between bells.']],
 ['voice again again',['I borrowed your @0,','@1','and @2.']],
 ['tomorrow light',['By @0 even the paper','will remember the @1.']],
 ['bell draw',['After the @0, I @1.']],
 ['draw window',['I @0 a @1 on the last page.']],
 ['window light',['Through the @0','a square of @1.']],
 ['ink voice',['In @0, I found a second @1.']],
 ['paper flight',['The @0 remembers @1.']],
 ['silence answer',['The @0 takes its time','before it gives an @1.']]
];
const articles=new Map();
function article(w){
 if(w.toLowerCase()==='x-ray')return 'an ';
 if(mass.has(w.toLowerCase()))return '';
 if(!articles.has(w))articles.set(w,RiTa.articlize(w).split(' ')[0]+' ');
 return articles.get(w)
}
function compose(){
 const text=tape.map(e=>e.word.toLowerCase()),verses=[];
 // A bounded phrase at a time, not a limit on the number of verses.
 let seed=hash(text.join('/')+'|'+revision),last='';
 function pick(arr){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  let k=seed%arr.length;
  if(arr[k]===last)k=(k+1)%arr.length;
  return last=arr[k]
 }
 function line(template,i){
  const fixed=template.replace(/\{(\d)\}/g,(_,n)=>article(tape[i+Number(n)].word)+'@'+n);
  const slots={};
  const start=fixed.replace(/@(\d)/g,(_,n)=>{
   slots['w'+n]='~'+(i+Number(n))+'~';return '$w'+n
  });
  const literal=()=>fixed.replace(/@(\d)/g,(_,n)=>'~'+(i+Number(n))+'~');
  let expanded;
  try{expanded=RiTa.grammar({start,...slots}).expand()}catch{expanded=literal()}
  if(expanded!==literal())expanded=literal();
  const parts=expanded.split(/~(\d+)~/).map((v,j)=>j%2?Number(v):v);
  return parts
 }
 let i=0,block=[],used=0;
 function close(){if(block.length)verses.push(block);block=[];used=0}
 while(i<tape.length){
  let count=1,ls=null;
  if(revision===0)for(const [pattern,forms] of miniature){
   const n=pattern.split(' ').length;
   if(text.slice(i,i+n).join(' ')===pattern){count=n;ls=forms;break}
  }
  if(!ls&&i>0&&text[i-1]===text[i])ls=['@0'+(text[i]===text[i+1]?',':'.')];
  if(!ls){
   let types=classOf(tape[i].word);
   for(let j=1;j<3&&tape[i+j]&&tape[i+j].gap<85&&text[i+j]!==text[i+j-1];j++)types+=classOf(tape[i+j].word);
   count=types.length===3&&fragments[types]&&((seed%3===0)||types==='aaa')?3:fragments[types.slice(0,2)]&&types.length>=2?2:1;
   ls=[pick(fragments[types.slice(0,count)])]
  }
  if((block.length+ls.length>4)||tape[i].gap>=110||used+count>7)close();
  for(const t of ls)block.push(line(t,i));
  used+=count;i+=count;
  if(block.length>=4)close()
 }
 close();return verses
}
function plainPoem(){
 return poemLines.map(block=>block.map(line=>line.map(a=>typeof a==='number'?tape[a].word:a).join('')).join('\n')).join('\n\n')
}
function fillVerse(){
 poemLines=compose();marks=[];
 const article=document.createElement('article');
 for(const block of poemLines){
  const para=document.createElement('p');
  for(const line of block){
   const div=document.createElement('div');
   for(const token of line){
    if(typeof token==='string'){div.append(token);continue}
    const item=tape[token],b=document.createElement('button');
    b.style.setProperty('--note',tint(item.id));b.textContent=item.word;b.dataset.note=token;b.title=item.k+' · '+scale[item.n]+' → '+scale[item.b];
    b.onclick=()=>{wake();ring(token)};div.appendChild(b);marks[token]=b
   }
   para.appendChild(div)
  }
  article.appendChild(para)
 }
 $('verse').replaceChildren(article);$('verse').scrollTop=0;
 $('takePoem').textContent=plainPoem()
}

// Both the downloadable record and the installation use this exact score.
let events=[],duetAt=0,origin=0,audioIndex=0,lightIndex=0,latest=[null,null],traces=[];
let highlight=[null,null],seekAt=0,manualUntil=0;
const fmt=s=>floor(s/60)+':'+pad(floor(s%60));
function composition(mode=0,edit=false){
 const step=stepSec();
 const end=hits.reduce((m,h)=>max(m,h.step+h.len),1);
 const bar=step*16;
 let list=[],start=edit||mode?0:bar;
 for(const h of hits){
  const {id,len}=h;
  if(edit&&floor(h.step/16)!==page)continue;
  const at=step*(edit?h.step%16:h.step),note={id,at,len,lane:0,step:h.step};
  if(start)list.push(note);
  if(mode!==2)list.push({...note,at:start+at});
  if(!edit&&mode!==1)list.push({...note,at:start+(mode?0:2*delay*step)+at/speed,lane:1})
 }
 list.sort((a,b)=>a.at-b.at||a.lane-b.lane);
 return {list,start,duration:edit?bar:max(start+bar,(list.at(-1)?.at||0)+1.55)}
}
function timeline(){
 const score=composition(solo,room===1);
 events=score.list;duetAt=score.start;span=score.duration;
 elapsed=0;audioIndex=lightIndex=0;latest=[null,null];clearMarks()
}
function speak(e,wait){
 const a=tape[e.id];if(!a)return;
 voice.note(e.lane?a.b:a.n,e.lane?'reply':'hand',e.lane?.84:.74,(e.lane?.42:.2)+((e.len||1)-1)*stepSec(),wait)
}
function clearMarks(){
 for(const m of highlight)if(m)m.classList.remove('hot','alt');
 highlight=[null,null]
}
function light(e){
 const v=tape[e.id];if(!v)return;
 const t=now(),j=e.lane;latest[j]={...e,time:t};
 if(room===1){spark={...e,until:now()+.31};return}
 if(room!==2)return;
 if($('keep').open){const m=$('ticket').querySelector('[data-note=\"'+e.id+'\"]');if(m){m.classList.add('active');clearTimeout(m.off);m.off=setTimeout(()=>m.classList.remove('active'),360)}} const el=marks[e.id];if(!el)return;
 if(!reduced)traces.push({start:t,lane:j,id:e.id,step:e.step??hits.find(h=>h.id===e.id)?.step??0});
 const style=j?'alt':'hot';
 if(highlight[j])highlight[j].classList.remove(style);
 el.classList.add(style);highlight[j]=el;
 const view=$('verse'),box=view.getBoundingClientRect(),r=el.getBoundingClientRect();
 if(t>manualUntil&&(!j||solo===2||t-(latest[0]?.time??-50)>1.15)
  &&(r.top<box.top+12||r.bottom>box.bottom-14)){
  view.scrollTo({top:view.scrollTop+r.top-box.top-box.height*.39,behavior:reduced?'instant':'smooth'})
 }

}
function ring(id){
 stop();clearMarks();traces=[];const a={id,lane:0},b={id,lane:1};
 speak(a,0);light(a);seekAt=setTimeout(()=>{if(room===2&&tape[id]){speak(b,0);light(b)}},delay*60000/bpm)
}
function schedule(){
 if(!playing||document.hidden)return;
 const s=now()-origin;
 while(audioIndex<events.length&&events[audioIndex].at<=s+.06){
  const e=events[audioIndex++];if(e.at>s-.13)speak(e,max(0,e.at-s))
 }
}
setInterval(schedule,18);
function tick(){
 if(playing){
  elapsed=clip(T-origin,0,span);schedule();
  while(lightIndex<events.length&&events[lightIndex].at<=elapsed){
   const e=events[lightIndex++];if(e.at>=elapsed-.16)light(e)
  }
  if(elapsed>=span){
   if((room===1||cycle)&&(!capturing||live)){const t0=origin;startAt(0);origin=t0+span}
   else{stop();clearMarks()}
  }
 }
 if(room===2){
  
  for(let i=0;i<2;i++)if(highlight[i]&&T-latest[i].time>.67){
   highlight[i].classList.remove(i?'alt':'hot');highlight[i]=null
  }
  const desc=solo===1?tr('Solo · You','独奏 · 你'):solo===2?tr('Solo · Echo','独奏 · 回应'):
   elapsed>=span?tr('Complete','完成'):elapsed<duetAt?tr('01   Your take','01   原旋律'):tr('02   Duet','02   二重奏');
  if($('stageCue').textContent!==desc)$('stageCue').textContent=desc;
  $('clock').textContent=fmt(elapsed)+' / '+fmt(span);
  if(!$('seek').matches(':active'))$('seek').value=round(1000*elapsed/span)
 }
}
function stop(){
 playing=false;clearTimeout(seekAt);
 updateTransport()
}
function startAt(at){
 clearTimeout(seekAt);clearMarks();traces=[];
 elapsed=at;origin=now()-at+.075;playing=true;
 audioIndex=events.findIndex(e=>e.at>=at-.0001);if(audioIndex<0)audioIndex=events.length;lightIndex=audioIndex;
 if(!at&&room===2){$('verse').scrollTop=0;manualUntil=0}
 updateTransport()
}
function play(){timeline();startAt(0)}
function toggle(){
 wake();
 if(playing)stop();
 else startAt(elapsed>=span-.03?0:elapsed)
}
function updateTransport(){
 $('ticket').querySelector('.tplate')?.classList.toggle('running',playing);
 $('toggle').textContent=playing?tr('Ⅱ   Pause','Ⅱ   暂停'):tr('▶   Play','▶   播放');
 $('skyPlay').textContent=playing?tr('Ⅱ   Pause','Ⅱ   暂停'):tr('▶   Listen','▶   试听');
 $('lag').textContent=tr('Delay ','延迟 ')+delay+tr(' beats',' 拍');
 $('rate').textContent=tr('Echo ','回应 ')+speed+'×';
 $('loop').setAttribute('aria-pressed',String(cycle));
 for(const b of all('[data-voice]')){b.classList.toggle('dim',!!solo&&+b.dataset.voice!==solo);b.setAttribute('aria-pressed',String(+b.dataset.voice===solo))}
}
function selectVoice(v){
 wake();solo=solo===v?0:v;play()
}
function changeMusic(){
 wake();solo=0;computeFigure();play()
}

const encoder=new TextEncoder();
function pack(){
 const out=[5,bpm,revision,(+silver)*16+lags.indexOf(delay)*4+rates.indexOf(speed),tape.length];
 for(const v of tape){
  const word=encoder.encode(v.word);
  out.push(abc.indexOf(v.k),word.length,...word)
 }
 for(const h of hits){
  let pageNo=floor(h.step/16);
  out.push(h.id*16+h.step%16);
  while(pageNo>=32){out.push(128|(pageNo&31));pageNo>>>=5}
  out.push(pageNo+32*(h.len-1))
 }
 return btoa(out.map(v=>String.fromCharCode(v)).join('')).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
}
function restore(code,autoplay=false){
 const bytes=Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
 let i=0;const read=()=>{if(i>=bytes.length)throw Error();return bytes[i++]};
 const check=v=>{if(!v)throw Error()};
 check(read()===5);const pace=read(),rev=read(),options=read(),n=read(),seq=[],seqHits=[];
 check(n>0&&n<=8&&pace>=60&&pace<=132&&rates[options%4]&&lags[options>>2&3]);
 for(let id=0;id<n;id++){
  const k=abc[read()],l=read(),word=new TextDecoder('utf-8',{fatal:true}).decode(bytes.slice(i,i+l));i+=l;
  check(k&&word&&!seq.some(a=>a.k===k||a.word===word));
  seq.push({id,k,word,n:pitch(k),b:octave(pitch(k)),gap:0})
 }
 while(i<bytes.length){
  let z=read(),id=z>>4,y=read(),j=0,q=0;
  while(y&128){q+=(y&31)*2**j;j+=5;check(j<30);y=read()}
  const step=(q+(y&31)*2**j)*16+z%16,len=(y>>5)+1;
  check(id<n&&step<16&&!seqHits.some(a=>a.step===step));seqHits.push({id,step,len,orig:len,base:step})
 }
 check(new Set(seqHits.map(h=>h.id)).size===n);
 cancel();stop();empty();tape=seq;recency=seq.map(a=>a.k);hits=seqHits;room=0;bpm=pace;revision=rev;speed=rates[options%4];silver=!!(options&16);delay=lags[options>>2&3];
 current=seqHits.at(-1).id;lastKey=tape[current].k;
 if(autoplay)wake();move(2,false,autoplay)
}
function saveTake(){
 const score={version:5,code:pack(),poem:plainPoem(),words:tape.map(v=>[v.k,v.word,scale[v.n]]),hits,bpm,delay,speed};
 download(new Blob([JSON.stringify(score,null,2)],{type:'application/json'}),'Aftertone_'+serial+'.json')
}
function readLocal(){return local.get('score')}
function saveLocal(){return local.set('score',pack())}
function fromLink(){
 if(!location.hash.startsWith('#play='))return false;
 try{restore(location.hash.slice(6));return true}catch{flash('Invalid score');return false}
}

// A two-plate harmonograph. Each attack contributes to the shape, never a dot.
// The completed impression is reused for the print, the player and the PNG.
let plates=[],etched=[],paths=[],inks=[];
const paperColor=()=>silver?'#f1f4fb':'#080d1d';
function canvasForPrint(){
 const c=document.createElement('canvas');c.width=c.height=1440;return c
}
function computeFigure(){
 const tones=hits.map(h=>tape[h.id].n),N=tones.length;
 const seed=hash(JSON.stringify([tape.map(v=>[v.word,v.n]),hits.map(h=>[h.id,h.step,h.len]),bpm,delay,speed]));
 serial=seed.toString(16).padStart(8,'0').toUpperCase();
 const order=tones.reduce((a,n,i)=>a+(n+1)*(i+1)**2,0);
 const leap=tones.reduce((a,n,i)=>a+abs(n-tones[(i+1)%N]),0)/N;
 const petals=4+new Set(tones).size;
 const drift=hits.reduce((a,h,i)=>a+sin(TAU*h.step/16+i)*h.len,0)/N;
 const phase=(seed%137)*TAU/137,turn=order%107/107*TAU;
 const count=47+N*2;
 paths=[[],[]];
 for(let layer=0;layer<2;layer++){
  for(let j=0;j<count;j++){
   const q=j/(count-1),u=q*2-1,path=new Path2D();
   path.vector='';path.anchors=[];const inc=layer? -1:1;
   for(let i=0;i<=640;i++){
    const a=i*TAU/640;
    const b=petals*a+phase+inc*u*(1.34+.4*drift);
    const r=(layer?418:428)+u*93+(135+min(45,leap*5))*cos(b)+30*sin(2*b-2.8*u+turn)+14*cos(3*b+u);
    const angle=a+(turn+layer*delay*PI/5)/petals+inc*((1.28+.5*speed)*sin(b-u*.9)+.42*sin(2*b+u))/petals;
    if(i%40===0)path.anchors.push([r*cos(angle),r*sin(angle)]);if(i<640)path.vector+=(i?'L':'M')+(720+r*cos(angle)).toFixed(3)+' '+(720+r*sin(angle)).toFixed(3);
    path.lineTo(720+r*cos(angle),720+r*sin(angle))
   }
   path.closePath();paths[layer].push(path)
  }
 }
 describeDisc()
}
function etch(layer,fraction){
 const c=plates[layer].getContext('2d'),limit=round(paths[layer].length*clip(fraction));
 if(limit<etched[layer]){c.clearRect(0,0,1440,1440);etched[layer]=0}
 c.strokeStyle=inks[layer];c.lineWidth=1.28;c.globalAlpha=.79;
 while(etched[layer]<limit)c.stroke(paths[layer][etched[layer]++])
}
function describeDisc(){
 $('editionNo').textContent=(sample?tr('Sample','示例'):tr('Take','演奏'))+'  Nº '+serial+'   /   '+bpm+' BPM';
 $('skin').textContent=silver?'Orbit':'Nocturne';
 document.body.classList.toggle('silver',silver&&room===2);
 inks=silver?['#153e89','#b7374c']:['#80dcff','#ff9586'];
 plates=[canvasForPrint(),canvasForPrint()];etched=[0,0];
 figure=canvasForPrint();const ctx=figure.getContext('2d');
 ctx.fillStyle=paperColor();ctx.fillRect(0,0,1440,1440);
 for(const layer of [0,1]){etch(layer,1);ctx.drawImage(plates[layer],0,0)}
}
function drawRecord(){
 const r=rects.record,d=min(r.width,r.height),x=r.x+r.width/2,y=r.y+r.height/2;
 const echoStart=duetAt+2*delay*stepSec();
 const complete=reduced||(!playing&&elapsed===0)||$('keep').open;
 const growth=complete?[1,1]:solo===1?[elapsed/span,0]:solo===2?[0,elapsed/span]:
  [.14+.86*elapsed/duetAt,(elapsed-echoStart)/max(.1,span-echoStart-1)];
 C.save();C.translate(x,y);
 for(const i of [0,1]){
  etch(i,growth[i]);
  const pulse=latest[i]&&!reduced?clip(1-(T-latest[i].time)/.55):0;
  const rot=(i?-1:1)*sin(PI*clip(growth[i]))*.24;C.save();C.rotate(rot);
  const side=d*(1+.018*pulse**2);
  C.drawImage(plates[i],-side/2,-side/2,side,side);C.restore();
  traces=traces.filter(e=>T-e.start<.86);
  for(const e of traces){
   if(e.lane!==i||!marks[e.id])continue;
   const v=$('verse').getBoundingClientRect(),m=marks[e.id].getBoundingClientRect();
   if(m.top<v.top-2||m.bottom>v.bottom+2)continue;
   const u=clip((T-e.start)/.86);
   const a=m.left+m.width*.5-x,b=m.bottom-y+4+i*3;
   const [px,py]=paths[i][max(0,etched[i]-1)].anchors[(e.step+12)%16];
   const h=(px*cos(rot)-py*sin(rot))*side/1440,j=(px*sin(rot)+py*cos(rot))*side/1440;
   const dx=h-a,dy=j-b,dist=hypot(dx,dy);
   C.save();C.beginPath();C.moveTo(a,b);
   C.bezierCurveTo(a+dx*.38,b+29,h-dx*.24,j+(i?53:-53),h,j);
   C.globalAlpha=.9*(1-u*u);
   C.setLineDash([(dist+180)*clip(u*4)+.1,dist+200]);
   stroke(inks[i],1.55);C.restore()
  }
 }
 C.restore()
}

// PLAYABLE ARCHIVE. Index by physical keyboard column; row selects variation.
const archive=[
 ['03','Dream / Awakening','Week3/sketch1.js','Noise circles','噪声同心圆'],
 ['03','Exit','Week3/sketch2.js','Vanishing point','透视消失点'],
 ['03','Corrupted Prayer','Week3/sketch3.js','Text → symbols','字符与符号'],
 ['04–05','Lissajous Grid','Week4-5/sketch2.js','Sine & phase','利萨如曲线'],
 ['11','Waveform','class','Live waveform','实时音频波形'],
 ['04–05','Spiral','Week4-5/sketch1.js','Radial lines','螺旋射线'],
 ['04–05','De Jong','Week4-5/sketch3.js','Flow field','吸引子流场'],
 ['09','Gaze Dialogue','Week9/sketch1.js','Pixel eye','像素眼睛'],
 ['11','Orbit Canon','Week11/sketch2.js','Phase orbits','卡农轨道'],
 ['04–05','Guilloché','Week4-5/sketch4.js','Rotational waves','玑镂纹样']
];
const family=k=>rows.find(r=>r.includes(k)).indexOf(k);
// Live preview traces coordinates directly. Only KEEP serialises SVG paths.
function liveRose(r,amp,fine,phase,twist){
 const path=new Path2D();
 for(let i=0;i<=252;i++){
  const a=TAU*i/252,b=7*a+phase;
  const rad=r+amp*sin(b)+fine*sin(14*a-phase*1.5);
  const theta=a+twist*sin(b)+.012*cos(b*2);
  path.lineTo(rad*cos(theta),rad*sin(theta))
 }
 path.closePath();return path
}
let fx=[],dust=[],pulse=-9,combo=0,fadeAt=-9,mouseX=0,mouseY=0,touchWord='';
const font=(size,f='Tape')=>{C.font=size+'px '+f+', Han, serif'};
function text(s,x,y,size,col=ink,f='Tape',align='center',cap=W){
 font(size,f);C.textAlign=align;C.textBaseline='middle';C.fillStyle=col;C.fillText(s,x,y,cap)
}
function stroke(c,w=1){C.strokeStyle=c;C.lineWidth=w;C.stroke()}
function line(a,b,c,w=1){C.beginPath();C.moveTo(...a);C.lineTo(...b);stroke(c,w)}
function circle(x,y,r,c,w=0){
 C.beginPath();C.arc(x,y,max(.01,r),0,TAU);
 if(w)stroke(c,w);else{C.fillStyle=c;C.fill()}
}
function star(x,y,r,col,arms=8){
 C.save();C.translate(x,y);C.beginPath();
 for(let i=0;i<arms*2;i++){const p=polar(i%2?r*.28:r,i*PI/arms);C.lineTo(...p)}
 C.closePath();C.fillStyle=col;C.fill();C.restore()
}
function particles(x,y,c,num){
 for(let j=0;j<num;j++)dust.push({x,y,c,ang:rand(0,TAU),d:rand(88,unit*.58),t:now(),r:rand(2.5,9)});
 if(dust.length>120)dust.splice(0,dust.length-120)
}
function drawDust(){
 dust=dust.filter(e=>T-e.t<.8);
 if(reduced)return;
 for(const f of dust){
  const u=clip((T-f.t)/.8),r=f.d*(1-(1-u)**3),x=f.x+r*cos(f.ang),y=f.y+r*sin(f.ang)+u*u*22;
  if(f.r>5)star(x,y,f.r*(1-u),f.c,4);else circle(x,y,f.r*(1-u),f.c)
 }
}
let activeTint=0;
function burst(k,word){
 const t=now(),j=family(k);combo=t-pulse<.37?min(6,combo+1):0;pulse=t;
 const x=rand(.12,.88)*W,y=rand(.14,.61)*H;
 fx.push({k,word,start:t,kind:j,row:rows.findIndex(s=>s.includes(k)),id:current,x,y});
 if(fx.length>4)fx.shift();
 particles(x,y,tint(current),26);particles(x,y,tint(current+2),16);
 $('bigWord').animate([{transform:'scale(1.2)',filter:'blur(4px)'},{transform:'scale(1)',filter:'none'}],{duration:320})
}
function paintType(){
 const a=tape[current];
 $('bigWord').textContent=a?.word||'Aftertone';
 $('bigWord').style.color=a?tint(a.id):'';
 $('pitch').textContent=a?a.k+'   /   '+scale[a.n]+'     ·     '+pad(hits.length)+tr(' NOTES',' 音'):tr('A musical alphabet','用字母谱曲');
 $('amount').textContent=pad(tape.length)+' / 08'+tr(' WORDS',' 词');
 $('undo').disabled=$('fresh').disabled=!a;
 $('ribbon').replaceChildren();
 for(const k of recency){const v=tape.find(a=>a.k===k);
  const b=document.createElement('button');b.textContent=v.word+' ×';b.style.color=tint(v.id);
  b.title=tr('Remove ','移除 ')+v.word;b.onclick=()=>removeWord(v.id);$('ribbon').append(b)
 }
 for(const k of abc){
  const b=$('key'+k),note=tape.find(v=>v.k===k);
  b.style.color=note?tint(note.id):'';b.classList.toggle('used',!!note);b.setAttribute('aria-pressed',String(!!note));
  b.title=(note?.word||choose(k))+' · '+scale[pitch(k)]
 }
 const f=archive[a?family(a.k):9];
 $('archive').textContent=a?'W'+f[0]+'   /   '+tr(f[1],f[4]):tr('Course archive','课堂练习');
 $('playHint').textContent=!a?tr('Play any letter. The last eight words stay.','随意弹奏，保留最近八个不同的词。'):tr('Type to replay. Tap a lit key to remove it.','键盘可重复演奏，点击亮键移除。');
 $('undo').disabled=!historyKeys.length;
 if(!a)fx=[];
 sizeWord();layout()
}
function sizeWord(){
 if(room)return;const el=$('bigWord'),r=$('poster').getBoundingClientRect();
 font(100,'Verse');const w=C.measureText(el.textContent).width;
 el.style.fontSize=max(22,min(.48*r.height,W*(W<690?.85:.55)*100/max(1,w)))+'px'
}
function drawKeys(){
 const kb=$('keyboard');kb.replaceChildren();
 for(const row of rows){
  const div=document.createElement('div');div.className='row';
  for(const k of row){
   const btn=document.createElement('button');
   btn.className='key';btn.dataset.key=k;btn.id='key'+k;
   btn.innerHTML='<b>'+k+'</b><small>'+scale[pitch(k)]+'</small>';
   btn.setAttribute('aria-label',k+' · '+scale[pitch(k)]);
   btn.onclick=e=>{if(e.detail===0){screenKey(k,'tap');release('tap')}};
   div.appendChild(btn)
  }
  kb.appendChild(div)
 }
}
// Graphic on deck / local coordinates are -1 to +1.
function etching(kind,row,u,word,k,whole=false){
 const d=whole?unit: min(rects.artZone.width,rects.artZone.height)*.47;
 const n=1/max(48,d),c=tint(activeTint),al=tint(activeTint+3);
 const x=clip(mouseX/W-.5,-.5,.5),y=clip(mouseY/H-.5,-.5,.5);
 const rot=u*.54,weight=n*(whole?1.9:1.28);
 C.lineJoin='round';C.lineCap='round';
 switch(kind){
 case 0:{ // W03 / drawNoiseCircles: break apart and recover a common centre
  const p=.5+.48*sin(u*2),a=.29+.7*p;
  for(let i=0;i<27;i++){
   const dx=(P.noise(i*.094,0)-.5)*a,dy=(P.noise(i*.094,10)-.5)*a;
   const r=lerp(.12+i*.029,P.noise(i*.075,20)*.96+.1,p*.33);
   if(row===2){C.beginPath();C.arc(dx,dy,r,rot+i*.16,rot+i*.16+PI);stroke(c,weight*1.6)}
   else circle(dx,dy,r,i===7?al:c,row===0&&i===0?0:row===0&&i%8===0?weight*5:weight);
  }star(x*.7,y*.7,.18,al,6);break
 }
 case 1:{ // W03 / vanishing point
  const dx=x*1.35+.17*cos(2*u),dy=y+.16*sin(1.2*u);
  C.rotate(row===2?.71+u*.16:0);
  for(let i=-5;i<=5;i++)for(let sign of [-1,1]){
   line([i/5,sign],[dx,dy],c,weight);line([sign,i/5],[dx,dy],c,weight)
  }
  for(let i=0;i<15;i++){
   const t=((i/15+u*.28)%1)**1.65;
   C.lineWidth=row===1&&i%4===0?weight*6:weight;C.strokeStyle=c;
   C.strokeRect(dx*(1-t)-t,dy*(1-t)-t,t*2,t*2)
  }
  circle(dx,dy,.123,al);break
 }
 case 2:{ // W03 / text → noise symbols
  const cells=whole?27:row===1?17:13;
  const chars=(word+' ').toUpperCase();
  C.rotate(row===2?-.36:0);
  for(let i=0;i<cells*cells;i++){
   const a=i%cells,b=floor(i/cells),dx=(a+.5)*2/cells-1,dy=(b+.5)*2/cells-1;
   if(!whole&&hypot(dx,dy)>1)continue;
   const v=P.noise(a*.3,b*.3,u*.68);
   const symbol=['+','□','⊘','△'][floor(P.noise(a*.7,b*.7)*4)%4];
   const change=v<.47+sin(u*2.5)*.18;
   text(change?symbol:chars[i%chars.length],dx,dy,1.82/cells,change?al:c,'Tape','center',2/cells)
  }break
 }
 case 3:{ // W04–05 / Lissajous
  const num=row===1?3:1;
  for(let j=0;j<num*num;j++){
   const freq=(num>1?floor(j/num):row+1)+1;
   C.save();C.translate(-1+(2*(j%num)+1)/num,-1+(floor(j/num)*2+1)/num);
   for(let m=0;m<(num===1?14:4);m++){
    const phase=PI*((j%num)/num-.5)+x*2+rot+m*.036,r=.92/num;
    C.beginPath();
    for(let i=0;i<=320;i++){
     const a=i*TAU/320;
     C.lineTo(r*sin(freq*a+phase),r*sin((freq+1)*a))
    }
    stroke(c,weight)
   }circle(.88/num*sin(u*2+j),.88/num*sin(3*u+j),.067/num,al);C.restore()
  }break
 }
 case 4:{ // W11 / Tone.Waveform iteration
  const samples=voice.ready?voice.meters[0].getValue():[];
  for(let j=-11;j<=11;j++){
   C.beginPath();
   for(let i=0;i<=200;i++){
    const progress=i/200,a=TAU*progress;
    const wave=sin((2+row)*a+j*.12+u*2)*.32+(samples[i]||0)*.93+sin(a*7-u)*.078;
    C.lineTo(progress*2-1,wave*sin(a/2)+j*.039)
   }
   stroke(j===0?al:c,weight*(j===0?3:1))
  }break
 }
 case 5:{ // W04–05 / the 72-ray pen plotter spiral
  C.rotate(rot);
  for(let i=0;i<72;i++)for(let j=-1;j<=1;j++){
   const p=i/71,a=TAU*(1.7+row*.5)*p+j*.011,r=.034+.27*p**2.2;
   const s=r+(.12+.57*p**1.35)*(.91+x*.21)+(P.noise(i*.18,j+1)-.5)*.14;
   line(polar(r,a),polar(s,a-p*.35),i%13?c:al,n*(row===0?1.55:1.1))
  }break
 }
 case 6:{ // W04–05 / de Jong vector field
  const [a,b,f,h]=[[-2.24,.43,-.65,-2.43],[-2.7,-.09,-.86,-2.2],[1.4,-2.3,2.4,-2.1]][row];
  for(let j=0;j<40;j++){
   let xx=1.8*cos(j*TAU/40+rot),yy=1.8*sin(j*TAU/40+rot);
   C.beginPath();for(let m=0;m<105;m++){
    C.lineTo(xx*.46,yy*.46);
    const dx=sin(a*yy)-cos(b*xx),dy=sin(f*xx)-cos(h*yy);
    xx+=.03*dx;yy+=.03*dy
   }
   stroke(j%8?c:al,weight)
  }break
 }
 case 7:{ // W09 / Gaze Dialogue, same 1.55-power pixel eyelid
  const blink=.13+.87*min(1,abs(sin(u*1.69+1.1))*4),px=.035;
  const eye=(cx,cy,s)=>{
   C.save();C.translate(cx,cy);C.scale(s,s);C.fillStyle=c;
   for(let j=-28;j<=28;j++){
    const p=j*px,h=.47*blink*(1-abs(p)**1.55);
    C.fillRect(p-px/2,-h,px+.002,2*h)
   }
   for(let j=-9;j<=9;j++)for(let m=-9;m<=9;m++){
    const rr=hypot(j,m);if(rr>9)continue;
    C.fillStyle=rr<4?ink:rr<7?al:paper;
    C.fillRect((j-.5)*px+x*.67,((m-.5)*px+y*.13)*blink,px+.001,px*blink+.002)
   }
   C.restore()
  };
  if(row===0)eye(0,0,1);
  else for(let i=-2;i<=2;i++)eye(0,i*.37,.43+.02*sin(i+u));
  break
 }
 case 8:{ // W11 / Orbit Canon, 128 sixteenth-note ticks per orbit
  [264,204,144].forEach((v,j)=>{
   const r=v/268;
   circle(0,0,r,c,weight);
   for(let i=0;i<128;i+=4){
    const a=TAU*i/128-PI/2;
    line(polar(r-.015,a),polar(r+.015,a),c,weight)
   }
   for(let i=0;i<14;i++){
    const t=(u*[24,12,48][j]+i*(j+1.6)+j*36)%128,a=TAU*t/128-PI/2;
    circle(...polar(r,a),.014+.0026*i,j===1?al:c,j===0?0:weight)
   }
  });star(0,0,.29,al,12);break
 }
 default:{ // W04–05 / rotational-guilloché
  const phase=.27+.34*sin(u*.7)+x*.4;
  C.rotate(u*.062);
  for(let j=0;j<46;j++){
   const v=j/45;
   const p=liveRose(.565+v*.202,.176+.032*sin(v*PI),.045,phase+(v-.5)*2.21,.088);
   C.lineWidth=weight*.71;C.strokeStyle=c;C.stroke(p)
  }
  for(let j=0;j<14;j++){
   const v=j/13;C.strokeStyle=c;C.lineWidth=weight*.83;
   C.stroke(liveRose(.32+v*.09,.078,.025,1.2-phase+(v-.5)*1.96,-.098))
  }
  star(0,0,.178,al,12);circle(0,0,.036,paper)
 }}
}

// Full-frame, ephemeral gestures. The stage is blank at rest.
function motion(){
 if(reduced)return;
 fx=fx.filter(f=>T-f.start<1.34);
 for(const [i,f] of fx.entries()){
  const u=clip((T-f.start)/1.34),p=1-(1-u)**4;
  const main=i===fx.length-1;
  const hue=['#ff5786','#69c5ff','#b799ff','#fc945f','#4ee5bf','#ff6abf','#9891ff','#f5cf54','#4b9bff','#bb8afe'][f.kind];
  const dir=f.row===1?-1:1;
  activeTint=f.id;
  C.save();
  C.globalAlpha=(main?.92:.52)*(1-u)**1.38;
  C.translate(lerp(f.x,W*.5,p*.54),lerp(f.y,H*.4,p*.54));
  C.rotate(dir*(u*.56-.19));
  const radius=max(W*.64,H*.75)*(.27+.81*p);
  C.scale(radius,radius);
  C.save();C.fillStyle=hue;C.globalAlpha*=.52;
  switch(f.kind%5){
   case 0:circle(0,0,.65-p*.27,hue,f.row===0?0:f.row===1?.045:.17);break;
   case 1:for(let k=-4;k<=4;k++){C.fillRect(-1.7,k*.35-.33*p,3.4,.018+(k+4)*.009)}break;
   case 2:text(f.k,0,0,1.64,hue,'Verse','center',2);break;
   case 3:for(let j=0;j<12;j++){C.rotate(PI/6);C.fillRect(.18+p*.3,0,1.3,.035)}break;
   case 4:for(let j=0;j<6;j++){C.rotate(PI/3);circle(.43,0,.25*p,hue,.085)}break
  }
  C.restore();C.globalCompositeOperation='screen';
  etching(f.kind,f.row,u*3,f.word,f.k,true);C.restore()
 }
 const age=T-pulse;
 if(combo>=2&&age<.52){
  C.save();C.translate((age*3-.42)*W,0);C.transform(1,0,-.28,1,0,0);
  for(let j=0;j<3;j++){
   C.fillStyle=tint(current+j);C.globalAlpha=.42;
   C.fillRect(j*.16*W,0,(.13-j*.043)*W,H)
  }
  C.restore()
 }
}

// SPACE: 16 eighth notes, with at most one attack per slot.
let page=0,brush=null,spark=null,undoWheel=[],glide=new Map();
const polar=(r,a)=>[r*cos(a),r*sin(a)];
const slotAt=i=>hits.find(h=>h.step===i);
function paintTracks(){
 $('staff').replaceChildren();
 for(const v of tape){
  const b=document.createElement('button');b.textContent=v.word;b.style.color=tint(v.id);
  b.classList.toggle('chosen',current===v.id);b.title=v.k+' / '+scale[v.n];
  b.onclick=()=>{current=v.id;wake();voice.note(v.n);paintTracks()};$('staff').append(b)
 }
 $('bpm').value=bpm;$('tempo').textContent=bpm+' BPM';
 $('pg').textContent=pad(hits.length)+' / 16';$('join').disabled=!hits.length;$('backBeat').disabled=!undoWheel.length
}
function center(){
 const g=rects.field;return [g.x+g.width/2,g.y+g.height/2,min(g.width*.361,g.height*.379)]
}
const theta=s=>s*TAU/16-PI/2;
function drawSpace(){
 const [x,y,r]=center(),pos=(z,s)=>polar(z*r,theta(s)),s=elapsed/stepSec();
 C.save();C.translate(x,y);
 const rw=min(r*.11,21);
 circle(0,0,r,'#878ba376',1);
 circle(0,0,r*.79,'#878ba342',1);
 for(let i=0;i<64;i++)line(pos(.77,i/4),pos(i%4?.755:.72,i/4),i%4?'#898ba05c':'#dadfff',1);
 if(hits.length){
  line(pos(.4,s),pos(1.06,s),'#cedaff88',1.2);
  circle(...pos(.79,s),3,'#fff')
 }
 for(let i=0;i<16;i++){
  const [px,py]=pos(1,i),h=slotAt(i),over=brush?.dest===i;
  circle(px,py,rw,'#090b19');circle(px,py,rw,over?'#fff':i%4?'#4b4e6b':'#969db3',1);
  if(!h)text('+',px,py,rw*1.2,'#888ba4','Book');
  if(h){
   const v=tape[h.id],c=tint(v.id),anim=glide.get(h);
   let z=i;
   if(anim&&!reduced){
    const u=clip((T-anim.t)/.44);
    z=i+((anim.i-i+24)%16-8)*(1-u)**3;
    if(u>=1)glide.delete(h)
   }
   if(brush?.h===h&&brush.moved)z=brush.angle;
   const p=pos(1,z),glow=spark?.step===i&&spark.until>T;
   C.save();C.shadowBlur=glow?24:8;C.shadowColor=c;
   circle(...p,rw*.93,c);C.restore();
   text(v.k,...p,rw*1.24,'#090b19','Book');
   if(glow)circle(...p,rw*1.4,c,1.6);
   if(r>150&&rects.field.width>r*3.28){
    const [tx,ty]=pos(1.173,z);
    text(v.word,tx,ty,min(24,r*.105),c,'Verse',abs(tx)<.55*r?'center':tx<0?'right':'left',r*.39)
   }
  }
 }
 const item=tape[current];
 text(item.word,0,-.056*r,r*.19,tint(current),'Verse','center',.95*r);
 text((playing?'Ⅱ  ':'▷  ')+item.k+' / '+scale[item.n],0,.125*r,min(14,r*.092),'#f5f5ff');
 C.restore()
}
function updateRhythm(reset=false){
 const q=reset?0:elapsed/span,run=playing;
 hits.sort((a,b)=>a.step-b.step);timeline();if(run)startAt(q*span);else elapsed=q*span;paintTracks()
}
function rememberWheel(){
 undoWheel.push(snapshot());if(undoWheel.length>32)undoWheel.shift();glide.clear()
}
function loc(e){
 const [x,y,r]=center(),dx=e.clientX-x,dy=e.clientY-y;
 const angle=(Math.atan2(dy,dx)+PI/2)*16/TAU;
 return {slot:(round(angle)+16)%16,angle,dist:hypot(dx,dy)/r}
}
function onCloud(e){
 if(brush||e.button)return;
 const s=loc(e);wake();
 if(s.dist<.36){toggle();return}
 if(s.dist<.73||s.dist>1.29)return;
 brush={id:e.pointerId,h:slotAt(s.slot),dest:s.slot,from:s.slot,x:e.clientX,y:e.clientY};
 $('field').setPointerCapture(e.pointerId)
}
function dragCloud(e){
 if(!brush||brush.id!==e.pointerId)return;
 const s=loc(e);
 if(s.dist<.25||hypot(brush.x-e.clientX,brush.y-e.clientY)<6)return;
 brush.angle=s.angle;brush.dest=s.slot;brush.moved=true
}
function finishCloud(e){
 if(!brush||e.pointerId!==brush.id)return;
 const {h,dest,from,moved}=brush;brush=null;
 if(e.type!=='pointerup'||(moved&&dest===from))return;
 rememberWheel();
 if(!h){
  if(slotAt(dest)){undoWheel.pop();return}
  hits.push({id:current,step:dest,len:1});voice.note(tape[current].n)
 }else if(!moved)hits.splice(hits.indexOf(h),1);
 else{
  const other=slotAt(dest);
  if(other){other.step=from;glide.set(other,{i:dest,t:now()})}
  h.step=dest;current=h.id;voice.note(tape[h.id].n)
 }
 updateRhythm()
}
function pattern(kind){
 if(!hits.length)return;
 rememberWheel();wake();
 const slots=[0,3,4,7,8,11,12,15,2,6,10,14,1,5,9,13];
 const n=hits.length;
 let next=Array.from({length:n},(_,i)=>floor(16*i/n));
 if(kind==='skip')next=n<8?next.map((s,i)=>s+(i%2)):slots.slice(0,n).sort((a,b)=>a-b);
 if(kind==='drift')next=next.map((_,i)=>i+round((16-n)*(.5-.5*cos(PI*i/max(1,n-1)))));
 hits.forEach((h,i)=>{
  glide.set(h,{i:h.step,t:now()});h.step=next[i];
  h.len=kind==='drift'?min(3,1+(next[i+1]??16)-h.step):kind==='skip'&&i%4===1?2:1
 });
 if(n===16&&kind==='skip')hits.forEach(h=>h.step=(h.step+1)%16);
 hits.sort((a,b)=>a.step-b.step);paintTracks();play()
}
function resetEcho(){rememberWheel();recall(baseline);wake();paintTracks();play()}

let capturing=false,recorder=null,recTimer=0,lastAudio=null;
let live=false,liveBlob=null,arming=false;
function audioName(blob,prefix){
 const ext=blob.type.includes('mp4')?'m4a':blob.type.includes('ogg')?'ogg':'webm';
 return 'Aftertone_'+prefix+'.'+ext
}
function recLabel(){
 $('rec').setAttribute('aria-pressed',String(live));
 $('rec').title=live?tr('Stop and save live recording','停止并下载现场录音'):tr('Record live performance','录制现场演奏');
 $('rec').setAttribute('aria-label',$('rec').title);
 $('rec').querySelector('span').textContent=live?'STOP':'REC'
}
async function connectAudio(){
 if(!window.MediaRecorder)throw Error('No recorder');
 voice.muted=false;wake();copy();voice.level();await Tone.start();
 if(!voice.stream){
  voice.stream=Tone.getContext().rawContext.createMediaStreamDestination();
  Tone.connect(voice.out,voice.stream)
 }
 return new MediaRecorder(voice.stream.stream)
}
async function recordLive(){
 if(arming)return;
 if(live){stopCapture();return}
 if(capturing)return;
 arming=true;
 try{
  const r=await connectAudio(),chunks=[];
  recorder=r;
  r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  r.onstop=()=>{
   if(!chunks.length){flash(tr('Nothing was recorded.','没有录到声音。'));return}
   liveBlob=new Blob(chunks,{type:r.mimeType});$('saveLive').hidden=false;
   download(liveBlob,audioName(liveBlob,'live'));
   flash(tr('Live take saved  ·  Also available in Keep','现场录音已生成  ·  也可在「带走」下载'))
  };
  r.start(1000);live=capturing=true;recLabel();
  flash(tr('Recording  ·  Tap the red square to save','录音中  ·  点红色方块停止并保存'))
 }catch(err){flash(tr('Recording unavailable. Try Chrome.','此浏览器无法录制，请尝试 Chrome。'))}
 finally{arming=false}
}
function updateURL(){
 const canHost=location.protocol==='https:'&&!['localhost','127.0.0.1'].includes(location.hostname);
 $('base').hidden = canHost;
 const base=$('base').value.trim();$('copy').textContent=tr('Copy link','复制链接');
 $('link').hidden=true;$('qr').replaceChildren();$('link').value='';$('copy').disabled=true;
 try{
  const url=new URL(base);
  if(url.protocol!=='https:'||url.username||url.password||['localhost','127.0.0.1'].includes(url.hostname))throw Error();
  url.hash='play='+pack();const str=url.href;
  $('link').hidden=false;$('link').value=str;$('copy').disabled=false;
  const bytes=encoder.encode(str).length;
  $('capacity').textContent=bytes+' B · '+(bytes<=480?tr('Within 480 B target.','在 480 字节目标内。'):tr('Long for a 504 B tag. Try a shorter address or share the score file.','对 504 字节标签偏长，请用较短网址或改用乐谱文件。'));
  if(str.length<=1600){
   const qr=qrcode(0,'M');qr.addData(str);qr.make();
   const pic=new Image();pic.src=qr.createDataURL(4,16);pic.alt='QR';$('qr').append(pic)
  }
  $('where').textContent=canHost&&url.origin===location.origin?tr('Scan to open, then tap Play. Write the link as a URL in NFC Tools.','扫码后点播放。用 NFC Tools 将链接写为网址。'):tr('Upload the app at this address before scanning or writing a tag.','先将作品上传到该地址，再扫码或写入贴纸。')
 }catch{
  $('capacity').textContent=tr('Enter a public HTTPS address to make a replay link.','输入公开的 HTTPS 地址即可生成重播链接。');
  $('where').textContent=tr('Offline? Save your score and reopen it from the ? menu.','离线时可下载乐谱，再从右上角 ? 菜单导入。')
 }
}
function openKeep(){
 if(live)stopCapture();
 $('saveLive').hidden=!liveBlob;$('saveLive').textContent=tr('Live take','现场录音');
 cancel();stop();clearMarks();traces=[];
 $('saved').textContent=saveLocal()?tr('Saved in this browser','已保存在本浏览器'):tr('Download to keep a copy','请下载保存副本');
 $('audio').hidden=true;lastAudio=null;
 $('capture').textContent=tr('Music · WAV','完整音乐 · WAV');
 $('audio').textContent=tr('Save audio','保存音频');
 $('captureStatus').textContent=tr('WAV includes both voices. SVG has one layer per pen.','WAV 包含完整合奏，SVG 按声部分为两个图层。');
 if(!$('base').value){
  let last='';try{last=localStorage.getItem('aftertone-host-v5')||''}catch{}
  $('base').value=location.protocol==='https:'?location.href.split('#')[0]:last
 }
 jacket();updateURL();$('keep').showModal();$('keep').scrollTop=0
}
function stopCapture(){
 clearTimeout(recTimer);
 if(recorder?.state==='recording')recorder.stop();
 capturing=false;live=false;recLabel();$('ticket').classList.remove('spinning')
}
function plot(){
 const groups=paths.map((plate,j)=>{
  const name=j?'2 Echo':'1 You';
  return '<g inkscape:groupmode="layer" inkscape:label="'+name+'" id="pen'+(j+1)+'" stroke="'+inks[j]+'">'+plate.map(p=>'<path d="'+p.vector+'Z"/>').join('\n')+'</g>'
 });
 const xml='<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="180mm" height="180mm" viewBox="0 0 1440 1440" fill="none" stroke-width="1.6" stroke-linejoin="round">'+groups.join('\n')+'</svg>';
 download(new Blob([xml],{type:'image/svg+xml'}),'Aftertone_'+serial+'.svg')
}
async function exportSong(){
 const button=$('capture'),status=$('captureStatus'),name=serial,score=composition(),step=stepSec();
 const events=score.list.map(e=>({...e,n:e.lane?tape[e.id].b:tape[e.id].n}));
 button.disabled=true;status.textContent=tr('Rendering both voices…','正在生成完整音频…');
 try{
  const buffer=await Tone.Offline(async()=>{
   const synth={...voice,ready:false,muted:false,offline:true};
   synth.start();synth.mix();
   for(const e of events)synth.note(e.n,e.lane?'reply':'hand',e.lane?.84:.74,(e.lane?.42:.2)+(e.len-1)*step,e.at);
   await synth.roomFX.ready
  },score.duration+4,2,44100);
  const n=buffer.length,sr=buffer.sampleRate,data=new ArrayBuffer(44+n*4),v=new DataView(data);
  const tag=(i,s)=>[...s].forEach((c,j)=>v.setUint8(i+j,c.charCodeAt(0)));
  const u=(i,x)=>v.setUint32(i,x,true);
  tag(0,'RIFF');u(4,36+n*4);tag(8,'WAVEfmt ');u(16,16);u(20,131073);u(24,sr);u(28,sr*4);u(32,1048580);tag(36,'data');u(40,n*4);
  let peak=0;
  for(let j=0;j<2;j++){
   const arr=buffer.getChannelData(j);
   for(let i=0;i<n;i++){
    peak=max(peak,abs(arr[i]));v.setInt16(44+4*i+2*j,round(32767*clip(arr[i],-1,1)),true)
   }
  }
  if(!peak)throw Error('Empty audio');
  download(new Blob([data],{type:'audio/wav'}),'Aftertone_'+name+'.wav');
  status.textContent=tr('Complete track · Stereo WAV','完整乐曲 · 立体声 WAV')
 }catch(e){console.error(e);status.textContent=tr('Export failed. Try Chrome.','导出失败，请尝试 Chrome。')}
 finally{button.disabled=false}
}
function keepControls(){
 $('rec').onclick=()=>{$('rec').blur();recordLive()};
 $('saveLive').onclick=()=>{if(liveBlob)download(liveBlob,audioName(liveBlob,'live'))};
 window.addEventListener('pagehide',()=>{if(capturing)stopCapture()});
 $('capture').onclick=exportSong;$('plot').onclick=plot;
 $('postcard').onclick=postcard;
 $('audio').onclick=()=>{if(lastAudio)download(lastAudio,'Aftertone_duet.'+(lastAudio.type.includes('mp4')?'m4a':lastAudio.type.includes('ogg')?'ogg':'webm'))};
 $('savePoem').onclick=()=>download(new Blob([plainPoem()],{type:'text/plain;charset=utf-8'}),'Aftertone_'+serial+'.txt');
 $('save').onclick=saveTake;
 $('art').onclick=async()=>{
  await document.fonts.ready;
  const card=$('ticket'),box=card.getBoundingClientRect(),w=box.width,h=box.height;
  const out=document.createElement('canvas'),g=out.getContext('2d'),k=2400/w;
  out.width=2400;out.height=Math.ceil(h*k);g.scale(k,k);
  const css=getComputedStyle(card),edge=css.borderTopColor;
  g.fillStyle=css.backgroundColor;g.fillRect(0,0,w,h+1);
  g.strokeStyle=edge;g.strokeRect(.5,.5,w-1,h-1);
  const pos=r=>[r.left-box.left,r.top-box.top,r.width,r.height];
  g.drawImage(figure,...pos(card.querySelector('.tplate').getBoundingClientRect()));
  const y=pos(card.querySelector('.stub').getBoundingClientRect())[1];
  g.setLineDash([3,3]);g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();
  g.fillStyle=css.color;
  for(const bar of card.querySelectorAll('svg rect'))g.fillRect(...pos(bar.getBoundingClientRect()));
  // Use the preview's own line breaks, including wrapped verses.
  const walker=document.createTreeWalker(card,NodeFilter.SHOW_TEXT),range=document.createRange();
  for(let node;node=walker.nextNode();){
   const font=getComputedStyle(node.parentElement);
   g.font=font.fontStyle+' '+font.fontWeight+' '+font.fontSize+' '+font.fontFamily;
   g.letterSpacing=font.letterSpacing==='normal'?'0px':font.letterSpacing;
   const m=g.measureText('Ag'),base=(m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)/2;
   let start=0,top=null;
   for(let i=0;i<=node.length;i++){
    let next;
    if(i<node.length){range.setStart(node,i);range.setEnd(node,i+1);next=range.getBoundingClientRect().top}
    if(i && next!==top){
     range.setStart(node,start);range.setEnd(node,i);
     const [x,t,,height]=pos(range.getBoundingClientRect());
     g.fillText(node.data.slice(start,i),x,t+height/2+base);start=i;
    }
    top=next;
   }
  }
  g.globalCompositeOperation='destination-out';
  for(const x of [0,w]){g.beginPath();g.arc(x,y,7.5,0,2*Math.PI);g.fill()}
  const name='Aftertone_'+serial+(silver?'_Orbit':'_Nocturne')+'.png';
  out.toBlob(b=>download(b,name));
 };
 $('dismiss').onclick=()=>$('keep').close();
 $('keep').onclose=()=>{if(capturing)stopCapture();stop()};
 $('base').oninput=updateURL;
 $('copy').onclick=async()=>{
  try{localStorage.setItem('aftertone-host-v5',$('base').value)}catch{}
  try{await navigator.clipboard.writeText($('link').value);$('copy').textContent=tr('Copied','已复制')}
  catch{$('link').select();$('copy').textContent=tr('Select & copy','请手动复制')}
 };
 function load(code){
  try{restore(code,true);$('panel').close()}
  catch{$('importStatus').textContent=tr('Please choose an Aftertone V5 score.','请选择 Aftertone V5 的乐谱文件。')}
 }
 $('restore').onclick=()=>load(readLocal());
 $('import').onclick=()=>$('file').click();
 $('file').onchange=async()=>{
  const f=$('file').files[0];if(!f)return;
  try{if(f.size>20000000)throw Error();load(JSON.parse(await f.text()).code)}
  catch{load('')}finally{$('file').value=''}
 }
}


const ticketCSS="#ticket{width:min(423px,100%);padding:21px 26px 14px;box-sizing:border-box;position:relative;overflow:hidden;text-align:center;color:#e6efff;--edge:#bbceee70;background:#080d1d;border:1px solid var(--edge);font-family:Book,serif;mask-image:radial-gradient(circle at left calc(100% - 58px),transparent 7px,black 8px),radial-gradient(circle at right calc(100% - 58px),transparent 7px,black 8px);mask-composite:intersect}\n#ticket.ice{color:#121f49;--edge:#1d306d77;background:#f1f4fb}\n#ticket .atop,#ticket .stub{display:flex;align-items:center;justify-content:space-between}\n.atop{font:46px/.98 Verse,serif;letter-spacing:-.055em}\n.atop span,.stub{font:11px monospace;letter-spacing:.08em}\n#ticket .tplate{display:block;margin:6px auto;width:94%;cursor:pointer;background:none;border:0;padding:0;position:relative;color:inherit}\n.tplate img{display:block;width:100%}\n@media(prefers-reduced-motion:no-preference){.tplate.running img{animation:breathe 3.5s ease-in-out infinite alternate}@keyframes breathe{to{transform:scale(.96)}}}\n#ticket article{font:22px/1.15 Book,serif;margin:6px -8px;overflow-wrap:anywhere}\n#ticket p{margin:.45em 0;font:inherit}\n#ticket article button{font:inherit;font-family:Verse,serif;padding:0;border:0;color:inherit;background:none;cursor:pointer;overflow-wrap:anywhere;max-width:100%}\n#ticket article button.active{text-decoration:underline;text-underline-offset:4px}\n#ticket .stub{margin:18px -26px 0;border-top:1px dashed var(--edge);padding:14px 26px 0;height:44px;box-sizing:border-box}\n#ticket svg{width:42%;height:21px;fill:currentColor}\n#ticket .stamp{font:10px monospace;letter-spacing:.19em;margin:20px 0 10px}\n@media print{body{background:white!important}#ticket{print-color-adjust:exact;box-shadow:none}footer{display:none}}\n";
const playerSound="const voice={muted:false,ready:false,lastFx:-1,lastHeld:-1,\n start(){\n  if(this.muted)return;\n  try{\n   if(!this.ready){\n    Tone.start().catch(()=>this.warn());\n    const end=new Tone.Limiter(-6).toDestination();\n    this.master=new Tone.Gain(.9).connect(end);\n    this.bus=new Tone.Gain(1.2).connect(this.master);\n    const echo=new Tone.FeedbackDelay({delayTime:.345,feedback:.28,wet:1}).connect(this.master);\n    this.delay=new Tone.Gain(.19).connect(echo);this.bus.connect(this.delay);\n    const roomFX=new Tone.Reverb({decay:2.9,preDelay:.02,wet:1}).connect(this.master);\n    this.send=new Tone.Gain(.31).connect(roomFX);this.bus.connect(this.send);\n    // A little stereo distance leaves the centre open for the shared reverb.\n    this.left=new Tone.Panner(-.24).connect(this.bus);\n    this.right=new Tone.Panner(.30).connect(this.bus);\n    const poly=(klass,n,v,opts,channel=this.left)=>{\n     const inst=new Tone.PolySynth(klass,opts).connect(channel);\n     inst.maxPolyphony=n;inst.volume.value=v;return inst;\n    };\n    // A short glass attack, a round wooden pluck and a softer distant reply.\n    this.bell=poly(Tone.FMSynth,14,-14,{harmonicity:3.01,modulationIndex:1.7,\n      oscillator:{type:'sine'},modulation:{type:'sine'},\n      envelope:{attack:.004,decay:.25,sustain:.17,release:.78},\n      modulationEnvelope:{attack:.002,decay:.105,sustain:.025,release:.16}});\n    this.pluck=poly(Tone.Synth,10,-16,{oscillator:{type:'triangle'},\n      envelope:{attack:.007,decay:.125,sustain:.13,release:.45}});\n    this.reply=poly(Tone.Synth,16,-12,{oscillator:{type:'custom',partials:[1,.27,.095,.03]},\n      envelope:{attack:.032,decay:.22,sustain:.42,release:.94}},this.right);\n    this.out=end;\n    this.meters=[new Tone.Waveform(256),new Tone.Waveform(256)];\n    this.bell.connect(this.meters[0]);this.pluck.connect(this.meters[0]);this.reply.connect(this.meters[1]);\n    this.ready=true;\n   }else if(Tone.getContext().state!=='running')Tone.start().catch(()=>this.warn());\n   \n  }catch(e){console.error(e);this.warn()}\n },\n warn(){$('alert').textContent=tr('Audio paused \u00b7 tap the speaker','\u58f0\u97f3\u6682\u505c \u00b7 \u8bf7\u70b9\u5587\u53ed')},\n mix(){if(!this.ready)return;this.send.gain.rampTo([.28,.64,.46][room],.35);this.delay.gain.rampTo([.14,.27,.16][room],.3)},\n level(){if(this.ready)this.master.gain.rampTo(this.muted||document.hidden?0:.9,.045)},\n note(n,kind='hand',v=.75,len=.19,wait=0){\n   if(!this.ready||this.muted||document.hidden)return;\n   const when=Tone.immediate()+.012+wait;\n   if(kind==='fx'){if(when-this.lastFx<.074)return;this.lastFx=when}\n   const synth=kind==='reply'||kind==='air'?this.reply:kind==='fx'||(kind==='hand'&&n<10)?this.pluck:this.bell;\n   const vol=v*(n>17?.68:n<6?1.16:1)/Math.sqrt(1+held.size*.16);\n   synth.triggerAttackRelease(scale[clip(n,0,scale.length-1)],len,when,vol);\n }\n};\nfunction wake(){const initial=!voice.ready;voice.start();if(initial){voice.mix();voice.level()}}\nfunction speak(e,wait){\n const a=tape[e.id];if(!a)return;\n voice.note(e.lane?a.b:a.n,e.lane?'reply':'hand',e.lane?.84:.74,(e.lane?.42:.2)+((e.len||1)-1)*stepSec(),wait)\n}\n";

// Ticket: the barcode is a small drawing of the rhythm, not a scanner code.
function jacket(){
 const ticket=$('ticket');ticket.className=silver?'ice':'';
 for(const id of ['night','ice'])$(id).setAttribute('aria-pressed',String((id==='ice')===silver));
 const bars=hits.map(h=>{
  const height=4+Math.round((tape[h.id].n-5)*21/17);
  return '<rect x="'+(3*h.step)+'" y="'+(26-height)+'" width="1.85" height="'+height+'"/>'
 }).join('');
 ticket.innerHTML='<div class="atop">Aftertone<span>Edition '+(silver?'II':'I')+'</span></div><button class="tplate" aria-label="Play"><img alt="Two-voice line engraving"></button><div class="stamp">Nº '+serial+'</div><div class="stub">'+pad(hits.length)+' NOTES / '+bpm+' BPM<svg viewBox="0 0 '+48+' 26" preserveAspectRatio="none">'+bars+'</svg></div>';
 ticket.querySelector('img').src=figure.toDataURL('image/png');
 const poem=$('verse').firstElementChild.cloneNode(true);
 for(const el of poem.querySelectorAll('button')){
  el.removeAttribute('class');el.style.setProperty('--deep',['#153ac0','#b42073','#99325b','#6a36ab','#086375','#983119','#252dae','#823397'][+el.dataset.note]);
  el.onclick=()=>{if(!capturing){wake();ring(+el.dataset.note)}}
 }
 ticket.insertBefore(poem,ticket.querySelector('.stamp'));
 ticket.querySelector('button').onclick=()=>{if(!capturing){wake();if(playing)stop();else{solo=0;play()}}}
}
function cardPlayer(){
 const {list,duration}=score,plate=document.querySelector('.tplate'),play=document.querySelector('footer button'),slider=document.querySelector('input'),words=document.querySelectorAll('article button');
 let start=0,t=0,i=0,running=false;
 function state(){
  plate.classList.toggle('running',running);play.textContent=running?'Ⅱ　Pause':'▶　Play';
 }
 function run(from){
  wake();t=from>=duration?0:from;start=now()-t+.065;i=list.findIndex(e=>e.at>=t-.001);if(i<0)i=list.length;running=true;state()
 }
 function toggleCard(){if(running){running=false;state()}else run(t)}
 plate.onclick=play.onclick=toggleCard;
 words.forEach(w=>w.onclick=()=>run(list.find(e=>e.id===+w.dataset.note).at));
 slider.oninput=()=>run(+slider.value*duration/1000);
 setInterval(()=>{
  if(!running)return;
  t=max(0,now()-start);
  while(i<list.length&&list[i].at<=t+.055){
   const e=list[i++];if(e.at<t-.15)continue;
   speak(e,max(0,e.at-t));
   const w=document.querySelector('[data-note="'+e.id+'"]');w.classList.add('active');clearTimeout(w.off);w.off=setTimeout(()=>w.classList.remove('active'),360)
  }
  slider.value=t/duration*1000;
  if(t>=duration){running=false;state()}
 },18)
}
function postcard(){
 const doc=document.implementation.createHTMLDocument('Aftertone · '+serial);
 doc.head.insertAdjacentHTML('afterbegin','<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">');
 const s=doc.createElement('style');s.textContent=window.pressFonts+ticketCSS+'body{margin:0;padding:20px 12px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:safe center;min-height:100svh;background:'+(silver?'#d6deeb':'#040616')+'}footer{margin-top:14px;width:min(423px,100%);display:flex;gap:18px}input{accent-color:#9a85f7;flex:1}footer button{cursor:pointer;background:none;border:0;color:'+(silver?'#161950':'white')+';font:21px Verse,serif}';
 doc.head.append(s);doc.body.append($('ticket').cloneNode(true));doc.querySelectorAll('.active,.running,.spinning').forEach(el=>el.classList.remove('active','running','spinning'));
 doc.body.insertAdjacentHTML('beforeend','<footer><button>▶　Play</button><input type="range" aria-label="Position" min="0" max="1000" value="0"></footer>');
 const put=src=>{const el=doc.createElement('script');el.textContent=src.replace(/<\/script/ig,'<\\/script');doc.body.append(el)};
 put(window.pressSource);
 const data={score:composition(),scale,bpm,tape:tape.map(({n,b})=>({n,b}))};
 put('(()=>{const {score,scale,bpm,tape}='+JSON.stringify(data)+';const now=()=>performance.now()/1000,stepSec=()=>30/bpm,clip=(n,a,b)=>Math.max(a,Math.min(b,n)),max=Math.max,room=2,held=new Map();\n'+playerSound+'\n('+cardPlayer.toString()+')()})();');
 const lic=doc.createElement('template');lic.content.append(doc.createTextNode(window.pressLicense));doc.body.append(lic);
 download(new Blob(['<!doctype html>',doc.documentElement.outerHTML],{type:'text/html;charset=utf-8'}),'Aftertone_'+serial+'.html')
}

// UI + input
function copy(){
 document.documentElement.lang=zh?'zh-CN':'en';
 for(const el of all('[data-text]'))el.textContent=el.dataset.text.split('|')[+zh];
 $('lang').textContent=tr('中文','EN');
 $('help').title=tr('How to play','玩法');$('write').title=tr('Play my own words','弹奏自己的词');
 $('mute').title=voice.muted?tr('Sound on','打开声音'):tr('Mute','静音');
 $('mute').setAttribute('aria-pressed',String(voice.muted));
 for(const k of ['help','write','mute'])$(k).setAttribute('aria-label',$(k).title);
 recLabel();
 $('credits').innerHTML='<button data-voice="1">● '+tr('You','原音')+'</button><button data-voice="2">○ '+tr('Echo','回应')+'</button><span>'+tr('Tap a part to solo','点声部可单独听')+'</span>';
 for(const b of $('credits').children)if(b.dataset.voice)b.onclick=()=>selectVoice(+b.dataset.voice);
 if(room===0)paintType();
 if(room===1)paintTracks();
 if(room===2)describeDisc();
 updateTransport()
}
function layout(){
 for(const id of ['artZone','field','poster','record','verse'])rects[id]=$(id).getBoundingClientRect()
}
function panel(mode){
 cancel();
 $('save').disabled=room!==2;
 $('projectInfo').textContent=room===2?tr('Save an editable project to reopen later.','保存可供以后继续编辑的工程文件。'):tr('Go to ENTER to export an editable project.','进入 ENTER 后可在这里导出可编辑的工程。');
 const isHelp=mode==='help',isArchive=mode==='archive';
 $('guide').hidden=!isHelp&&!isArchive;$('form').hidden=mode!=='write';
 $('restart').hidden=mode!=='restart';$('loadTools').hidden=!isHelp;
 $('restore').hidden=!readLocal();$('importStatus').textContent='';
 $('title').textContent=({help:tr('Play Aftertone','玩法'),archive:tr('Playable archive','演奏课程档案'),write:tr('Your words','你的词'),restart:tr('New take?','开始新演奏？')})[mode];
 if(isHelp)$('guide').innerHTML=zh?
 '<p>TYPE　键盘随意弹奏，最近用过的八个不同词留在键盘上。重复按键刷新次序，点击亮键取消。保留一圈，满 16 音后优先移除最早的重复音。点铅笔可填自己的词。</p><p>SPACE　点下方的词试听并选中，点 + 添加。点已有音符删除，拖动到另一个音符上交换位置。点圆心暂停。右上角可撤回。只有放上轨道的词进入诗中。</p><p>ENTER　先听你的旋律，再听低八度的回应。点诗里的词单独试听。带走 → 下载明信片，无需录音。</p>':
 '<p>TYPE　Play freely. Eight recently played words stay lit. Type to repeat, click a lit key to remove. One phrase holds 16 notes, replacing older repeats first. Use the pencil for your own words.</p><p>SPACE　Choose a word below the ring. Tap + to add, tap a note to erase, drag to move or swap. Tap the center to pause. Only words on the ring enter the poem.</p><p>ENTER　Hear your solo, then a canon one octave below. Tap a word for its echo. Keep → Download postcard. Esc returns to TYPE.</p>';
 if(isArchive){
  const base='https://github.com/NoraShen0513/NYU-Creative-Coding-Nora/blob/main/';
  $('guide').innerHTML='<p>'+tr('A semester in ten gestures. Play down a column for variations. Select a study to see its source.','十组按键对应十个练习。纵向尝试不同变体，点击名称查看源代码。')+'</p><table>'+
   archive.map(([wk,name,path,en,cn],i)=>{
    const url=path==='class'?'https://github.com/Ofer-Shouval/Ofer_Shouval_CC_FA26/blob/main/Section_C/week11/polysynth_waveform_iteration.js':base+path;
    return '<tr><td>'+rows.map(r=>r[i]||'').join(' ')+'</td><td>W'+wk+'</td><td><a rel="noopener" target="_blank" href="'+url+'">'+tr(name,cn)+' ↗</a></td></tr>'
   }).join('')+'</table>'
 }
 $('panel').showModal();if(mode==='write')$('input').focus()
}
function route(){
 const h=routes.indexOf(location.hash.slice(1));
 return h!==-1?h:max(0,files.indexOf(location.pathname.split('/').pop()))
}
function move(target,write=true,autoplay=true){
 if(!enterRoom(target))return;
 cancel();stop();solo=0;clearMarks();traces=[];dust=[];fx=[];latest=[null,null];combo=0;pulse=-10;
 room=target;page=0;document.body.classList.toggle('silver',silver&&room===2);
 if(room===0&&sample)empty();
 document.body.dataset.room=room;
 ['t','s','r'].forEach((k,i)=>{$(k).setAttribute('aria-current',room===i?'page':'false');$(routes[i]).hidden=room!==i});
 document.title='Aftertone — '+routes[room].toUpperCase();
 if(write){
  const multi=!document.documentElement.hasAttribute('data-single')&&location.protocol!=='file:'&&files.includes(location.pathname.split('/').pop());
  try{history.pushState(null,'',multi?files[room]:'#'+routes[room])}catch{location.hash=routes[room]}
  fadeAt=now()
 }
 if(room===0){lastInput=-10;paintType()}
 layout();
 if(room!==0){
  timeline();
  if(room===1)paintTracks();
  if(room===2){fillVerse();computeFigure()}
  if(autoplay&&voice.ready&&!voice.muted)startAt(0)
 }
 copy();layout();voice.mix()
}
function press(k,id,word){
 if(held.has(id))return;
 if(room!==0)move(0);
 wake();
 const known=tape.find(v=>v.k===k);
 const v=insert(k,known?.word||word||choose(k));if(!v)return;
 held.set(id,{k:v.k,t:now(),hit:hits.at(-1)});
 voice.note(v.n);paintType();burst(v.k,v.word);$('key'+v.k).classList.add('down')
}
function release(id){
 const h=held.get(id);if(!h)return;
 if(now()-h.t>.47)h.hit.orig=h.hit.len=3;held.delete(id);if(![...held.values()].some(a=>a.k===h.k))$('key'+h.k).classList.remove('down')
}
function tap(k,word){press(k,'tap',word);release('tap')}
function cancel(){
 fingers.clear();held.forEach((_,id)=>release(id));brush=null
}
function ownWords(value){
 const words=value.trim().split(/[,，\s]+/u).filter(Boolean);
 if(!words.length)return;
 wake();const old=room;if(old)move(0);
 for(const word of words){
  const v=insert(infer(word),Array.from(word).slice(0,32).join(''),true);
  if(!v)break;
 }
 paintType();burst(lastKey,tape[current].word);voice.note(tape[current].n);
 if(old)move(old)
}
function bind(){
 drawKeys();keepControls();
 const act=(id,f)=>$(id).onclick=e=>{e.currentTarget.blur();f()};
 const enter=i=>{wake();move(i)};
 ['t','s','r'].forEach((id,i)=>act(id,()=>enter(i)));
 ['help','write','archive'].forEach(id=>act(id,()=>panel(id)));
 act('close',()=>$('panel').close());
 act('fresh',()=>panel('restart'));
 act('clear',()=>{empty();$('panel').close();move(0,false)});
 $('form').onsubmit=e=>{
  e.preventDefault();$('panel').close();ownWords($('input').value);$('input').value=''
 };
 act('lang',()=>{zh=!zh;copy();layout()});
 act('mute',()=>{voice.muted=!voice.muted;if(!voice.muted)wake();voice.level();copy()});
 act('undo',undo);
 act('toSpace',()=>enter(1));act('toEnter',()=>enter(2));act('join',()=>enter(2));
 act('backBeat',()=>{if(undoWheel.length){glide.clear();recall(undoWheel.pop());updateRhythm()}});
 for(const kind of ['steady','skip','drift'])act(kind,()=>pattern(kind));
 $('bpm').oninput=e=>{bpm=+e.target.value;updateRhythm()};
 act('skin',()=>{silver=!silver;describeDisc()});
 act('night',()=>{silver=false;describeDisc();jacket();saveLocal();updateURL()});
 act('ice',()=>{silver=true;describeDisc();jacket();saveLocal();updateURL()});
 act('restoreB',()=>{wake();resetEcho()});
 for(const id of ['skyPlay','toggle','record'])act(id,toggle);
 act('replay',()=>{wake();solo=0;play()});
 act('loop',()=>{cycle=!cycle;updateTransport()});
 act('lag',()=>{delay=lags[(lags.indexOf(delay)+1)%3];changeMusic()});
 act('rate',()=>{speed=rates[(rates.indexOf(speed)+1)%3];changeMusic()});
 act('rewrite',()=>{revision=(revision+1)%256;clearMarks();traces=[];fillVerse();wake();play()});
 act('takeHome',openKeep);
 $('seek').oninput=e=>{wake();startAt(span*Number(e.target.value)/1000)};
 for(const ev of ['wheel','touchstart'])$('verse').addEventListener(ev,()=>{manualUntil=now()+2.4},{passive:true});
 const field=$('field');
 field.onpointerdown=onCloud;field.onpointermove=dragCloud;
 field.onpointerup=field.onpointercancel=field.onlostpointercapture=finishCloud;
 const keys=$('keyboard');
 const keyAt=el=>el?.closest('[data-key]')?.dataset.key;
 keys.onpointerdown=e=>{
  if(e.button!==0)return;
  e.preventDefault();keys.setPointerCapture(e.pointerId);
  const k=keyAt(e.target);fingers.set(e.pointerId,k);if(k)screenKey(k,e.pointerId)
 };
 keys.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return;
  const k=keyAt(document.elementFromPoint(e.clientX,e.clientY));
  if(k===fingers.get(e.pointerId))return;
  release(e.pointerId);fingers.set(e.pointerId,k);if(k)screenKey(k,e.pointerId)
 };
 $('poster').onpointerdown=e=>{
  if(e.button||e.target.closest('#archive'))return;
  e.preventDefault();$('poster').setPointerCapture(e.pointerId);press(lastKey,e.pointerId,tape[current]?.word||'echo')
 };
 $('bigWord').onclick=e=>{if(e.detail===0)tap(lastKey,tape[current]?.word||'echo')};
 for(const id of ['poster','keyboard']){
  const el=$(id);
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{fingers.delete(e.pointerId);release(e.pointerId)}
 }
 addEventListener('pointermove',e=>{cursor.x=e.clientX;cursor.y=e.clientY});
 addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||e.isComposing||$('keep').open||$('panel').open)return;
  if(e.target.matches?.('input:not([type="range"]),textarea'))return;
  const k=e.key.toUpperCase();
  if(e.target.matches?.('button:focus-visible')&&(k==='ENTER'||k===' '))return;
  if(!/^[A-Z]$/.test(k)&&![' ','ENTER','BACKSPACE','ESCAPE','?'].includes(k))return;
  e.preventDefault();if(e.repeat)return;
  if(k==='?')panel('help');
  else if(k===' ')room===1?toggle():enter(1);
  else if(k==='ENTER')room===2?$('replay').click():enter(2);
  else if(k==='BACKSPACE'){if(room!==0)move(0);undo()}
  else if(k==='ESCAPE'){if(room!==0)move(0)}
  else press(k,e.code||k)
 });
 addEventListener('keyup',e=>release(e.code||e.key.toUpperCase()));
 addEventListener('blur',cancel);
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){cancel();if(capturing)stopCapture();stop()}
  voice.level()
 });
 addEventListener('popstate',()=>{
  if($('keep').open)$('keep').close();if($('panel').open)$('panel').close();
  if(!fromLink())move(route(),false)
 })
}

new p5(p=>{
 function resize(){
  W=innerWidth;H=innerHeight;unit=min(W,H);
  if(C)p.resizeCanvas(W,H,true);
  else p.createCanvas(W,H).parent('instrument');
  C=p.drawingContext;
  if(rects.poster){cancel();sizeWord();layout();if(room===1)paintTracks()}
 }
 p.setup=()=>{
  P=p;T=now();p.pixelDensity(min(2,window.devicePixelRatio||1));resize();p.noiseSeed(608);
  cursor.x=mouseX=W/2;cursor.y=mouseY=H/2;
  bind();
  if(!fromLink())move(route(),false,false);
  document.fonts.ready.then(()=>{sizeWord();layout();if(room===1)paintTracks()})
 };
 p.draw=()=>{
  const t=now();dt=clip(t-T,0,.05);T=t;if(!reduced)time+=dt;
  mouseX=lerp(mouseX,cursor.x,.16);mouseY=lerp(mouseY,cursor.y,.16);
  p.clear();if(room)tick();
  C.save();
  if(!reduced&&T-fadeAt<.28)C.translate(0,26*(1-clip((T-fadeAt)/.28))**3);
  if(room===0)motion();else if(room===1)drawSpace();else drawRecord();
  drawDust();C.restore()
 };
 p.windowResized=resize
})
})();
