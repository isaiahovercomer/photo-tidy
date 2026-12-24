/* 主恢復聚會行動自動分類 (v3.4.0): sorts an album into 12 church-life scenes with three local tiers —
   1) weekday/hour, folder and file-name keywords and simple visual signals (0 MB, instant);
   2) CLIP zero-shot prototypes, only when the person already turned CLIP on in local-ai-search.js (never downloads);
   3) few-shot exemplars: 3～5 photos the person marks per scene, kept in IndexedDB 'album-keeper-church'.
   Also groups a scene by year / month / ISO week and finds "then & now" series (same place, same scene or the
   same people at least N days apart). Pure functions are exported for node tests. DOM is built with
   document.createElement and textContent only; markup strings are never parsed and no code is evaluated. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.AlbumChurchScenes=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';

const num=v=>typeof v==='number'&&Number.isFinite(v);
const langKey=lang=>lang==='en'?'en':lang==='zh-Hans'||lang==='zh-CN'?'zh-Hans':'zh';
const pad=n=>String(n).padStart(2,'0');
const DAY=86400000;

/* ---------- the 12 scenes: labels, descriptions, warm colour tokens and icons (no crosses) ---------- */
const SCENES=[
  {id:'lords_day',icon:'🍞',color:'#c8643c',label:{zh:'主日聚會（擘餅／申言）','zh-Hans':'主日聚会（擘饼／申言）',en:"Lord's Day Meeting"},desc:{zh:'主日上午的擘餅聚會與申言',  'zh-Hans':'主日上午的擘饼聚会与申言',en:"Sunday-morning Lord's table and prophesying"}},
  {id:'prayer',icon:'🙏',color:'#9a5b8a',label:{zh:'禱告聚會','zh-Hans':'祷告聚会',en:'Prayer Meeting'},desc:{zh:'週間晚上的禱告聚會','zh-Hans':'周间晚上的祷告聚会',en:'Weeknight prayer meetings'}},
  {id:'home_group',icon:'🍲',color:'#d9822b',label:{zh:'小排與家聚會（愛筵）','zh-Hans':'小排与家聚会（爱筵）',en:'Home Group & Love Feast'},desc:{zh:'小排、家聚會與愛筵用餐','zh-Hans':'小排、家聚会与爱筵用餐',en:'Small groups, home meetings and love feasts'}},
  {id:'conference',icon:'📖',color:'#7a561b',label:{zh:'特會與訓練（含 FTTT／錄影訓練）','zh-Hans':'特会与训练（含 FTTT／录影训练）',en:'Conference & Training'},desc:{zh:'特會、訓練、錄影訓練與成全','zh-Hans':'特会、训练、录影训练与成全',en:'Conferences, trainings, video trainings and FTTT'}},
  {id:'gospel',icon:'📣',color:'#c0392b',label:{zh:'福音出訪與福音棚','zh-Hans':'福音出访与福音棚',en:'Gospel Outreach'},desc:{zh:'出訪、扣門、發單張與福音棚','zh-Hans':'出访、扣门、发单张与福音棚',en:'Door-knocking, tracts and gospel tents'}},
  {id:'baptism',icon:'💧',color:'#2f7fa3',label:{zh:'受浸喜樂','zh-Hans':'受浸喜乐',en:'Baptism Joy'},desc:{zh:'受浸與浸池旁的喜樂','zh-Hans':'受浸与浸池旁的喜乐',en:'Baptisms and the joy around the pool'}},
  {id:'children',icon:'🧸',color:'#e0913a',label:{zh:'兒童排與親子相調','zh-Hans':'儿童排与亲子相调',en:"Children's Meeting & Family"},desc:{zh:'兒童排、小羊與親子相調','zh-Hans':'儿童排、小羊与亲子相调',en:"Children's meetings and family blending"}},
  {id:'youth_college',icon:'🎓',color:'#3f86b8',label:{zh:'青少年與大專相調','zh-Hans':'青少年与大专相调',en:'Youth & College Blending'},desc:{zh:'青少年、大專與校園相調','zh-Hans':'青少年、大专与校园相调',en:'Young people, college and campus blending'}},
  {id:'blending',icon:'🌳',color:'#4f8a5a',label:{zh:'戶外相調與團體合照','zh-Hans':'户外相调与团体合照',en:'Blending & Group Photo'},desc:{zh:'戶外相調、出遊與大合照','zh-Hans':'户外相调、出游与大合照',en:'Outdoor blending, outings and group photos'}},
  {id:'morning_revival',icon:'🌅',color:'#e7a33e',label:{zh:'晨興與讀經追求','zh-Hans':'晨兴与读经追求',en:'Morning Revival & Bible Study'},desc:{zh:'清晨晨興、讀經與生命讀經追求','zh-Hans':'清晨晨兴、读经与生命读经追求',en:'Morning revival, Bible reading and Life-study'}},
  {id:'hymn_service',icon:'🎵',color:'#b86a8a',label:{zh:'詩歌與服事排練','zh-Hans':'诗歌与服事排练',en:'Hymns & Service Rehearsal'},desc:{zh:'詩歌、練唱、司琴與服事排練','zh-Hans':'诗歌、练唱、司琴与服事排练',en:'Hymns, choir practice, piano and service rehearsals'}},
  {id:'hall_life',icon:'🏠',color:'#8a6a4f',label:{zh:'會所與召會生活點滴','zh-Hans':'会所与召会生活点滴',en:'Meeting Hall & Church Life'},desc:{zh:'會所、服事與召會生活的點點滴滴','zh-Hans':'会所、服事与召会生活的点点滴滴',en:'The meeting hall, serving and everyday church life'}}
];
const SCENE_IDS=SCENES.map(s=>s.id);
const SCENE_BY_ID=Object.fromEntries(SCENES.map(s=>[s.id,s]));
const sceneLabel=(id,lang)=>{const s=SCENE_BY_ID[id];return s?s.label[langKey(lang)]:String(id||'');};
const sceneDesc=(id,lang)=>{const s=SCENE_BY_ID[id];return s?s.desc[langKey(lang)]:'';};

/* Folder and file-name keywords (Traditional, Simplified, English), case-insensitive. */
const KEYWORDS={
  lords_day:/主日|擘餅|擘饼|申言|table meeting|lord'?s day|prophesy/i,
  prayer:/禱告|祷告|prayer/i,
  home_group:/小排|愛筵|爱筵|家聚會|家聚会|愛宴|爱宴|home group|love feast/i,
  conference:/特會|特会|訓練|训练|FTTT|錄影|录影|成全|conference|training|video training/i,
  gospel:/福音|單張|单张|出訪|出访|福音棚|扣門|扣门|gospel|outreach|tract/i,
  baptism:/受浸|浸池|浸禮|浸礼|baptis/i,
  children:/兒童|儿童|親子|亲子|小羊|children|kids|family/i,
  youth_college:/青少年|大專|大专|校園|校园|中學|中学|特大|youth|college|campus/i,
  blending:/相調|相调|合照|團體照|团体照|出遊|出游|郊遊|郊游|blending|group photo|retreat/i,
  morning_revival:/晨興|晨兴|讀經|读经|聖經|圣经|生命讀經|生命读经|morning revival|bible/i,
  hymn_service:/詩歌|诗歌|練唱|练唱|司琴|吉他|排練|排练|合唱|hymn|choir|rehearsal|piano/i,
  hall_life:/會所|会所|召會|召会|服事|整潔|整洁|meeting hall|church life/i
};

/* Tier 2: English visual prompts for CLIP, averaged into one prototype per scene. */
const CHURCH_CLIP_PROMPTS={
  lords_day:['a photo of a congregation sitting in rows in a meeting hall','a photo of bread and a cup on a table at a church meeting','a photo of a person standing to speak to a seated audience'],
  prayer:['a photo of people praying together in a small circle','a photo of people with heads bowed in an evening meeting room'],
  home_group:['a photo of a small group of friends sharing a meal at home','a photo of people around a dining table with dishes of food','a photo of a cozy living room gathering'],
  conference:['a photo of a large audience watching a speaker on a stage','a photo of people taking notes with a projection screen','a photo of a conference hall with rows of chairs'],
  gospel:['a photo of people handing out leaflets on the street','a photo of an outdoor booth tent with a banner','a photo of people talking with strangers outdoors'],
  baptism:['a photo of a person being baptized in a pool of water','a photo of people standing in a baptismal pool','a photo of a joyful person wet with water'],
  children:['a photo of young children doing crafts and singing','a photo of parents playing with their kids','a photo of a classroom of small children'],
  youth_college:['a photo of teenagers and college students on a campus','a photo of young people playing games together','a photo of students studying together'],
  blending:['a large group photo of people outdoors','a photo of people hiking together in nature','a photo of a picnic in a park with many people'],
  morning_revival:['a photo of an open Bible and a notebook on a desk in the morning','a photo of a person reading a book at sunrise','a close-up photo of printed text pages'],
  hymn_service:['a photo of a choir singing together','a photo of a person playing the piano','a photo of people with guitars rehearsing songs'],
  hall_life:['a photo of the inside of a meeting hall','a photo of people cleaning and arranging chairs','a photo of a simple building entrance with people chatting']
};

/* ---------- small helpers ---------- */
function timeOf(it){
  for(let v of [it&&it.exif&&it.exif.dateTime,it&&it.dateTime]){if(v==null||v==='')continue;if(typeof v==='string')v=Date.parse(v.replace(/^(\d{4}):(\d\d):(\d\d)/,'$1-$2-$3').replace(' ','T'));if(num(v)&&v>0)return v;}
  const m=Number(it&&(it.mtime||it.lastModified));return num(m)&&m>0?m:0;
}
const histOf=it=>{const h=it&&(it.hist||it.histogram);return h&&h.length>=24?h:null;};
const gpsOf=it=>{const g=it&&(it.gps||(it.exif&&it.exif.gps));return g&&num(g.lat)&&num(g.lng)?{lat:g.lat,lng:g.lng}:null;};
const catsOf=it=>{const out=[];for(const v of [].concat(Array.isArray(it&&it.categories)?it.categories:[],it&&it.smartCat||[],it&&it.category||[]))if(v)out.push(String(v));return out;};
const faceCount=it=>Array.isArray(it&&it.faces)?it.faces.length:num(it&&it.faceCount)?it.faceCount:0;
function cosine(a,b){
  if(!a||!b)return null;const n=Math.min(a.length,b.length);if(!n)return null;let d=0,x=0,y=0;
  for(let i=0;i<n;i++){const p=+a[i]||0,q=+b[i]||0;d+=p*q;x+=p*p;y+=q*q;}
  return x&&y?d/Math.sqrt(x*y):null;
}
function haversine(a,b){
  if(!a||!b)return Infinity;const R=6371000,rad=Math.PI/180,dLat=(b.lat-a.lat)*rad,dLng=(b.lng-a.lng)*rad;
  const h=Math.sin(dLat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dLng/2)**2;
  return 2*R*Math.asin(Math.min(1,Math.sqrt(h)));
}
/* Mean bin (0..7) per colour channel. */
function channelMeans(h){
  if(!h)return null;const out=[];
  for(let c=0;c<3;c++){let s=0,w=0;for(let b=0;b<8;b++){const v=Math.max(0,+h[c*8+b]||0);s+=v;w+=v*b;}if(!s)return null;out.push(w/s);}
  return{r:out[0],g:out[1],b:out[2]};
}
/* dHash: 9×8 average of the 16×16 grey thumbnail, one bit per horizontal neighbour pair → 16 hex characters. */
function dhashFromGray(gray){
  if(!gray||gray.length<256)return null;const side=Math.round(Math.sqrt(gray.length));if(side*side!==gray.length)return null;
  const cell=(x0,x1,y0,y1)=>{let s=0,n=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){s+=+gray[y*side+x]||0;n++;}return n?s/n:0;};
  let bits='';
  for(let r=0;r<8;r++){
    const y0=Math.floor(r*side/8),y1=Math.max(y0+1,Math.floor((r+1)*side/8)),row=[];
    for(let c=0;c<9;c++){const x0=Math.floor(c*side/9),x1=Math.max(x0+1,Math.floor((c+1)*side/9));row.push(cell(x0,x1,y0,y1));}
    for(let c=0;c<8;c++)bits+=row[c]>row[c+1]?'1':'0';
  }
  let hex='';for(let i=0;i<64;i+=4)hex+=parseInt(bits.slice(i,i+4),2).toString(16);
  return hex;
}
const POP=Array.from({length:16},(_,i)=>(i&1)+((i>>1)&1)+((i>>2)&1)+((i>>3)&1));
function hamming(a,b){if(!a||!b||a.length!==b.length)return null;let d=0;for(let i=0;i<a.length;i++)d+=POP[parseInt(a[i],16)^parseInt(b[i],16)];return d;}
/* A hash with almost every bit equal comes from a flat or smoothly shaded frame and matches far too easily, so it counts as unknown. */
const bitCount=h=>{let n=0;for(const ch of h)n+=POP[parseInt(ch,16)];return n;};
const informative=h=>{const n=bitCount(h),all=h.length*4;return n>3&&n<all-3;};
function dhashSimilarity(a,b){const d=hamming(a,b);if(d==null||!informative(a)||!informative(b))return null;return 1-d/(a.length*4);}
const dhashOf=it=>it&&(typeof it.dhash==='string'&&/^[0-9a-f]{16}$/i.test(it.dhash)?it.dhash.toLowerCase():dhashFromGray(it.gray));
/* Visual structure similarity of two signatures {hist, dhash}: average of what both have, or null. */
function visualSimilarity(a,b){
  const h=a&&b?cosine(a.hist,b.hist):null,d=a&&b?dhashSimilarity(a.dhash,b.dhash):null;
  if(h!=null&&d!=null)return .5*h+.5*d;return h!=null?h:d;
}
function extractExemplarSignature(item,{clipVec=null}={}){
  const h=histOf(item),cv=clipVec||(item&&item.clipVec)||null;
  return{hist:h?Array.from(h,Number):null,dhash:dhashOf(item)||null,clipVec:cv&&cv.length?Array.from(cv,Number):null,gps:gpsOf(item)};
}

/* ---------- Tier 1 heuristics ---------- */
function isOutdoor(it,m){
  const c=catsOf(it);if(c.some(x=>/landscape|plant|outdoor|scenery|beach|sky/.test(x)))return true;
  if(!m)return false;
  const green=m.g-m.r>.3&&m.g-m.b>.2,sky=m.b-m.r>.45&&(it.luminance==null||it.luminance>110);
  return green||sky;
}
function isWarmIndoor(m,it){return !!m&&m.r-m.b>.9&&m.r>=m.g-.1&&(it.luminance==null||(it.luminance>50&&it.luminance<190));}
function isScreenLike(it,h){
  const c=catsOf(it);if(c.some(x=>/screenshot|document|long_poster|slide|qrcode/.test(x)))return true;
  if(!h)return false;let lo=0,hi=0;for(let ch=0;ch<3;ch++){lo+=+h[ch*8]||0;hi+=+h[ch*8+7]||0;}
  return hi/3>.28&&lo/3>.12;   // bright screen or paper with dark text: both ends of the histogram are heavy
}
function tier1Scores(item){
  const scores=Object.fromEntries(SCENE_IDS.map(id=>[id,0])),reasons=[];
  const add=(id,v,why)=>{scores[id]+=v;if(why&&!reasons.includes(why))reasons.push(why);};
  add('hall_life',.5);
  const text=String((item&&item.path)||'')+' '+String((item&&item.name)||'');
  for(const id of SCENE_IDS)if(KEYWORDS[id].test(text))add(id,4,'keyword');
  const h=histOf(item),m=channelMeans(h),outdoor=isOutdoor(item||{},m),ts=timeOf(item);
  if(ts){
    const d=new Date(ts),day=d.getDay(),min=d.getHours()*60+d.getMinutes(),inR=(a,b)=>min>=a&&min<=b;
    if(day===0&&inR(510,750))add('lords_day',3,'time');
    if(day===2&&inR(1140,1320))add('prayer',3,'time');
    if((day===5||day===6)&&inR(1080,1350))add('home_group',2,'time');
    if(inR(330,510))add('morning_revival',2,'time');
    if((day===6||day===0)&&inR(810,1050)&&outdoor)add('blending',2,'time');
  }
  const f=faceCount(item),c=catsOf(item);
  if(f>=6){add('blending',1.2,'faces');add('conference',1,'faces');add('lords_day',1,'faces');}
  if(c.includes('group_photo')||c.includes('gathering')){add('blending',.8,'visual');add('lords_day',.3,'visual');}
  if(c.includes('food')){add('home_group',1.5,'visual');}
  else if(isWarmIndoor(m,item||{})&&!outdoor)add('home_group',.6,'visual');
  if(outdoor){add('blending',1,'visual');add('gospel',.8,'visual');}
  if(isScreenLike(item||{},h)){add('conference',1,'visual');add('morning_revival',.8,'visual');}
  return{scores,reasons};
}

/* ---------- Tier 2 + 3 and the combined classifier ---------- */
/* Colour histograms of unrelated photos are often alike, so a match also needs the dHash structure to agree when both have one. */
const EXEMPLAR_MATCH=.86,EXEMPLAR_DHASH_MIN=.7,GPS_VENUE_M=150;
function exemplarSimilarity(sig,ex){
  let s=0,w=0;
  const h=cosine(sig.hist,ex.hist);if(h!=null){s+=h;w+=1;}
  const d=dhashSimilarity(sig.dhash,ex.dhash);if(d!=null){s+=d;w+=1;}
  const c0=cosine(sig.clipVec,ex.clipVec),structureOk=d==null||d>=EXEMPLAR_DHASH_MIN||(c0!=null&&c0>=.85);
  if(c0!=null){s+=2*c0;w+=2;}
  const dist=haversine(sig.gps,ex.gps);
  return{visual:w&&structureOk?s/w:null,near:dist<=GPS_VENUE_M,distance:dist};
}
/* options: exemplars, clipVec (this item's CLIP vector), clipPrototypes {sceneId: vector}, keyOf(item). */
function classifyChurchScene(item,options={}){
  const {scores,reasons}=tier1Scores(item),tiers=Object.fromEntries(SCENE_IDS.map(id=>[id,'heuristic']));
  const hasSignal=reasons.length>0;
  // Tier 2: CLIP prototypes, only if the caller already has vectors
  const vec=options.clipVec||(options.clipOf&&options.clipOf(item))||null,protos=options.clipPrototypes;
  if(vec&&protos){
    const sims=SCENE_IDS.map(id=>[id,cosine(vec,protos[id])]).filter(([,v])=>v!=null);
    if(sims.length>1){const vals=sims.map(([,v])=>v),hi=Math.max(...vals),lo=Math.min(...vals);
      if(hi-lo>.005)for(const [id,v] of sims){const r=(v-lo)/(hi-lo);scores[id]+=2.5*r;if(r>.85)tiers[id]='clip';}
      if(!reasons.includes('clip'))reasons.push('clip');}
  }
  // Tier 3: the person's own exemplars
  let venue=null;const venueOf={};
  const exemplars=Array.isArray(options.exemplars)?options.exemplars:[];
  if(exemplars.length){
    const sig=extractExemplarSignature(item,{clipVec:vec}),key=options.keyOf?options.keyOf(item):null,best={};
    for(const ex of exemplars){
      if(!ex||!SCENE_BY_ID[ex.sceneId])continue;
      const same=key&&ex.itemKey&&ex.itemKey===key,r=exemplarSimilarity(sig,ex);
      let boost=0;
      if(same)boost=12;
      else{if(r.visual!=null&&r.visual>=EXEMPLAR_MATCH)boost+=6+6*(r.visual-EXEMPLAR_MATCH)/(1-EXEMPLAR_MATCH);if(r.near)boost+=boost?2:2.5;}
      if(boost>(best[ex.sceneId]||0)){best[ex.sceneId]=boost;venueOf[ex.sceneId]=ex.venueLabel&&(same||r.near||boost>=6)?String(ex.venueLabel):null;}
    }
    for(const [id,b] of Object.entries(best)){scores[id]+=b;tiers[id]='exemplar';}
    if(Object.keys(best).length&&!reasons.includes('exemplar'))reasons.push('exemplar');
  }
  let sceneId='hall_life',top=-Infinity;
  for(const id of SCENE_IDS)if(scores[id]>top){top=scores[id];sceneId=id;}
  const sum=SCENE_IDS.reduce((a,id)=>a+Math.max(0,scores[id]),0);
  if(tiers[sceneId]==='exemplar')venue=venueOf[sceneId]||null;
  const tier=tiers[sceneId]==='heuristic'&&!hasSignal&&sceneId==='hall_life'?'fallback':tiers[sceneId];
  return{sceneId,scores,confidence:sum?Math.round(top/sum*100)/100:0,tier,reasons,matchedVenue:venue};
}
function classifyAlbumChurchScenes(items,options={}){
  const results=new Map(),byScene=Object.fromEntries(SCENE_IDS.map(id=>[id,[]]));
  for(const it of items||[]){
    if(!it||it.gone||it.err)continue;
    const r=classifyChurchScene(it,options);results.set(it,r);byScene[r.sceneId].push(it);
  }
  for(const id of SCENE_IDS)byScene[id].sort((a,b)=>timeOf(a)-timeOf(b));
  const counts=Object.fromEntries(SCENE_IDS.map(id=>[id,byScene[id].length]));
  return{results,byScene,counts,total:results.size,sceneOf:it=>{const r=results.get(it);return r?r.sceneId:null;}};
}

/* ---------- Tier 3 storage: IndexedDB 'album-keeper-church' / 'exemplars' (memory fallback in node) ---------- */
const DB_NAME='album-keeper-church',STORE='exemplars';
const memStore=new Map();let dbp=null;
function openDb(){
  if(dbp)return dbp;
  dbp=new Promise(res=>{try{if(typeof indexedDB==='undefined')return res(null);const r=indexedDB.open(DB_NAME,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE,{keyPath:'id'});};r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null);}catch(e){res(null);}});
  return dbp;
}
async function tx(mode,fn){
  const db=await openDb();if(!db)return{mem:true};
  return new Promise(res=>{try{const t=db.transaction(STORE,mode),req=fn(t.objectStore(STORE));t.oncomplete=()=>res({value:req?req.result:undefined});t.onerror=t.onabort=()=>res({value:undefined});}catch(e){res({value:undefined});}});
}
let seq=0;
function createExemplar(item,sceneId,{venueLabel='',clipVec=null,keyOf=null,now=Date.now()}={}){
  if(!SCENE_BY_ID[sceneId])throw new Error('unknown scene '+sceneId);
  const sig=extractExemplarSignature(item,{clipVec});
  return{id:'ex-'+now.toString(36)+'-'+(++seq).toString(36),sceneId,venueLabel:String(venueLabel||'').trim().slice(0,40),itemKey:keyOf?keyOf(item):String((item&&item.path)||''),name:String((item&&item.name)||''),hist:sig.hist,dhash:sig.dhash,clipVec:sig.clipVec,gps:sig.gps,addedAt:now};
}
async function loadExemplars(){
  const r=await tx('readonly',s=>s.getAll());
  const list=r.mem?[...memStore.values()]:Array.isArray(r.value)?r.value:[];
  return list.filter(x=>x&&SCENE_BY_ID[x.sceneId]).sort((a,b)=>(a.addedAt||0)-(b.addedAt||0));
}
async function saveExemplar(ex){
  if(!ex||!SCENE_BY_ID[ex.sceneId])throw new Error('invalid exemplar');
  const rec=Object.assign({},ex,{id:ex.id||'ex-'+Date.now().toString(36)+'-'+(++seq).toString(36),addedAt:ex.addedAt||Date.now()});
  const r=await tx('readwrite',s=>s.put(rec));if(r.mem)memStore.set(rec.id,rec);
  return rec;
}
async function removeExemplar(id){const r=await tx('readwrite',s=>s.delete(id));if(r.mem)memStore.delete(id);return true;}
async function clearExemplars(){const r=await tx('readwrite',s=>s.clear());if(r.mem)memStore.clear();return true;}
const exemplarCounts=list=>{const out=Object.fromEntries(SCENE_IDS.map(id=>[id,0]));for(const x of list||[])if(x&&out[x.sceneId]!=null)out[x.sceneId]++;return out;};

/* ---------- periods: year / month / ISO week ---------- */
function isoWeek(ts){
  const d=new Date(ts),day=(d.getDay()+6)%7,thu=new Date(d.getFullYear(),d.getMonth(),d.getDate()-day+3);
  const jan4=new Date(thu.getFullYear(),0,4),week=1+Math.round(((thu-jan4)/DAY-3+((jan4.getDay()+6)%7))/7);
  return thu.getFullYear()+'-W'+pad(week);
}
function periodKey(ts,granularity){const d=new Date(ts);return granularity==='week'?isoWeek(ts):granularity==='month'?d.getFullYear()+'-'+pad(d.getMonth()+1):String(d.getFullYear());}
/* options.sceneOf(item) → scene id; otherwise item.churchScene, otherwise the classifier. */
function groupSceneByPeriod(items,sceneId='all',granularity='year',options={}){
  const g=['year','month','week'].includes(granularity)?granularity:'year';
  const sceneOf=options.sceneOf||(it=>it.churchScene||classifyChurchScene(it,options).sceneId);
  const map=new Map();
  for(const it of items||[]){
    if(!it||it.gone||it.err)continue;const ts=timeOf(it);if(!ts)continue;
    if(sceneId&&sceneId!=='all'&&sceneOf(it)!==sceneId)continue;
    const key=periodKey(ts,g);if(!map.has(key))map.set(key,{key,label:key,granularity:g,items:[],start:ts,end:ts});
    const p=map.get(key);p.items.push(it);p.start=Math.min(p.start,ts);p.end=Math.max(p.end,ts);
  }
  return[...map.values()].map(p=>Object.assign(p,{count:p.items.length,items:p.items.sort((a,b)=>timeOf(a)-timeOf(b))})).sort((a,b)=>a.start-b.start);
}

/* ---------- time spans and vintage stamps ---------- */
function dateStamp(ts,precision='month'){if(!ts)return'';const d=new Date(ts);return d.getFullYear()+'.'+pad(d.getMonth()+1)+(precision==='day'?'.'+pad(d.getDate()):'');}
function spanParts(a,b){
  if(!a||!b)return{years:0,months:0,days:0};if(b<a)[a,b]=[b,a];
  const x=new Date(a),y=new Date(b);let months=(y.getFullYear()-x.getFullYear())*12+y.getMonth()-x.getMonth();if(y.getDate()<x.getDate())months--;
  months=Math.max(0,months);return{years:Math.floor(months/12),months:months%12,days:Math.round((b-a)/DAY)};
}
function formatTimeSpan(a,b,lang='zh'){
  if(b<a)[a,b]=[b,a];
  const p=spanParts(a,b),L=langKey(lang),ym=ts=>{const d=new Date(ts);return d.getFullYear()+'/'+pad(d.getMonth()+1);},range=ym(a)+' → '+ym(b);
  let gap;
  if(L==='en'){
    const parts=[];if(p.years)parts.push(p.years+(p.years>1?' yrs':' yr'));if(p.months)parts.push(p.months+(p.months>1?' mos':' mo'));
    gap=(parts.length?parts.join(' '):p.days+(p.days===1?' day':' days'))+' apart';
  }else{
    const month=L==='zh-Hans'?' 个月':' 個月',parts=[];if(p.years)parts.push(p.years+' 年');if(p.months)parts.push(p.months+month);
    gap='相隔 '+(parts.length?parts.join(' '):p.days+' 天');
  }
  return gap+' · '+range;
}

/* ---------- 滄海桑田: then & now series ---------- */
const MATCH_REASONS=['same_place','same_scene','same_people'];
const REASON_KEYS={same_place:'reasonPlace',same_scene:'reasonScene',same_people:'reasonPeople'};
/* options: minGapDays (7/30/180), peopleOf(it) → ids, sceneOf(it), clipOf(it), visualThreshold, maxItems, maxSeries, maxPerSeries. */
function findTimeLapseMatches(items,options={}){
  const minGap=Math.max(0,num(options.minGapDays)?options.minGapDays:30)*DAY,thr=num(options.visualThreshold)?options.visualThreshold:.85;
  const maxItems=options.maxItems||1500,maxSeries=options.maxSeries||40,maxPer=Math.max(2,Math.min(8,options.maxPerSeries||8));
  let list=(items||[]).filter(it=>it&&!it.gone&&!it.err&&(it.kind!=='video'||it.poster)&&timeOf(it)).sort((a,b)=>timeOf(a)-timeOf(b));
  if(list.length>maxItems){const step=list.length/maxItems;list=Array.from({length:maxItems},(_,i)=>list[Math.floor(i*step)]);}
  const info=list.map(it=>({it,ts:timeOf(it),gps:gpsOf(it),sig:{hist:histOf(it),dhash:dhashOf(it)},clip:options.clipOf?options.clipOf(it):null,people:new Set((options.peopleOf?options.peopleOf(it):it.people)||[]),scene:options.sceneOf?options.sceneOf(it):null}));
  const parent=list.map((_,i)=>i),find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
  const edges=[];
  for(let i=0;i<info.length;i++)for(let j=i+1;j<info.length;j++){
    const a=info[i],b=info[j];if(b.ts-a.ts<minGap)continue;
    const reasons=[];let strength=0;
    const dist=haversine(a.gps,b.gps);if(dist<=GPS_VENUE_M){reasons.push('same_place');strength=Math.max(strength,1-.3*dist/GPS_VENUE_M);}
    const vis=visualSimilarity(a.sig,b.sig),clip=cosine(a.clip,b.clip);
    if((vis!=null&&vis>=thr)||(clip!=null&&clip>=.78)){reasons.push('same_scene');strength=Math.max(strength,Math.max(vis||0,clip||0));}
    if(a.people.size&&b.people.size){
      let shared=0;for(const p of a.people)if(b.people.has(p))shared++;
      const sameScene=a.scene&&a.scene===b.scene,look=Math.max(vis||0,clip||0);
      if(shared>=2||(shared>=1&&sameScene&&look>=.62)){reasons.push('same_people');strength=Math.max(strength,shared>=2?Math.min(.95,.8+.05*(shared-2)):.7);}
    }
    if(!reasons.length)continue;
    edges.push({i,j,reasons,strength});parent[find(i)]=find(j);
  }
  const comps=new Map();
  for(const e of edges){const r=find(e.i);if(!comps.has(r))comps.set(r,{nodes:new Set(),edges:[]});const c=comps.get(r);c.nodes.add(e.i);c.nodes.add(e.j);c.edges.push(e);}
  const series=[];
  for(const c of comps.values()){
    const degree=new Map();for(const e of c.edges){degree.set(e.i,(degree.get(e.i)||0)+e.strength);degree.set(e.j,(degree.get(e.j)||0)+e.strength);}
    // one photo per calendar date: the best-connected one
    const byDate=new Map();
    for(const n of c.nodes){const k=dateStamp(info[n].ts,'day');const cur=byDate.get(k);if(cur==null||degree.get(n)>degree.get(cur))byDate.set(k,n);}
    let nodes=[...byDate.values()].sort((a,b)=>info[a].ts-info[b].ts);if(nodes.length<2)continue;
    if(nodes.length>maxPer){const last=nodes.length-1;nodes=[...new Set(Array.from({length:maxPer},(_,k)=>nodes[Math.round(k*last/(maxPer-1))]))];}
    const start=info[nodes[0]].ts,end=info[nodes[nodes.length-1]].ts;if(end-start<minGap)continue;
    const reasons=MATCH_REASONS.filter(r=>c.edges.some(e=>e.reasons.includes(r)));
    const confidence=Math.round(c.edges.reduce((a,e)=>a+e.strength,0)/c.edges.length*100)/100;
    series.push({id:'tl-'+series.length,items:nodes.map(n=>info[n].it),reasons,confidence,start,end,spanDays:Math.round((end-start)/DAY),dates:nodes.map(n=>dateStamp(info[n].ts))});
  }
  series.sort((a,b)=>b.spanDays-a.spanDays||b.confidence-a.confidence);
  return series.slice(0,maxSeries).map((s,i)=>Object.assign(s,{id:'tl-'+i}));
}

/* ---------- DOM (browser only) ---------- */
const mk=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const btn=(cls,text,aria)=>{const b=mk('button',cls,text);b.type='button';if(aria)b.setAttribute('aria-label',aria);return b;};
function selectEl(entries,value,aria){const s=mk('select');for(const [v,text] of entries){const o=mk('option','',text);o.value=v;s.append(o);}s.value=value;if(aria)s.setAttribute('aria-label',aria);return s;}
function sceneBadge(id,lang,extra){const s=SCENE_BY_ID[id],b=mk('span','church-badge'+(extra?' '+extra:''));b.style.setProperty('--scene',s?s.color:'#8a6a4f');b.append(mk('span','church-icon',s?s.icon:''),mk('span','',sceneLabel(id,lang)));b.setAttribute('aria-hidden','false');return b;}
const evenly=(arr,n)=>{if(arr.length<=n)return arr.slice();const last=arr.length-1;return[...new Set(Array.from({length:n},(_,k)=>arr[Math.round(k*last/(n-1))]))];};

/* ctx: t, lang(), getItems(), classifyOptions(), getExemplars(), thumb(it,size) → element, openLightbox(id, ids),
   openStory(items, title, {nostalgicCompare}), selectItems(ids), deleteSelected(ids), openExemplarPicker(it),
   openManager(), openThenNow(series), peopleOf(it), clipOf(it). */
function mountChurchPanel(root,ctx){
  if(!root||!ctx)return null;
  const t=ctx.t,st={tab:'scenes',scene:'all',cmpScene:'all',gran:'year',minGap:30,limit:120,cls:null,series:null,seriesKey:''};
  const lang=()=>ctx.lang?ctx.lang():'zh';
  root.replaceChildren();
  const tabs=mk('div','seg church-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label',t('churchNav'));
  const tabDefs=[['scenes','churchTabScenes'],['compare','churchTabCompare'],['thennow','churchTabThenNow']],tabBtns={},panes={};
  for(const [id,key] of tabDefs){
    const b=btn('',t(key));b.setAttribute('role','tab');b.id='churchTab-'+id;b.dataset.tab=id;tabBtns[id]=b;tabs.append(b);
    const p=mk('div','church-pane');p.setAttribute('role','tabpanel');p.setAttribute('aria-labelledby',b.id);if(id==='thennow')p.id='thenNowPanel';else p.id='church-'+id+'-pane';panes[id]=p;
    b.addEventListener('click',()=>{st.tab=id;render();});
  }
  tabs.addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;const ids=tabDefs.map(d=>d[0]),i=ids.indexOf(st.tab),n=ids[(i+(e.key==='ArrowRight'?1:ids.length-1))%ids.length];st.tab=n;render();tabBtns[n].focus();});
  root.append(tabs,panes.scenes,panes.compare,panes.thennow);

  const classify=()=>(st.cls=classifyAlbumChurchScenes(ctx.getItems(),ctx.classifyOptions?ctx.classifyOptions():{}));
  function tileFor(it,ids,r){
    const fig=mk('figure','tile church-card'),open=btn('thumb',null,it.name),mount=mk('div','mount');
    open.append(ctx.thumb(it,264));open.addEventListener('click',()=>ctx.openLightbox(it.id,ids));
    if(it.kind==='video')open.append(mk('span','play','▶'));
    for(const k of ['c1','c2','c3','c4'])mount.append(mk('i',k));mount.append(open);
    const cap=mk('figcaption'),badges=mk('div','church-badges');badges.append(sceneBadge(r.sceneId,lang()));
    if(r.tier==='exemplar')badges.append(mk('span','chip church-tier',t('tierExemplar')));else if(r.tier==='clip')badges.append(mk('span','chip church-tier',t('tierClip')));
    if(r.matchedVenue)badges.append(mk('span','chip church-venue',t('venueMatch',{v:r.matchedVenue})));
    const ts=timeOf(it),set=btn('btn-sm church-ex-btn',t('churchSetExemplar'),t('churchSetExemplar')+' · '+it.name);set.addEventListener('click',()=>ctx.openExemplarPicker(it));
    cap.append(badges,mk('div','meta',ts?dateStamp(ts,'day'):''),set);
    fig.append(mount,cap);return fig;
  }
  function renderScenes(){
    const p=panes.scenes;p.replaceChildren();const cls=st.cls,learned=exemplarCounts(ctx.getExemplars()),L=lang();
    const chips=mk('div','church-chips');chips.setAttribute('role','group');chips.setAttribute('aria-label',t('churchSceneLabel'));
    const chip=(id,label,count,icon,color)=>{const b=btn('church-chip');b.setAttribute('aria-pressed',String(st.scene===id));if(color)b.style.setProperty('--scene',color);if(icon)b.append(mk('span','church-icon',icon));b.append(mk('span','church-chip-label',label),mk('span','church-chip-count',String(count)));
      if(id!=='all'&&learned[id])b.append(mk('span','church-learned',t('churchLearned',{n:learned[id]})));b.title=id==='all'?'':sceneDesc(id,L);b.addEventListener('click',()=>{st.scene=id;st.limit=120;renderScenes();});return b;};
    chips.append(chip('all',t('churchAll'),cls.total,'',''));
    for(const s of SCENES)chips.append(chip(s.id,sceneLabel(s.id,L),cls.counts[s.id],s.icon,s.color));
    const items=st.scene==='all'?[...cls.results.keys()].sort((a,b)=>timeOf(a)-timeOf(b)):cls.byScene[st.scene],ids=items.map(it=>it.id);
    const acts=mk('div','new-controls church-actions'),all=btn('btn btn-util',t('churchSelectAll')),del=btn('btn btn-danger',t('batchDelete')),manage=btn('btn btn-cloud',t('churchManage')),story=btn('btn btn-story',t('churchStoryScene'));
    all.addEventListener('click',()=>ctx.selectItems(ids));del.addEventListener('click',()=>ctx.deleteSelected(ids));manage.addEventListener('click',()=>ctx.openManager());
    story.addEventListener('click',()=>ctx.openStory(items,st.scene==='all'?t('churchAll'):sceneLabel(st.scene,L),{}));
    all.disabled=del.disabled=story.disabled=!items.length;acts.append(all,del,manage,story);
    const total=Object.values(learned).reduce((a,b)=>a+b,0),hint=mk('p','note info church-hint',total?t('churchHintLearned',{n:total}):t('churchHint'));
    const grid=mk('div','tiles church-grid');
    for(const it of items.slice(0,st.limit))grid.append(tileFor(it,ids,cls.results.get(it)));
    p.append(chips,hint,acts);
    if(!items.length)p.append(mk('p','note',t('churchEmpty')));
    p.append(grid);
    if(items.length>st.limit){const more=btn('btn church-more',t('churchMore',{n:items.length-st.limit}));more.addEventListener('click',()=>{st.limit+=240;renderScenes();});p.append(more);}
  }
  function renderCompare(){
    const p=panes.compare;p.replaceChildren();const L=lang();
    const sceneSel=selectEl([['all',t('churchAll')],...SCENES.map(s=>[s.id,s.icon+' '+sceneLabel(s.id,L)])],st.cmpScene,t('churchSceneLabel'));sceneSel.id='churchCmpScene';
    const granSel=selectEl([['year',t('churchGranYear')],['month',t('churchGranMonth')],['week',t('churchGranWeek')]],st.gran,t('churchGranLabel'));granSel.id='churchCmpGran';
    const lab=(text,control)=>{const l=mk('label','church-field');l.append(mk('span','',text),control);return l;};
    const periods=groupSceneByPeriod([...st.cls.results.keys()],st.cmpScene,st.gran,{sceneOf:st.cls.sceneOf});
    const story=btn('btn btn-story',t('churchCompareStory'));story.disabled=!periods.length;
    story.addEventListener('click',()=>{const per=Math.max(1,Math.floor(12/Math.max(1,periods.length)));const picked=periods.flatMap(pp=>evenly(pp.items,per)).slice(0,24);
      const name=st.cmpScene==='all'?t('churchAll'):sceneLabel(st.cmpScene,L);ctx.openStory(picked,t('churchReviewTitle',{scene:name,a:periods[0].label,b:periods[periods.length-1].label}),{nostalgicCompare:true});});
    sceneSel.addEventListener('change',()=>{st.cmpScene=sceneSel.value;renderCompare();const n=document.getElementById('churchCmpScene');if(n)n.focus();});
    granSel.addEventListener('change',()=>{st.gran=granSel.value;renderCompare();const n=document.getElementById('churchCmpGran');if(n)n.focus();});
    const bar=mk('div','new-controls church-cmp-controls');bar.append(lab(t('churchSceneLabel'),sceneSel),lab(t('churchGranLabel'),granSel),story);
    const wall=mk('div','cmp-wall');wall.setAttribute('role','list');wall.setAttribute('aria-label',t('churchTabCompare'));
    for(const pp of periods){
      const col=mk('section','cmp-col');col.setAttribute('role','listitem');const head=mk('header','cmp-head');head.append(mk('strong','cmp-period',pp.label),mk('span','cmp-count',t('churchPeriodCount',{n:pp.count})));
      const thumbs=mk('div','cmp-thumbs'),ids=pp.items.map(it=>it.id),shown=evenly(pp.items,9);
      for(const it of shown){const b=btn('cmp-thumb',null,it.name+' · '+dateStamp(timeOf(it),'day'));b.append(ctx.thumb(it,160));b.addEventListener('click',()=>ctx.openLightbox(it.id,ids));thumbs.append(b);}
      if(pp.count>shown.length)thumbs.append(mk('span','cmp-more','+'+(pp.count-shown.length)));
      col.append(head,thumbs);wall.append(col);
    }
    p.append(mk('p','lead church-sub',t('churchCompareLead')),bar);
    if(!periods.length)p.append(mk('p','note',t('churchCompareEmpty')));else p.append(wall);
  }
  function renderThenNow(){
    const p=panes.thennow;p.replaceChildren();
    const gapSel=selectEl([['7',t('gap7')],['30',t('gap30')],['180',t('gap180')]],String(st.minGap),t('churchMinGap'));gapSel.id='thenNowGap';
    gapSel.addEventListener('change',()=>{st.minGap=+gapSel.value;st.series=null;renderThenNow();const n=document.getElementById('thenNowGap');if(n)n.focus();});
    const l=mk('label','church-field');l.append(mk('span','',t('churchMinGap')),gapSel);
    const bar=mk('div','new-controls');bar.append(l);
    const items=[...st.cls.results.keys()],key=st.minGap+'|'+items.length+'|'+(ctx.getExemplars().length);
    if(!st.series||st.seriesKey!==key){st.series=findTimeLapseMatches(items,{minGapDays:st.minGap,peopleOf:ctx.peopleOf,clipOf:ctx.clipOf,sceneOf:st.cls.sceneOf});st.seriesKey=key;}
    const status=mk('p','church-status',st.series.length?t('tnFound',{n:st.series.length}):t('tnEmpty'));status.setAttribute('role','status');
    p.append(mk('p','lead church-sub',t('tnLead')),bar,status);
    const list=mk('div','tn-list');
    for(const s of st.series){
      const card=mk('article','tn-card'),pair=mk('div','tn-pair'),first=s.items[0],last=s.items[s.items.length-1];
      const fig=(it,label)=>{const f=mk('figure','tn-pol'),b=btn('tn-open',null,label+' · '+dateStamp(timeOf(it),'day'));b.append(ctx.thumb(it,220));b.addEventListener('click',()=>ctx.openLightbox(it.id,s.items.map(x=>x.id)));f.append(b,mk('figcaption','tn-stamp',dateStamp(timeOf(it))));return f;};
      pair.append(fig(first,t('tnBefore')),mk('span','tn-arrow','→'),fig(last,t('tnAfter')));
      const span=mk('p','tn-span',formatTimeSpan(s.start,s.end,lang())),reasons=mk('div','tn-reasons');
      for(const r of s.reasons)reasons.append(mk('span','chip tn-reason tn-'+r,t(REASON_KEYS[r])));
      reasons.append(mk('span','chip tn-n',t('tnPhotos',{n:s.items.length})));
      const acts=mk('div','tn-actions'),slide=btn('btn btn-warm',t('tnSlider')),story=btn('btn btn-story',t('tnStory'));
      slide.addEventListener('click',()=>ctx.openThenNow(s));story.addEventListener('click',()=>ctx.openStory(s.items,'',{nostalgicCompare:true}));
      acts.append(slide,story);card.append(pair,span,reasons,acts);list.append(card);
    }
    p.append(list);
  }
  function render(){
    classify();
    for(const [id] of tabDefs){const on=st.tab===id;tabBtns[id].setAttribute('aria-selected',String(on));tabBtns[id].setAttribute('aria-pressed',String(on));tabBtns[id].tabIndex=on?0:-1;tabBtns[id].textContent=t(tabDefs.find(d=>d[0]===id)[1]);panes[id].hidden=!on;}
    if(st.tab==='scenes')renderScenes();else if(st.tab==='compare')renderCompare();else renderThenNow();
  }
  return{render,state:st,setTab(id){if(tabBtns[id]){st.tab=id;render();}},invalidate(){st.series=null;}};
}

/* The scene picker: 12 scenes + optional venue label. ctx: t, lang(), item, onSave({sceneId, venueLabel}), suggested. */
function openExemplarPicker(dlg,ctx){
  if(!dlg||!ctx||!ctx.item)return null;const t=ctx.t,L=ctx.lang?ctx.lang():'zh';
  dlg.replaceChildren();dlg.setAttribute('aria-labelledby','exPickTitle');
  const h=mk('h3','',t('exTitle'));h.id='exPickTitle';
  const lead=mk('p','note',t('exLead',{name:ctx.item.name||''}));
  const grid=mk('div','ex-grid');grid.setAttribute('role','radiogroup');grid.setAttribute('aria-label',t('churchSceneLabel'));
  let chosen=ctx.suggested&&SCENE_BY_ID[ctx.suggested]?ctx.suggested:null;const opts=[];
  const sync=()=>{for(const o of opts){const on=o.dataset.scene===chosen;o.setAttribute('aria-checked',String(on));o.tabIndex=on||(!chosen&&o===opts[0])?0:-1;}save.disabled=!chosen;};
  for(const s of SCENES){
    const o=btn('ex-opt');o.setAttribute('role','radio');o.dataset.scene=s.id;o.style.setProperty('--scene',s.color);
    o.append(mk('span','church-icon',s.icon),mk('span','ex-opt-label',sceneLabel(s.id,L)));o.title=sceneDesc(s.id,L);
    o.addEventListener('click',()=>{chosen=s.id;sync();});
    o.addEventListener('keydown',e=>{const i=opts.indexOf(o),d=e.key==='ArrowRight'||e.key==='ArrowDown'?1:e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:0;if(!d)return;e.preventDefault();const n=opts[(i+d+opts.length)%opts.length];chosen=n.dataset.scene;sync();n.focus();});
    opts.push(o);grid.append(o);
  }
  const venue=mk('input');venue.type='text';venue.maxLength=40;venue.id='exVenue';venue.placeholder=t('exVenuePh');venue.value=ctx.venue||'';
  const vl=mk('label','church-field ex-venue');vl.htmlFor='exVenue';vl.append(mk('span','',t('exVenue')));
  const btns=mk('div','dlg-btns'),cancel=btn('btn',t('cancel')),save=btn('btn primary',t('exSave'));btns.append(cancel,save);
  dlg.append(h,lead,grid,vl,venue,btns);sync();
  cancel.addEventListener('click',()=>dlg.close());
  save.addEventListener('click',async()=>{if(!chosen)return;save.disabled=true;try{await ctx.onSave({sceneId:chosen,venueLabel:venue.value.trim()});}finally{save.disabled=false;}if(dlg.open)dlg.close();});
  if(!dlg.open)dlg.showModal();(opts.find(o=>o.dataset.scene===chosen)||opts[0]).focus();
  return{choose(id){chosen=id;sync();}};
}

/* Exemplar manager: ctx: t, lang(), exemplars, onRemove(id), onClear(), confirm(msg) → Promise<boolean>. */
function openExemplarManager(dlg,ctx){
  if(!dlg||!ctx)return null;const t=ctx.t,L=ctx.lang?ctx.lang():'zh';
  const draw=list=>{
    dlg.replaceChildren();dlg.setAttribute('aria-labelledby','exManageTitle');
    const h=mk('h3','',t('exManageTitle'));h.id='exManageTitle';
    const body=mk('div','ex-manage'),counts=exemplarCounts(list);
    if(!list.length)body.append(mk('p','note',t('exNone')));
    for(const s of SCENES){
      const mine=list.filter(x=>x.sceneId===s.id);if(!mine.length)continue;
      const sec=mk('section','ex-scene'),head=mk('header','ex-scene-head');head.append(sceneBadge(s.id,L),mk('span','chip',t('exCount',{n:counts[s.id]})));
      const ul=mk('ul','ex-list');
      for(const ex of mine){
        const li=mk('li','ex-row'),txt=mk('span','ex-name',ex.name||ex.itemKey||ex.id);
        const meta=mk('span','ex-meta',[ex.venueLabel?t('venueMatch',{v:ex.venueLabel}):'',dateStamp(ex.addedAt,'day')].filter(Boolean).join(' · '));
        const rm=btn('btn-sm',t('exRemove'),t('exRemove')+' · '+(ex.name||''));rm.addEventListener('click',async()=>{await ctx.onRemove(ex.id);draw(await ctx.reload());});
        li.append(txt,meta,rm);ul.append(li);
      }
      sec.append(head,ul);body.append(sec);
    }
    const btns=mk('div','dlg-btns'),clear=btn('btn btn-danger',t('exClearAll')),close=btn('btn primary',t('close'));clear.disabled=!list.length;
    clear.addEventListener('click',async()=>{if(ctx.confirm&&!await ctx.confirm(t('exClearConfirm')))return;await ctx.onClear();draw(await ctx.reload());});
    close.addEventListener('click',()=>dlg.close());btns.append(clear,close);
    dlg.append(h,mk('p','note',t('exManageLead')),body,btns);
  };
  draw(ctx.exemplars||[]);if(!dlg.open)dlg.showModal();
  return{redraw:draw};
}

/* Interactive then & now viewer. ctx: t, lang(), series, loadUrl(it) → Promise<url>, releaseUrl(url), openStory(items). */
function openThenNowDialog(dlg,ctx){
  if(!dlg||!ctx||!ctx.series||ctx.series.items.length<2)return null;
  const t=ctx.t,items=ctx.series.items,ac=new AbortController(),sig={signal:ac.signal},urls=new Map();
  let mode='slider',before=0,after=items.length-1,pos=50,gen=0;
  dlg.replaceChildren();dlg.setAttribute('aria-labelledby','tnHeading');
  const head=mk('div','tn-head'),h=mk('h3','',t('tnTitle'));h.id='tnHeading';const close=btn('btn tn-close',t('close'));head.append(h,close);
  const span=mk('p','tn-span');span.setAttribute('aria-live','polite');
  const seg=mk('div','seg tn-modes');seg.setAttribute('role','group');seg.setAttribute('aria-label',t('tnTitle'));
  const mSlider=btn('',t('tnModeSlider')),mSide=btn('',t('tnModeSide'));seg.append(mSlider,mSide);
  const pick=mk('div','new-controls tn-pick');
  const label=it=>dateStamp(timeOf(it),'day')+' · '+(it.name||'');
  const bSel=selectEl(items.map((it,i)=>[String(i),label(it)]),String(before),t('tnBefore')),aSel=selectEl(items.map((it,i)=>[String(i),label(it)]),String(after),t('tnAfter'));
  const f=(text,c)=>{const l=mk('label','church-field');l.append(mk('span','',text),c);return l;};
  pick.append(f(t('tnBefore'),bSel),f(t('tnAfter'),aSel));pick.hidden=items.length<=2;
  // slider stage
  const stage=mk('div','tn-stage'),imgB=mk('img','tn-img tn-before'),imgA=mk('img','tn-img tn-after'),divider=mk('div','tn-divider'),handle=mk('span','tn-handle','⇆');
  imgB.alt=t('tnBefore');imgA.alt=t('tnAfter');imgB.draggable=imgA.draggable=false;divider.setAttribute('aria-hidden','true');divider.append(handle);
  const stB=mk('span','tn-date tn-date-b'),stA=mk('span','tn-date tn-date-a');stage.append(imgB,imgA,divider,stB,stA);
  const range=mk('input','tn-range');range.type='range';range.min='0';range.max='100';range.value='50';range.setAttribute('aria-label',t('tnRange'));
  // side by side
  const side=mk('div','tn-side'),figB=mk('figure','tn-sfig'),figA=mk('figure','tn-sfig'),sImgB=mk('img'),sImgA=mk('img'),capB=mk('figcaption','tn-date'),capA=mk('figcaption','tn-date');
  sImgB.alt=t('tnBefore');sImgA.alt=t('tnAfter');figB.append(sImgB,capB);figA.append(sImgA,capA);side.append(figB,figA);
  const acts=mk('div','tn-actions'),story=btn('btn btn-story',t('tnStory'));acts.append(story);
  dlg.append(head,span,seg,pick,stage,range,side,acts);
  const setPos=v=>{pos=Math.max(0,Math.min(100,v));range.value=String(Math.round(pos));range.setAttribute('aria-valuetext',Math.round(pos)+'%');imgA.style.clipPath='inset(0 0 0 '+pos+'%)';divider.style.left=pos+'%';};
  const urlFor=async it=>{if(urls.has(it))return urls.get(it);const u=await ctx.loadUrl(it);urls.set(it,u);return u;};
  async function show(){
    const g=++gen,a=items[before],b=items[after];
    span.textContent=formatTimeSpan(timeOf(a),timeOf(b),ctx.lang?ctx.lang():'zh');
    stB.textContent=capB.textContent=dateStamp(timeOf(a));stA.textContent=capA.textContent=dateStamp(timeOf(b));
    try{const [ua,ub]=await Promise.all([urlFor(a),urlFor(b)]);if(g!==gen)return;imgB.src=sImgB.src=ua||'';imgA.src=sImgA.src=ub||'';}catch(e){/* keep the previous images */}
  }
  function setMode(m){mode=m;mSlider.setAttribute('aria-pressed',String(m==='slider'));mSide.setAttribute('aria-pressed',String(m==='side'));stage.hidden=range.hidden=m!=='slider';side.hidden=m!=='side';}
  mSlider.addEventListener('click',()=>setMode('slider'),sig);mSide.addEventListener('click',()=>setMode('side'),sig);
  range.addEventListener('input',()=>setPos(+range.value),sig);
  bSel.addEventListener('change',()=>{before=+bSel.value;show();},sig);aSel.addEventListener('change',()=>{after=+aSel.value;show();},sig);
  let dragging=false;const fromEvent=e=>{const r=stage.getBoundingClientRect();if(r.width)setPos((e.clientX-r.left)/r.width*100);};
  stage.addEventListener('pointerdown',e=>{dragging=true;try{stage.setPointerCapture(e.pointerId);}catch(err){/* ignore */}fromEvent(e);e.preventDefault();},sig);
  stage.addEventListener('pointermove',e=>{if(dragging)fromEvent(e);},sig);
  for(const ev of ['pointerup','pointercancel'])stage.addEventListener(ev,()=>{dragging=false;},sig);
  story.addEventListener('click',()=>{const chosen=items.slice(Math.min(before,after),Math.max(before,after)+1);dlg.close();ctx.openStory(chosen.length>=2?chosen:items);},sig);
  close.addEventListener('click',()=>dlg.close(),sig);
  dlg.addEventListener('close',()=>{ac.abort();gen++;for(const u of urls.values())if(ctx.releaseUrl)ctx.releaseUrl(u);urls.clear();if(ctx.onClose)ctx.onClose();},{once:true});
  setPos(50);setMode('slider');if(!dlg.open)dlg.showModal();show();range.focus();
  return{setPos,setMode,get mode(){return mode;}};
}

/* CLIP prototypes: average of the prompt embeddings per scene. embedText(prompt) → Promise<vector|null>. */
async function buildClipPrototypes(embedText){
  const out={};
  for(const id of SCENE_IDS){
    const vecs=[];for(const p of CHURCH_CLIP_PROMPTS[id]){try{const v=await embedText(p);if(v&&v.length)vecs.push(v);}catch(e){/* skip */}}
    if(!vecs.length)continue;const n=vecs[0].length,avg=new Float32Array(n);for(const v of vecs)for(let i=0;i<n;i++)avg[i]+=v[i]/vecs.length;out[id]=avg;
  }
  return Object.keys(out).length?out:null;
}

return{SCENES,SCENE_IDS,KEYWORDS,CHURCH_CLIP_PROMPTS,MATCH_REASONS,REASON_KEYS,DB_NAME,STORE,sceneLabel,sceneDesc,timeOf,gpsOf,cosine,haversine,channelMeans,dhashFromGray,hamming,dhashSimilarity,visualSimilarity,
  extractExemplarSignature,tier1Scores,classifyChurchScene,classifyAlbumChurchScenes,createExemplar,loadExemplars,saveExemplar,removeExemplar,clearExemplars,exemplarCounts,
  isoWeek,periodKey,groupSceneByPeriod,dateStamp,spanParts,formatTimeSpan,findTimeLapseMatches,buildClipPrototypes,mountChurchPanel,openExemplarPicker,openExemplarManager,openThenNowDialog};
});
