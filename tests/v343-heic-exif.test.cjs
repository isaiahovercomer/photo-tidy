const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');const {execSync}=require('node:child_process');
const H=require('../heic-meta.js');
const ROOT=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
function fnSource(src,name){let i=src.indexOf('async function '+name+'(');if(i<0)i=src.indexOf('function '+name+'(');assert.ok(i>=0,name);let depth=0,j=src.indexOf('{',i);for(let k=j;k<src.length;k++){if(src[k]==='{')depth++;else if(src[k]==='}'&&--depth===0)return src.slice(i,k+1);}return src.slice(i);}

/* ---------- tiny builders ---------- */
const cat=(...parts)=>Buffer.concat(parts.map(p=>Buffer.isBuffer(p)?p:Buffer.from(p)));
const u8=n=>Buffer.from([n&255]),u16=n=>{const b=Buffer.alloc(2);b.writeUInt16BE(n);return b;},u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b;};
const box=(type,...body)=>{const b=cat(...body);return cat(u32(b.length+8),type,b);};
const full=(type,v,flags,...body)=>box(type,u8(v),u8(flags>>16),u8(flags>>8),u8(flags),...body);
/* A TIFF (little or big endian) with Make, Model, DateTimeOriginal, ISO, LensModel and GPS 25°2'1.8"N 121°33'54"E. */
function tiff(little=true){
  const W16=(b,o,v)=>little?b.writeUInt16LE(v,o):b.writeUInt16BE(v,o),W32=(b,o,v)=>little?b.writeUInt32LE(v,o):b.writeUInt32BE(v,o);
  const b=Buffer.alloc(512);b.write(little?'II':'MM',0,'latin1');W16(b,2,42);W32(b,4,8);let data=300;
  const str=s=>{const o=data;b.write(s+'\0',o,'latin1');data+=s.length+1;return{count:s.length+1,o};};
  const rat=list=>{const o=data;for(const [n,d] of list){W32(b,data,n);W32(b,data+4,d);data+=8;}return o;};
  const ifd=(at,entries)=>{W16(b,at,entries.length);entries.forEach(([tag,type,count,val],i)=>{const e=at+2+i*12;W16(b,e,tag);W16(b,e+2,type);W32(b,e+4,count);if(type===3&&count===1)W16(b,e+8,val);else W32(b,e+8,val);});W32(b,at+2+entries.length*12,0);};
  const make=str('Apple'),model=str('iPhone 15 Pro'),date=str('2026:12:24 19:30:05'),lens=str('iPhone 15 Pro back camera 6.86mm f/1.78');
  const lat=rat([[25,1],[2,1],[18,10]]),lng=rat([[121,1],[33,1],[54,1]]);
  ifd(8,[[0x10f,2,make.count,make.o],[0x110,2,model.count,model.o],[0x8769,4,1,80],[0x8825,4,1,160]]);
  ifd(80,[[0x8827,3,1,200],[0x9003,2,date.count,date.o],[0xa434,2,lens.count,lens.o]]);
  ifd(160,[[1,2,2,little?0x4e:0x4e000000],[2,5,3,lat],[3,2,2,little?0x45:0x45000000],[4,5,3,lng]]);
  return b.subarray(0,data);
}
const EXPECT={make:'Apple',model:'iPhone 15 Pro',dateTime:new Date(2026,11,24,19,30,5).getTime(),iso:200,lensModel:'iPhone 15 Pro back camera 6.86mm f/1.78'};
/* A HEIC: ftyp, meta (pitm 1, iinf hvc1 #1 + Exif #2, iref cdsc 2→1, iprp ispe 4032×3024 + irot, iloc), mdat (Exif). */
function heic({rot=1,little=true,method=0,ilocV=0,exifPrefix=true,mdatFirst=false,extra=null}={}){
  const payload=exifPrefix?cat(u32(6),'Exif\0\0',tiff(little)):cat(u32(0),tiff(little));
  const ftyp=box('ftyp','heic',u32(0),'mif1heic');
  const infe=(id,type)=>full('infe',2,0,u16(id),u16(0),type,'\0');
  const iinf=full('iinf',0,0,u16(2),infe(1,'hvc1'),infe(2,'Exif'));
  const iref=full('iref',0,0,box('cdsc',u16(2),u16(1),u16(1)));
  const ipco=box('ipco',full('ispe',0,0,u32(4032),u32(3024)),box('irot',u8(rot)));
  const ipma=full('ipma',0,0,u32(1),u16(1),u8(2),u8(0x81),u8(2));
  const idat=method===1?box('idat',Buffer.from('pad!'),payload):null;
  const build=exifAt=>{
    const ext=method===1?{base:0,off:4}:{base:exifAt,off:0};
    const item=ilocV>0?cat(u16(2),u16(method),u16(0),u32(ext.base),u16(1),u32(ext.off),u32(payload.length)):cat(u16(2),u16(0),u32(ext.base),u16(1),u32(ext.off),u32(payload.length));
    const iloc=full('iloc',ilocV,0,u8(0x44),u8(0x40),u16(2),cat(u16(1),ilocV>0?u16(0):Buffer.alloc(0),u16(0),u32(0),u16(1),u32(0),u32(4)),item);
    return full('meta',0,0,full('hdlr',0,0,u32(0),'pict',Buffer.alloc(13)),full('pitm',0,0,u16(1)),iinf,iref,box('iprp',ipco,ipma),iloc,...(idat?[idat]:[]),...(extra?[extra]:[]));
  };
  if(mdatFirst){const mdat=box('mdat',payload);const meta=build(ftyp.length+8);return cat(ftyp,mdat,meta);}
  let meta=build(0);const exifAt=ftyp.length+meta.length+8;meta=build(exifAt);return cat(ftyp,meta,box('mdat',payload,Buffer.alloc(64)));
}
/* From the 'iloc' type: version/flags 4, sizes 2, count 2, item 1 (18), item 2 id 2 + data ref 2 → its base_offset. */
const ILOC_ITEM2_BASE=4+4+2+2+18+2+2;
/* A Blob-like file that records every read. `size` may be larger than the bytes (zeros after them). */
function fakeBlob(buf,{size=buf.length,name='IMG_0001.HEIC',type=''}={}){const reads=[];return{name,type,size,reads,slice(s=0,e=size){s=Math.max(0,s);e=Math.min(size,e);reads.push([s,e]);return{arrayBuffer:async()=>{const out=new Uint8Array(Math.max(0,e-s));out.set(buf.subarray(Math.min(s,buf.length),Math.min(e,buf.length)));return out.buffer;}};}};}
function jpeg(t){const app1=cat('Exif\0\0',t);return cat(Buffer.from([0xff,0xd8,0xff,0xe0]),u16(16),'JFIF\0',Buffer.alloc(9),Buffer.from([0xff,0xe1]),u16(app1.length+2),app1,Buffer.from([0xff,0xda,0,2,0xff,0xd9]));}

test('HEIC：從 meta/iinf/iloc 找到 Exif 項目，讀出拍攝日期、GPS、相機與鏡頭',async()=>{
 for(const opts of [{},{little:false},{exifPrefix:false},{mdatFirst:true},{ilocV:1},{ilocV:1,method:1}]){
  const exif=await H.readExif(fakeBlob(heic(opts)));
  for(const [k,v] of Object.entries(EXPECT))assert.equal(exif[k],v,JSON.stringify(opts)+' '+k);
  assert.ok(Math.abs(exif.gps.lat-(25+2/60+1.8/3600))<1e-9&&Math.abs(exif.gps.lng-(121+33/60+54/3600))<1e-9,JSON.stringify(opts));
 }
});

test('HEIC 尺寸：ispe 加上 irot（90°／270° 長寬互換），比對主圖',async()=>{
 assert.deepEqual(await H.heifDims(fakeBlob(heic({rot:0}))),{w:4032,h:3024});
 assert.deepEqual(await H.heifDims(fakeBlob(heic({rot:1}))),{w:3024,h:4032});
 assert.deepEqual(await H.heifDims(fakeBlob(heic({rot:2}))),{w:4032,h:3024});
 assert.equal(await H.heifDims(fakeBlob(jpeg(tiff()),{name:'a.jpg'})),null,'not HEIF');
});

test('有界讀取：50 MB 的 HEIC 只讀檔頭 1 MB，不整檔讀入',async()=>{
 const f=fakeBlob(heic(),{size:50*1048576});const exif=await H.readExif(f);
 assert.equal(exif.make,'Apple');assert.ok(f.reads.every(([s,e])=>e-s<=1048576),JSON.stringify(f.reads));
 assert.deepEqual(await H.heifDims(f),{w:3024,h:4032});assert.equal(f.reads.length,1,'size and EXIF share one read per file');
 // Exif past the first 1 MB: one more slice of just the Exif item, not the whole file
 const pad=box('free',Buffer.alloc(2*1048576)),far=heic({mdatFirst:true}),ftypLen=far.readUInt32BE(0);
 const meta=far.subarray(ftypLen+far.readUInt32BE(ftypLen)),mdat=far.subarray(ftypLen,ftypLen+far.readUInt32BE(ftypLen));
 const moved=Buffer.from(meta),at=moved.indexOf(Buffer.from('iloc'))+ILOC_ITEM2_BASE;moved.writeUInt32BE(ftypLen+meta.length+pad.length+8,at);
 const g=fakeBlob(cat(far.subarray(0,ftypLen),moved,pad,mdat));assert.equal((await H.readExif(g)).model,'iPhone 15 Pro');
 assert.equal(g.reads.length,2);assert.ok(g.reads[1][1]-g.reads[1][0]<4096,JSON.stringify(g.reads));
});

test('損毀與惡意 HEIC：不拋錯、不無限迴圈，回傳空 EXIF',async()=>{
 const good=heic();const cases=[Buffer.alloc(0),Buffer.from('ftyp'),good.subarray(0,40),good.subarray(0,good.length-200),
  cat(box('ftyp','heic',u32(0)),u32(0xffffffff),'meta'),cat(box('ftyp','heic',u32(0)),u32(1),'meta',u32(0xffffffff),u32(0xffffffff)),
  cat(box('ftyp','heic',u32(0)),u32(4),'free'),cat(box('ftyp','heic',u32(0)),full('meta',0,0,u32(0xfffffff0),'iloc'))];
 // corrupt every byte of the meta box in turn and a few at random
 for(let i=24;i<good.length-60;i+=3){const b=Buffer.from(good);b[i]^=0xff;cases.push(b);}
 let seed=7;const rnd=()=>(seed=(seed*1103515245+12345)>>>0)/4294967296;
 for(let n=0;n<200;n++){const b=Buffer.from(good);for(let k=0;k<6;k++)b[24+Math.floor(rnd()*(b.length-24))]=Math.floor(rnd()*256);cases.push(b);}
 for(const c of cases){const f=fakeBlob(c);const exif=await H.readExif(f);assert.equal(typeof exif,'object');await H.heifDims(f);
  assert.ok(f.reads.every(([s,e])=>e-s<=4194304),'bounded');}
 // an Exif extent pointing past the end, or larger than 1 MB, is refused
 const past=Buffer.from(good),at=past.indexOf(Buffer.from('iloc'));past.writeUInt32BE(0x7ffffff0,at+ILOC_ITEM2_BASE);assert.deepEqual(await H.readExif(fakeBlob(past)),{});
 assert.deepEqual(await H.readExif(fakeBlob(Buffer.from('not an image at all'),{name:'x.heic'})),{});
});

test('JPEG：EXIF 結果與 v3.4.2 的 readExif 完全相同',async()=>{
 for(const little of [true,false]){
  const file=fakeBlob(jpeg(tiff(little)),{name:'a.jpg',type:'image/jpeg'});
  const exif=await H.readExif(file);
  for(const [k,v] of Object.entries(EXPECT))assert.equal(exif[k],v,k);
  assert.ok(Math.abs(exif.gps.lat-(25+2/60+1.8/3600))<1e-9);
 }
 let old;try{old=execSync('git show 6e38937fe49ee5476eb565ae75581f04cae6485b:app.js',{cwd:ROOT,encoding:'utf8',maxBuffer:64<<20,stdio:['ignore','pipe','ignore']});}catch(e){old=null;}
 if(!old)return;   // shallow or exported copy: expected JPEG values were still checked above
 const ctx={};vm.runInNewContext(fnSource(old,'readExif')+'\n'+fnSource(old,'parseExifDate'),ctx);
 const samples=[jpeg(tiff(true)),jpeg(tiff(false)),Buffer.from([0xff,0xd8,0xff,0xd9]),Buffer.from('plain'),jpeg(tiff().subarray(0,120))];
 for(const s of samples){const file={size:s.length,slice:(a,b)=>({arrayBuffer:async()=>{const c=s.subarray(a,b);return c.buffer.slice(c.byteOffset,c.byteOffset+c.length);}})};
  assert.deepEqual(JSON.parse(JSON.stringify(await H.readExif(file))),JSON.parse(JSON.stringify(await ctx.readExif(file))));}
});

test('原生解碼優先：成功時不載入 libheif、保留方向與尺寸並縮小',async()=>{
 const log=[];const bmp=(w,h,tag)=>({width:w,height:h,tag,close(){log.push('close '+tag);}});
 const resize=async(src,w,h)=>w?bmp(w,h,'scaled'):bmp(src.width,src.height,'copy');
 const libheif=async()=>{log.push('libheif');return{width:3024,height:4032};};
 const state=H.newNativeState(),dims={w:3024,h:4032};
 const out=await H.decodeHeic({file:{},maxSide:1280,dims,tryNative:true,state,libheif,resize,native:async()=>bmp(3024,4032,'native')});
 assert.deepEqual([out.width,out.height,out.tag],[960,1280,'scaled']);assert.deepEqual(log,['close native']);assert.equal(state.native,true);
 const full=await H.decodeHeic({file:{},maxSide:0,dims,tryNative:true,state,libheif,resize,native:async()=>bmp(3024,4032,'native2')});assert.equal(full.tag,'native2','no copy when no scaling');
});

test('原生解碼失敗、方向不符或非 Safari：退回 libheif；連續兩次失敗後不再嘗試原生',async()=>{
 const resize=async(src,w,h)=>({width:w||src.width,height:h||src.height,from:src.from});
 let libCalls=0,nativeCalls=0;const libheif=async()=>{libCalls++;return{width:3024,height:4032,from:'libheif'};};
 const closed=[];const wrong=async()=>{nativeCalls++;return{width:4032,height:3024,close(){closed.push(1);}};};   // rotation not applied
 const state=H.newNativeState(),dims={w:3024,h:4032};
 let out=await H.decodeHeic({file:{},maxSide:1280,dims,tryNative:true,state,libheif,resize,native:wrong});
 assert.equal(out.from,'libheif');assert.deepEqual([out.width,out.height],[960,1280]);assert.equal(closed.length,1,'the wrong bitmap is released');
 out=await H.decodeHeic({file:{},maxSide:1280,dims,tryNative:true,state,libheif,resize,native:async()=>{nativeCalls++;throw new Error('unsupported');}});
 assert.equal(out.from,'libheif');assert.equal(state.native,false);
 await H.decodeHeic({file:{},maxSide:1280,dims,tryNative:true,state,libheif,resize,native:wrong});assert.equal(nativeCalls,2,'native no longer tried');assert.equal(libCalls,3);
 const s2=H.newNativeState();await H.decodeHeic({file:{},maxSide:1280,dims,tryNative:false,state:s2,libheif,resize,native:wrong});assert.equal(nativeCalls,2,'not Safari: libheif only');
 // after one success a single odd file falls back without turning native off
 const s3=H.newNativeState();await H.decodeHeic({file:{},maxSide:0,dims,tryNative:true,state:s3,libheif,resize,native:async()=>({width:3024,height:4032})});
 for(let i=0;i<3;i++)await H.decodeHeic({file:{},maxSide:0,dims,tryNative:true,state:s3,libheif,resize,native:async()=>{throw new Error('odd');}});
 assert.equal(s3.native,true);
});

test('哪些瀏覽器先試原生 HEIC：iOS 全部、Mac 只有 Safari',()=>{
 assert.equal(H.likelyNativeHeif('Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1',5),true);
 assert.equal(H.likelyNativeHeif('Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1',5),true);
 assert.equal(H.likelyNativeHeif('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',5),true,'iPad desktop mode');
 assert.equal(H.likelyNativeHeif('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',0),true,'Mac Safari');
 assert.equal(H.likelyNativeHeif('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',0),false);
 assert.equal(H.likelyNativeHeif('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',5),false);
 assert.equal(H.likelyNativeHeif('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0',0),false);
});

/* analyze() as written in app.js, with an in-memory IndexedDB. */
async function runAnalyze(file,record){
 const src=read('app.js'),puts=[];const store=new Map(record?[[record.key,record.value]]:[]);
 const ctx={AlbumHeicMeta:H,S:{engine:'insightface',set:{faces:true},faceReady:true},CACHE_V:2,MAIN_LANE:{},
  DB:{get:async(s,k)=>store.get(k),put:(s,k,v)=>{puts.push(v);store.set(k,v);}},
  getFile:async it=>it.file,kindOf:()=>'photo',decode:async()=>{throw new Error('should use the cache');}};
 const helpers=src.split('\n').filter(l=>/^const (cacheKeyFor|engineDim|usableFaces) = /.test(l)).join('\n');
 vm.runInNewContext(helpers+'\nconst readExif = file => AlbumHeicMeta.readExif(file);\n'+fnSource(src,'readDims')+'\n'+fnSource(src,'analyze'),ctx);
 const it={name:file.name,path:'DCIM/'+file.name,file};await ctx.analyze(it,false);return{it,puts};
}
test('重新選取已快取的 HEIC：補上 EXIF、日期與真實尺寸，臉部資料原封不動；JPEG 快取不重寫',async()=>{
 const buf=heic(),file=fakeBlob(buf);file.lastModified=1766000000000;
 const key='face_v2_if_photo|DCIM/IMG_0001.HEIC|'+file.size+'|'+file.lastModified;
 const faces=[{desc:[0.1,0.2],box:[1,2,3,4],thumb:'data:x'}];
 const old={v:2,engine:'insightface',dim:512,w:960,h:1280,sharp:42,faces,thumb:'data:thumb',categories:['church'],name:'IMG_0001.HEIC',path:'DCIM/IMG_0001.HEIC',size:file.size,mtime:file.lastModified,kind:'photo',dateTime:file.lastModified,exif:{}};
 const {it,puts}=await runAnalyze(file,{key,value:old});
 assert.equal(it.dateTime,EXPECT.dateTime);assert.equal(it.exif.model,'iPhone 15 Pro');assert.ok(it.exif.gps);
 assert.equal(puts.length,1);const saved=puts[0];
 assert.deepEqual(saved.faces,faces);assert.equal(saved.thumb,'data:thumb');assert.deepEqual(saved.categories,['church']);assert.equal(saved.sharp,42);
 assert.equal(saved.dateTime,EXPECT.dateTime);assert.equal(saved.exif.make,'Apple');assert.deepEqual([saved.w,saved.h],[3024,4032]);
 // second time: nothing changed, nothing written
 const again=await runAnalyze(file,{key,value:saved});assert.equal(again.puts.length,0);
 // an unchanged JPEG record is not rewritten
 const j=jpeg(tiff()),jf=fakeBlob(j,{name:'a.jpg'});jf.lastModified=1;const jexif=await H.readExif(jf);
 const jkey='face_v2_if_photo|DCIM/a.jpg|'+jf.size+'|1';const jrec={v:2,engine:'insightface',w:10,h:10,faces:[],name:'a.jpg',path:'DCIM/a.jpg',size:jf.size,mtime:1,kind:'photo',dateTime:jexif.dateTime,exif:jexif};
 const jr=await runAnalyze(jf,{key:jkey,value:jrec});assert.equal(jr.puts.length,0);assert.equal(jr.it.exif.lensModel,EXPECT.lensModel);
});

test('接線：analyze 與 setQuery 都讀 HEIC EXIF，decode 先試原生，燈箱在原生成功後直接顯示原檔',()=>{
 const src=read('app.js');
 assert.match(fnSource(src,'analyze'),/AlbumHeicMeta\.hasExifFile\(file\) \? await readExif\(file\)/);
 assert.match(fnSource(src,'setQuery'),/AlbumHeicMeta\.hasExifFile\(file\)\?await readExif\(file\)/);
 assert.doesNotMatch(src,/\/\\\.jpe\?g\$\/i\.test\(file\.name\) \? await readExif/);
 assert.match(fnSource(src,'decode'),/AlbumHeicMeta\.decodeHeic\(\{[^}]*tryNative: tryNativeHeif[^}]*libheif: decodeHeif/);
 assert.match(fnSource(src,'decode'),/imageOrientation: 'from-image'/);
 assert.match(fnSource(src,'lightboxUrl'),/if \(heifNative\.native\) return URL\.createObjectURL\(file\)/);
 assert.ok(H.hasExifFile({name:'IMG_1.HEIC'})&&H.hasExifFile({name:'a.heif'})&&H.hasExifFile({name:'b.JPG'})&&H.hasExifFile({name:'blob',type:'image/heic'}));
 assert.ok(!H.hasExifFile({name:'c.png',type:'image/png'})&&!H.hasExifFile({name:'v.mov'}));
 const h=read('index.html');const a=h.indexOf('<script src="app.js" defer>'),m=h.indexOf('<script src="heic-meta.js" defer>');assert.ok(m>0&&m<a);
 assert.match(read('sw.js'),/'heic-meta\.js'/);
 const mod=read('heic-meta.js');assert.match(mod,/root\.AlbumHeicMeta=factory\(\)/);assert.doesNotMatch(mod,/innerHTML|document\.|\beval\(|new Function\(/);
});
