/* One-click event story video: picks the best photos of an event by aesthetic score, lets the person reorder them,
   and renders a title card, photos with one of three transitions, and an outro card on a <canvas>. Music is
   synthesised with the Web Audio API (three built-in pieces, no audio files) or decoded from the person's own file,
   and routed into a MediaStreamAudioDestinationNode so the exported MediaRecorder video really carries the music.
   Planning, curation, soundtrack notes and MIME choice are pure functions for node tests. DOM is built with createElement and textContent only.
   v3.4.0: a fourth transition, thenNowWipe (時光推拉比對), and a nostalgicCompare mode for 滄海桑田 then & now films:
   photos stay oldest → newest, piano music, a warm sepia vignette and a year/date progression stamp. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.AlbumStoryVideo=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';

const ASPECTS={'16:9':{w:1280,h:720,key:'svWide'},'9:16':{w:720,h:1280,key:'svTall'},'1:1':{w:1080,h:1080,key:'svSquare'}};
const TRANSITIONS={crossfade:'svCrossfade',polaroid:'svPolaroid',kenburns:'svKenburns',thenNowWipe:'svThenNowWipe'};
const BRAND="Lord's Recovery Album Keeper";
const MUSIC_KEYS={guitar:'svGuitar',piano:'svPiano',travel:'svTravel',custom:'svCustom',none:'svNone'};
const SLIDE_SECONDS=[2.5,3.5,5];
const num=v=>typeof v==='number'&&Number.isFinite(v);
const pad=n=>String(n).padStart(2,'0');
const dateKey=ts=>{const d=new Date(ts);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());};

function timeOf(it){
  for(let v of [it&&it.exif&&it.exif.dateTime,it&&it.dateTime]){if(v==null||v==='')continue;if(typeof v==='string')v=Date.parse(v.replace(/^(\d{4}):(\d\d):(\d\d)/,'$1-$2-$3').replace(' ','T'));if(num(v)&&v>0)return v;}
  const m=Number(it&&(it.mtime||it.lastModified));return num(m)&&m>0?m:0;
}
function dimensionsFor(aspect){const a=ASPECTS[aspect]||ASPECTS['16:9'];return{width:a.w,height:a.h};}

/* How many photos by default: everything up to 6, otherwise about 60% of the event, between 6 and 12. */
function defaultCount(n,{min=6,max=12}={}){if(n<=min)return n;return Math.max(min,Math.min(max,Math.round(n*.6)));}
/* Best photos first by score; the chosen ones are then told in time order. Returns the full candidate list with
   include flags (chosen first, in time order, then the rest by score) and the chosen ids. */
function curateStory(items,{scoreOf=()=>({total:50}),min=6,max=12,count,chronological=false}={}){
  const list=(items||[]).filter(it=>it&&!it.gone&&!it.err&&(it.kind!=='video'||it.poster));
  if(chronological){
    // nostalgic films keep the whole story in time order and spread the picks evenly from the oldest to the newest
    const byTime=list.map(it=>({item:it,score:scoreOf(it).total})).sort((a,b)=>timeOf(a.item)-timeOf(b.item)||String(a.item.name||'').localeCompare(String(b.item.name||'')));
    const n=count!=null?Math.max(0,Math.min(count,byTime.length)):Math.min(max,byTime.length),last=byTime.length-1;
    const pick=new Set(n<=1?byTime.slice(0,n):Array.from({length:n},(_,k)=>byTime[Math.round(k*last/(n-1))]));
    const chosen=byTime.filter(r=>pick.has(r)),rest=byTime.filter(r=>!pick.has(r));
    return{candidates:[...chosen.map(r=>Object.assign(r,{include:true})),...rest.map(r=>Object.assign(r,{include:false}))],ids:chosen.map(r=>r.item.id)};
  }
  const scored=list.map(it=>({item:it,score:scoreOf(it).total})).sort((a,b)=>b.score-a.score||timeOf(a.item)-timeOf(b.item));
  const n=count!=null?Math.max(0,Math.min(count,scored.length)):defaultCount(scored.length,{min,max});
  const chosen=scored.slice(0,n).sort((a,b)=>timeOf(a.item)-timeOf(b.item)||String(a.item.name||'').localeCompare(String(b.item.name||'')));
  const rest=scored.slice(n);
  return{candidates:[...chosen.map(r=>Object.assign(r,{include:true})),...rest.map(r=>Object.assign(r,{include:false}))],ids:chosen.map(r=>r.item.id)};
}
/* "2026-12-24 台中相調": keep an event title that already starts with its date, otherwise put the date in front. */
function defaultTitle({title='',dateStart=null,items=[]}={},fallback=''){
  const name=String(title||'').trim();if(/^\d{4}-\d{2}-\d{2}/.test(name))return name;
  const ts=dateStart||Math.min(...(items||[]).map(timeOf).filter(Boolean));
  const date=num(ts)&&ts>0&&ts!==Infinity?dateKey(ts):'';
  return[date,name||fallback].filter(Boolean).join(' ');
}
function defaultOutro(t){return t('svOutroDefault');}
const yearOf=ts=>new Date(ts).getFullYear();
/* "滄海桑田・2022 → 2026 時光比對" from the oldest and newest photo. */
function nostalgicTitle(items,t){
  const ts=(items||[]).map(timeOf).filter(Boolean);if(!ts.length)return t?t('svNostalgicPlain'):'滄海桑田・時光比對';
  const a=yearOf(Math.min(...ts)),b=yearOf(Math.max(...ts)),vars={a,b:a===b?dateStamp(Math.max(...ts)):b};
  if(a===b)vars.a=dateStamp(Math.min(...ts));
  return t?t('svNostalgicTitle',vars):'滄海桑田・'+vars.a+' → '+vars.b+' 時光比對';
}
function dateStamp(ts){if(!ts)return'';const d=new Date(ts);return d.getFullYear()+'.'+pad(d.getMonth()+1);}
/* The progression stamp: one label per distinct year (or per month when everything is in one year), and which is current. */
function stampTimeline(stamps,index){
  const list=(stamps||[]).filter(Boolean),years=list.map(s=>s.slice(0,4)),distinctYears=[...new Set(years)];
  const labels=distinctYears.length>1?distinctYears:[...new Set(list)],cur=list[Math.max(0,Math.min(list.length-1,index))]||'';
  const current=Math.max(0,labels.indexOf(distinctYears.length>1?cur.slice(0,4):cur));
  return{labels,current};
}
/* Everything the studio needs before it opens: candidates, defaults, title and stamps. */
function planStoryVideo(items,{scoreOf,nostalgicCompare=false,title='',dateStart=null,fallbackTitle='',t=null,count}={}){
  const cur=curateStory(items,{scoreOf,chronological:!!nostalgicCompare,count});
  const chosen=cur.candidates.filter(r=>r.include).map(r=>r.item);
  return{candidates:cur.candidates,ids:cur.ids,nostalgic:!!nostalgicCompare,transition:nostalgicCompare?'thenNowWipe':'crossfade',music:nostalgicCompare?'piano':'guitar',
    title:nostalgicCompare?(String(title||'').trim()||nostalgicTitle(chosen,t)):defaultTitle({title,dateStart,items},fallbackTitle),stamps:chosen.map(it=>dateStamp(timeOf(it)))};
}
/* Move one entry up (-1) or down (+1); returns a new array. */
function moveItem(list,index,delta){const out=list.slice(),j=index+delta;if(index<0||index>=out.length||j<0||j>=out.length)return out;[out[index],out[j]]=[out[j],out[index]];return out;}

/* Timing: a title card, one segment per photo, an outro card. Each segment cross-blends into the next over `trans`. */
function planTimeline(count,{slide=3.5,trans=.9,intro=2.6,outro=3}={}){
  const total=intro+count*slide+outro;
  return{count,slide,trans:Math.min(trans,slide*.45),intro,outro,total,slideStart:i=>intro+i*slide,outroStart:intro+count*slide};
}
function frameAt(t,plan){
  if(t<0)t=0;
  if(t>=plan.total)return{phase:'end',index:plan.count-1,local:0,progress:1,mix:0};
  let phase,index,start,len;
  if(t<plan.intro){phase='intro';index=-1;start=0;len=plan.intro;}
  else if(t<plan.outroStart){phase='slide';index=Math.min(plan.count-1,Math.floor((t-plan.intro)/plan.slide));start=plan.slideStart(index);len=plan.slide;}
  else{phase='outro';index=plan.count;start=plan.outroStart;len=plan.outro;}
  const local=t-start,mix=phase!=='outro'&&local>len-plan.trans?(local-(len-plan.trans))/plan.trans:0;
  return{phase,index,local,progress:local/len,mix:Math.min(1,Math.max(0,mix))};
}

/* ---------- procedural soundtracks ---------- */
const NOTE=(root,semi)=>root*Math.pow(2,semi/12);
const MAJOR=[0,4,7],MINOR=[0,3,7];
const SOUNDTRACKS={
  guitar:{key:'svGuitar',bpm:84,root:196,chords:[[0,MAJOR],[7,MAJOR],[9,MINOR],[5,MAJOR]],wave:'triangle',decay:.9,gain:.16,pattern:'arpeggio',melody:[12,14,16,14,19,16,14,12]},
  piano:{key:'svPiano',bpm:60,root:220,chords:[[0,MINOR],[5,MINOR],[7,MAJOR],[0,MINOR]],wave:'sine',decay:1.8,gain:.2,pattern:'broken',melody:[12,15,14,12,10,12,11,12]},
  travel:{key:'svTravel',bpm:116,root:261.63,chords:[[0,MAJOR],[9,MINOR],[5,MAJOR],[7,MAJOR]],wave:'square',decay:.32,gain:.07,pattern:'strum',melody:[12,16,19,16,21,19,16,14],drums:true}
};
/* The notes of a built-in piece for `duration` seconds: [{t, f, d, g, type, kind}] — deterministic. */
function soundtrackNotes(id,duration){
  const p=SOUNDTRACKS[id];if(!p||!(duration>0))return[];
  const beat=60/p.bpm,bar=beat*4,out=[];
  for(let b=0,t0=0;t0<duration;b++,t0=b*bar){
    const [deg,shape]=p.chords[b%p.chords.length],tones=shape.map(s=>NOTE(p.root,deg+s));
    out.push({t:t0,f:NOTE(p.root,deg-12),d:bar*.95,g:p.gain*.9,type:'sine',kind:'tone'});            // bass
    if(p.pattern==='arpeggio'){const seq=[0,1,2,1,2,1,0,2];seq.forEach((k,i)=>out.push({t:t0+i*beat/2,f:tones[k]*(i===4?2:1),d:beat*1.6,g:p.gain,type:p.wave,kind:'tone'}));}
    else if(p.pattern==='broken'){[0,2,1,2].forEach((k,i)=>out.push({t:t0+i*beat,f:tones[k],d:beat*2.2,g:p.gain*.8,type:p.wave,kind:'tone'}));}
    else{[1,3].forEach(i=>tones.forEach((f,k)=>out.push({t:t0+i*beat+k*.012,f,d:beat*.7,g:p.gain,type:p.wave,kind:'tone'})));}
    const m=p.melody[b%p.melody.length];out.push({t:t0+(p.pattern==='broken'?0:beat*2),f:NOTE(p.root,deg+m)*(p.pattern==='travel'?1:1),d:p.pattern==='broken'?bar*.9:beat*1.8,g:p.gain*.75,type:p.pattern==='strum'?'triangle':p.wave,kind:'tone'});
    if(p.drums)for(let i=0;i<8;i++){const tt=t0+i*beat/2;if(i%4===0)out.push({t:tt,f:110,d:.18,g:.35,type:'sine',kind:'kick'});out.push({t:tt,f:0,d:.05,g:i%2?.05:.08,type:'noise',kind:'hat'});}
  }
  return out.filter(n=>n.t<duration).map(n=>Object.assign(n,{d:Math.min(n.d,Math.max(.02,duration-n.t))}));
}
/* Schedule a piece (or a decoded AudioBuffer) on an AudioContext into `dest`, with a fade-out at the end. */
function scheduleSoundtrack(ac,dest,{id,buffer,startAt,duration,volume=1}){
  const master=ac.createGain(),nodes=[];master.connect(dest);
  const start=startAt!=null?startAt:ac.currentTime+.05,end=start+duration;
  master.gain.setValueAtTime(volume,start);master.gain.setValueAtTime(volume,Math.max(start,end-1.8));master.gain.linearRampToValueAtTime(0.0001,end);
  if(buffer){const src=ac.createBufferSource();src.buffer=buffer;src.loop=true;src.connect(master);src.start(start);src.stop(end+.05);nodes.push(src);}
  else{
    let noise=null;
    const notes=soundtrackNotes(id,duration);
    if(notes.some(n=>n.type==='noise')){noise=ac.createBuffer(1,Math.round(ac.sampleRate*.06),ac.sampleRate);const ch=noise.getChannelData(0);let s=7;for(let i=0;i<ch.length;i++){s=(s*1103515245+12345)&0x7fffffff;ch[i]=(s/0x7fffffff*2-1)*(1-i/ch.length);}}
    for(const n of notes){
      const at=start+n.t,g=ac.createGain();g.connect(master);
      g.gain.setValueAtTime(0.0001,at);g.gain.exponentialRampToValueAtTime(Math.max(.0002,n.g),at+(n.kind==='tone'?.015:.004));g.gain.exponentialRampToValueAtTime(.0001,at+n.d);
      if(n.type==='noise'){const s=ac.createBufferSource(),hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=7000;s.buffer=noise;s.connect(hp).connect(g);s.start(at);s.stop(at+n.d+.02);nodes.push(s);}
      else{const o=ac.createOscillator();o.type=n.type;o.frequency.setValueAtTime(n.f,at);if(n.kind==='kick')o.frequency.exponentialRampToValueAtTime(45,at+n.d);o.connect(g);o.start(at);o.stop(at+n.d+.02);nodes.push(o);}
    }
  }
  return{stop(){for(const n of nodes){try{n.stop();}catch(e){/* already stopped */}}try{master.disconnect();}catch(e){/* ignore */}}};
}

/* MP4 first when the browser can record it, then WebM. */
function pickMimeType(isSupported){
  const list=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1,mp4a','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
  for(const m of list){try{if(isSupported(m))return m;}catch(e){/* keep looking */}}
  return'';
}
const extFor=mime=>/mp4/.test(mime)?'mp4':'webm';
function safeFileName(s){return(String(s||'').replace(/[\\/:*?"<>|\x00-\x1f]/g,'').replace(/^[.\s]+|[.\s]+$/g,'').slice(0,80))||'story';}

/* ---------- drawing ---------- */
const ease=x=>1-Math.pow(1-x,3);
function cover(g,img,W,H,scale=1,dx=0,dy=0){const iw=img.width,ih=img.height;if(!iw||!ih)return;const s=Math.max(W/iw,H/ih)*scale,w=iw*s,h=ih*s;g.drawImage(img,(W-w)/2+dx,(H-h)/2+dy,w,h);}
function paper(g,W,H){const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,'#fbf3e6');gr.addColorStop(1,'#f0dcc2');g.fillStyle=gr;g.fillRect(0,0,W,H);}
function wrapLines(g,text,maxW){const out=[];let line='';for(const ch of Array.from(String(text||''))){const test=line+ch;if(g.measureText(test).width>maxW&&line){out.push(line);line=ch.trimStart();}else line=test;}if(line)out.push(line);return out.slice(0,3);}
const FONT='"Noto Serif TC","Source Han Serif TC","PingFang TC","Songti TC",Georgia,serif';
function card(g,W,H,title,sub,alpha,bg){
  g.save();if(bg){g.globalAlpha=.55*alpha;try{g.filter='blur(14px)';}catch(e){/* no filter */}cover(g,bg,W,H,1.08);g.filter='none';}
  g.globalAlpha=alpha;const m=Math.min(W,H),bw=Math.min(W*.84,m*1.1),fs=Math.round(m*.068);g.font='700 '+fs+'px '+FONT;
  const lines=wrapLines(g,title,bw-m*.12),bh=lines.length*fs*1.35+m*.2+(sub?m*.05:0);
  g.fillStyle='rgba(255,253,249,.93)';g.shadowColor='rgba(120,72,30,.35)';g.shadowBlur=m*.05;g.shadowOffsetY=m*.012;
  g.fillRect((W-bw)/2,(H-bh)/2,bw,bh);g.shadowColor='transparent';
  g.fillStyle='#c8643c';g.fillRect(W/2-m*.06,(H-bh)/2+m*.05,m*.12,m*.008);
  g.fillStyle='#3b2a1e';g.textAlign='center';g.textBaseline='middle';
  let y=(H-bh)/2+m*.1+fs*.7;for(const l of lines){g.fillText(l,W/2,y);y+=fs*1.35;}
  if(sub){g.font='500 '+Math.round(m*.032)+'px '+FONT;g.fillStyle='#7a6553';g.fillText(sub,W/2,y-fs*.2+m*.02);}
  g.restore();
}
function polaroid(g,img,W,H,rot,dx,alpha){
  if(!img)return;g.save();g.globalAlpha=alpha;const m=Math.min(W,H),maxW=W*.8,maxH=H*.78,iw=img.width,ih=img.height,s=Math.min((maxW-m*.06)/iw,(maxH-m*.16)/ih),w=iw*s,h=ih*s,fw=w+m*.06,fh=h+m*.16;
  g.translate(W/2+dx,H/2);g.rotate(rot);g.shadowColor='rgba(80,48,20,.45)';g.shadowBlur=m*.04;g.shadowOffsetY=m*.015;g.fillStyle='#fffdf9';g.fillRect(-fw/2,-fh/2,fw,fh);g.shadowColor='transparent';
  g.drawImage(img,-w/2,-fh/2+m*.03,w,h);g.restore();
}
/* Warm sepia wash and a soft dark vignette for nostalgic films. */
function vintage(g,W,H,alpha=1){
  g.save();g.globalAlpha=alpha;g.fillStyle='rgba(150,96,40,.13)';g.fillRect(0,0,W,H);
  const m=Math.max(W,H),gr=g.createRadialGradient(W/2,H/2,m*.28,W/2,H/2,m*.72);gr.addColorStop(0,'rgba(40,22,8,0)');gr.addColorStop(1,'rgba(40,22,8,.5)');g.fillStyle=gr;g.fillRect(0,0,W,H);g.restore();
}
/* The year/date progression at the bottom, the current photo's date highlighted; a film-style date stamp in the corner. */
function drawStamps(g,W,H,stamps,index,progress){
  const tl=stampTimeline(stamps,index);if(!tl.labels.length)return;
  const m=Math.min(W,H),fs=Math.round(m*.036),sep='  →  ';let from=0,labels=tl.labels;
  if(labels.length>6){from=Math.max(0,Math.min(labels.length-6,tl.current-2));labels=labels.slice(from,from+6);}
  g.save();g.font='600 '+fs+'px '+FONT;g.textBaseline='middle';g.textAlign='left';
  const widths=labels.map(l=>g.measureText(l).width),sw=g.measureText(sep).width,total=widths.reduce((a,b)=>a+b,0)+sw*(labels.length-1),padX=fs*.9,bw=Math.min(W*.94,total+padX*2),bh=fs*2,x0=(W-bw)/2,y=H-bh-m*.04;
  g.fillStyle='rgba(40,24,12,.58)';g.fillRect(x0,y,bw,bh);
  let x=(W-total)/2;const cy=y+bh/2,pulse=.75+.25*Math.min(1,(progress||0)*3);
  labels.forEach((l,i)=>{const on=i+from===tl.current;g.fillStyle=on?'rgba(255,217,138,'+pulse+')':'rgba(255,240,220,.62)';g.font=(on?'800 ':'500 ')+fs+'px '+FONT;g.fillText(l,x,cy);x+=widths[i];if(i<labels.length-1){g.fillStyle='rgba(255,240,220,.5)';g.font='500 '+fs+'px '+FONT;g.fillText(sep,x,cy);x+=sw;}});
  const cur=stamps[Math.max(0,Math.min(stamps.length-1,index))];
  if(cur){g.font='700 '+Math.round(m*.05)+'px "Courier New",ui-monospace,monospace';g.textAlign='right';g.textBaseline='top';g.shadowColor='rgba(255,120,30,.55)';g.shadowBlur=m*.012;g.fillStyle='rgba(255,159,64,.92)';g.fillText(cur,W-m*.05,m*.05);}
  g.restore();
}
/* Draw one frame. slides: [{img}]; opts: {transition, title, subtitle, outro, brand, nostalgic, stamps}. */
function drawFrame(g,W,H,plan,t,slides,opts){
  const f=frameAt(t,plan),tr=opts.transition||'crossfade',warm=!!opts.nostalgic||tr==='thenNowWipe';
  paper(g,W,H);
  const drawSlide=(i,local,alpha,incoming)=>{
    const s=slides[i];if(!s||!s.img)return;const p=Math.min(1,Math.max(0,local/plan.slide));
    if(tr==='thenNowWipe'){
      if(!incoming){g.save();g.globalAlpha=alpha>=1?1:alpha;cover(g,s.img,W,H,1.02+.04*p);g.restore();return;}
      // curtain: the next photo is revealed from the left behind a warm vintage divider
      const x=W*ease(f.mix);g.save();g.beginPath();g.rect(0,0,x,H);g.clip();cover(g,s.img,W,H,1.02);g.restore();
      g.save();const m=Math.min(W,H);g.shadowColor='rgba(60,30,10,.6)';g.shadowBlur=m*.03;g.fillStyle='#f3d9a4';g.fillRect(x-m*.004,0,m*.008,H);g.shadowColor='transparent';
      g.fillStyle='#c8643c';g.beginPath();g.arc(x,H/2,m*.022,0,Math.PI*2);g.fill();g.fillStyle='#fff6e6';g.beginPath();g.arc(x,H/2,m*.009,0,Math.PI*2);g.fill();g.restore();
      return;
    }
    if(tr==='polaroid'){const rot=(i%2?1:-1)*.035;const dx=incoming?W*(1-ease(f.mix)):(f.mix?-W*.08*ease(f.mix):0);polaroid(g,s.img,W,H,rot,dx,incoming?1:alpha);}
    else if(tr==='kenburns'){g.save();g.globalAlpha=alpha;const dir=i%2?1:-1;cover(g,s.img,W,H,1.02+.12*p,dir*W*.03*(p-.5),dir*H*.015*(p-.5));g.restore();}
    else{g.save();g.globalAlpha=alpha;cover(g,s.img,W,H,1.02);g.restore();}
  };
  const first=slides[0]&&slides[0].img,last=slides.length?slides[slides.length-1].img:null;
  if(f.phase==='intro'){
    const a=Math.min(1,f.local/.6)*(1-f.mix);card(g,W,H,opts.title,opts.subtitle,a,first);
    if(f.mix>0&&slides.length)drawSlide(0,0,f.mix,true);
  }else if(f.phase==='slide'){
    drawSlide(f.index,f.local,tr==='polaroid'?1:1,false);
    if(f.mix>0){if(f.index+1<slides.length){if(tr==='polaroid'||tr==='thenNowWipe')drawSlide(f.index+1,0,1,true);else drawSlide(f.index+1,f.mix*plan.trans,f.mix,true);}else{g.save();g.globalAlpha=f.mix;paper(g,W,H);g.restore();}}
    if(warm)vintage(g,W,H);
    if(opts.stamps&&opts.stamps.length)drawStamps(g,W,H,opts.stamps,f.mix>.5&&f.index+1<slides.length?f.index+1:f.index,f.mix>.5?f.mix-.5:f.progress);
  }else if(f.phase==='outro'||f.phase==='end'){
    const a=f.phase==='end'?1:Math.min(1,f.local/.6);card(g,W,H,opts.outro,opts.brand||BRAND,a,last);
    if(warm)vintage(g,W,H,.6*a);
  }
  return f;
}

/* ---------- studio dialog ---------- */
const mk=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const btn=(cls,text,aria)=>{const b=mk('button',cls,text);b.type='button';if(aria)b.setAttribute('aria-label',aria);return b;};
function field(labelText,control){const l=mk('label','sv-field');l.append(mk('span','',labelText),control);return l;}
function select(entries,value){const s=mk('select');for(const [v,text] of entries){const o=mk('option','',text);o.value=v;s.append(o);}s.value=value;return s;}

/* ctx: t, items, title, dateStart, scoreOf, loadImage(it) -> Promise<image>, drawThumb(canvas, it), toast(msg), fallbackTitle */
function openStudio(dlg,ctx){
  if(!dlg||!ctx)return null;
  const t=ctx.t,ac0=new AbortController(),sig={signal:ac0.signal};
  const nostalgic=!!ctx.nostalgicCompare,planned=planStoryVideo(ctx.items,{scoreOf:ctx.scoreOf,nostalgicCompare:nostalgic,title:ctx.title,dateStart:ctx.dateStart,fallbackTitle:ctx.fallbackTitle||'',t});
  const brandText=t('appName'),brand=brandText&&brandText!=='appName'?brandText:BRAND;
  let rows=planned.candidates,aspect='16:9',transition=planned.transition,music=planned.music,muted=false,slide=3.5,customBuffer=null,audio=null,running=null,exporting=false;
  const images=new Map();
  dlg.replaceChildren();dlg.setAttribute('aria-labelledby','svHeading');
  const head=mk('div','sv-head'),h=mk('h3','',t('svTitle')),close=btn('btn sv-close',t('close'));h.id='svHeading';head.append(h,close);
  const local=mk('p','sv-local',t('svLocal'));
  const body=mk('div','sv-body'),left=mk('div','sv-left'),right=mk('div','sv-right');
  // photo list
  const listHead=mk('h4','',t('svPhotos')),list=mk('ol','sv-list'),count=mk('p','sv-count');count.setAttribute('aria-live','polite');
  // settings
  const titleIn=mk('input');titleIn.type='text';titleIn.value=planned.title;titleIn.maxLength=60;
  if(nostalgic)dlg.classList.add('sv-nostalgic');else dlg.classList.remove('sv-nostalgic');
  const outroIn=mk('input');outroIn.type='text';outroIn.value=defaultOutro(t);outroIn.maxLength=80;
  const trSel=select(Object.entries(TRANSITIONS).map(([k,v])=>[k,t(v)]),transition);
  const muSel=select(Object.entries(MUSIC_KEYS).map(([k,v])=>[k,t(v)]),music);
  const file=mk('input');file.type='file';file.accept='audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/mp4,audio/x-m4a,audio/aac,.mp3,.wav,.m4a';
  const fileField=field(t('svPickAudio'),file);fileField.hidden=true;
  const muteLab=mk('label','sv-check'),mute=mk('input');mute.type='checkbox';muteLab.append(mute,mk('span','',t('svMute')));
  const asSel=select(Object.entries(ASPECTS).map(([k,v])=>[k,t(v.key)]),aspect);
  const secSel=select(SLIDE_SECONDS.map(s=>[String(s),s+' s']),String(slide));
  const grid=mk('div','sv-grid');
  grid.append(field(t('svTitleLabel'),titleIn),field(t('svOutroLabel'),outroIn),field(t('svTransition'),trSel),field(t('svAspect'),asSel),field(t('svMusic'),muSel),field(t('svSeconds'),secSel),fileField,muteLab);
  left.append(grid,listHead,count,list);
  // preview
  const stage=mk('div','sv-stage'),canvas=mk('canvas','sv-canvas');canvas.setAttribute('role','img');canvas.setAttribute('aria-label',t('svPreview'));stage.append(canvas);
  const actions=mk('div','sv-actions'),preview=btn('btn btn-m',t('svPreview')),exp=btn('btn primary btn-story btn-l',t('svExport'));actions.append(preview,exp);
  const bar=mk('div','bar sv-bar'),fill=mk('i');bar.append(fill);bar.hidden=true;bar.setAttribute('role','progressbar');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.setAttribute('aria-label',t('svExport'));
  const status=mk('p','sv-status');status.setAttribute('role','status');
  right.append(stage,actions,bar,status);
  body.append(left,right);dlg.append(head,local,body);

  const chosen=()=>rows.filter(r=>r.include);
  const g=canvas.getContext('2d');
  function sizeCanvas(){const d=dimensionsFor(aspect);canvas.width=d.width;canvas.height=d.height;stage.dataset.aspect=aspect;}
  function opts(){const sel=chosen(),ts=sel.map(r=>timeOf(r.item)).filter(Boolean),a=ts.length?dateKey(Math.min(...ts)):'',b=ts.length?dateKey(Math.max(...ts)):'';
    const stamps=nostalgic?sel.map(r=>dateStamp(timeOf(r.item))):null;
    return{transition,nostalgic,stamps,brand,title:titleIn.value.trim()||(nostalgic?nostalgicTitle(sel.map(r=>r.item),t):defaultTitle({items:sel.map(r=>r.item)},ctx.fallbackTitle||'')),subtitle:[a===b?a:a+' – '+b,t('svPhotoCount',{n:sel.length})].filter(Boolean).join(' · '),outro:outroIn.value.trim()};}
  function renderList(){
    list.replaceChildren();
    rows.forEach((r,i)=>{
      const li=mk('li','sv-item'+(r.include?' on':'')),lab=mk('label','sv-pick'),box=mk('input'),thumb=mk('canvas','sv-thumb'),meta=mk('span','sv-meta'),name=mk('span','sv-name',r.item.name||''),score=mk('span','score-badge',t('scoreN',{n:r.score}));
      box.type='checkbox';box.checked=r.include;box.setAttribute('aria-label',t('svInclude')+' '+(r.item.name||''));thumb.width=thumb.height=96;
      if(ctx.drawThumb)ctx.drawThumb(thumb,r.item);meta.append(name,score);lab.append(box,thumb,meta);
      const up=btn('btn-sm sv-move','↑',t('svUp')+' '+(r.item.name||'')),down=btn('btn-sm sv-move','↓',t('svDown')+' '+(r.item.name||''));up.disabled=i===0;down.disabled=i===rows.length-1;
      box.addEventListener('change',()=>{r.include=box.checked;li.classList.toggle('on',r.include);summary();stopPreview();drawStill();});
      up.addEventListener('click',()=>{rows=moveItem(rows,i,-1);renderList();stopPreview();drawStill();const b=list.children[i-1]&&list.children[i-1].querySelector('.sv-move');if(b)b.focus();});
      down.addEventListener('click',()=>{rows=moveItem(rows,i,1);renderList();stopPreview();drawStill();const b=list.children[i+1]&&list.children[i+1].querySelectorAll('.sv-move')[1];if(b)b.focus();});
      const moves=mk('span','sv-moves');moves.append(up,down);li.append(lab,moves);list.append(li);
    });
    summary();
  }
  function summary(){const n=chosen().length;count.textContent=t('svCount',{n,s:Math.round(planTimeline(n,{slide}).total)});exp.disabled=preview.disabled=!n||exporting;}
  async function loadAll(){
    const sel=chosen(),out=[];
    for(const r of sel){if(!images.has(r.item.id)){try{images.set(r.item.id,await ctx.loadImage(r.item));}catch(e){images.set(r.item.id,null);}}out.push({img:images.get(r.item.id)});}
    return out.filter(s=>s.img);
  }
  async function drawStill(){sizeCanvas();const slides=await loadAll();if(running)return;const plan=planTimeline(slides.length,{slide});drawFrame(g,canvas.width,canvas.height,plan,plan.intro*.6,slides,opts());}
  function ensureAudio(){if(audio&&audio.state!=='closed')return audio;const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)return null;try{audio=new AC();}catch(e){audio=null;}return audio;}
  function stopPreview(){if(!running)return;running.stop();running=null;preview.textContent=t('svPreview');}
  function tickLoop(fn){let alive=true;const step=()=>{if(!alive)return;if(fn()===false){alive=false;return;}if(typeof document!=='undefined'&&document.hidden)setTimeout(step,33);else requestAnimationFrame(step);};step();return()=>{alive=false;};}
  async function play({record}){
    const slides=await loadAll();if(!slides.length){if(ctx.toast)ctx.toast(t('svNoPhotos'));return null;}
    sizeCanvas();const plan=planTimeline(slides.length,{slide}),o=opts(),ac=ensureAudio();let snd=null,dest=null;
    if(ac&&ac.state==='suspended')try{await ac.resume();}catch(e){/* stays silent */}
    const wantMusic=ac&&!muted&&music!=='none'&&(music!=='custom'||customBuffer);
    const start=ac?ac.currentTime+.08:0,t0=performance.now()+80;
    if(record&&ac)dest=ac.createMediaStreamDestination();
    if(wantMusic)snd=scheduleSoundtrack(ac,record?dest:ac.destination,{id:music,buffer:music==='custom'?customBuffer:null,startAt:start,duration:plan.total});
    const clock=()=>ac?ac.currentTime-start:(performance.now()-t0)/1000;
    let stopLoop=null,done=false;const handle={plan,dest,stop(){done=true;if(stopLoop)stopLoop();if(snd)snd.stop();}};
    const finished=new Promise(res=>{handle.resolve=res;});
    stopLoop=tickLoop(()=>{if(done)return false;const now=Math.max(0,clock());drawFrame(g,canvas.width,canvas.height,plan,now,slides,o);if(handle.onFrame)handle.onFrame(now/plan.total);if(now>=plan.total){done=true;if(snd)snd.stop();handle.resolve(true);return false;}return true;});
    handle.finished=finished;return handle;
  }
  preview.addEventListener('click',async()=>{
    if(running){stopPreview();drawStill();return;}
    preview.textContent=t('svStop');const h=await play({record:false});if(!h){preview.textContent=t('svPreview');return;}
    running=h;h.finished.then(()=>{if(running===h){running=null;preview.textContent=t('svPreview');}});
  },sig);
  exp.addEventListener('click',async()=>{
    if(exporting)return;stopPreview();
    if(typeof MediaRecorder!=='function'||typeof canvas.captureStream!=='function'){status.textContent=t('svUnsupported');return;}
    const mime=pickMimeType(m=>MediaRecorder.isTypeSupported(m));
    exporting=true;summary();bar.hidden=false;fill.style.width='0%';status.textContent=t('svLoading');
    try{
      sizeCanvas();const stream=canvas.captureStream(30),chunks=[];
      const h=await play({record:true});if(!h)throw new Error(t('svNoPhotos'));
      if(h.dest)for(const tr of h.dest.stream.getAudioTracks())stream.addTrack(tr);
      const rec=new MediaRecorder(stream,mime?{mimeType:mime,videoBitsPerSecond:5000000}:{videoBitsPerSecond:5000000});
      running=h;rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
      const stopped=new Promise(res=>{rec.onstop=res;});
      rec.start(250);
      h.onFrame=p=>{const pct=Math.min(100,Math.round(p*100));fill.style.width=pct+'%';bar.setAttribute('aria-valuenow',String(pct));status.textContent=t('svExporting',{p:pct});};
      const ok=await Promise.race([h.finished,new Promise(res=>{h.cancel=()=>res(false);})]);
      if(rec.state!=='inactive')rec.stop();await stopped;stream.getTracks().forEach(tr=>tr.stop());running=null;
      if(ok&&chunks.length){
        const type=(rec.mimeType||mime||'video/webm').split(';')[0],blob=new Blob(chunks,{type}),url=URL.createObjectURL(blob),a=mk('a');
        a.href=url;a.download=safeFileName(titleIn.value)+'.'+extFor(type);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
        status.textContent=t('svDone',{type:extFor(type).toUpperCase()});
      }
    }catch(e){status.textContent=t('svFail',{e:String(e&&e.message||e)});}
    finally{exporting=false;bar.hidden=true;summary();}
  },sig);
  trSel.addEventListener('change',()=>{transition=trSel.value;stopPreview();drawStill();},sig);
  asSel.addEventListener('change',()=>{aspect=asSel.value;stopPreview();drawStill();},sig);
  secSel.addEventListener('change',()=>{slide=+secSel.value;summary();stopPreview();},sig);
  titleIn.addEventListener('input',()=>{if(!running)drawStill();},sig);
  outroIn.addEventListener('input',()=>{stopPreview();},sig);
  muSel.addEventListener('change',()=>{music=muSel.value;fileField.hidden=music!=='custom';if(music==='custom'&&!customBuffer)file.click();stopPreview();},sig);
  mute.addEventListener('change',()=>{muted=mute.checked;stopPreview();},sig);
  file.addEventListener('change',async()=>{
    const f=file.files&&file.files[0];if(!f)return;const ac=ensureAudio();
    try{if(!ac)throw new Error('no audio');const buf=await f.arrayBuffer();customBuffer=await new Promise((res,rej)=>{const p=ac.decodeAudioData(buf,res,rej);if(p&&p.then)p.then(res,rej);});status.textContent=f.name;}
    catch(e){customBuffer=null;music='none';muSel.value='none';fileField.hidden=true;status.textContent=t('svAudioFail');}
  },sig);
  close.addEventListener('click',()=>dlg.close(),sig);
  dlg.addEventListener('close',()=>{dlg.classList.remove('sv-nostalgic');if(running){if(running.cancel)running.cancel();running.stop();running=null;}ac0.abort();for(const im of images.values())if(im&&im.close)try{im.close();}catch(e){/* ignore */}images.clear();if(audio)audio.close().catch(()=>{});audio=null;if(ctx.onClose)ctx.onClose();},{once:true});
  renderList();sizeCanvas();
  if(!dlg.open)dlg.showModal();
  drawStill();
  return{get rows(){return rows;},chosen};
}

return{ASPECTS,TRANSITIONS,MUSIC_KEYS,SOUNDTRACKS,SLIDE_SECONDS,BRAND,timeOf,dimensionsFor,defaultCount,curateStory,defaultTitle,defaultOutro,nostalgicTitle,dateStamp,stampTimeline,planStoryVideo,moveItem,planTimeline,frameAt,soundtrackNotes,scheduleSoundtrack,pickMimeType,extFor,safeFileName,drawFrame,renderFrame:drawFrame,openStudio,openStoryVideoDialog:openStudio};
});
