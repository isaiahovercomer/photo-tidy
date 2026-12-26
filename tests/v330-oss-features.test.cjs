const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const C=require('../curation-tools.js'),L=require('../local-ai-search.js'),V=require('../story-video.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function appI18n(){const src=read('app.js'),start=src.indexOf('const I18N = {'),end=src.indexOf('\n};\n',start)+4;const extra=src.split('\n').filter(l=>/^(Object\.assign\(I18N|for \(const \[lang, text\]|I18N\.en\.iosStepFiles)/.test(l)).join('\n');const ctx={};vm.runInNewContext(src.slice(start,end).replace('const I18N','var I18N')+'\n'+extra,ctx);return ctx.I18N;}
const NEW_FILES=['curation-tools.js','local-ai-search.js','story-video.js'];
const day=(y,m,d,h=12)=>new Date(y,m-1,d,h).getTime();
const HIST={warm:[0,0,.05,.1,.15,.2,.25,.25, 0,.05,.15,.25,.25,.2,.1,0, .2,.3,.25,.15,.1,0,0,0],blue:[.2,.3,.25,.15,.1,0,0,0, 0,.1,.2,.3,.2,.1,.1,0, 0,0,.05,.1,.15,.2,.25,.25],green:[.2,.3,.2,.15,.1,.05,0,0, 0,0,.1,.2,.3,.2,.1,.1, .2,.3,.2,.15,.1,.05,0,0],grey:[.125,.125,.125,.125,.125,.125,.125,.125, .125,.125,.125,.125,.125,.125,.125,.125, .125,.125,.125,.125,.125,.125,.125,.125],flat:[0,0,0,1,0,0,0,0, 0,0,0,1,0,0,0,0, 0,0,0,1,0,0,0,0]};
const grad=()=>Array.from({length:256},(_,i)=>{const x=i%16,y=Math.floor(i/16);return x<6&&y<6?230:40+((x+y)%3)*8;});
const photo=(o={})=>Object.assign({id:Math.random(),name:'p.jpg',path:'p.jpg',kind:'photo',w:4032,h:3024,size:3e6,sharp:420,luminance:125,histogram:HIST.warm,gray:grad(),mtime:day(2026,12,24)},o);

/* 1. aesthetic scoring */
test('美學評分：5 項子分數與 0–100 總分、可重現',()=>{
 const s=C.scoreAesthetic(photo());
 assert.deepEqual(C.SUB_KEYS,['sharpness','exposure','color','contrast','composition']);
 for(const k of ['total',...C.SUB_KEYS]){assert.ok(Number.isInteger(s[k]),k);assert.ok(s[k]>=0&&s[k]<=100,k+'='+s[k]);}
 assert.deepEqual(C.scoreAesthetic(photo({id:1})),C.scoreAesthetic(photo({id:2})),'deterministic');
 assert.equal(Math.round(Object.entries(C.WEIGHTS).reduce((a,[,w])=>a+w,0)*100),100,'weights sum to 1');
 const empty=C.scoreAesthetic({});for(const k of ['total',...C.SUB_KEYS])assert.ok(empty[k]>=0&&empty[k]<=100);
 const extreme=C.scoreAesthetic({sharp:1e12,luminance:9999,histogram:Array(24).fill(1e9),gray:Array(256).fill(0).map((_,i)=>i%2?255:0),w:1e6,h:1,faces:Array(50).fill({area:.9,score:2})});
 for(const k of ['total',...C.SUB_KEYS])assert.ok(extreme[k]>=0&&extreme[k]<=100,'clamped '+k);
});
test('美學評分：清晰勝過模糊、曝光、色彩、對比各自有反應',()=>{
 const sharp=C.scoreAesthetic(photo({sharp:800})),blurry=C.scoreAesthetic(photo({sharp:4}));
 assert.ok(sharp.sharpness>=90&&blurry.sharpness<=5,'sharpness spread');assert.ok(sharp.total>blurry.total+15,'total follows sharpness');
 assert.ok(C.exposureScore(125,HIST.warm)>C.exposureScore(18,HIST.warm)+50,'dark photo loses exposure');
 assert.ok(C.exposureScore(125,HIST.warm)>C.exposureScore(245,HIST.warm)+50,'blown-out photo loses exposure');
 assert.ok(C.colorScore(HIST.warm)>C.colorScore(HIST.grey)+30,'colourful beats grey');
 assert.ok(C.contrastScore(grad())>C.contrastScore(Array(256).fill(128))+40,'flat image has low contrast');
 assert.equal(C.contrastScore(Array(256).fill(128)),0);
});
test('美學評分：構圖三分法與人臉加分',()=>{
 const none=C.scoreAesthetic(photo({faces:[]})),face=C.scoreAesthetic(photo({faces:[{area:.08,score:.95}]})),group=C.scoreAesthetic(photo({faces:[{area:.05,score:.9},{area:.04,score:.9},{area:.04,score:.9}]}));
 assert.ok(face.composition>none.composition+8,'face bonus');assert.ok(group.composition>=face.composition,'more faces never lower');
 const c=C.detailCentroid(grad());assert.ok(c&&c.x<.5&&c.y<.5,'detail sits top-left');
 const thirds=C.compositionScore(photo({gray:grad()})),flat=C.compositionScore(photo({gray:Array(256).fill(90)}));assert.ok(thirds>flat,'subject on a thirds point beats a flat frame');
 assert.ok(C.compositionScore(photo({w:1080,h:4000}))<C.compositionScore(photo({w:4000,h:3000})),'long screenshot ratio penalised');
});
test('美學評分：createScorer 在人臉補上後重算，rankTopPicks 依分數排序並略過已移除',()=>{
 const scoreOf=C.createScorer(),it=photo({id:7});const a=scoreOf(it);assert.equal(scoreOf(it),a,'memo hit');
 it.faces=[{area:.1,score:.9}];assert.ok(scoreOf(it).composition>a.composition,'rescored');
 const items=[photo({id:1,sharp:5}),photo({id:2,sharp:900}),photo({id:3,sharp:200}),photo({id:4,sharp:999,gone:true}),photo({id:5,err:true})];
 const top=C.rankTopPicks(items,{limit:2});assert.deepEqual(top.map(r=>r.item.id),[2,3]);assert.deepEqual(top.map(r=>r.rank),[1,2]);assert.ok(top[0].score.total>=top[1].score.total);
});

/* 2. memories */
test('那年今日：往年同月同日 → 往年同月 → 精選回憶',()=>{
 const now=day(2026,12,24,9),a=photo({id:'a',mtime:day(2023,12,24)}),b=photo({id:'b',mtime:day(2024,12,24)}),c=photo({id:'c',mtime:day(2025,12,3)}),d=photo({id:'d',mtime:day(2026,12,24)}),e=photo({id:'e',mtime:day(2025,7,24)});
 const m1=C.selectMemories([a,b,c,d,e],{now});assert.equal(m1.mode,'onThisDay');assert.deepEqual(m1.items.map(x=>x.id),['b','a']);assert.deepEqual(m1.years,[2024,2023]);
 const m2=C.selectMemories([c,d,e],{now});assert.equal(m2.mode,'sameMonth');assert.deepEqual(m2.items.map(x=>x.id),['c']);assert.equal(m2.month,12);
 const exif=photo({id:'x',mtime:day(2026,1,1),exif:{dateTime:day(2022,12,24)}});assert.equal(C.selectMemories([exif],{now}).mode,'onThisDay','EXIF date wins over file time');
 const same=Array.from({length:15},(_,i)=>photo({id:'s'+i,sharp:2*Math.pow(1.45,i),mtime:now}));const m3=C.selectMemories(same,{now,limit:8});
 assert.equal(m3.mode,'highlights');assert.equal(m3.items.length,8);assert.equal(m3.items[0].id,'s14','best first');
 assert.equal(C.selectMemories([],{now}).mode,'empty');assert.equal(C.selectMemories([photo({gone:true,mtime:day(2020,12,24)})],{now}).mode,'empty');
});

/* 3. culling */
test('極速挑片：保留／待刪除／收藏、復原堆疊與完成摘要',()=>{
 const s=C.createCullSession([1,2,3,4,2]);assert.equal(s.total,4,'duplicates dropped');assert.equal(s.current(),1);assert.equal(s.position,1);assert.equal(s.canUndo,false);
 assert.deepEqual(s.act('keep'),{id:1,kind:'keep'});s.act('trash');s.act('fav');assert.equal(s.current(),4);
 assert.equal(s.undo(),3);assert.equal(s.current(),3);assert.equal(s.decisions.has(3),false);
 s.act('trash');assert.equal(s.act('bogus'),null);s.act('keep');assert.equal(s.done,true);assert.equal(s.current(),null);assert.equal(s.act('keep'),null,'nothing after the end');
 assert.deepEqual(s.summary(),{keep:[1,4],trash:[2,3],fav:[],remaining:0,reviewed:4,total:4});
 s.undo();s.undo();assert.equal(s.current(),3);assert.equal(s.summary().remaining,2);
 const r=C.createCullSession([9]);r.act('trash');r.undo();r.undo();assert.equal(r.current(),9);r.act('fav');r.undo();r.act('keep');assert.deepEqual(r.summary().keep,[9]);
 assert.equal(C.createCullSession([]).done,true);
});
test('極速挑片：鍵盤與滑動對應',()=>{
 for(const [k,a] of [['ArrowLeft','trash'],['x','trash'],['X','trash'],['ArrowRight','keep'],[' ','keep'],['ArrowUp','fav'],['f','fav'],['F','fav'],['z','undo'],['Z','undo'],['Escape','close'],['q',null]])assert.equal(C.cullActionForKey(k),a,k);
 assert.equal(C.swipeAction(-120,10),'trash');assert.equal(C.swipeAction(120,-10),'keep');assert.equal(C.swipeAction(10,-140),'fav');assert.equal(C.swipeAction(30,20),null);assert.equal(C.swipeAction(5,140),null,'swipe down does nothing');
});
test('幻燈片控制器：播放、速度、循環與停止',()=>{
 const timers=[];const shown=[];const ctl=C.createSlideshowController({count:3,interval:3000,onChange:i=>shown.push(i),setTimer:(f,ms)=>{timers.push({f,ms});return timers.length;},clearTimer:()=>{}});
 ctl.show(0);ctl.play();assert.equal(ctl.playing,true);const last=()=>timers[timers.length-1];assert.equal(last().ms,3000);
 last().f();assert.equal(ctl.index,1);last().f();last().f();assert.equal(ctl.index,0,'loops');
 ctl.setSpeed(8000);assert.equal(ctl.interval,8000);assert.equal(last().ms,8000);ctl.setSpeed(1234);assert.equal(ctl.interval,8000,'only 3/5/8 s');
 ctl.prev();assert.equal(ctl.index,2);ctl.toggle();assert.equal(ctl.playing,false);ctl.destroy();assert.deepEqual(C.SPEEDS,[3000,5000,8000]);
});
test('EXIF 摘要：日期、解析度、大小、相機',()=>{
 const rows=C.exifRows(photo({exif:{dateTime:day(2025,5,1),make:'Apple',model:'iPhone 15 Pro',iso:100,lensModel:'Main'}}),{fmtBytes:n=>n+'B',dateLabel:()=>'2025-05-01'});
 assert.deepEqual(rows.map(r=>r[0]),['exifDate','exifRes','exifSize','exifCamera','exifLens']);assert.match(rows[1][1],/4032 × 3024 \(12\.2 MP\)/);assert.match(rows[3][1],/Apple iPhone 15 Pro · ISO 100/);
 assert.deepEqual(C.exifRows({}).length,0);
});

/* 4. story video */
test('故事短片：依美學評分挑 6–12 張、照時間排序、可勾選與調整順序',()=>{
 const items=Array.from({length:20},(_,i)=>photo({id:i,name:'f'+i,sharp:10+i*50,mtime:day(2026,12,24,8)+(20-i)*60000}));
 const scoreOf=C.createScorer(),r=V.curateStory(items,{scoreOf});assert.equal(r.ids.length,12);
 const chosen=r.candidates.filter(x=>x.include);assert.equal(chosen.length,12);
 for(let i=1;i<chosen.length;i++)assert.ok(V.timeOf(chosen[i-1].item)<=V.timeOf(chosen[i].item),'chronological');
 assert.ok(chosen.every(x=>x.item.id>=8),'the best twelve');assert.equal(r.candidates.length,20);assert.equal(r.candidates[12].include,false);
 assert.equal(V.curateStory(items.slice(0,4),{scoreOf}).ids.length,4);assert.equal(V.curateStory(items.slice(0,10),{scoreOf}).ids.length,6);
 assert.equal(V.curateStory([photo({kind:'video',poster:null}),photo({gone:true})]).ids.length,0,'videos without posters and removed items are skipped');
 assert.deepEqual(V.moveItem([1,2,3],0,1),[2,1,3]);assert.deepEqual(V.moveItem([1,2,3],0,-1),[1,2,3]);assert.deepEqual(V.moveItem([1,2,3],2,-1),[1,3,2]);
});
test('故事短片：畫面比例、片頭片尾預設、轉場與配樂選項',()=>{
 assert.deepEqual(V.dimensionsFor('16:9'),{width:1280,height:720});assert.deepEqual(V.dimensionsFor('9:16'),{width:720,height:1280});assert.deepEqual(V.dimensionsFor('1:1'),{width:1080,height:1080});assert.deepEqual(V.dimensionsFor('?'),{width:1280,height:720});
 assert.equal(V.defaultTitle({title:'台中相調',dateStart:day(2026,12,24)}),'2026-12-24 台中相調');
 assert.equal(V.defaultTitle({title:'2026-12-24 台中',dateStart:day(2026,12,24)}),'2026-12-24 台中');
 assert.equal(V.defaultTitle({items:[photo({mtime:day(2025,3,9)}),photo({mtime:day(2025,3,2)})]},'我們的故事'),'2025-03-02 我們的故事');
 assert.equal(V.defaultOutro(k=>'['+k+']'),'[svOutroDefault]');
 assert.deepEqual(Object.keys(V.TRANSITIONS),['crossfade','polaroid','kenburns','thenNowWipe']);assert.deepEqual(Object.keys(V.MUSIC_KEYS),['guitar','piano','travel','custom','none']);
 assert.deepEqual(Object.keys(V.SOUNDTRACKS),['guitar','piano','travel']);
});
test('故事短片：程序化配樂音符可重現、在長度內；時間軸與 MIME 選擇',()=>{
 for(const id of Object.keys(V.SOUNDTRACKS)){const n=V.soundtrackNotes(id,20);assert.ok(n.length>20,id);assert.deepEqual(n,V.soundtrackNotes(id,20),'deterministic '+id);assert.ok(n.every(x=>x.t>=0&&x.t<20&&x.t+x.d<=20.0001&&x.g>0),'inside '+id);assert.ok(n.filter(x=>x.kind==='tone').every(x=>x.f>40&&x.f<2000),'audible '+id);}
 assert.ok(V.soundtrackNotes('travel',10).some(x=>x.kind==='kick')&&V.soundtrackNotes('travel',10).some(x=>x.kind==='hat'),'travel has drums');
 assert.ok(!V.soundtrackNotes('piano',10).some(x=>x.kind!=='tone'),'piano has no drums');
 assert.ok(V.SOUNDTRACKS.travel.bpm>V.SOUNDTRACKS.guitar.bpm&&V.SOUNDTRACKS.guitar.bpm>V.SOUNDTRACKS.piano.bpm,'tempo fits each mood');
 assert.deepEqual(V.soundtrackNotes('nope',10),[]);
 const plan=V.planTimeline(6,{slide:3.5});assert.equal(plan.total,2.6+6*3.5+3);
 assert.equal(V.frameAt(1,plan).phase,'intro');assert.deepEqual([V.frameAt(2.6+3.5*2+1,plan).phase,V.frameAt(2.6+3.5*2+1,plan).index],['slide',2]);
 assert.ok(V.frameAt(2.6+3.5-.3,plan).mix>0,'blends into the next photo');assert.equal(V.frameAt(plan.outroStart+1,plan).phase,'outro');assert.equal(V.frameAt(plan.total+1,plan).phase,'end');
 assert.equal(V.pickMimeType(m=>m.startsWith('video/mp4')),'video/mp4;codecs=avc1.42E01E,mp4a.40.2');
 assert.equal(V.pickMimeType(m=>m==='video/webm;codecs=vp8,opus'),'video/webm;codecs=vp8,opus');assert.equal(V.pickMimeType(()=>false),'');assert.equal(V.pickMimeType(()=>{throw new Error('x');}),'');
 assert.equal(V.extFor('video/mp4'),'mp4');assert.equal(V.extFor('video/webm;codecs=vp9'),'webm');assert.equal(V.safeFileName('a/b:c?'),'abc');assert.equal(V.safeFileName(''),'story');
});
test('故事短片：音樂接到 MediaStreamAudioDestinationNode、MediaRecorder 與 captureStream(30)',()=>{
 const src=read('story-video.js');
 assert.match(src,/createMediaStreamDestination\(\)/);assert.match(src,/captureStream\(30\)/);assert.match(src,/new MediaRecorder\(/);assert.match(src,/decodeAudioData/);assert.match(src,/scheduleSoundtrack\(ac,record\?dest:ac\.destination/);
 // a fake AudioContext: every note ends up connected to the destination that was passed in
 const connected=[];const node=()=>({connect(x){connected.push(x);return x;},disconnect(){},start(){},stop(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},value:1},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){},value:0},type:''});
 const ac={currentTime:0,sampleRate:8000,createGain:node,createOscillator:node,createBiquadFilter:node,createBufferSource:node,createBuffer:(c,n)=>({getChannelData:()=>new Float32Array(n)})},dest={name:'dest'};
 const h=V.scheduleSoundtrack(ac,dest,{id:'travel',startAt:0,duration:8});assert.ok(connected.includes(dest),'master goes to the stream destination');h.stop();
});

/* 5. local AI search */
const sample=()=>[
 photo({id:'sunset',name:'IMG_1.jpg',histogram:HIST.warm,luminance:120,exif:{dateTime:day(2024,8,3,18),make:'SONY',model:'A7C'},w:4000,h:3000}),
 photo({id:'beach',name:'IMG_2.jpg',histogram:HIST.blue,luminance:150,categories:['landscape'],exif:{dateTime:day(2025,7,1,11)}}),
 photo({id:'person',name:'IMG_3.jpg',histogram:HIST.grey,luminance:110,faces:[{area:.1,score:.9}],w:3000,h:4000,mtime:day(2025,12,24)}),
 photo({id:'night',name:'IMG_4.jpg',histogram:HIST.grey,luminance:25,categories:['night_lowlight'],mtime:day(2023,1,5,22)}),
 photo({id:'blur',name:'IMG_5.jpg',histogram:HIST.grey,luminance:100,sharp:6,mtime:day(2023,2,1)}),
 photo({id:'food',name:'IMG_6.jpg',histogram:HIST.warm,luminance:60,categories:['food'],mtime:day(2022,6,1)}),
 photo({id:'plant',name:'garden.jpg',histogram:HIST.green,luminance:120,mtime:day(2022,4,1)}),
 photo({id:'gone',name:'gone.jpg',gone:true,categories:['food']})
];
const ids=r=>r.map(x=>x.item.id);
test('本機語意搜尋：中英文關鍵字、場景、人物、夜景、模糊、食物',()=>{
 const items=sample(),ctx={scoreOf:C.createScorer()};
 for(const [q,id] of [['夕陽','sunset'],['sunset','sunset'],['海邊','beach'],['beach','beach'],['人物','person'],['portrait','person'],['夜景','night'],['night','night'],['模糊','blur'],['blurry','blur'],['食物','food'],['food','food'],['植物','plant'],['夕阳','sunset']]){const r=L.semanticSearch(items,q,ctx);assert.ok(ids(r).includes(id),q+' → '+id+' got '+ids(r));assert.ok(!ids(r).includes('gone'));}
 assert.deepEqual(ids(L.semanticSearch(items,'海邊的夕陽',ctx)).slice(0,1).length,1);
 assert.equal(L.semanticSearch(items,'',ctx).length,0);
});
test('本機語意搜尋：日期、地點、人名、相機、檔名、色彩與方向',()=>{
 const items=sample(),ctx={scoreOf:C.createScorer(),placeOf:it=>it.id==='beach'?'墾丁':'',eventOf:it=>it.id==='food'?'2022-06-01 台中相調':'',peopleOf:it=>it.id==='person'?['阿嬤']:[]};
 assert.deepEqual(ids(L.semanticSearch(items,'2024',ctx)),['sunset']);assert.deepEqual(ids(L.semanticSearch(items,'2025年7月',ctx)),['beach']);
 assert.ok(ids(L.semanticSearch(items,'12月',ctx)).includes('person'));assert.deepEqual(ids(L.semanticSearch(items,'december 2025',ctx)),['person']);
 assert.deepEqual(ids(L.semanticSearch(items,'墾丁',ctx)),['beach']);assert.deepEqual(ids(L.semanticSearch(items,'阿嬤',ctx)),['person']);assert.deepEqual(ids(L.semanticSearch(items,'台中相調',ctx)),['food']);
 assert.deepEqual(ids(L.semanticSearch(items,'sony',ctx)),['sunset']);assert.deepEqual(ids(L.semanticSearch(items,'garden',ctx)),['plant']);
 assert.ok(ids(L.semanticSearch(items,'直式',ctx)).includes('person'));assert.ok(!ids(L.semanticSearch(items,'直式',ctx)).includes('sunset'));assert.ok(ids(L.semanticSearch(items,'橫式',ctx)).includes('sunset'));
 assert.ok(ids(L.semanticSearch(items,'綠色',ctx)).includes('plant'));assert.ok(ids(L.semanticSearch(items,'blue',ctx)).includes('beach'));
 assert.deepEqual(ids(L.semanticSearch(items,'人物 2025',ctx)),['person'],'AND across concept and date');
 const partial=L.semanticSearch(items,'夜景 sony',ctx);assert.equal(partial.partial,true,'no photo has both: partial matches');
 const p=L.parseQuery('海邊的夕陽 2024年8月 portrait');assert.deepEqual([p.concepts.sort(),p.year,p.month,p.text],[['beach','person','sunset'],2024,8,[]]);
 assert.equal(L.parseQuery('花蓮',{isKnownText:t=>t==='花蓮'}).concepts.length,0,'a place name is not split into concepts');
 assert.match(L.clipPrompt('海邊 夕陽'),/beach/);assert.match(L.clipPrompt('海邊 夕陽'),/sunset/);
});
test('本機 AI：初始化與面板建立時零下載，只有按下按鈕才載入模型；失敗時優雅降級',async()=>{
 const calls={importer:0,script:0};const origFetch=globalThis.fetch;let fetched=0;globalThis.fetch=()=>{fetched++;return Promise.reject(new Error('no'));};
 try{
  const mem=new Map(),store={get:async(s,k)=>mem.get(s+k),put:async(s,k,v)=>{mem.set(s+k,v);},entries:async()=>[]};
  const ai=L.createLocalAI({importer:async()=>{calls.importer++;throw new Error('CSP blocked');},loadScript:async()=>{calls.script++;throw new Error('offline');},store,TextDetector:null});
  await ai.init();assert.deepEqual(calls,{importer:0,script:0});assert.equal(fetched,0);assert.equal(ai.state.clip,'idle');
  assert.equal(await ai.loadClip(),false,'graceful');assert.equal(calls.importer,1);assert.equal(ai.state.clip,'failed');assert.match(ai.state.error,/CSP/);
  assert.equal(await ai.embedText('sunset'),null);
  const r=await ai.runOcr([{key:'k1',image:async()=>({})}]);assert.equal(r.failed,true);assert.equal(calls.script,1);assert.equal(ai.state.ocr,'failed');
  // TextDetector path: no download at all, text cached and searchable
  class TD{async detect(){return[{rawValue:'統一發票'},{rawValue:'NT$ 120'}];}}
  const ai2=L.createLocalAI({importer:async()=>{calls.importer++;},loadScript:async()=>{calls.script++;},store,TextDetector:TD});
  const res=await ai2.runOcr([{key:'r1',image:async()=>({close(){}})}]);assert.deepEqual([res.scanned,res.withText],[1,1]);assert.equal(mem.get('ocrr1'),'統一發票 NT$ 120');
  assert.deepEqual(L.ocrSearch([{id:1,path:'r1'},{id:2,path:'r2'}],'發票',it=>ai2.ocrOf(it.path)).map(x=>x.item.id),[1]);
  assert.deepEqual(calls,{importer:1,script:1},'no extra downloads');
  // a successful (fake) CLIP load reports progress and becomes ready
  const fakeModel=async()=>({text_embeds:{data:[1,0]},image_embeds:{data:[1,0]}});
  const mod={env:{},AutoTokenizer:{from_pretrained:async(m,o)=>{o.progress_callback({status:'progress',file:'a',loaded:5,total:10});return()=>({});}},CLIPTextModelWithProjection:{from_pretrained:async()=>fakeModel},AutoProcessor:{from_pretrained:async()=>async()=>({})},CLIPVisionModelWithProjection:{from_pretrained:async()=>fakeModel},RawImage:{fromURL:async()=>({})}};
  const prog=[];const ai3=L.createLocalAI({importer:async u=>{assert.equal(u,L.CLIP_CDN);return mod;},store});
  assert.equal(await ai3.loadClip(f=>prog.push(f)),true);assert.equal(ai3.state.clip,'ready');assert.ok(prog.includes(.5)&&prog.includes(1));
  await ai3.indexClip([{key:'x',url:async()=>'data:'}]);const sims=ai3.clipScores(await ai3.embedText('a photo of a sunset'));assert.ok(sims.get('x')>.99);
 }finally{globalThis.fetch=origFetch;}
 const app=read('app.js');assert.doesNotMatch(app,/loadClip|runOcr|indexClip/,'app.js never starts a model download itself');
 const src=read('local-ai-search.js');assert.match(src,/importer\(CLIP_CDN\)/);assert.match(src,/loadScript\(TESS_CDN\)/);assert.match(src,/TextDetector/);assert.match(src,/indexedDB\.open/);
 assert.match(L.CLIP_CDN,/^https:\/\/cdn\.jsdelivr\.net\//);assert.match(L.TESS_CDN,/^https:\/\/cdn\.jsdelivr\.net\//);
});

/* 6. i18n, wording, security, versions */
test('i18n：新字串三語齊全，繁中用字正確',()=>{
 const I=appI18n(),keys=new Set();
 for(const f of [...NEW_FILES,'app.js']){const src=read(f);const from=f==='app.js'?src.slice(src.indexOf('/* ---------- v3.3.0')):src;for(const m of from.matchAll(/\bt\('([A-Za-z0-9]+)'/g))keys.add(m[1]);}
 for(const v of [...Object.values(C.LABEL_KEYS),...Object.values(V.TRANSITIONS),...Object.values(V.MUSIC_KEYS),...Object.values(V.ASPECTS).map(a=>a.key),'cullStampTrash','cullStampKeep','cullStampFav','topPicks','memPlay','cullMode','storyBtn','aiTitle','slideshowAria','svTitle'])keys.add(v);
 assert.ok(keys.size>=100,'collected '+keys.size+' keys');
 for(const k of keys)for(const lang of ['zh','zh-Hans','en'])assert.ok(I[lang][k],lang+' missing '+k);
 for(const v of Object.values(I.zh))assert.doesNotMatch(String(v),/什麼|借著/);
 for(const f of [...NEW_FILES,'index.html','app.js','CHANGELOG.md'])assert.doesNotMatch(read(f),/什麼|借著/,f);
 for(const [k,v] of [['cullMode','極速挑片'],['cullTrash','← 移至待刪除'],['cullKeep','→ 保留下一張'],['cullFav','↑ 加入收藏'],['cullDone','完成挑片'],['memPlay','播放回憶幻燈片'],['topPicks','精選佳作'],['aiTitle','本機 AI 語意與文字搜圖（選用）'],['aiOcrBtn','掃描圖片內文字（OCR）'],['storyBtn','一鍵生成故事短片'],['svTitle','故事短片工作室'],['svCrossfade','柔焦淡入淡出 (Crossfade)'],['svPolaroid','拍立得滑入 (Polaroid Slide)'],['svKenburns','電影緩慢推鏡 (Ken Burns Zoom)'],['svGuitar','暖陽木吉他感溫柔旋律'],['svPiano','古典鋼琴慢板'],['svTravel','輕快旅行節奏'],['svNone','無背景音樂'],['svWide','16:9 橫式'],['svTall','9:16 直式短影音 (Reels/Shorts)'],['svSquare','1:1 方形']])assert.equal(I.zh[k],v,k);
 assert.match(I.zh.aiClipBtn,/載入進階 CLIP 語意模型/);assert.match(I.zh.cullUndo,/復原上一步（Z/);assert.match(I.zh.svCustom,/MP3\/WAV\/M4A/);
 for(const c of L.CONCEPTS)for(const lang of ['zh','zh-Hans','en'])assert.ok(c.label[lang],c.id+' '+lang);
});
test('安全：三個新檔案不用 innerHTML／eval／new Function，也沒有十字圖示',()=>{
 for(const f of NEW_FILES){const src=read(f);assert.doesNotMatch(src,/innerHTML|outerHTML|insertAdjacentHTML|document\.write/,f);assert.doesNotMatch(src,/\beval\(|new Function\(|setTimeout\(\s*['"`]/,f);assert.doesNotMatch(src,/[✝✞✚✛✜✠☩†‡]/,f);assert.doesNotMatch(src,/api[_-]?key|secret|token\s*[:=]\s*['"][A-Za-z0-9]/i,f);}
 const app=read('app.js'),block=app.slice(app.indexOf('/* ---------- v3.3.0'),app.indexOf('/* ---------- start ---------- */'));assert.ok(block.length>2000);assert.doesNotMatch(block,/innerHTML|outerHTML|insertAdjacentHTML|eval\(/);
 assert.doesNotMatch(read('index.html'),/[✝✞✚✛✜✠☩]/);
});
test('HTML：新面板、按鈕、對話框與腳本順序',()=>{
 const html=read('index.html');
 for(const id of ['memoriesCard','slideshowDlg','cullDlg','storyVideoDlg','cullModeBtn','batchStoryBtn','topPicksBtn','topPicksPanel','topPicksList','aiSearchPanel','lbScore','timelineSlideshow','picksSlideshow','picksCull','picksStory'])assert.match(html,new RegExp('id="'+id+'"'),id);
 for(const id of ['slideshowDlg','cullDlg','storyVideoDlg'])assert.match(html,new RegExp('<dialog id="'+id+'"'),id+' is a <dialog> so the quick bar hides while it is open');
 assert.match(html,/body:has\(dialog\[open\]\) \.quickbar/);
 const search=html.slice(html.indexOf('<section id="s-search"'),html.indexOf('</section>',html.indexOf('id="aiSearchPanel"')+60));assert.match(search,/id="aiSearchPanel"/);
 const tl=html.slice(html.indexOf('<section id="s-timeline"'),html.indexOf('<section id="s-picks"'));assert.match(tl,/id="memoriesCard"/);
 const bb=html.slice(html.indexOf('id="batchBar"'),html.indexOf('<main'));assert.match(bb,/id="cullModeBtn" class="btn btn-cull"/);assert.match(bb,/id="batchStoryBtn" class="btn btn-story"/);
 const app=html.indexOf('<script src="app.js" defer>');for(const f of NEW_FILES){const i=html.indexOf('<script src="'+f+'" defer>');assert.ok(i>0&&i<app,f+' loads before app.js');}
 const src=read('app.js');assert.match(src,/const ORDER = \[[^\]]*'picks'/);assert.match(src,/batchViews = new Set\(\[[^\]]*'picks'/);assert.match(src,/renderMemories\(\);/);assert.match(src,/renderLightboxScore\(it\)/);
});
test('版本：sw.js、health、CSP 與 CHANGELOG',()=>{
 // v3.4.0+ bumps the version; this test now checks that the v3.3.0 files stay cached and every version agrees
 const sw=read('sw.js'),v=read('app.js').match(/const VERSION = '(\d+\.\d+\.\d+)';/)[1];assert.match(sw,new RegExp("const CACHE = 'album-keeper-v"+v.replace(/\./g,'\\.')+"-"));for(const f of NEW_FILES)assert.match(sw,new RegExp("'"+f.replace('.','\\.')+"'"),f);
 assert.match(read('functions/api/health.ts'),new RegExp("version: '"+v.replace(/\./g,'\\.')+"'"));assert.match(read('CHANGELOG.md'),/^# v3\.3\.0/m);
 const csp=read('_headers').match(/Content-Security-Policy: (.*)/)[1];
 assert.match(csp,/script-src [^;]*https:\/\/cdn\.jsdelivr\.net/);assert.match(csp,/connect-src [^;]*https:\/\/huggingface\.co/);assert.doesNotMatch(csp,/'unsafe-eval'|script-src[^;]*\*/);assert.match(csp,/frame-ancestors 'none'/);assert.match(csp,/default-src 'self'/);
});
