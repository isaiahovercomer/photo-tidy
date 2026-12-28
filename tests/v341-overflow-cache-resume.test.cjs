const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const R=require('../cache-resume.js');
const ROOT=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
function appI18n(){const src=read('app.js'),start=src.indexOf('const I18N = {'),end=src.indexOf('\n};\n',start)+4;const extra=src.split('\n').filter(l=>/^(Object\.assign\(I18N|for \(const \[lang, text\]|I18N\.en\.iosStepFiles)/.test(l)).join('\n');const ctx={};vm.runInNewContext(src.slice(start,end).replace('const I18N','var I18N')+'\n'+extra,ctx);return ctx.I18N;}
function fnSource(name){const src=read('app.js');let i=src.indexOf('async function '+name+'(');if(i<0)i=src.indexOf('function '+name+'(');assert.ok(i>=0,name);let depth=0,j=src.indexOf('{',i);for(let k=j;k<src.length;k++){if(src[k]==='{')depth++;else if(src[k]==='}'&&--depth===0)return src.slice(i,k+1);}return src.slice(i);}
const gray=()=>new Uint8Array(256).map((_,i)=>i);
const rec=(o={})=>Object.assign({v:2,engine:'insightface',dim:512,w:4032,h:3024,sharp:120,luminance:110,histogram:Array(24).fill(1/24),hi:123,lo:456,gray:gray(),dur:0,poster:null,faces:null},o);
const css=()=>{const h=read('index.html');return h.slice(h.indexOf('<style>'),h.indexOf('</style>'));};

/* 1. cache keys */
test('parseCacheKey：照片／影片、巢狀路徑、空白、中日韓文字與含「|」的路徑',()=>{
 assert.deepEqual(R.parseCacheKey('face_v2_if_photo|2024/聚會/IMG_0001.JPG|2345678|1703462400000'),{engine:'insightface',engineCode:'if',kind:'photo',path:'2024/聚會/IMG_0001.JPG',name:'IMG_0001.JPG',size:2345678,mtime:1703462400000});
 const v=R.parseCacheKey('face_v2_fa_video|clips/受浸 喜樂.mp4|99|1');assert.equal(v.engine,'face-api');assert.equal(v.kind,'video');assert.equal(v.path,'clips/受浸 喜樂.mp4');assert.equal(v.name,'受浸 喜樂.mp4');assert.equal(v.size,99);assert.equal(v.mtime,1);
 const p=R.parseCacheKey('face_v2_if_photo|a|b/c|d.jpg|10|20');assert.equal(p.path,'a|b/c|d.jpg');assert.equal(p.name,'c|d.jpg');assert.equal(p.size,10);assert.equal(p.mtime,20);
 assert.equal(R.parseCacheKey('face_v2_if_photo|IMG.jpg|5|6').name,'IMG.jpg','no folder');
 assert.equal(R.parseCacheKey('IMG.jpg#1|5|6'),null);assert.equal(R.parseCacheKey('face_v2_if_photo|5|6'),null);assert.equal(R.parseCacheKey('face_v2_xx_photo|a|5|6'),null);assert.equal(R.parseCacheKey(42),null);
 // the key the app writes parses back to the same fields
 const src=read('app.js');assert.match(src,/const cacheKeyFor = \(it, engine\) => \(engine === 'insightface' \? 'face_v2_if_' : 'face_v2_fa_'\) \+ it\.kind \+ '\|' \+ it\.path \+ '\|' \+ it\.size \+ '\|' \+ it\.mtime;/);
});

/* 2. restore: new records */
test('還原：新版快取（含縮圖與 lastSession）依 lastSession 順序還原，並帶回縮圖、EXIF 與分析值',()=>{
 const k1='face_v2_if_photo|2024/a.jpg|100|1000',k2='face_v2_if_photo|2024/b.jpg|200|2000',k3='face_v2_if_video|2024/c.mp4|300|3000',k4='face_v2_if_photo|other/d.jpg|400|4000';
 const entries=[
  {key:k1,value:rec({name:'a.jpg',path:'2024/a.jpg',size:100,mtime:1000,kind:'photo',dateTime:'2024:05:05 10:00:00',exif:{dateTime:'2024:05:05 10:00:00',lat:24.1,lng:120.6},thumb:'data:image/jpeg;base64,AAA',categories:['people'],faces:[{desc:new Float32Array(512),thumb:'data:face'}]})},
  {key:k2,value:rec({name:'b.jpg',thumb:'data:image/jpeg;base64,BBB'})},
  {key:k3,value:rec({kind:'video',dur:12.5,poster:'data:image/jpeg;base64,PPP',thumb:'data:image/jpeg;base64,VVV'})},
  {key:k4,value:rec({thumb:'data:image/jpeg;base64,DDD'})},
 ];
 const out=R.buildRestoredItems(entries,{lastSession:{savedAt:1,label:'聚會照片',totalCount:3,cacheKeys:[k2,k1,k3]},engine:'insightface'});
 assert.equal(out.fromSession,true);assert.equal(out.total,4);assert.equal(out.engine,'insightface');
 assert.deepEqual(out.items.map(it=>it.path),['2024/b.jpg','2024/a.jpg','2024/c.mp4'],'session order, other cached files left out');
 assert.deepEqual(out.items.map(it=>it.id),[0,1,2]);
 const a=out.items[1];
 for(const f of ['id','name','path','size','mtime','kind','dateTime','exif','w','h','sharp','luminance','histogram','hi','lo','gray','dur','poster','categories','sceneVec','faces','cacheKey','cachedThumb','fromCache','file','handle'])assert.ok(f in a,f);
 assert.equal(a.name,'a.jpg');assert.equal(a.size,100);assert.equal(a.mtime,1000);assert.equal(a.kind,'photo');assert.equal(a.dateTime,'2024:05:05 10:00:00');assert.equal(a.exif.lat,24.1);
 assert.equal(a.cachedThumb,'data:image/jpeg;base64,AAA');assert.equal(a.cacheKey,k1);assert.equal(a.fromCache,true);assert.equal(a.file,null);assert.equal(a.handle,null);
 assert.deepEqual(a.categories,['people']);assert.equal(a.faces.length,1);assert.equal(a.gray.length,256);assert.equal(a.w,4032);
 const c=out.items[2];assert.equal(c.kind,'video');assert.equal(c.dur,12.5);assert.equal(c.poster,'data:image/jpeg;base64,PPP');assert.equal(c.cachedThumb,'data:image/jpeg;base64,VVV');
 assert.ok(out.items.every(R.needsRelink));
 assert.equal(R.previewSrc(a),'data:image/jpeg;base64,AAA');
 // a stale session whose keys are no longer cached falls back to everything
 const all=R.buildRestoredItems(entries,{lastSession:{cacheKeys:['face_v2_if_photo|gone.jpg|1|1']}});assert.equal(all.items.length,4);assert.equal(all.fromSession,false);
 // a session saved under the other engine still matches the same files
 const swapped=R.buildRestoredItems(entries,{lastSession:{cacheKeys:[k1.replace('_if_','_fa_')]}});assert.deepEqual(swapped.items.map(it=>it.path),['2024/a.jpg']);
});

/* 3. restore: legacy v3.4.0 records */
test('還原：v3.4.0 舊快取（沒有縮圖、沒有 lastSession）只靠 IndexedDB 鍵與值重建',()=>{
 const entries=[
  {key:'face_v2_fa_photo|z/IMG_9.jpg|900|9000',value:rec({engine:'face-api',dim:128})},
  {key:'face_v2_fa_photo|a/IMG_1.jpg|100|1000',value:rec({engine:'face-api',dim:128,categories:['food']})},
  {key:'face_v2_fa_video|a/v.mov|500|5000',value:rec({engine:'face-api',kind:'video',dur:3,poster:'data:image/jpeg;base64,POSTER'})},
  {key:'face_v2_if_photo|a/IMG_1.jpg|100|1000',value:rec({faces:[{desc:new Float32Array(512),thumb:'data:image/jpeg;base64,FACE'}]})},   // same file, other engine
  {key:'not-a-cache-key',value:rec()},{key:'face_v2_fa_photo|empty.jpg|1|1',value:{categories:['x']}},{key:'face_v2_fa_photo|null.jpg|1|1',value:null},
 ];
 const out=R.buildRestoredItems(entries,{engine:null});
 assert.equal(out.fromSession,false);
 assert.deepEqual(out.items.map(it=>it.path),['a/IMG_1.jpg','a/v.mov','z/IMG_9.jpg'],'deduplicated, sorted by path, unusable records skipped');
 const one=out.items[0];assert.equal(one.name,'IMG_1.jpg');assert.equal(one.size,100);assert.equal(one.mtime,1000);assert.equal(one.dateTime,1000,'file time when there is no EXIF');assert.deepEqual(one.exif,{});
 assert.equal(one.faces.length,1,'the record with faces wins');assert.deepEqual(one.categories,['food'],'categories filled from the twin record');
 assert.equal(R.previewSrc(one),'data:image/jpeg;base64,FACE','face thumbnail as preview');
 assert.equal(out.items[1].cachedThumb,'data:image/jpeg;base64,POSTER','video poster as thumbnail');
 const nine=out.items[2];assert.equal(nine.cachedThumb,null);
 const ph=R.previewSrc(nine);assert.match(ph,/^data:image\/svg\+xml;charset=utf-8,/);const svg=decodeURIComponent(ph.split(',')[1]);
 assert.match(svg,/<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);assert.match(svg,/IMG_9\.jpg/);assert.match(svg,/\d{4}-\d{2}-\d{2}/);
 const evil=decodeURIComponent(R.placeholderSvg({name:'<script>&"\'.jpg',kind:'video',dateTime:'2023:01:02 03:04:05'}).split(',')[1]);
 assert.doesNotMatch(evil,/<script>/);assert.match(evil,/&lt;script&gt;&amp;&quot;&apos;\.jpg/);assert.match(evil,/2023-01-02/);
 assert.doesNotThrow(()=>R.previewSrc(null));assert.doesNotThrow(()=>R.placeholderSvg({}));
 // preferring the engine that is loaded now
 assert.equal(R.buildRestoredItems(entries,{engine:'insightface'}).items[0].cacheKey,'face_v2_if_photo|a/IMG_1.jpg|100|1000');
 assert.equal(R.countRestorable(entries),3);assert.equal(R.countRestorable([]),0);
});

/* 4. DB.allEntries with a minimal IndexedDB */
test('DB.allEntries：同一個唯讀交易用 getAllKeys＋getAll 回傳 {key, value}',async()=>{
 const src=read('app.js'),start=src.indexOf('const DB = {'),end=src.indexOf('\n};\n',start)+4;
 const data=new Map([['face_v2_if_photo|a.jpg|1|2',{w:1}],['face_v2_if_photo|b.jpg|3|4',{w:2}]]);let modes=[];
 const req=v=>{const r={result:undefined};queueMicrotask(()=>{r.result=v;});return r;};
 const db={transaction(name,mode){modes.push(mode);const tx={objectStore:()=>({getAllKeys:()=>req([...data.keys()]),getAll:()=>req([...data.values()])})};setTimeout(()=>tx.oncomplete&&tx.oncomplete(),0);return tx;}};
 const ctx={indexedDB:{}};vm.runInNewContext(src.slice(start,end).replace('const DB','var DB'),ctx);ctx.DB.db=db;
 const got=await ctx.DB.allEntries('cache');
 assert.deepEqual(JSON.parse(JSON.stringify(got)),[{key:'face_v2_if_photo|a.jpg|1|2',value:{w:1}},{key:'face_v2_if_photo|b.jpg|3|4',value:{w:2}}]);assert.deepEqual(modes,['readonly']);
 ctx.DB.db=false;assert.equal((await ctx.DB.allEntries('cache')).length,0);
 // and the restored album comes out of exactly that shape
 assert.equal(R.buildRestoredItems(got.map(e=>({key:e.key,value:{...e.value,gray:gray()}}))).items.length,2);
});

/* 5. relink */
test('relinkLiveFiles：依路徑｜大小｜時間（後備：檔名｜大小｜時間）接回原檔，保留勾選、標記刪除與收藏',()=>{
 const items=R.buildRestoredItems([
  {key:'face_v2_if_photo|2024/a.jpg|100|1000',value:rec()},{key:'face_v2_if_photo|2024/b.jpg|200|2000',value:rec()},
  {key:'face_v2_if_photo|2024/c.jpg|300|3000',value:rec()},{key:'face_v2_if_photo|2024/d.jpg|400|4000',value:rec()},
 ]).items;
 const selected=new Set([0,2]),del=new Set([1]);items[0].drop=true;items[0].favorite=true;items[2].sceneId='baptism';items[3].gone=true;
 const fa={name:'a.jpg',size:100},hb={kind:'file'},parent={kind:'directory'};
 const res=R.matchLive(items,[
  {path:'2024/a.jpg',name:'a.jpg',size:100,mtime:1000,file:fa,pathKind:'dir'},
  {path:'Photos/2024/b.jpg',name:'b.jpg',size:200,mtime:2000,handle:hb,parent},     // a parent folder was picked this time
  {path:'2024/c.jpg',name:'c.jpg',size:301,mtime:3000,file:{}},                       // changed since: not the same file
  {path:'2024/d.jpg',name:'d.jpg',size:400,mtime:4000,file:{}},                       // removed from the project
  {path:'x.jpg',name:'x.jpg',size:1,mtime:1,file:{}},{path:'a2.jpg',name:'a.jpg'},
 ]);
 assert.equal(res.linked,2);assert.deepEqual(res.renamed,[{fromPath:'2024/b.jpg',toPath:'Photos/2024/b.jpg'}]);assert.equal(res.remaining,2);
 assert.equal(items[0].file,fa);assert.equal(items[0].fromCache,false);assert.equal(items[0].pathKind,'dir');assert.equal(R.needsRelink(items[0]),false);
 assert.equal(items[1].handle,hb);assert.equal(items[1].parent,parent);assert.equal(items[1].path,'Photos/2024/b.jpg');assert.equal(items[1].fromCache,false);
 assert.equal(R.needsRelink(items[2]),true);assert.equal(items[2].file,null);
 assert.deepEqual(items.map(it=>it.id),[0,1,2,3],'ids unchanged, so id-based selections stay');
 assert.deepEqual([...selected],[0,2]);assert.deepEqual([...del],[1]);
 assert.equal(items[0].drop,true);assert.equal(items[0].favorite,true);assert.equal(items[2].sceneId,'baptism');
 assert.equal(items[0].cachedThumb,null);assert.ok(items[0].gray,'analysis kept');
 // a second identical file only links once
 const twins=R.buildRestoredItems([{key:'face_v2_if_photo|x/a.jpg|1|1',value:rec()},{key:'face_v2_if_photo|y/a.jpg|1|1',value:rec()}]).items;
 const r2=R.matchLive(twins,[{path:'q/a.jpg',name:'a.jpg',size:1,mtime:1,file:{n:1}},{path:'r/a.jpg',name:'a.jpg',size:1,mtime:1,file:{n:2}}]);
 assert.equal(r2.linked,2);assert.notEqual(twins[0].file,twins[1].file);
 // the app wires it to collections, the button and a toast
 const fn=fnSource('relinkLiveFiles');assert.match(fn,/AlbumCacheResume\.matchLive\(S\.items, newItems\)/);assert.match(fn,/remapCollectionPaths\(collections, res\.renamed\)/);assert.match(fn,/updateRelinkButton\(\)/);assert.match(fn,/t\('relinkDone', \{ n: res\.linked \}\)/);
});

/* 6. app wiring */
test('app.js：快取縮圖、lastSession 快照、還原流程與需要原檔時的重新連結',()=>{
 const src=read('app.js');
 assert.match(fnSource('makeCacheThumb'),/160 \/ Math\.max\(canvas\.width, canvas\.height\)/);assert.match(fnSource('makeCacheThumb'),/toDataURL\('image\/jpeg', 0\.62\)/);
 const ff=fnSource('fastFields');for(const f of ['name: it.name','path: it.path','size: it.size','mtime: it.mtime','kind: it.kind','dateTime: it.dateTime','exif: it.exif','thumb: it.cachedThumb'])assert.ok(ff.includes(f),f);
 const an=fnSource('analyze');assert.match(an,/it\.cachedThumb = makeCacheThumb\(lane\.work\)/);assert.match(an,/it\.cachedThumb = c\.thumb \|\| null/);assert.match(an,/\.\.\.\(c \|\| \{\}\), \.\.\.fastFields\(it, c\)/);
 assert.match(fnSource('analyzeFaces'),/if \(current && !current\.thumb\) current\.thumb = /);assert.match(fnSource('analyzeFaces'),/if \(!hasLive\(it\)\) return;/);
 assert.match(fnSource('classifyMissing'),/\.\.\.cached, categories/,'category writes keep the thumbnail');
 const snap=fnSource('saveSessionSnapshot');assert.match(snap,/DB\.put\('app_state', 'lastSession', snap\)/);for(const f of ['savedAt: Date.now()','label:','totalCount: S.items.length','cacheKeys: S.items.map(it => it.cacheKey).filter(Boolean)'])assert.ok(snap.includes(f),f);
 const sb=fnSource('scanBatch');assert.match(sb,/if \(bg\.done % 50 === 0\) saveSessionSnapshot\(\)/);assert.ok((sb.match(/saveSessionSnapshot\(\)/g)||[]).length>=2,'periodic and when the batch ends, stops or finishes');
 assert.match(fnSource('togglePause'),/saveSessionSnapshot\(\)/);
 assert.match(src,/\$\('#clearCache'\)\.onclick = async \(\) => \{ await DB\.clear\('cache'\); await DB\.del\('app_state', 'lastSession'\);/);
 assert.doesNotMatch(fnSource('resetProject'),/DB\.clear\('cache'\)|lastSession/,'clearing the project keeps the cache for a later resume');
 const rh=fnSource('refreshHome');assert.match(rh,/DB\.allEntries\('cache'\)/);assert.match(rh,/renderResumeBanner\(entries\)/);
 const rb=fnSource('renderResumeBanner');assert.match(rb,/S\.items\.length/);assert.match(rb,/t\('resumeCacheTitle', \{ n \}\)/);
 const rs=fnSource('restoreFromCache');for(const re of [/DB\.allEntries\('cache'\)/,/DB\.get\('app_state', 'lastSession'\)/,/AlbumCacheResume\.buildRestoredItems/,/await buildGroups\(\)/,/syncFaces\(\)/,/buildClusters\(\)/,/go\('timeline'\)/,/updateRelinkButton\(\)/,/S\.analyzed = /])assert.match(rs,re);
 assert.match(src,/\$\('#resumeCacheBtn'\)\.onclick = restoreFromCache/);assert.match(src,/\$\('#relinkFolderBtn'\)\.onclick/);
 // no file: thumbnails and previews come from the cache, never a broken image
 assert.match(fnSource('getFile'),/NeedRelinkError/);
 assert.match(fnSource('drawThumb'),/if \(!hasLive\(it\)\) \{ src = await loadImg\(previewSrc\(it\)\)/);
 assert.match(fnSource('lightboxUrl'),/if \(!hasLive\(it\)\) return previewSrc\(it\)/);assert.match(fnSource('showLightbox'),/it\.kind === 'video' && hasLive\(it\)/);
 assert.match(fnSource('imageUrlFor'),/!hasLive\(it\) \? previewSrc\(it\)/);assert.match(fnSource('imageFor'),/if \(!hasLive\(it\)\) return loadImg\(previewSrc\(it\)\)/);
 // actions that need the originals ask to relink first
 for(const f of ['actSimilar','moveOrganization','actPeople','batchMove','copyTimelineItems','archiveTimeline'])assert.match(fnSource(f),/await requireLive\(/,f);
 assert.match(src,/\$\('#lbStudio'\)\.onclick = async \(\) => \{[^\n]*\n[^\n]*requireLive\(\[it\]\)/);
 assert.match(src,/ensureLive: items => requireLive\(items\)/);assert.match(read('cloud.js'),/window\.AlbumCloudContext\.ensureLive && !await window\.AlbumCloudContext\.ensureLive\(items\)/);
 const rl=fnSource('requireLive');assert.match(rl,/t\('relinkAction'\)/);assert.match(rl,/relinkPick\(\)/);
 const block=src.slice(src.indexOf('/* ---------- v3.4.1'),src.indexOf('/* ---------- start ---------- */'));assert.ok(block.length>2000);assert.doesNotMatch(block,/innerHTML|insertAdjacentHTML|outerHTML|\beval\(/);
 assert.doesNotMatch(read('cache-resume.js'),/innerHTML|outerHTML|insertAdjacentHTML|document\.|\beval\(|new Function\(/);
});

/* 7. resume banner and relink button markup */
test('index.html：#resumeCacheBanner 在 #s-pick 最上方、#relinkFolderBtn 在專案列、cache-resume.js 在 app.js 前載入',()=>{
 const h=read('index.html'),pick=h.slice(h.indexOf('<section id="s-pick"'),h.indexOf('</section>',h.indexOf('<section id="s-pick"')));
 const start=pick.indexOf('<div class="start">'),banner=pick.indexOf('id="resumeCacheBanner"'),row=pick.indexOf('<div class="pickrow">');
 assert.ok(start>=0&&banner>start&&banner<row,'inside .start, above .pickrow');
 assert.match(pick,/<div id="resumeCacheBanner" class="resume-banner"[^>]* hidden>/);assert.match(pick,/<button id="resumeCacheBtn" class="btn primary" type="button" data-i18n="resumeCacheBtn">直接載入繼續整理（免重讀）<\/button>/);
 assert.match(pick,/id="relinkFileInput"/);
 const bar=h.slice(h.indexOf('<div id="projectBar"'),h.indexOf('</div>',h.indexOf('<div id="projectBar"')));assert.match(bar,/<button id="relinkFolderBtn" class="btn relink-btn" type="button" data-i18n="relinkFolderBtn" hidden>重新連結原資料夾<\/button>/);
 const app=h.indexOf('<script src="app.js" defer>'),cr=h.indexOf('<script src="cache-resume.js" defer>');assert.ok(cr>0&&cr<app);
 const c=css();assert.match(c,/\.resume-banner\{[^}]*border-radius:20px/);assert.match(c,/\.resume-banner\{[^}]*max-width:100%/);assert.match(c,/\.resume-banner \.btn\{[^}]*white-space:normal/);
 assert.match(read('sw.js'),/'cache-resume\.js'/);
});

/* 8. overflow guard */
test('CSS：html／body overflow-x: clip、背景不用固定的 body::before、窄螢幕與大字級自動換行',()=>{
 const c=css();
 assert.match(c,/html\{max-width:100%;overflow-x:clip;background:var\(--page\)\}/);
 assert.match(c,/body\{max-width:100%;overflow-x:clip;position:relative/);
 assert.doesNotMatch(c,/body\{[^}]*overflow-x:hidden/,'body never uses overflow-x:hidden (it breaks sticky)');
 assert.doesNotMatch(c,/body::before/,'no fixed background layer');assert.doesNotMatch(c,/body::before\{[^}]*position:fixed/);
 assert.match(c,/:root\[data-album-theme="polaroid"\] body\{background-color:var\(--page\);background-image:radial-gradient\(60% 45% at 12% -6%,rgba\(255,212,150,\.55\)/,'light Polaroid glow kept');
 assert.match(c,/:root\[data-album-theme="polaroid"\]\[data-theme="dark"\] body\{background-color:var\(--page\);background-image:radial-gradient\(60% 45% at 12% -6%,rgba\(255,170,90,\.16\)/,'dark Polaroid glow kept');
 const guard=c.match(/\n([^\n{]*\.hubin,[^\n{]*)\{max-width:100%;min-width:0;box-sizing:border-box\}/);assert.ok(guard,'containment rule');
 for(const sel of ['.wrap','header','main','.panel','.hubin','.hub-row','.hub .brand','.hub .tools','.account-wrap','.cloud-account','.account-group','.backup-group','#topExportBar','#projectBar','#batchBar','.action-bar','.new-controls'])assert.ok(guard[1].split(',').includes(sel),sel);
 assert.match(c,/\.wrap,#topExportBar\{max-width:min\(1000px,100%\)\}/,'desktop width unchanged');
 assert.match(c,/\n\.btn\{max-width:100%;overflow-wrap:anywhere\}/);
 assert.match(c,/#topExportBar\{margin-bottom:12px\}/);assert.match(c,/#topExportBar \.btn\{flex:1 1 240px;max-width:100%;white-space:normal;line-height:1\.35;text-align:center\}/);
 assert.match(c,/#projectBar,#batchBar\{display:flex;flex-wrap:wrap;gap:8px;max-width:min\(968px,calc\(100% - 32px\)\);margin-left:auto;margin-right:auto\}/);
 assert.doesNotMatch(c,/#projectBar,#batchBar\{margin-left:16px;margin-right:16px/,'gutters come from centring, same as .hubin');
 const m480=c.slice(c.lastIndexOf('@media(max-width:480px){'));const block=m480.slice(0,m480.indexOf('\n}'));
 assert.match(block,/\.hub \.tools\{flex-wrap:wrap;max-width:100%/);assert.match(block,/\.hub #langSeg\{max-width:100%;flex-shrink:1/);assert.match(block,/\.hub \.account-group,\.hub \.backup-group\{width:100%;max-width:100%;flex-wrap:wrap\}/);
});

/* 9. i18n, wording, version */
test('三語 i18n、用字規範與版本一致（3.4.x）',()=>{
 const I=appI18n(),keys=['resumeProjectName','resumeCacheTitle','resumeCacheBtn','resumeCacheHint','resumeLoading','resumeNone','resumeDone','resumeFail','relinkFolderBtn','relinkHint','relinkDone','relinkNone','relinkReading','relinkTitle','relinkBody','relinkAction'];
 for(const l of ['zh','zh-Hans','en'])for(const k of keys)assert.ok(I[l][k],l+'.'+k);
 assert.equal(I.zh.resumeCacheTitle,'上次已分析 {n} 張照片（保留於本機快取）');assert.equal(I.zh.resumeCacheBtn,'直接載入繼續整理（免重讀）');
 assert.equal(I.zh.resumeCacheHint,'瀏覽時間軸、聚會與時光、精選佳作、極速挑片、收藏與標記刪除都可立即離線進行；僅在搬移原檔或高清匯出時才需重新授權資料夾。');
 assert.equal(I.zh.relinkFolderBtn,'重新連結原資料夾');assert.equal(I.zh.relinkAction,'重新連結資料夾／檔案');assert.equal(I.zh.relinkDone,'已重新連結 {n} 張原檔');
 for(const k of ['resumeCacheTitle','relinkDone','relinkBody','relinkHint','resumeDone'])for(const l of ['zh','zh-Hans','en'])assert.ok(I[l][k].includes('{n}'),l+'.'+k+' has {n}');
 for(const l of ['zh','zh-Hans','en'])for(const k of keys){assert.doesNotMatch(I[l][k],/[✝✞✟]/,l+'.'+k);}
 for(const k of keys){assert.ok(!I.zh[k].includes('借著'),k);assert.ok(!I.zh[k].includes('什麼'),k);}
 for(const f of ['app.js','index.html','cache-resume.js','CHANGELOG.md']){const s=read(f);assert.ok(!s.includes('借著'),f);assert.ok(!s.includes('什麼'),f);assert.doesNotMatch(s,/[✝✞✟]/,f);}
 const v=read('app.js').match(/const VERSION = '(3\.\d+\.\d+)';/)[1],ve=v.replace(/\./g,'\\.');
 assert.match(read('sw.js'),new RegExp("const CACHE = 'album-keeper-v"+ve+"-"));
 assert.match(read('functions/api/health.ts'),new RegExp("version: '"+ve+"'"));
 assert.match(read('CHANGELOG.md'),/^# v3\.4\.1/m);
 const cr=read('cache-resume.js');assert.match(cr,/root\.AlbumCacheResume=factory\(\)/);assert.match(cr,/module\.exports=factory\(\)/);
});
