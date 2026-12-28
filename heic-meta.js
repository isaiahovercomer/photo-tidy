/* 主恢復相簿收納師 Lord's Recovery Album Keeper — EXIF and size from JPEG and HEIC/HEIF originals (v3.4.3).
   Pure helpers, no DOM: a bounded EXIF (TIFF) reader shared by JPEG and HEIF, an ISO BMFF walker for HEIF
   (meta → pitm / iinf / iloc / idat / iref / iprp) that reads only small slices of the file, and the native-first
   HEIC decode order used on iPhone, iPad and Safari (the browser first, the bundled libheif as the fallback).
   Malformed or oversized files give empty results instead of throwing. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.AlbumHeicMeta=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const HEAD=1048576,MAX_META=4194304,MAX_EXIF=1048576,MAX_TOP=64,MAX_ITEMS=4096;
function parseExifDate(value){if(typeof value!=='string')return null;const m=/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec(value);if(!m)return null;const n=new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6]).getTime();return Number.isFinite(n)?n:null;}
/* The EXIF fields the app uses, from a TIFF header at `base` inside `d`. Offsets are relative to `base`. */
function parseTiff(d,base){
  const result={};
  try{
    const little=d.getUint16(base)===0x4949,u16=off=>d.getUint16(off,little),u32=off=>d.getUint32(off,little);
    if(u16(base+2)!==42)return result;
    const sizes={1:1,2:1,3:2,4:4,5:8,7:1,9:4,10:8};
    const read=entry=>{
      const type=u16(entry+2),count=u32(entry+4),size=sizes[type];if(!size||count>10000)return null;
      const off=count*size<=4?entry+8:base+u32(entry+8);if(off<base||off+count*size>d.byteLength)return null;
      if(type===2){let str='';for(let i=0;i<count&&d.getUint8(off+i);i++)str+=String.fromCharCode(d.getUint8(off+i));return str;}
      const values=[];for(let i=0;i<count;i++){const q=off+i*size;if(type===3)values.push(u16(q));else if(type===4)values.push(u32(q));else if(type===5)values.push(u32(q)/(u32(q+4)||1));else values.push(d.getUint8(q));}return count===1?values[0]:values;
    };
    const visit=(offset,kind)=>{const at=base+offset,count=u16(at);if(count>1024)return;for(let i=0;i<count;i++){const e=at+2+i*12,tag=u16(e),value=read(e);if(kind==='root'){if(tag===0x10f)result.make=value;if(tag===0x110)result.model=value;if(tag===0x132&&!result.dateTime)result.dateTime=parseExifDate(value);if(tag===0x8769&&value)visit(value,'exif');if(tag===0x8825&&value)visit(value,'gps');}else if(kind==='exif'){if(tag===0x9003)result.dateTime=parseExifDate(value)||result.dateTime;if(tag===0x8827)result.iso=value;if(tag===0xa434)result.lensModel=value;}else{if(tag===1)result.latRef=value;if(tag===2)result.lat=value;if(tag===3)result.lngRef=value;if(tag===4)result.lng=value;}}};
    visit(u32(base+4),'root');
  }catch(e){/* invalid EXIF: keep what was read */}
  const coord=(a,ref)=>Array.isArray(a)&&a.length>=3?(a[0]+a[1]/60+a[2]/3600)*(/^[SW]$/i.test(ref||'')?-1:1):null;
  const lat=coord(result.lat,result.latRef),lng=coord(result.lng,result.lngRef);if(lat!==null&&lng!==null)result.gps={lat,lng};
  delete result.lat;delete result.lng;delete result.latRef;delete result.lngRef;
  return result;
}
/* The TIFF header inside a JPEG's APP1 "Exif" segment, or 0. */
function jpegTiffBase(d){
  try{
    if(d.getUint16(0)!==0xffd8)return 0;
    let p=2;
    while(p+4<=d.byteLength){if(d.getUint8(p)!==0xff)break;const marker=d.getUint8(p+1);if(marker===0xda||marker===0xd9)break;const len=d.getUint16(p+2);if(len<2||p+2+len>d.byteLength)break;if(marker===0xe1&&len>=8&&d.getUint32(p+4)===0x45786966&&d.getUint16(p+8)===0)return p+10;p+=2+len;}
  }catch(e){/* truncated */}
  return 0;
}
const fourcc=(d,p)=>String.fromCharCode(d.getUint8(p),d.getUint8(p+1),d.getUint8(p+2),d.getUint8(p+3));
const isHeifHead=d=>d.byteLength>=12&&d.getUint32(4)===0x66747970;   // 'ftyp' as the first box
/* An unsigned big-endian integer of 0, 2, 4 or 8 bytes; null when it would not be a safe JS number. */
function uint(d,p,n){if(n===0)return 0;if(n===2)return d.getUint16(p);if(n===4)return d.getUint32(p);if(n===8){const hi=d.getUint32(p);return hi<0x200000?hi*4294967296+d.getUint32(p+4):null;}return null;}
/* Child boxes in [start, end): {type, at, body, end}. Stops at the first box that does not fit. */
function boxes(d,start,end){
  const out=[];let p=start;
  while(p+8<=end&&out.length<MAX_ITEMS){
    let size=d.getUint32(p),body=p+8;const type=fourcc(d,p+4);
    if(size===1){if(p+16>end)break;size=uint(d,p+8,8);body=p+16;}else if(size===0)size=end-p;
    if(size==null||size<body-p||p+size>end)break;
    out.push({type,at:p,body,end:p+size});p+=size;
  }
  return out;
}
/* Item properties of the meta box: primary item, Exif item locations, and the primary image size after rotation. */
function parseMeta(d,start,end){
  const info={primary:null,items:new Map(),loc:new Map(),idat:null,cdsc:new Map(),props:[],assoc:new Map()};
  for(const b of boxes(d,start+4,end)){   // meta is a FullBox: skip version and flags
    const v=d.getUint8(b.body),p=b.body+4;
    if(b.type==='pitm')info.primary=v===0?d.getUint16(p):d.getUint32(p);
    else if(b.type==='idat')info.idat={start:b.body,end:b.end};
    else if(b.type==='iinf'){
      for(const e of boxes(d,p+(v===0?2:4),b.end)){if(e.type!=='infe')continue;const ev=d.getUint8(e.body);if(ev<2)continue;
        const q=e.body+4,id=ev===2?d.getUint16(q):d.getUint32(q),tq=q+(ev===2?2:4)+2;if(tq+4>e.end)continue;info.items.set(id,fourcc(d,tq));}
    }else if(b.type==='iloc'){
      const sizes=d.getUint8(p),more=d.getUint8(p+1),offSize=sizes>>4,lenSize=sizes&15,baseSize=more>>4,idxSize=v>0?more&15:0;
      let q=p+2;const count=v<2?d.getUint16(q):d.getUint32(q);q+=v<2?2:4;if(count>MAX_ITEMS)continue;
      for(let i=0;i<count&&q<b.end;i++){
        const id=v<2?d.getUint16(q):d.getUint32(q);q+=v<2?2:4;
        let method=0;if(v>0){method=d.getUint16(q)&15;q+=2;}
        q+=2;const baseOff=uint(d,q,baseSize);q+=baseSize;const n=d.getUint16(q);q+=2;const extents=[];
        if(n>256||q+n*(idxSize+offSize+lenSize)>b.end)break;
        for(let k=0;k<n;k++){q+=idxSize;const off=uint(d,q,offSize);q+=offSize;const len=uint(d,q,lenSize);q+=lenSize;extents.push({off,len});}
        info.loc.set(id,{method,base:baseOff,extents});
      }
    }else if(b.type==='iref'){
      const w=v===0?2:4;
      for(const r of boxes(d,p,b.end)){if(r.type!=='cdsc')continue;let q=r.body;const from=w===2?d.getUint16(q):d.getUint32(q);q+=w;const n=d.getUint16(q);q+=2;const to=[];for(let k=0;k<n&&q+w<=r.end;k++,q+=w)to.push(w===2?d.getUint16(q):d.getUint32(q));info.cdsc.set(from,to);}
    }else if(b.type==='iprp'){
      for(const c of boxes(d,b.body,b.end)){
        if(c.type==='ipco')info.props=boxes(d,c.body,c.end);
        else if(c.type==='ipma'){const cv=d.getUint8(c.body),wide=d.getUint8(c.body+3)&1;let q=c.body+4;const n=d.getUint32(q);q+=4;
          for(let k=0;k<n&&k<MAX_ITEMS&&q<c.end;k++){const id=cv<1?d.getUint16(q):d.getUint32(q);q+=cv<1?2:4;const m=d.getUint8(q++),list=[];for(let j=0;j<m&&q<c.end;j++){list.push(wide?d.getUint16(q)&0x7fff:d.getUint8(q)&0x7f);q+=wide?2:1;}info.assoc.set(id,list);}}
      }
    }
  }
  return info;
}
function primarySize(d,info){
  let w=0,h=0,rot=0;
  for(const index of info.assoc.get(info.primary)||[]){const pb=info.props[index-1];if(!pb)continue;
    if(pb.type==='ispe'&&pb.body+12<=pb.end){w=d.getUint32(pb.body+4);h=d.getUint32(pb.body+8);}
    if(pb.type==='irot'&&pb.body<pb.end)rot=d.getUint8(pb.body)&3;}
  if(!w||!h)return null;
  return rot&1?{w:h,h:w}:{w,h};
}
function exifItem(info){
  const ids=[...info.items].filter(([,type])=>type==='Exif').map(([id])=>id);
  return ids.find(id=>(info.cdsc.get(id)||[]).includes(info.primary))??ids[0]??null;
}
/* The TIFF header inside an Exif item: 4-byte offset, usually "Exif\0\0", then "II*\0" or "MM\0*". */
function exifTiffBase(d){
  if(d.byteLength<12)return -1;
  const ok=p=>p>=0&&p+8<=d.byteLength&&((d.getUint16(p)===0x4949&&d.getUint16(p+2)===0x2a00)||(d.getUint16(p)===0x4d4d&&d.getUint16(p+2)===0x002a));
  const first=4+d.getUint32(0);if(ok(first))return first;
  for(let p=0;p<Math.min(64,d.byteLength-8);p++)if(ok(p))return p;
  return -1;
}
/* read(start, end) → Promise<ArrayBuffer>. Returns {dims, exif} for a HEIF/HEIC file, or null when it is not one. */
async function readHeif(read,fileSize){
  const view=async(s,e)=>new DataView(await read(s,Math.min(e,fileSize)));
  let p=0,meta=null;
  for(let i=0;i<MAX_TOP&&p+8<=fileSize;i++){
    const h=await view(p,p+16);if(h.byteLength<8)break;
    let size=h.getUint32(0);const type=fourcc(h,4);
    if(i===0&&type!=='ftyp')return null;
    if(size===1){if(h.byteLength<16)break;size=uint(h,8,8);}else if(size===0)size=fileSize-p;
    if(size==null||size<8)break;
    if(type==='meta'){if(size>MAX_META||p+size>fileSize)return{dims:null,exif:{}};meta={start:p,size};break;}
    p+=size;
  }
  if(!meta)return{dims:null,exif:{}};
  const d=await view(meta.start,meta.start+meta.size),hdr=d.getUint32(0)===1?16:8;
  let info;try{info=parseMeta(d,hdr,d.byteLength);}catch(e){return{dims:null,exif:{}};}
  let dims=null;try{dims=primarySize(d,info);}catch(e){/* no size */}
  let exif={};
  try{
    const id=exifItem(info),loc=id==null?null:info.loc.get(id);
    if(loc&&loc.base!=null&&loc.method<2){
      const parts=[];let total=0;
      for(const x of loc.extents){
        if(x.off==null||!x.len||x.len>MAX_EXIF||(total+=x.len)>MAX_EXIF)throw new Error('extent');
        if(loc.method===1){if(!info.idat)throw new Error('idat');const s=info.idat.start+loc.base+x.off;if(s+x.len>info.idat.end)throw new Error('idat range');parts.push(new Uint8Array(d.buffer,d.byteOffset+s,x.len));}
        else{const s=loc.base+x.off;if(s+x.len>fileSize)throw new Error('range');parts.push(new Uint8Array(await read(s,s+x.len)));}
      }
      const bytes=new Uint8Array(total);let q=0;for(const part of parts){bytes.set(part,q);q+=part.length;}
      const ed=new DataView(bytes.buffer),base=exifTiffBase(ed);
      if(base>=0)exif=parseTiff(ed,base);
    }
  }catch(e){exif={};}
  return{dims,exif};
}
/* Blob helpers with one bounded head read shared between size and EXIF for the same file. */
const memo=typeof WeakMap==='function'?new WeakMap():null;
function readerFor(blob,head){return async(s,e)=>e<=head.byteLength?head.slice(s,e):blob.slice(s,e).arrayBuffer();}
function inspect(blob){
  if(memo&&memo.has(blob))return memo.get(blob);
  const job=(async()=>{
    const head=await blob.slice(0,HEAD).arrayBuffer(),d=new DataView(head);
    if(d.byteLength>=2&&d.getUint16(0)===0xffd8){const base=jpegTiffBase(d);return{kind:'jpeg',dims:null,exif:base?parseTiff(d,base):{}};}
    if(isHeifHead(d)){const r=await readHeif(readerFor(blob,head),blob.size);if(r)return{kind:'heif',...r};}
    return{kind:'other',dims:null,exif:{}};
  })().catch(()=>({kind:'other',dims:null,exif:{}}));
  if(memo)memo.set(blob,job);
  return job;
}
async function readExif(blob){return{...(await inspect(blob)).exif};}
async function heifDims(blob){const r=await inspect(blob);return r.kind==='heif'&&r.dims?{...r.dims}:null;}
const isHeifFile=f=>!!f&&(/\.hei[cf]$/i.test(f.name||'')||/^image\/hei[cf]/i.test(f.type||''));
const hasExifFile=f=>!!f&&(/\.(jpe?g|hei[cf])$/i.test(f.name||'')||/^image\/(jpeg|hei[cf])/i.test(f.type||''));
/* Safari on iPhone, iPad and Mac decodes HEIC itself. Every iOS browser uses the same WebKit decoder, so all of them try it;
   on a Mac only Safari does. */
function likelyNativeHeif(ua,touchPoints){const s=String(ua||'');if(/iPhone|iPad|iPod/i.test(s)||(/Macintosh/i.test(s)&&touchPoints>1))return true;return/Macintosh/i.test(s)&&/Version\/\d+.*Safari\//.test(s)&&!/Chrome|Chromium|Edg\/|Firefox|OPR\//.test(s);}
function newNativeState(){return{native:null,misses:0};}
/* Native-first HEIC decode. The browser's picture is used only when it matches the size from the file (so its rotation is
   right); after two misses without a success the browser is no longer tried. libheif stays the fallback. */
async function decodeHeic(o){
  const{file,maxSide,dims,tryNative,native,libheif,resize,state}=o;
  const fit=async(src,owned)=>{
    const scale=maxSide?Math.min(1,maxSide/Math.max(src.width,src.height)):1;
    if(scale<1){const out=await resize(src,Math.max(1,Math.round(src.width*scale)),Math.max(1,Math.round(src.height*scale)));if(owned&&src.close)src.close();return out;}
    return owned?src:resize(src);
  };
  if(tryNative&&state&&state.native!==false){
    let bmp=null;
    try{bmp=await native(file);}catch(e){bmp=null;}
    if(bmp&&bmp.width&&bmp.height&&matches(bmp,dims)){state.native=true;state.misses=0;return fit(bmp,true);}
    if(bmp&&bmp.close)bmp.close();
    if(state.native!==true&&++state.misses>=2)state.native=false;
  }
  return fit(await libheif(file),false);
}
function matches(bmp,dims){
  if(!dims||!dims.w||!dims.h)return true;
  const a=bmp.width/bmp.height,b=dims.w/dims.h;
  return Math.abs(a-b)/b<0.02&&Math.max(bmp.width,bmp.height)>=0.5*Math.max(dims.w,dims.h);
}
return{parseExifDate,parseTiff,jpegTiffBase,readHeif,readExif,heifDims,isHeifFile,hasExifFile,likelyNativeHeif,newNativeState,decodeHeic};
});
