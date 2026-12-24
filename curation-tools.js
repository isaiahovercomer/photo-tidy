/* Curation tools: aesthetic scores, Top Picks, "on this day" memories, the fullscreen slideshow and rapid culling.
   The scoring, ranking, memory and culling functions are pure, so node tests can run them; the two dialog
   controllers build their DOM with createElement/textContent only and are used in the browser. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.AlbumCuration=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';

const clamp=(v,lo=0,hi=100)=>Math.min(hi,Math.max(lo,v));
const unit=v=>clamp(v,0,1);
const num=v=>typeof v==='number'&&Number.isFinite(v);
const SUB_KEYS=['sharpness','exposure','color','contrast','composition'];
const WEIGHTS={sharpness:.28,exposure:.2,color:.16,contrast:.16,composition:.2};
const LABEL_KEYS={sharpness:'aesSharp',exposure:'aesExposure',color:'aesColor',contrast:'aesContrast',composition:'aesComposition'};

/* 1. Sharpness: variance of the Laplacian (worker.js / fingerprint), on a log scale. ~30 is soft, 300+ is crisp. */
function sharpnessScore(sharp){if(!num(sharp))return 50;return clamp((Math.log10(1+Math.max(0,sharp))-0.9)/2*100);}

/* Channel histograms: 24 bins, 8 per channel (R, G, B), each channel sums to about 1. */
function channels(histogram){
  if(!histogram||histogram.length<24)return null;
  const out=[];for(let c=0;c<3;c++){const ch=[];let s=0;for(let b=0;b<8;b++){const v=Math.max(0,Number(histogram[c*8+b])||0);ch.push(v);s+=v;}out.push(s>0?ch.map(v=>v/s):null);}
  return out.every(Boolean)?out:null;
}

/* 2. Exposure: a comfortable mean brightness, minus clipped shadows and highlights. */
function exposureScore(luminance,histogram){
  if(!num(luminance))return 50;
  let s=luminance<95?100-(95-luminance)*1.25:luminance>150?100-(luminance-150)*1.15:100;
  const ch=channels(histogram);
  if(ch){const shadows=(ch[0][0]+ch[1][0]+ch[2][0])/3,highs=(ch[0][7]+ch[1][7]+ch[2][7])/3;s-=Math.max(0,shadows-.18)*110+Math.max(0,highs-.18)*110;}
  return clamp(s);
}

/* 3. Colour: how far the three channel distributions drift apart (grey images do not drift) plus tonal variety. */
function colorScore(histogram){
  const ch=channels(histogram);if(!ch)return 50;
  const l1=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/2;
  const drift=(l1(ch[0],ch[1])+l1(ch[1],ch[2])+l1(ch[0],ch[2]))/3;
  const mean=c=>c.reduce((s,v,i)=>s+v*i,0),means=ch.map(mean),chroma=(Math.max(...means)-Math.min(...means))/7;
  const entropy=ch.reduce((s,c)=>s-c.reduce((e,v)=>e+(v>0?v*Math.log(v):0),0),0)/3/Math.log(8);
  return clamp(100*(.7*unit(Math.max(drift/.35,chroma/.25))+.3*unit(entropy)));
}

/* 4. Contrast: spread of the 16×16 grey thumbnail (or of the histogram when there is no thumbnail). */
function contrastScore(gray,histogram){
  if(gray&&gray.length>=64){
    const v=Array.from(gray,Number).sort((a,b)=>a-b),n=v.length,mean=v.reduce((s,x)=>s+x,0)/n;
    const std=Math.sqrt(v.reduce((s,x)=>s+(x-mean)**2,0)/n),p5=v[Math.floor(n*.05)],p95=v[Math.min(n-1,Math.floor(n*.95))];
    return clamp(100*(.5*unit(std/60)+.5*unit((p95-p5)/180)));
  }
  const ch=channels(histogram);if(!ch)return 50;
  const lum=ch[0].map((_,i)=>(ch[0][i]+ch[1][i]+ch[2][i])/3),mean=lum.reduce((s,v,i)=>s+v*i,0);
  const std=Math.sqrt(lum.reduce((s,v,i)=>s+v*(i-mean)**2,0));
  return clamp(100*unit(std/2.2));
}

/* Where the detail sits in the 16×16 grey thumbnail: the energy-weighted centre of its edges. */
function detailCentroid(gray){
  if(!gray||gray.length!==256)return null;
  let e=0,sx=0,sy=0;
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    const g=Number(gray[y*16+x])||0,dx=x<15?Math.abs((Number(gray[y*16+x+1])||0)-g):0,dy=y<15?Math.abs((Number(gray[(y+1)*16+x])||0)-g):0,w=dx+dy;
    e+=w;sx+=w*(x+.5)/16;sy+=w*(y+.5)/16;
  }
  return e<64?null:{x:sx/e,y:sy/e,energy:e};
}

/* 5. Composition: subject near a rule-of-thirds point (or confidently centred), a natural aspect ratio,
   enough resolution, and a bonus when faces are present at a pleasing size. */
function compositionScore(it){
  const c=detailCentroid(it.gray);let placement=.55;
  if(c){
    const thirds=[[1/3,1/3],[2/3,1/3],[1/3,2/3],[2/3,2/3]],dT=Math.min(...thirds.map(([x,y])=>Math.hypot(c.x-x,c.y-y))),dC=Math.hypot(c.x-.5,c.y-.5);
    placement=Math.max(unit(1-dT/.24),.8*unit(1-dC/.3),.25);
  }
  let aspect=.8;const w=Number(it.w)||0,h=Number(it.h)||0;
  if(w>0&&h>0){const r=Math.max(w,h)/Math.min(w,h);aspect=r>2.3?.45:[1,4/3,3/2,16/9,5/4].some(x=>Math.abs(r-x)<.06)?1:.8;}
  const mp=w*h/1e6,res=w>0&&h>0?unit(Math.log2(1+mp)/Math.log2(13)):.5;
  let bonus=0;const faces=Array.isArray(it.faces)?it.faces.filter(f=>f&&(num(f.area)||num(f.score))):[];
  if(faces.length){
    const a=Math.max(...faces.map(f=>num(f.area)?f.area:.05)),size=a>=.02&&a<=.4?1:a<.02?.55+a*20:Math.max(.5,1-(a-.4));
    const conf=faces.reduce((s,f)=>s+(num(f.score)?f.score:.8),0)/faces.length;
    bonus=12*size*unit(conf+.1)+3*Math.min(faces.length-1,3);
  }
  return clamp(100*(.55*placement+.2*aspect+.25*res)+bonus);
}

/* Deterministic 0–100 aesthetic score from metrics the scan already computed. No model, no network. */
function scoreAesthetic(it){
  it=it||{};
  const sub={sharpness:sharpnessScore(it.sharp),exposure:exposureScore(it.luminance,it.histogram),color:colorScore(it.histogram),contrast:contrastScore(it.gray,it.histogram),composition:compositionScore(it)};
  let total=0;for(const k of SUB_KEYS){sub[k]=Math.round(sub[k]);total+=sub[k]*WEIGHTS[k];}
  return Object.assign({total:Math.round(clamp(total))},sub);
}
/* Cheap memo: re-score only when the metrics that feed the score change (faces arrive later in the background). */
function createScorer(){
  const memo=new Map();
  return function scoreOf(it){
    if(!it)return scoreAesthetic({});
    const sig=[it.sharp,it.luminance,it.w,it.h,it.faces?it.faces.length:-1,it.histogram?it.histogram.length:0,it.gray?it.gray.length:0].join('|'),key=it.id!=null?it.id:it.path,hit=memo.get(key);
    if(hit&&hit.sig===sig)return hit.score;
    const score=scoreAesthetic(it);memo.set(key,{sig,score});return score;
  };
}

function timeOf(it){
  for(let v of [it&&it.exif&&it.exif.dateTime,it&&it.dateTime,it&&it.takenAt]){if(v==null||v==='')continue;if(typeof v==='string')v=Date.parse(v.replace(/^(\d{4}):(\d\d):(\d\d)/,'$1-$2-$3').replace(' ','T'));if(num(v)&&v>0)return v;}
  const m=Number(it&&(it.mtime||it.lastModified));return num(m)&&m>0?m:0;
}
const live=items=>(items||[]).filter(it=>it&&!it.gone&&!it.err);

/* Highest scores first; ties go to the newer photo, then the name, so the order never flickers. */
function rankTopPicks(items,{limit=24,scoreOf=scoreAesthetic,minScore=0}={}){
  return live(items).map(it=>({item:it,score:scoreOf(it)})).filter(r=>r.score.total>=minScore)
    .sort((a,b)=>b.score.total-a.score.total||timeOf(b.item)-timeOf(a.item)||String(a.item.name||'').localeCompare(String(b.item.name||'')))
    .slice(0,Math.max(0,limit)).map((r,i)=>Object.assign(r,{rank:i+1}));
}

/* "On this day": same month and day in an earlier year; else the same month in earlier years; else highlights,
   so the card always has something warm to show. Highlights spread across different days before repeating one. */
function selectMemories(items,{now=Date.now(),limit=12,scoreOf=scoreAesthetic}={}){
  const list=live(items),today=new Date(now),Y=today.getFullYear(),M=today.getMonth(),D=today.getDate();
  const dated=list.map(it=>({it,t:timeOf(it)})).filter(x=>x.t>0).map(x=>Object.assign(x,{d:new Date(x.t)}));
  const byScore=(a,b)=>scoreOf(b.it).total-scoreOf(a.it).total||b.t-a.t;
  const pack=(mode,rows)=>{rows=rows.slice().sort((a,b)=>b.d.getFullYear()-a.d.getFullYear()||byScore(a,b));return{mode,items:rows.slice(0,limit).map(r=>r.it),total:rows.length,years:[...new Set(rows.map(r=>r.d.getFullYear()))].sort((a,b)=>b-a),month:M+1,day:D};};
  const day=dated.filter(x=>x.d.getFullYear()<Y&&x.d.getMonth()===M&&x.d.getDate()===D);
  if(day.length)return pack('onThisDay',day);
  const month=dated.filter(x=>x.d.getFullYear()<Y&&x.d.getMonth()===M);
  if(month.length)return pack('sameMonth',month);
  if(!list.length)return{mode:'empty',items:[],total:0,years:[],month:M+1,day:D};
  const groups=new Map();
  for(const it of list){const t=timeOf(it),k=t?new Date(t).toDateString():'undated';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(it);}
  const lanes=[...groups.values()].map(g=>g.sort((a,b)=>scoreOf(b).total-scoreOf(a).total)).sort((a,b)=>scoreOf(b[0]).total-scoreOf(a[0]).total),picked=[];
  for(let round=0;picked.length<limit&&lanes.some(l=>l.length>round);round++)for(const l of lanes){if(l[round]&&picked.length<limit)picked.push(l[round]);}
  picked.sort((a,b)=>scoreOf(b).total-scoreOf(a).total);
  return{mode:'highlights',items:picked,total:list.length,years:[],month:M+1,day:D};
}

/* ---------- rapid culling: state machine with an undo stack ---------- */
const CULL_ACTIONS=['keep','trash','fav'];
function createCullSession(ids){
  const order=[...new Set(ids||[])],decisions=new Map(),history=[];let index=0;
  return{
    get index(){return index;},get total(){return order.length;},get done(){return index>=order.length;},get canUndo(){return history.length>0;},
    get position(){return Math.min(index+1,order.length);},
    ids:order,decisions,
    current(){return index<order.length?order[index]:null;},
    peek(n=1){return order[index+n]!=null?order[index+n]:null;},
    act(kind){if(!CULL_ACTIONS.includes(kind)||index>=order.length)return null;const id=order[index];history.push({id,prev:decisions.get(id),index});decisions.set(id,kind);index++;return{id,kind};},
    undo(){const h=history.pop();if(!h)return null;if(h.prev===undefined)decisions.delete(h.id);else decisions.set(h.id,h.prev);index=h.index;return h.id;},
    summary(){const out={keep:[],trash:[],fav:[],remaining:order.length-index,reviewed:decisions.size,total:order.length};for(const id of order){const k=decisions.get(id);if(k)out[k].push(id);}return out;}
  };
}
function cullActionForKey(key){
  if(key==='ArrowLeft'||key==='x'||key==='X')return'trash';
  if(key==='ArrowRight'||key===' '||key==='Spacebar')return'keep';
  if(key==='ArrowUp'||key==='f'||key==='F')return'fav';
  if(key==='z'||key==='Z')return'undo';
  if(key==='Escape')return'close';
  return null;
}
function swipeAction(dx,dy,{threshold=80}={}){
  if(-dy>threshold&&Math.abs(dy)>Math.abs(dx))return'fav';
  if(Math.abs(dx)>threshold&&Math.abs(dx)>=Math.abs(dy))return dx>0?'keep':'trash';
  return null;
}

/* ---------- slideshow controller (timers injectable for tests) ---------- */
const SPEEDS=[3000,5000,8000];
function createSlideshowController({count=0,interval=5000,onChange=()=>{},setTimer=(f,ms)=>setTimeout(f,ms),clearTimer=id=>clearTimeout(id),loop=true}={}){
  let index=0,playing=false,timer=null,ms=SPEEDS.includes(interval)?interval:5000;
  const arm=()=>{if(timer!=null)clearTimer(timer);timer=null;if(playing&&count>1)timer=setTimer(()=>{timer=null;api.next(true);},ms);};
  const api={
    get index(){return index;},get playing(){return playing;},get interval(){return ms;},get count(){return count;},
    show(i){if(!count)return;index=((i%count)+count)%count;onChange(index,api);arm();},
    next(auto){if(!count)return;if(!loop&&index===count-1&&auto){api.pause();return;}api.show(index+1);},
    prev(){api.show(index-1);},
    play(){playing=true;arm();onChange(index,api);},pause(){playing=false;arm();onChange(index,api);},toggle(){if(playing)api.pause();else api.play();},
    setSpeed(v){if(SPEEDS.includes(+v)){ms=+v;arm();}},
    destroy(){playing=false;if(timer!=null)clearTimer(timer);timer=null;}
  };
  return api;
}

/* ---------- browser-only helpers ---------- */
const mk=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const btn=(cls,text,aria)=>{const b=mk('button',cls,text);b.type='button';if(aria)b.setAttribute('aria-label',aria);return b;};

/* Score badge plus five labelled bars. */
function buildScoreBreakdown(score,t,{compact=false}={}){
  const box=mk('div','aes-box'+(compact?' compact':'')),badge=mk('span','score-badge',t('scoreN',{n:score.total}));
  badge.setAttribute('aria-label',t('aesTitle')+' '+t('scoreN',{n:score.total}));
  const head=mk('div','aes-head');head.append(badge,mk('span','aes-title',t('aesTitle')));box.append(head);
  const bars=mk('div','score-bars');
  for(const k of SUB_KEYS){
    const row=mk('div','score-row'),track=mk('span','score-track'),fill=mk('i');
    fill.style.width=score[k]+'%';track.append(fill);track.setAttribute('role','img');track.setAttribute('aria-label',t(LABEL_KEYS[k])+' '+score[k]);
    row.append(mk('span','score-label',t(LABEL_KEYS[k])),track,mk('span','score-num',String(score[k])));bars.append(row);
  }
  box.append(bars);return box;
}
/* Date, resolution, size and camera, in that order, only the ones that are known. */
function exifRows(it,{fmtBytes=n=>n+' B',dateLabel=ts=>new Date(ts).toISOString().slice(0,10)}={}){
  const rows=[],ts=timeOf(it),ex=it&&it.exif||{};
  if(ts)rows.push(['exifDate',dateLabel(ts)]);
  if(it&&it.w&&it.h)rows.push(['exifRes',it.w+' × '+it.h+' ('+(it.w*it.h/1e6).toFixed(1)+' MP)']);
  if(it&&it.size)rows.push(['exifSize',fmtBytes(it.size)]);
  const cam=[ex.make,ex.model].filter(Boolean).map(s=>String(s).trim()).filter((s,i,a)=>s&&!(i>0&&a[i].startsWith(a[0]))).join(' ');
  if(cam)rows.push(['exifCamera',cam+(ex.iso?' · ISO '+ex.iso:'')]);
  if(ex.lensModel)rows.push(['exifLens',String(ex.lensModel)]);
  return rows;
}
function buildExifSummary(it,t,helpers){
  const dl=mk('dl','exif-sum');
  for(const [k,v] of exifRows(it,helpers)){const row=mk('div');row.append(mk('dt','',t(k)),mk('dd','',v));dl.append(row);}
  return dl;
}

/* Gentle ambient pad for the slideshow: a slow chord cycle, generated on the fly, nothing downloaded. */
function createAmbient(){
  let ctx=null,timer=0,master=null;
  const chords=[[220,277.18,329.63],[196,246.94,293.66],[174.61,220,261.63],[196,246.94,329.63]];
  function chord(i){
    if(!ctx)return;const now=ctx.currentTime;
    for(const f of chords[i%chords.length]){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.05,now+1.2);g.gain.linearRampToValueAtTime(0,now+4.4);o.connect(g).connect(master);o.start(now);o.stop(now+4.6);}
  }
  return{
    get on(){return!!ctx;},
    start(){if(ctx)return;const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)return;try{ctx=new AC();master=ctx.createGain();master.gain.value=.8;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1400;master.connect(lp).connect(ctx.destination);let i=0;chord(i++);timer=setInterval(()=>chord(i++),4000);}catch(e){ctx=null;}},
    stop(){clearInterval(timer);timer=0;const c=ctx;ctx=null;master=null;if(c)c.close().catch(()=>{});}
  };
}

function swipeTracker(node,{onMove=()=>{},onEnd=()=>{}}){
  let x0=0,y0=0,active=false;
  const start=e=>{const p=e.changedTouches?e.changedTouches[0]:e;x0=p.clientX;y0=p.clientY;active=true;};
  const move=e=>{if(!active)return;const p=e.changedTouches?e.changedTouches[0]:e;onMove(p.clientX-x0,p.clientY-y0);};
  const end=e=>{if(!active)return;active=false;const p=e.changedTouches?e.changedTouches[0]:e;onEnd(p.clientX-x0,p.clientY-y0);};
  node.addEventListener('touchstart',start,{passive:true});node.addEventListener('touchmove',move,{passive:true});node.addEventListener('touchend',end,{passive:true});
  node.addEventListener('touchcancel',()=>{active=false;onMove(0,0);},{passive:true});
}

/* Fullscreen slideshow in a <dialog>. ctx: ids, startIndex, title, t, getItem, loadUrl, releaseUrl, scoreOf, dateLabel. */
function openSlideshow(dlg,ctx){
  if(!dlg||!ctx||!ctx.ids||!ctx.ids.length)return null;
  const t=ctx.t,ids=ctx.ids.slice(),urls=new Map(),ambient=createAmbient(),ac=new AbortController(),sig={signal:ac.signal};
  dlg.replaceChildren();dlg.setAttribute('aria-label',t('slideshowAria'));
  const stage=mk('div','ss-stage'),layers=[mk('img','ss-img'),mk('img','ss-img')],cap=mk('div','ss-cap'),capTitle=mk('strong','ss-cap-title'),capMeta=mk('span','ss-cap-meta'),capScore=mk('span','score-badge');
  layers.forEach(img=>{img.alt='';img.decoding='async';stage.append(img);});
  cap.append(capTitle,capMeta,capScore);
  const top=mk('div','ss-top'),heading=mk('span','ss-heading',ctx.title||t('slideshow')),counter=mk('span','ss-counter'),close=btn('btn ss-close',t('close'));
  top.append(heading,counter,close);
  const bar=mk('div','ss-bar'),prev=btn('btn',t('ssPrev')),play=btn('btn primary',t('ssPause')),next=btn('btn',t('ssNext'));
  const speed=mk('div','seg ss-speed');speed.setAttribute('role','group');speed.setAttribute('aria-label',t('ssSpeed'));
  for(const ms of SPEEDS){const b=btn('',ms/1000+'s');b.dataset.ms=String(ms);speed.append(b);}
  const music=btn('btn btn-warm',t('ssMusic'));music.setAttribute('aria-pressed','false');
  bar.append(prev,play,next,speed,music);
  const hint=mk('p','ss-hint',t('ssHint'));
  dlg.append(top,stage,cap,bar,hint);
  let front=0,gen=0,shown=-1;
  async function urlFor(i){const id=ids[i];if(urls.has(id))return urls.get(id);const it=ctx.getItem(id);if(!it)return'';try{const u=await ctx.loadUrl(it);urls.set(id,u||'');return u||'';}catch(e){urls.set(id,'');return'';}}
  async function render(i){
    const my=++gen,it=ctx.getItem(ids[i]);counter.textContent=t('ssCounter',{i:i+1,n:ids.length});
    const url=await urlFor(i);if(my!==gen)return;
    const back=layers[1-front];back.src=url||'';back.classList.add('on');layers[front].classList.remove('on');front=1-front;
    if(it){const sc=ctx.scoreOf?ctx.scoreOf(it):null,ts=timeOf(it);capTitle.textContent=it.name||'';capMeta.textContent=ts&&ctx.dateLabel?ctx.dateLabel(ts):'';capScore.hidden=!sc;if(sc)capScore.textContent=t('scoreN',{n:sc.total});}
    if(ids.length>1)urlFor((i+1)%ids.length);
    // keep memory bounded: drop object URLs far from the current slide
    for(const [id,u] of urls){const k=ids.indexOf(id),d=Math.min(Math.abs(k-i),ids.length-Math.abs(k-i));if(d>2&&u&&ctx.releaseUrl){ctx.releaseUrl(u);urls.delete(id);}}
  }
  const ctl=createSlideshowController({count:ids.length,interval:ctx.interval||5000,onChange:(i,c)=>{play.textContent=t(c.playing?'ssPause':'ssPlay');play.setAttribute('aria-pressed',String(c.playing));speed.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.ms===c.interval)));if(i!==shown){shown=i;render(i);}}});
  prev.addEventListener('click',()=>ctl.prev(),sig);next.addEventListener('click',()=>ctl.next(),sig);play.addEventListener('click',()=>ctl.toggle(),sig);
  speed.addEventListener('click',e=>{const b=e.target.closest('button');if(b){ctl.setSpeed(+b.dataset.ms);speed.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));}},sig);
  music.addEventListener('click',()=>{if(ambient.on)ambient.stop();else ambient.start();music.setAttribute('aria-pressed',String(ambient.on));},sig);
  close.addEventListener('click',()=>dlg.close(),sig);
  dlg.addEventListener('keydown',e=>{
    if(e.key===' '||e.key==='Spacebar'){e.preventDefault();ctl.toggle();}
    else if(e.key==='ArrowLeft'){e.preventDefault();ctl.prev();}
    else if(e.key==='ArrowRight'){e.preventDefault();ctl.next();}
  },sig);
  swipeTracker(stage,{onEnd:(dx,dy)=>{if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy))dx<0?ctl.next():ctl.prev();}});
  dlg.addEventListener('close',()=>{ctl.destroy();ambient.stop();ac.abort();++gen;for(const u of urls.values())if(u&&ctx.releaseUrl)ctx.releaseUrl(u);urls.clear();layers.forEach(img=>img.removeAttribute('src'));if(ctx.onClose)ctx.onClose();},{once:true});
  if(!dlg.open)dlg.showModal();
  ctl.show(Math.max(0,Math.min(ids.length-1,ctx.startIndex||0)));
  if(ctx.autoplay!==false)ctl.play();
  play.focus();
  return ctl;
}

/* Rapid culling in a <dialog>. ctx: ids, t, getItem, loadUrl, releaseUrl, scoreOf, onFinish(summary). */
function openCulling(dlg,ctx){
  if(!dlg||!ctx)return null;
  const t=ctx.t,session=createCullSession(ctx.ids||[]),urls=new Map(),ac=new AbortController(),sig={signal:ac.signal};
  dlg.replaceChildren();dlg.setAttribute('aria-label',t('cullMode'));
  const top=mk('div','cull-top'),title=mk('strong','cull-title',t('cullMode')),progress=mk('span','cull-progress'),close=btn('btn cull-close',t('close'));
  progress.setAttribute('aria-live','polite');
  const track=mk('div','bar cull-bar'),fill=mk('i');track.append(fill);track.setAttribute('role','progressbar');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-label',t('cullMode'));
  top.append(title,progress,close);
  const stage=mk('div','cull-stage'),card=mk('div','cull-card'),img=mk('img','cull-img'),score=mk('span','score-badge cull-score'),stamp=mk('span','cull-stamp'),name=mk('span','cull-name');
  img.alt='';card.append(img,score,stamp,name);stage.append(card);
  const actions=mk('div','cull-actions'),trash=btn('btn cull-trash',t('cullTrash')),fav=btn('btn cull-fav',t('cullFav')),keep=btn('btn cull-keep',t('cullKeep'));
  actions.append(trash,fav,keep);
  const sub=mk('div','cull-sub'),undo=btn('btn btn-util',t('cullUndo')),done=btn('btn primary',t('cullDone'));sub.append(undo,done);
  const hint=mk('p','cull-hint',t('cullHint')),finish=mk('div','cull-finish');finish.hidden=true;
  dlg.append(top,track,stage,actions,sub,hint,finish);
  let gen=0,finished=false;
  async function urlFor(id){if(id==null)return'';if(urls.has(id))return urls.get(id);const it=ctx.getItem(id);let u='';try{u=it?await ctx.loadUrl(it):'';}catch(e){u='';}urls.set(id,u||'');return u||'';}
  function showFinish(){
    const s=session.summary();finish.replaceChildren(mk('h3','',session.total?t('cullFinished'):t('cullEmpty')),mk('p','',t('cullSummary',{k:s.keep.length,f:s.fav.length,d:s.trash.length})));
    const end=btn('btn primary',t('cullDone'));end.addEventListener('click',()=>dlg.close());const back=btn('btn btn-util',t('cullUndo'));back.disabled=!session.canUndo;back.addEventListener('click',()=>{session.undo();update();});
    const row=mk('div','cull-sub');row.append(back,end);finish.append(row);
  }
  async function update(){
    const my=++gen,id=session.current(),pct=session.total?Math.round(session.index/session.total*100):100;
    fill.style.width=pct+'%';track.setAttribute('aria-valuenow',String(pct));
    progress.textContent=t('cullProgress',{i:session.position,n:session.total});
    undo.disabled=!session.canUndo;
    const over=session.done;stage.hidden=actions.hidden=over;finish.hidden=!over;hint.hidden=over;sub.hidden=over;
    card.style.transform='';card.className='cull-card';stamp.textContent='';
    if(over){showFinish();const b=finish.querySelector('.btn.primary');if(b)b.focus();return;}
    const it=ctx.getItem(id);name.textContent=it?it.name||'':'';
    const sc=it&&ctx.scoreOf?ctx.scoreOf(it):null;score.hidden=!sc;if(sc)score.textContent=t('scoreN',{n:sc.total});
    img.removeAttribute('src');const u=await urlFor(id);if(my!==gen)return;img.src=u||'';
    urlFor(session.peek(1));
    for(const [k,v] of urls){if(k!==id&&k!==session.peek(1)&&k!==session.peek(-1)&&v&&ctx.releaseUrl){ctx.releaseUrl(v);urls.delete(k);}}
  }
  const STAMP={trash:'cullStampTrash',keep:'cullStampKeep',fav:'cullStampFav'};
  function act(kind){
    if(finished)return;
    if(kind==='undo'){if(session.undo()!=null)update();return;}
    if(kind==='close'){dlg.close();return;}
    if(session.done)return;
    card.className='cull-card fly-'+kind;stamp.textContent=t(STAMP[kind]);
    session.act(kind);setTimeout(update,140);
  }
  trash.addEventListener('click',()=>act('trash'),sig);keep.addEventListener('click',()=>act('keep'),sig);fav.addEventListener('click',()=>act('fav'),sig);
  undo.addEventListener('click',()=>act('undo'),sig);done.addEventListener('click',()=>dlg.close(),sig);close.addEventListener('click',()=>dlg.close(),sig);
  dlg.addEventListener('keydown',e=>{
    const tag=e.target&&e.target.tagName;if(e.key===' '&&tag==='BUTTON'&&!actions.contains(e.target))return;
    const a=cullActionForKey(e.key);if(!a||a==='close')return;
    if(session.done&&a!=='undo')return;
    e.preventDefault();act(a);
  },sig);
  swipeTracker(stage,{
    onMove:(dx,dy)=>{if(session.done)return;card.style.transform='translate('+dx+'px,'+Math.min(0,dy)+'px) rotate('+clamp(dx/18,-14,14)+'deg)';const a=swipeAction(dx,dy,{threshold:50});card.className='cull-card'+(a?' hint-'+a:'');stamp.textContent=a?t(STAMP[a]):'';},
    onEnd:(dx,dy)=>{const a=swipeAction(dx,dy);if(a)act(a);else{card.style.transform='';card.className='cull-card';stamp.textContent='';}}
  });
  dlg.addEventListener('close',()=>{finished=true;ac.abort();++gen;for(const u of urls.values())if(u&&ctx.releaseUrl)ctx.releaseUrl(u);urls.clear();img.removeAttribute('src');if(ctx.onFinish)ctx.onFinish(session.summary(),session);},{once:true});
  if(!dlg.open)dlg.showModal();
  update();keep.focus();
  return session;
}

return{SUB_KEYS,WEIGHTS,LABEL_KEYS,SPEEDS,CULL_ACTIONS,clamp,sharpnessScore,exposureScore,colorScore,contrastScore,compositionScore,detailCentroid,scoreAesthetic,createScorer,timeOf,rankTopPicks,selectMemories,
  createCullSession,cullActionForKey,swipeAction,createSlideshowController,exifRows,buildScoreBreakdown,buildExifSummary,createAmbient,openSlideshow,openCulling};
});
