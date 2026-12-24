/* Opt-in browser-local AI search: instant keyword "semantic" search over scene, colour, people, place, date, EXIF and
   quality signals (0 MB, works offline), plus an optional CLIP model and OCR that are downloaded ONLY when the person
   presses their buttons. Nothing is fetched when this file loads, when the panel mounts or when photos are scanned.
   Pure matching functions are exported for node tests; the panel builds its DOM with createElement/textContent. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.AlbumLocalAI=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';

const CLIP_CDN='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1/dist/transformers.min.js';
const CLIP_MODEL='Xenova/clip-vit-base-patch32';
const CLIP_MB=150;
const TESS_CDN='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
const OCR_MB=20;

const num=v=>typeof v==='number'&&Number.isFinite(v);
const langKey=lang=>lang==='en'?'en':lang==='zh-Hans'||lang==='zh-CN'?'zh-Hans':'zh';

function timeOf(it){
  for(let v of [it&&it.exif&&it.exif.dateTime,it&&it.dateTime]){if(v==null||v==='')continue;if(typeof v==='string')v=Date.parse(v.replace(/^(\d{4}):(\d\d):(\d\d)/,'$1-$2-$3').replace(' ','T'));if(num(v)&&v>0)return v;}
  const m=Number(it&&(it.mtime||it.lastModified));return num(m)&&m>0?m:0;
}
/* Mean bin (0..7) of each colour channel from the 24-bin histogram, or null. */
function channelMeans(it){
  const h=it&&it.histogram;if(!h||h.length<24)return null;
  const out=[];for(let c=0;c<3;c++){let s=0,w=0;for(let b=0;b<8;b++){const v=Math.max(0,Number(h[c*8+b])||0);s+=v;w+=v*b;}if(!s)return null;out.push(w/s);}
  return{r:out[0],g:out[1],b:out[2]};
}
const hue={
  warm:m=>m&&m.r-m.b>1&&m.r>=m.g-.1,
  blue:m=>m&&m.b-m.r>.45&&m.b>=m.g-.25,
  green:m=>m&&m.g-m.r>.3&&m.g-m.b>.3,
  red:m=>m&&m.r-m.g>1.1&&m.r-m.b>1.1,
  yellow:m=>m&&m.r-m.b>.9&&m.g-m.b>.9&&Math.abs(m.r-m.g)<.8,
  purple:m=>m&&m.r-m.g>.5&&m.b-m.g>.5
};
const cats=it=>Array.isArray(it&&it.categories)?it.categories:[];
const faces=it=>Array.isArray(it&&it.faces)?it.faces.length:0;
const hourOf=it=>{const t=timeOf(it);return t?new Date(t).getHours():-1;};
const isShot=it=>cats(it).includes('screenshot')||/screenshot|screen.?shot|截圖|截图|螢幕擷取|屏幕截图/i.test(String(it&&it.name||''));

/* Concept table. terms: every word in every language that means it (matched as substrings, longest first).
   test(item, env) returns a confidence 0..1 (0 = no match). clip: an English prompt for the optional CLIP model. */
const CONCEPTS=[
  {id:'sunset',label:{zh:'夕陽',"zh-Hans":'夕阳',en:'Sunset'},terms:['夕陽','日落','黃昏','晚霞','夕阳','黄昏','sunset','sundown','dusk','golden hour'],clip:'a photo of a sunset',
    test:(it,e)=>{const m=e.means(it),h=hourOf(it);if(!hue.warm(m)||!(it.luminance>35&&it.luminance<200))return 0;return h>=16&&h<=19?1:.7;}},
  {id:'beach',label:{zh:'海邊',"zh-Hans":'海边',en:'Beach'},terms:['海邊','海灘','沙灘','大海','海景','海边','海滩','沙滩','beach','seaside','ocean','coast','sea'],clip:'a photo of a beach and the sea',
    test:(it,e)=>{const m=e.means(it);if(!hue.blue(m)||!(it.luminance>95))return 0;return cats(it).includes('landscape')||cats(it).includes('gps_travel')?1:.7;}},
  {id:'sky',label:{zh:'藍天',"zh-Hans":'蓝天',en:'Blue sky'},terms:['藍天','天空','藍色','蓝天','蓝色','blue sky','sky','blue'],clip:'a photo of a blue sky',
    test:(it,e)=>hue.blue(e.means(it))?.8:0},
  {id:'selfie',label:{zh:'自拍',"zh-Hans":'自拍',en:'Selfie'},terms:['自拍','selfie'],clip:'a selfie photo',
    test:it=>cats(it).includes('selfie')?1:faces(it)===1&&(it.faces[0].area||0)>.2?.8:0},
  {id:'group',label:{zh:'合照',"zh-Hans":'合照',en:'Group photo'},terms:['大合照','合照','合影','團體照','團體','团体照','团体','group photo','group'],clip:'a group photo of people',
    test:it=>cats(it).includes('group_photo')||faces(it)>=2?1:0},
  {id:'person',label:{zh:'人物',"zh-Hans":'人物',en:'People'},terms:['人物','人像','肖像','有人','人','portrait','person','people','human','face'],clip:'a photo of a person',
    test:it=>faces(it)>=1||cats(it).some(c=>c==='portrait'||c==='selfie'||c==='group_photo')?1:0},
  {id:'night',label:{zh:'夜景',"zh-Hans":'夜景',en:'Night'},terms:['夜景','夜晚','晚上','低光','夜間','夜间','夜','night','evening','low light'],clip:'a photo taken at night',
    test:it=>{if(cats(it).includes('night_lowlight')||it.luminance<50)return 1;const h=hourOf(it);return(h>=19||(h>=0&&h<5))&&it.luminance<100?.7:0;}},
  {id:'plant',label:{zh:'植物',"zh-Hans":'植物',en:'Plants'},terms:['植物','花朵','花','樹木','樹','森林','綠色','綠','树木','树','绿色','绿','plant','flower','tree','forest','green'],clip:'a photo of plants and flowers',
    test:(it,e)=>cats(it).includes('plant')?1:hue.green(e.means(it))?.7:0},
  {id:'food',label:{zh:'食物',"zh-Hans":'食物',en:'Food'},terms:['食物','美食','料理','餐點','餐点','吃','food','meal','dish','dinner','lunch','breakfast'],clip:'a photo of food',
    test:it=>cats(it).includes('food')?1:0},
  {id:'animal',label:{zh:'動物',"zh-Hans":'动物',en:'Animals'},terms:['動物','寵物','貓','狗','动物','宠物','猫','animal','pet','cat','dog'],clip:'a photo of an animal',
    test:it=>cats(it).includes('animal')?1:0},
  {id:'transport',label:{zh:'交通',"zh-Hans":'交通',en:'Transport'},terms:['交通','火車','飛機','汽車','車','火车','飞机','汽车','车','transport','train','plane','car'],clip:'a photo of a vehicle',
    test:it=>cats(it).includes('transport')?1:0},
  {id:'indoor',label:{zh:'室內',"zh-Hans":'室内',en:'Indoor'},terms:['室內','屋內','室内','屋内','indoor','inside','room'],clip:'a photo taken indoors',
    test:(it,e)=>{const g=it.exif&&it.exif.gps,m=e.means(it);if(g||cats(it).includes('landscape')||hue.blue(m))return 0;return it.luminance>40&&it.luminance<150?.55:0;}},
  {id:'outdoor',label:{zh:'戶外',"zh-Hans":'户外',en:'Outdoor'},terms:['戶外','户外','outdoor','outside'],clip:'a photo taken outdoors',
    test:(it,e)=>cats(it).includes('landscape')||(it.exif&&it.exif.gps)?1:hue.blue(e.means(it))&&it.luminance>110?.7:0},
  {id:'scenery',label:{zh:'風景',"zh-Hans":'风景',en:'Scenery'},terms:['風景','景色','風光','山景','山','风景','风光','scenery','landscape','mountain','nature','view'],clip:'a landscape photo of nature',
    test:(it,e)=>{if(cats(it).includes('landscape'))return 1;const m=e.means(it);return faces(it)===0&&(it.w||0)>=(it.h||0)&&(hue.blue(m)||hue.green(m))?.6:0;}},
  {id:'blur',label:{zh:'模糊',"zh-Hans":'模糊',en:'Blurry'},terms:['模糊','失焦','晃到','糊','blurry','blur','out of focus'],clip:'a blurry photo',
    test:it=>cats(it).includes('blurry_accidental')||(num(it.sharp)&&it.sharp<30)?1:num(it.sharp)&&it.sharp<80?.5:0},
  {id:'sharp',label:{zh:'清晰',"zh-Hans":'清晰',en:'Sharp'},terms:['清晰','銳利','锐利','sharp','crisp'],clip:'a sharp detailed photo',
    test:it=>num(it.sharp)&&it.sharp>300?1:0},
  {id:'top',label:{zh:'高分',"zh-Hans":'高分',en:'Top rated'},terms:['高分','精選','佳作','最美','好看','精选','high score','top rated','best','top','beautiful'],clip:'a beautiful high quality photo',
    test:(it,e)=>{const s=e.score(it);return s>=75?Math.min(1,(s-60)/30):0;}},
  {id:'low',label:{zh:'低分',"zh-Hans":'低分',en:'Low rated'},terms:['低分','廢片','废片','low score','low rated','worst'],clip:'a bad quality photo',
    test:(it,e)=>e.score(it)<45?1:0},
  {id:'screenshot',label:{zh:'截圖',"zh-Hans":'截图',en:'Screenshot'},terms:['螢幕截圖','屏幕截图','截圖','截图','screenshot','screen'],clip:'a screenshot of a phone screen',
    test:it=>isShot(it)?1:0},
  {id:'document',label:{zh:'文件',"zh-Hans":'文件',en:'Documents'},terms:['文件','文字','收據','發票','單據','簡報','投影片','白板','收据','发票','单据','简报','幻灯片','document','text','receipt','invoice','slide','whiteboard'],clip:'a photo of a document with text',
    test:(it,e)=>{if(isShot(it)||cats(it).includes('qrcode'))return .8;if((e.ocr(it)||'').replace(/\s/g,'').length>=12)return 1;const s=e.scoreParts(it);return s&&s.color<30&&s.contrast>55&&it.luminance>130?.6:0;}},
  {id:'qrcode',label:{zh:'QR 碼',"zh-Hans":'二维码',en:'QR codes'},terms:['QR碼','QR 碼','二維碼','二维码','條碼','条码','qr code','qrcode','barcode','qr'],clip:'a QR code',
    test:it=>cats(it).includes('qrcode')?1:0},
  {id:'vertical',label:{zh:'直式',"zh-Hans":'竖版',en:'Vertical'},terms:['直式','直幅','直的','竖版','竖幅','竖','vertical','tall'],clip:'',
    test:it=>(it.h||0)>(it.w||0)*1.05?1:0},
  {id:'horizontal',label:{zh:'橫式',"zh-Hans":'横版',en:'Horizontal'},terms:['橫式','橫幅','橫的','横式','横版','横幅','horizontal','wide'],clip:'',
    test:it=>(it.w||0)>(it.h||0)*1.05?1:0},
  {id:'square',label:{zh:'方形',"zh-Hans":'方形',en:'Square'},terms:['正方形','方形','square'],clip:'',
    test:it=>it.w&&it.h&&Math.abs(it.w-it.h)/Math.max(it.w,it.h)<.05?1:0},
  {id:'video',label:{zh:'影片',"zh-Hans":'视频',en:'Videos'},terms:['影片','視頻','视频','video','clip','movie'],clip:'',
    test:it=>it.kind==='video'?1:0},
  {id:'bright',label:{zh:'明亮',"zh-Hans":'明亮',en:'Bright'},terms:['明亮','晴天','亮','bright','sunny'],clip:'a bright sunny photo',
    test:it=>it.luminance>160?1:it.luminance>140?.6:0},
  {id:'dark',label:{zh:'昏暗',"zh-Hans":'昏暗',en:'Dark'},terms:['昏暗','暗','dark'],clip:'a dark photo',
    test:it=>it.luminance<60?1:0},
  {id:'colorful',label:{zh:'繽紛',"zh-Hans":'缤纷',en:'Colourful'},terms:['繽紛','鮮豔','彩色','缤纷','鲜艳','colorful','colourful','vivid'],clip:'a colorful vivid photo',
    test:(it,e)=>{const s=e.scoreParts(it);return s&&s.color>=70?1:0;}},
  {id:'bw',label:{zh:'黑白',"zh-Hans":'黑白',en:'Black & white'},terms:['黑白','單色','单色','black and white','monochrome','b&w'],clip:'a black and white photo',
    test:(it,e)=>{const s=e.scoreParts(it);return s&&s.color<18?1:0;}},
  {id:'red',label:{zh:'紅色',"zh-Hans":'红色',en:'Red'},terms:['紅色','紅','红色','红','red'],clip:'a red photo',test:(it,e)=>hue.red(e.means(it))?1:0},
  {id:'yellow',label:{zh:'黃色',"zh-Hans":'黄色',en:'Yellow'},terms:['黃色','金黃','黃','黄色','金黄','黄','yellow','gold'],clip:'a yellow golden photo',test:(it,e)=>hue.yellow(e.means(it))?1:0},
  {id:'purple',label:{zh:'紫色',"zh-Hans":'紫色',en:'Purple'},terms:['紫色','紫','purple','violet'],clip:'a purple photo',test:(it,e)=>hue.purple(e.means(it))?1:0},
  {id:'travel',label:{zh:'旅遊',"zh-Hans":'旅游',en:'Travel'},terms:['旅遊','旅行','出遊','出游','旅游','travel','trip','gps'],clip:'a travel photo',
    test:it=>(it.exif&&it.exif.gps)||cats(it).includes('gps_travel')?1:0},
  {id:'large',label:{zh:'大檔案',"zh-Hans":'大文件',en:'Large files'},terms:['大檔案','大檔','大文件','large file','big file','large'],clip:'',
    test:it=>(it.size||0)>8*1048576?1:0}
];
const CONCEPT_BY_ID=new Map(CONCEPTS.map(c=>[c.id,c]));
const TERMS=CONCEPTS.flatMap(c=>c.terms.map(term=>({term:term.toLocaleLowerCase(),c}))).sort((a,b)=>b.term.length-a.term.length);
const CHIP_IDS=['sunset','beach','person','night','plant','food','indoor','blur','top','scenery','document','screenshot','vertical','horizontal'];
const conceptLabel=(id,lang)=>{const c=CONCEPT_BY_ID.get(id);return c?c.label[langKey(lang)]:id;};

const MONTHS=['january','february','march','april','may','june','july','august','september','october','november','december'];
const STOP=new Set(['的','和','與','与','在','有','我','我的','張','张','照片','相片','圖片','图片','找','顯示','显示','所有','全部','the','a','an','of','photo','photos','picture','pictures','image','images','with','in','at','and','on','from','show','me','my','all','find']);
const latin=s=>/^[a-z0-9&'.\-]+$/i.test(s);

/* Turn a free-form query into concepts, date filters and leftover text terms. */
/* isKnownText(token): a whole token that names a place, event, person or file (e.g. 花蓮) stays plain text even if
   it contains a concept word (花). */
const TERM_SET=new Set(TERMS.map(x=>x.term));
function parseQuery(query,{isKnownText}={}){
  let q=' '+String(query||'').toLocaleLowerCase().replace(/[，,、;；+|／/]+/g,' ')+' ';
  const out={concepts:[],year:null,month:null,day:null,text:[]};
  if(isKnownText)q=' '+q.split(/\s+/).filter(tok=>{if(tok.length<2||TERM_SET.has(tok)||/^\d+$/.test(tok)||!isKnownText(tok))return true;out.text.push(tok);return false;}).join(' ')+' ';
  let m;
  if((m=/(\d{4})\s*[-.年]\s*(\d{1,2})\s*[-.月]\s*(\d{1,2})\s*[日号號]?/.exec(q))){out.year=+m[1];out.month=+m[2];out.day=+m[3];q=q.replace(m[0],' ');}
  else if((m=/(\d{4})\s*[-.年]\s*(\d{1,2})\s*月?/.exec(q))){out.year=+m[1];out.month=+m[2];q=q.replace(m[0],' ');}
  if(out.year==null&&(m=/(?:^|\D)((?:19|20)\d{2})\s*年?(?=\D|$)/.exec(q))){out.year=+m[1];q=q.replace(new RegExp(m[1]+'\\s*年?'),' ');}
  if(out.month==null&&(m=/(\d{1,2})\s*月/.exec(q))&&+m[1]>=1&&+m[1]<=12){out.month=+m[1];q=q.replace(m[0],' ');}
  if(out.month==null)for(let i=0;i<12;i++){const re=new RegExp('\\b('+MONTHS[i]+'|'+MONTHS[i].slice(0,3)+')\\b');if(re.test(q)){out.month=i+1;q=q.replace(re,' ');break;}}
  for(const {term,c} of TERMS){
    const re=latin(term)?new RegExp('(^|[^a-z0-9])'+term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?=$|[^a-z0-9])','g'):null;
    const hit=re?re.test(q):q.includes(term);if(!hit)continue;
    if(!out.concepts.includes(c.id))out.concepts.push(c.id);
    q=re?q.replace(new RegExp(re.source,'g'),'$1 '):q.split(term).join(' ');
  }
  out.text=out.text.concat(q.split(/\s+/).map(s=>s.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'')).filter(s=>s&&!STOP.has(s)&&!(latin(s)&&s.length<2)));
  return out;
}

function makeEnv(ctx={}){
  const scoreOf=ctx.scoreOf||(()=>null);
  return{
    means:channelMeans,
    score:it=>{const s=scoreOf(it);return s?s.total:50;},
    scoreParts:it=>scoreOf(it),
    ocr:it=>ctx.ocrOf?ctx.ocrOf(it)||'':'',
    haystack:it=>{const ex=it.exif||{};return[it.name,it.path,ctx.placeOf&&ctx.placeOf(it),ctx.eventOf&&ctx.eventOf(it),...(ctx.peopleOf?ctx.peopleOf(it)||[]:[]),...(it.personNames||[]),ex.make,ex.model,ex.lensModel,ctx.ocrOf&&ctx.ocrOf(it),...(ctx.categoryLabels?ctx.categoryLabels(it)||[]:[])].filter(Boolean).join(' \u0001 ').toLocaleLowerCase();}
  };
}

/* Search items. Every concept, date and text term must match (AND); if nothing matches every term, the best partial
   matches are returned with partial: true. Returns [{item, score, reasons:[{kind,id|value}]}], best first. */
function semanticSearch(items,query,ctx={}){
  const env=makeEnv(ctx),live=(items||[]).filter(it=>it&&!it.gone&&!it.err),hays=new Map(live.map(it=>[it,env.haystack(it)]));
  const p=parseQuery(query,{isKnownText:tok=>{for(const h of hays.values())if(h.includes(tok))return true;return false;}}),need=p.concepts.length+p.text.length+(p.year!=null)+(p.month!=null)+(p.day!=null);
  if(!need)return Object.assign([],{parsed:p,partial:false});
  const rows=[];
  for(const it of live){
    let hits=0,score=0;const reasons=[];
    for(const id of p.concepts){let c=0;try{c=CONCEPT_BY_ID.get(id).test(it,env)||0;}catch(e){c=0;}if(c>0){hits++;score+=c;reasons.push({kind:'concept',id});}}
    const ts=timeOf(it),d=ts?new Date(ts):null;
    if(p.year!=null&&d&&d.getFullYear()===p.year){hits++;score+=1;reasons.push({kind:'date',value:String(p.year)});}
    if(p.month!=null&&d&&d.getMonth()+1===p.month){hits++;score+=1;reasons.push({kind:'date',value:p.month+''});}
    if(p.day!=null&&d&&d.getDate()===p.day){hits++;score+=1;reasons.push({kind:'date',value:p.day+''});}
    if(p.text.length){const hay=hays.get(it);for(const term of p.text)if(hay.includes(term)){hits++;score+=1.2;reasons.push({kind:'text',value:term});}}
    if(hits)rows.push({item:it,score:score+env.score(it)/1000,hits,reasons});
  }
  let partial=false,res=rows.filter(r=>r.hits===need);
  if(!res.length&&rows.length){partial=true;res=rows;}
  res.sort((a,b)=>b.hits-a.hits||b.score-a.score);
  return Object.assign(res,{parsed:p,partial});
}
/* OCR text search: every whitespace-separated term must appear in the stored text. */
function ocrSearch(items,query,ocrOf){
  const terms=String(query||'').toLocaleLowerCase().split(/\s+/).filter(Boolean);if(!terms.length)return[];
  const out=[];for(const it of items||[]){if(!it||it.gone||it.err)continue;const text=String(ocrOf(it)||'').toLocaleLowerCase().replace(/\s+/g,' ');if(!text)continue;const flat=text.replace(/\s/g,'');if(terms.every(term=>text.includes(term)||flat.includes(term.replace(/\s/g,''))))out.push({item:it,score:terms.length,snippet:snippet(text,terms[0])});}
  return out;
}
function snippet(text,term){const i=text.indexOf(term);if(i<0)return text.slice(0,60);return(i>20?'…':'')+text.slice(Math.max(0,i-20),i+term.length+30)+'…';}
/* English prompt for CLIP: known concepts become their prompts; leftover Latin words pass through. */
function clipPrompt(query){
  const p=parseQuery(query),parts=p.concepts.map(id=>CONCEPT_BY_ID.get(id).clip).filter(Boolean),words=p.text.filter(latin);
  if(words.length)parts.push('a photo of '+words.join(' '));
  return parts.join(', ');
}
const cosine=(a,b)=>{if(!a||!b||a.length!==b.length)return-1;let d=0,x=0,y=0;for(let i=0;i<a.length;i++){d+=a[i]*b[i];x+=a[i]*a[i];y+=b[i]*b[i];}return x&&y?d/Math.sqrt(x*y):-1;};
const ocrLangs=lang=>langKey(lang)==='en'?'eng':langKey(lang)==='zh-Hans'?'chi_sim+eng':'chi_tra+eng';

/* ---------- opt-in engines: nothing here runs until loadClip() / runOcr() is called ---------- */
function idbStore(name='album-keeper-ai'){
  let dbp=null;
  const open=()=>dbp||(dbp=new Promise(res=>{try{if(typeof indexedDB==='undefined')return res(null);const r=indexedDB.open(name,1);r.onupgradeneeded=()=>{for(const s of ['ocr','clip'])if(!r.result.objectStoreNames.contains(s))r.result.createObjectStore(s);};r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null);}catch(e){res(null);}}));
  const run=async(store,mode,fn)=>{const db=await open();if(!db)return undefined;return new Promise(res=>{try{const tx=db.transaction(store,mode),req=fn(tx.objectStore(store));tx.oncomplete=()=>res(req?req.result:undefined);tx.onerror=tx.onabort=()=>res(undefined);}catch(e){res(undefined);}});};
  return{
    get:(s,k)=>run(s,'readonly',o=>o.get(k)),put:(s,k,v)=>run(s,'readwrite',o=>o.put(v,k)),
    entries:async s=>{const db=await open();if(!db)return[];return new Promise(res=>{try{const out=[],tx=db.transaction(s,'readonly'),req=tx.objectStore(s).openCursor();req.onsuccess=()=>{const c=req.result;if(c){out.push([c.key,c.value]);c.continue();}};tx.oncomplete=()=>res(out);tx.onerror=tx.onabort=()=>res(out);}catch(e){res([]);}});}
  };
}
function defaultLoadScript(src){
  return new Promise((resolve,reject)=>{try{const s=document.createElement('script');s.src=src;s.async=true;s.crossOrigin='anonymous';s.onload=()=>resolve();s.onerror=()=>{s.remove();reject(new Error('script blocked or offline'));};document.head.append(s);}catch(e){reject(e);}});
}
const normalize=v=>{let s=0;for(const x of v)s+=x*x;s=Math.sqrt(s)||1;return Float32Array.from(v,x=>x/s);};

function createLocalAI(deps={}){
  const importer=deps.importer||(u=>import(u)),loadScript=deps.loadScript||defaultLoadScript,store=deps.store||idbStore();
  const state={clip:'idle',ocr:'idle',error:''},ocrText=new Map(),clipVec=new Map();
  let mod=null,tok=null,textModel=null,proc=null,vision=null,tess=null,ocrLoaded=false;
  const api={
    state,ocrText,clipVec,
    /* Reads only the local IndexedDB cache of earlier OCR results. Never touches the network. */
    async init(){if(ocrLoaded)return state;ocrLoaded=true;try{for(const [k,v] of await store.entries('ocr'))if(typeof v==='string')ocrText.set(k,v);}catch(e){/* no cache */}return state;},
    ocrOf:key=>ocrText.get(key)||'',
    async loadClip(onProgress=()=>{}){
      if(state.clip==='ready')return true;if(state.clip==='loading')return false;
      state.clip='loading';state.error='';
      try{
        mod=await importer(CLIP_CDN);
        if(mod.env){mod.env.allowLocalModels=false;mod.env.useBrowserCache=true;}
        const files=new Map(),report=e=>{if(!e||e.status!=='progress'||!e.file)return;files.set(e.file,{loaded:e.loaded||0,total:e.total||0});let l=0,t=0;for(const f of files.values()){l+=f.loaded;t+=f.total;}onProgress(t?l/t:0);};
        const opt={progress_callback:report,dtype:'q8'};
        tok=await mod.AutoTokenizer.from_pretrained(CLIP_MODEL,opt);
        textModel=await mod.CLIPTextModelWithProjection.from_pretrained(CLIP_MODEL,opt);
        proc=await mod.AutoProcessor.from_pretrained(CLIP_MODEL,opt);
        vision=await mod.CLIPVisionModelWithProjection.from_pretrained(CLIP_MODEL,opt);
        state.clip='ready';onProgress(1);
        try{for(const [k,v] of await store.entries('clip'))if(v&&v.length)clipVec.set(k,v instanceof Float32Array?v:Float32Array.from(v));}catch(e){/* no cache */}
        return true;
      }catch(e){state.clip='failed';state.error=String(e&&e.message||e);mod=tok=textModel=proc=vision=null;return false;}
    },
    async embedText(text){if(state.clip!=='ready'||!text)return null;try{const inputs=tok([text],{padding:true,truncation:true}),out=await textModel(inputs);return normalize(out.text_embeds.data);}catch(e){return null;}},
    /* items: [{key, url}] — url is an object/data URL of a small copy of the image. */
    async indexClip(entries,{onProgress=()=>{},shouldStop=()=>false}={}){
      if(state.clip!=='ready')return 0;let n=0;
      for(const [i,e] of entries.entries()){
        if(shouldStop())break;
        if(!clipVec.has(e.key)){try{const url=await e.url();if(url){const image=await mod.RawImage.fromURL(url);const out=await vision(await proc(image));const v=normalize(out.image_embeds.data);clipVec.set(e.key,v);store.put('clip',e.key,v);n++;}if(e.release)e.release(url);}catch(err){/* skip this image */}}
        onProgress(i+1,entries.length);
      }
      return n;
    },
    clipScores(vec){const out=new Map();if(!vec)return out;for(const [k,v] of clipVec)out.set(k,cosine(vec,v));return out;},
    /* OCR with the browser TextDetector when it works, otherwise Tesseract.js loaded from the CDN on demand. */
    async runOcr(entries,{lang='zh',onProgress=()=>{},shouldStop=()=>false}={}){
      if(state.ocr==='running')return{scanned:0,withText:0};
      state.ocr='running';state.error='';let scanned=0,withText=0,detector=null;
      try{
        await api.init();
        const TD=deps.TextDetector!==undefined?deps.TextDetector:globalThis.TextDetector;
        if(typeof TD==='function'){try{detector=new TD();}catch(e){detector=null;}}
        for(const [i,e] of entries.entries()){
          if(shouldStop())break;
          if(ocrText.has(e.key)){onProgress(i+1,entries.length);continue;}
          let text='',image=null;
          try{
            image=await e.image();
            if(detector){try{text=(await detector.detect(image)).map(r=>r.rawValue||'').join(' ').trim();}catch(err){detector=null;}}
            if(!detector&&!text){
              if(!tess){if(!globalThis.Tesseract)await loadScript(TESS_CDN);if(!globalThis.Tesseract)throw new Error('Tesseract unavailable');tess=await globalThis.Tesseract.createWorker(ocrLangs(lang));}
              const r=await tess.recognize(image);text=String(r&&r.data&&r.data.text||'').trim();
            }
          }finally{if(image&&image.close)try{image.close();}catch(err){/* ignore */}}
          ocrText.set(e.key,text);await store.put('ocr',e.key,text);scanned++;if(text)withText++;
          onProgress(i+1,entries.length);
        }
        state.ocr='ready';return{scanned,withText};
      }catch(err){state.ocr='failed';state.error=String(err&&err.message||err);return{scanned,withText,failed:true};}
    },
    async dispose(){if(tess){try{await tess.terminate();}catch(e){/* ignore */}tess=null;}}
  };
  return api;
}

/* ---------- panel UI ---------- */
const mk=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const btn=(cls,text)=>{const b=mk('button',cls,text);b.type='button';return b;};

/* ctx: t, lang(), getItems(), keyOf(it), scoreOf(it), searchContext(items) -> {placeOf,eventOf,peopleOf,categoryLabels},
   renderTile(it, ids) -> element, imageUrl(it) -> Promise<url>, releaseUrl(url), imageFor(it) -> Promise<canvas|bitmap>, toast(msg) */
function mountPanel(rootEl,ctx){
  if(!rootEl||!ctx)return null;
  const t=ctx.t,ai=ctx.engine||createLocalAI();
  rootEl.replaceChildren();
  let mode='semantic',stopOcr=false,stopClip=false;
  const title=mk('h3','ai-title',t('aiTitle'));title.id='aiSearchTitle';const privacy=mk('p','note info ai-privacy',t('aiPrivacy'));
  const seg=mk('div','seg ai-modes');seg.setAttribute('role','group');seg.setAttribute('aria-label',t('aiTitle'));
  const semBtn=btn('',t('aiModeSemantic')),ocrBtn=btn('',t('aiModeOcr'));seg.append(semBtn,ocrBtn);
  // semantic pane
  const sem=mk('div','ai-pane'),semRow=mk('div','ai-row'),semInput=mk('input');semInput.type='search';semInput.id='aiQuery';semInput.placeholder=t('aiQueryPh');semInput.setAttribute('aria-label',t('aiModeSemantic'));
  const semGo=btn('btn primary',t('aiSearch'));semRow.append(semInput,semGo);
  const chips=mk('div','ai-chips'),chipsLabel=mk('span','ai-chips-label',t('aiChips'));chips.append(chipsLabel);
  const chipBtns=CHIP_IDS.map(id=>{const b=btn('chip ai-chip','');b.dataset.concept=id;chips.append(b);return b;});
  const instant=mk('p','ai-note',t('aiInstant'));
  const clipBox=mk('div','ai-opt'),clipGo=btn('btn btn-cloud',t('aiClipBtn',{n:CLIP_MB})),clipBar=mk('progress','ai-progress'),clipStatus=mk('p','ai-status');
  clipBar.max=1;clipBar.value=0;clipBar.hidden=true;clipBar.setAttribute('aria-label',t('aiClipBtn',{n:CLIP_MB}));clipStatus.setAttribute('role','status');
  clipBox.append(clipGo,clipBar,clipStatus);
  sem.append(semRow,chips,instant,clipBox);
  // OCR pane
  const ocr=mk('div','ai-pane'),ocrRow=mk('div','ai-row'),ocrInput=mk('input');ocrInput.type='search';ocrInput.id='aiOcrQuery';ocrInput.placeholder=t('aiOcrPh');ocrInput.setAttribute('aria-label',t('aiModeOcr'));
  const ocrGo=btn('btn primary',t('aiSearch'));ocrRow.append(ocrInput,ocrGo);
  const ocrBox=mk('div','ai-opt'),ocrRun=btn('btn btn-cloud',t('aiOcrBtn')),ocrStop=btn('btn btn-util',t('aiCancel')),ocrNote=mk('p','ai-note',t('aiOcrSize',{n:OCR_MB})),ocrBar=mk('progress','ai-progress'),ocrStatus=mk('p','ai-status');
  ocrStop.hidden=true;ocrBar.max=1;ocrBar.value=0;ocrBar.hidden=true;ocrBar.setAttribute('aria-label',t('aiOcrBtn'));ocrStatus.setAttribute('role','status');
  const ocrBtns=mk('div','ai-row');ocrBtns.append(ocrRun,ocrStop);ocrBox.append(ocrBtns,ocrNote,ocrBar,ocrStatus);
  ocr.append(ocrRow,ocrBox);
  const status=mk('p','ai-result-status'),results=mk('div','tiles ai-results');status.setAttribute('role','status');
  rootEl.append(title,privacy,seg,sem,ocr,status,results);

  const live=()=>(ctx.getItems()||[]).filter(it=>it&&!it.gone&&!it.err);
  function labels(){
    title.textContent=t('aiTitle');privacy.textContent=t('aiPrivacy');semBtn.textContent=t('aiModeSemantic');ocrBtn.textContent=t('aiModeOcr');
    semInput.placeholder=t('aiQueryPh');ocrInput.placeholder=t('aiOcrPh');semGo.textContent=ocrGo.textContent=t('aiSearch');chipsLabel.textContent=t('aiChips');instant.textContent=t('aiInstant');
    if(ai.state.clip==='idle'||ai.state.clip==='failed')clipGo.textContent=t('aiClipBtn',{n:CLIP_MB});
    ocrRun.textContent=t('aiOcrBtn');ocrStop.textContent=t('aiCancel');ocrNote.textContent=t('aiOcrSize',{n:OCR_MB});
    chipBtns.forEach(b=>{b.textContent=conceptLabel(b.dataset.concept,ctx.lang());});
  }
  function setMode(m){mode=m;semBtn.setAttribute('aria-pressed',String(m==='semantic'));ocrBtn.setAttribute('aria-pressed',String(m==='ocr'));sem.hidden=m!=='semantic';ocr.hidden=m!=='ocr';results.replaceChildren();status.textContent='';}
  function reasonText(r){return r.reasons.slice(0,3).map(x=>x.kind==='concept'?conceptLabel(x.id,ctx.lang()):x.kind==='clip'?'CLIP':x.value).join('・');}
  function show(rows,partial){
    results.replaceChildren();const ids=rows.map(r=>r.item.id);
    for(const r of rows.slice(0,120)){const tile=ctx.renderTile(r.item,ids);const why=r.snippet||reasonText(r);if(why)tile.append(mk('div','chip ai-why',why));results.append(tile);}
    status.textContent=rows.length?t('aiResults',{n:rows.length})+(partial?' · '+t('aiPartial'):''):t('aiNoResults');
  }
  async function runSemantic(){
    const q=semInput.value.trim();if(!q){results.replaceChildren();status.textContent='';return;}
    const items=live(),sctx=Object.assign({scoreOf:ctx.scoreOf,ocrOf:it=>ai.ocrOf(ctx.keyOf(it))},ctx.searchContext?ctx.searchContext(items):{});
    let rows=semanticSearch(items,q,sctx),partial=rows.partial;
    if(ai.state.clip==='ready'){
      const vec=await ai.embedText(clipPrompt(q)||q),sims=ai.clipScores(vec);
      if(sims.size){
        const byKey=new Map(items.map(it=>[ctx.keyOf(it),it])),ranked=[...sims].filter(([k])=>byKey.has(k)).sort((a,b)=>b[1]-a[1]),best=ranked.length?ranked[0][1]:0;
        const map=new Map(rows.map(r=>[r.item,r]));
        for(const [k,s] of ranked.slice(0,48)){if(s<best-.04)break;const it=byKey.get(k),r=map.get(it);if(r){r.score+=s*5;r.reasons.push({kind:'clip'});}else{const nr={item:it,score:s*5,hits:0,reasons:[{kind:'clip'}]};rows.push(nr);map.set(it,nr);}}
        rows.sort((a,b)=>b.score-a.score);partial=false;
      }
    }
    show(rows,partial);
  }
  async function runOcrSearch(){
    const q=ocrInput.value.trim();await ai.init();
    if(!ai.ocrText.size){results.replaceChildren();status.textContent=t('aiOcrNone');return;}
    if(!q){results.replaceChildren();status.textContent='';return;}
    show(ocrSearch(live(),q,it=>ai.ocrOf(ctx.keyOf(it))),false);
  }
  semBtn.addEventListener('click',()=>setMode('semantic'));ocrBtn.addEventListener('click',()=>{setMode('ocr');ai.init();});
  semGo.addEventListener('click',runSemantic);ocrGo.addEventListener('click',runOcrSearch);
  let typing=0;semInput.addEventListener('input',()=>{clearTimeout(typing);typing=setTimeout(runSemantic,250);});
  semInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();runSemantic();}});
  ocrInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();runOcrSearch();}});
  chips.addEventListener('click',e=>{const b=e.target.closest('.ai-chip');if(!b)return;semInput.value=conceptLabel(b.dataset.concept,ctx.lang());runSemantic();});
  clipGo.addEventListener('click',async()=>{
    if(ai.state.clip==='loading')return;
    if(ai.state.clip!=='ready'){
      clipGo.disabled=true;clipBar.hidden=false;clipBar.value=0;clipStatus.textContent=t('aiClipLoading',{p:0});
      const ok=await ai.loadClip(f=>{clipBar.value=f;clipStatus.textContent=t('aiClipLoading',{p:Math.round(f*100)});});
      if(!ok){clipGo.disabled=false;clipBar.hidden=true;clipStatus.textContent=t('aiClipFail');return;}
    }
    stopClip=false;clipGo.disabled=true;const items=live().filter(it=>it.kind!=='video'||it.poster);
    await ai.indexClip(items.map(it=>({key:ctx.keyOf(it),url:()=>ctx.imageUrl(it),release:u=>ctx.releaseUrl&&ctx.releaseUrl(u)})),{onProgress:(i,n)=>{clipBar.value=n?i/n:1;clipStatus.textContent=t('aiClipIndexing',{i,n});},shouldStop:()=>stopClip||!rootEl.isConnected});
    clipBar.hidden=true;clipGo.disabled=false;clipGo.textContent=t('aiClipReindex');clipStatus.textContent=t('aiClipReady');
    if(semInput.value.trim())runSemantic();
  });
  ocrRun.addEventListener('click',async()=>{
    stopOcr=false;ocrRun.disabled=true;ocrStop.hidden=false;ocrBar.hidden=false;ocrBar.value=0;
    const items=live().filter(it=>it.kind!=='video');ocrStatus.textContent=t('aiOcrRunning',{i:0,n:items.length});
    const r=await ai.runOcr(items.map(it=>({key:ctx.keyOf(it),image:()=>ctx.imageFor(it)})),{lang:ctx.lang(),onProgress:(i,n)=>{ocrBar.value=n?i/n:1;ocrStatus.textContent=t('aiOcrRunning',{i,n});},shouldStop:()=>stopOcr||!rootEl.isConnected});
    ocrRun.disabled=false;ocrStop.hidden=true;ocrBar.hidden=true;
    const withText=[...ai.ocrText.values()].filter(Boolean).length;
    ocrStatus.textContent=r.failed?t('aiOcrFail'):t('aiOcrDone',{n:ai.ocrText.size,m:withText});
    if(ocrInput.value.trim())runOcrSearch();
  });
  ocrStop.addEventListener('click',()=>{stopOcr=true;});
  labels();setMode('semantic');
  return{engine:ai,refresh(){labels();if(mode==='semantic'&&semInput.value.trim())runSemantic();},search:runSemantic,setQuery(q){semInput.value=q;return runSemantic();}};
}

return{CLIP_CDN,CLIP_MODEL,CLIP_MB,TESS_CDN,OCR_MB,CONCEPTS,CHIP_IDS,conceptLabel,parseQuery,channelMeans,semanticSearch,ocrSearch,clipPrompt,cosine,ocrLangs,createLocalAI,mountPanel};
});
