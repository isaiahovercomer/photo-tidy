/* 主恢復相簿收納師 Lord's Recovery Album Keeper — instant album resume from this device's analysis cache (v3.4.1).
   Pure helpers, no DOM: read cache keys, rebuild the album from cached records (new ones with a small thumbnail and
   older v3.4.0 ones without), and attach freshly picked files back to restored photos without losing any marks. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.AlbumCacheResume=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const KEY_RE=/^face_v2_(if|fa)_(photo|video)\|/;
const ENGINES={if:'insightface',fa:'face-api'};
const num=v=>{const n=Number(v);return Number.isFinite(n)?n:null;};
/* 'face_v2_(if|fa)_(photo|video)|<path>|<size>|<mtime>'. A path may itself hold '|', so size and mtime are the last two
   segments and the path is everything between the first '|' and those two. */
function parseCacheKey(key){
  if(typeof key!=='string')return null;
  const m=KEY_RE.exec(key);if(!m)return null;
  const rest=key.slice(m[0].length),b=rest.lastIndexOf('|');if(b<0)return null;
  const a=rest.lastIndexOf('|',b-1);if(a<0)return null;
  const path=rest.slice(0,a);if(!path)return null;
  const size=num(rest.slice(a+1,b)),mtime=num(rest.slice(b+1));
  return{engine:ENGINES[m[1]],engineCode:m[1],kind:m[2],path,name:path.slice(path.lastIndexOf('/')+1),size,mtime};
}
const identity=meta=>meta.kind+'|'+meta.path+'|'+meta.size+'|'+meta.mtime;
const usable=v=>!!(v&&typeof v==='object'&&(v.w||v.gray||v.hi!=null||v.thumb||v.poster));
function rank(e,engine){const v=e.value;return(engine&&(v.engine===engine||e.meta.engine===engine)?8:0)+(v.thumb?4:0)+(Array.isArray(v.faces)&&v.faces.length?2:0)+(Array.isArray(v.categories)?1:0);}
/* One record per file (kind|path|size|mtime): the one from the current face engine, or with a thumbnail or faces, wins;
   gaps it has (thumbnail, poster, categories, EXIF) are filled from the other records of the same file. */
function dedupeEntries(entries,engine){
  const groups=new Map();
  for(const e of entries||[]){
    if(!e)continue;const meta=parseCacheKey(e.key);if(!meta||!usable(e.value))continue;
    const id=identity(meta);if(!groups.has(id))groups.set(id,[]);groups.get(id).push({key:e.key,value:e.value,meta});
  }
  const out=[];
  for(const [id,list] of groups){
    list.sort((x,y)=>rank(y,engine)-rank(x,engine));
    const best=list[0],value={...best.value};
    for(const o of list.slice(1))for(const f of ['thumb','poster','categories','sceneVec','exif','dateTime','name'])if(value[f]==null&&o.value[f]!=null)value[f]=o.value[f];
    out.push({key:best.key,value,meta:best.meta,id});
  }
  return out;
}
/* The face engine most restored records came from, so cached faces are compared the right way. */
function majorityEngine(list){const n={};for(const e of list){const g=e.value.engine||e.meta.engine;if(g)n[g]=(n[g]||0)+1;}let best=null;for(const g in n)if(!best||n[g]>n[best])best=g;return best;}
function toItem(e,id){
  const v=e.value,m=e.meta;
  return{id,name:v.name||m.name,path:m.path,size:m.size!=null?m.size:v.size,mtime:m.mtime!=null?m.mtime:v.mtime,kind:m.kind,pathKind:'cache',
    dateTime:v.dateTime||(v.exif&&v.exif.dateTime)||m.mtime||0,exif:v.exif||{},w:v.w,h:v.h,sharp:v.sharp,luminance:v.luminance,histogram:v.histogram,hi:v.hi,lo:v.lo,gray:v.gray,dur:v.dur||0,poster:v.poster||null,
    categories:v.categories,sceneVec:v.sceneVec,faces:Array.isArray(v.faces)?v.faces:null,cacheKey:e.key,cachedThumb:v.thumb||v.poster||null,fromCache:true,file:null,handle:null};
}
/* entries: [{key, value}] straight from IndexedDB. lastSession (optional): {cacheKeys} saved while scanning; when its
   files are in the cache only those are restored, in that order. Otherwise every cached file comes back, sorted by path. */
function buildRestoredItems(entries,opts={}){
  const list=dedupeEntries(entries,opts.engine);
  let chosen=null;const keys=opts.lastSession&&Array.isArray(opts.lastSession.cacheKeys)?opts.lastSession.cacheKeys:null;
  if(keys&&keys.length){
    const byId=new Map(list.map(e=>[e.id,e])),seen=new Set();chosen=[];
    for(const k of keys){const meta=parseCacheKey(k);if(!meta)continue;const id=identity(meta),e=byId.get(id);if(e&&!seen.has(id)){seen.add(id);chosen.push(e);}}
    if(!chosen.length)chosen=null;
  }
  const fromSession=!!chosen;
  if(!chosen)chosen=list.slice().sort((a,b)=>a.meta.path<b.meta.path?-1:a.meta.path>b.meta.path?1:0);
  return{items:chosen.map((e,i)=>toItem(e,i)),engine:majorityEngine(chosen),total:list.length,fromSession};
}
/* How many distinct files the cache holds (what the resume banner shows). */
function countRestorable(entries){return dedupeEntries(entries).length;}
const needsRelink=it=>!!(it&&it.fromCache&&!it.file&&!it.handle);
/* Attach freshly picked files to restored photos. incoming: [{path, name, size, mtime, file?, handle?, parent?}].
   Match on path|size|mtime first, then name|size|mtime (a different root folder was picked). Ids, selections, delete
   marks, favourites and scene edits live on the items or in sets keyed by id, so they stay as they were. */
function matchLive(items,incoming){
  const byPath=new Map(),byName=new Map();
  for(const it of items||[]){if(!it||it.gone)continue;byPath.set(it.path+'|'+it.size+'|'+it.mtime,it);const nk=it.name+'|'+it.size+'|'+it.mtime;if(!byName.has(nk))byName.set(nk,[]);byName.get(nk).push(it);}
  const done=new Set(),renamed=[];let linked=0;
  for(const inc of incoming||[]){
    if(!inc||inc.size==null||inc.mtime==null)continue;
    let it=byPath.get(inc.path+'|'+inc.size+'|'+inc.mtime);
    if(!it||done.has(it)){it=(byName.get(inc.name+'|'+inc.size+'|'+inc.mtime)||[]).find(x=>!done.has(x));if(!it)continue;}
    if(done.has(it))continue;done.add(it);
    it.file=inc.file||null;it.handle=inc.handle||null;if(inc.parent)it.parent=inc.parent;
    if(inc.path&&inc.path!==it.path){renamed.push({fromPath:it.path,toPath:inc.path});it.path=inc.path;}
    if(inc.pathKind)it.pathKind=inc.pathKind;
    it.fromCache=false;linked++;
  }
  return{linked,renamed,remaining:(items||[]).filter(needsRelink).length};
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
function dateLabel(it){
  const v=it&&(it.dateTime||it.mtime);if(!v)return'';
  if(typeof v==='string'){const m=/^(\d{4})[:\-](\d{2})[:\-](\d{2})/.exec(v);return m?m[1]+'-'+m[2]+'-'+m[3]:'';}
  const d=new Date(v);if(Number.isNaN(d.getTime()))return'';
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
const clip=(s,n)=>{s=String(s||'');return s.length>n?s.slice(0,n-1)+'…':s;};
/* A warm Polaroid card (camera or film icon, file name, date) for an old cache record that has no picture at all. */
function placeholderSvg(it){
  const video=it&&it.kind==='video',name=esc(clip(it&&it.name,22)),date=esc(dateLabel(it));
  const icon=video?'<rect x="58" y="62" width="84" height="56" rx="8" fill="none" stroke="#c8643c" stroke-width="5"/><path d="M92 76l22 14-22 14z" fill="#c8643c"/>'
    :'<path d="M60 76a8 8 0 0 1 8-8h12l6-9h28l6 9h12a8 8 0 0 1 8 8v40a8 8 0 0 1-8 8H68a8 8 0 0 1-8-8z" fill="none" stroke="#c8643c" stroke-width="5" stroke-linejoin="round"/><circle cx="100" cy="96" r="15" fill="none" stroke="#c8643c" stroke-width="5"/>';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect width="200" height="200" fill="#fdf8f1"/><rect x="14" y="14" width="172" height="134" rx="6" fill="#f6e7d2"/>'+icon
    +'<text x="100" y="170" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#5d4a3a">'+name+'</text><text x="100" y="188" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#9a7f66">'+date+'</text></svg>';
  return'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
/* The best picture available without the original file. */
function previewSrc(it){
  if(!it)return placeholderSvg({});
  const face=Array.isArray(it.faces)&&it.faces[0]&&it.faces[0].thumb;
  return it.cachedThumb||it.poster||face||placeholderSvg(it);
}
return{parseCacheKey,dedupeEntries,buildRestoredItems,countRestorable,matchLive,needsRelink,placeholderSvg,previewSrc,dateLabel};
});
