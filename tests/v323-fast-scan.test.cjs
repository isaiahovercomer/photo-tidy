const {test}=require('node:test'); const assert=require('node:assert/strict'); const fs=require('node:fs'); const path=require('node:path'); const vm=require('node:vm');
const A=require('../scan-engine.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const tick=(ms=0)=>new Promise(r=>setTimeout(r,ms));
function appI18n(){const src=read('app.js'),start=src.indexOf('const I18N = {'),end=src.indexOf('\n};\n',start)+4;const extra=src.split('\n').filter(l=>/^(Object\.assign\(I18N|for \(const \[lang, text\]|I18N\.en\.iosStepFiles)/.test(l)).join('\n');const ctx={};vm.runInNewContext(src.slice(start,end).replace('const I18N','var I18N')+'\n'+extra,ctx);return ctx.I18N;}
/* The body of one top-level function in app.js, from its header to the next top-level declaration. */
function fnSource(name){const src=read('app.js'),re=new RegExp('^(async )?function '+name+'\\(','m'),m=re.exec(src);assert.ok(m,name+' exists');const rest=src.slice(m.index+1),next=rest.search(/\n(async function|function|const|let|\/\*) /);return src.slice(m.index,m.index+1+(next<0?rest.length:next));}

/* A stand-in Worker that runs worker.js for real, answering asynchronously like a browser worker. */
function fakeWorkerFactory(log={created:0,posted:[],live:0,maxLive:0}){
  return {log,create(){
    log.created++;const ctx={self:{},Uint8Array,Uint8ClampedArray,Float32Array,Math,String,Array};vm.runInNewContext(read('worker.js'),ctx);
    const w={terminated:false,onmessage:null,onerror:null,
      postMessage(msg,transfer){log.posted.push({msg,transfer});log.live++;log.maxLive=Math.max(log.maxLive,log.live);
        ctx.self.postMessage=out=>setTimeout(()=>{log.live--;if(!w.terminated&&w.onmessage)w.onmessage({data:out});},5);ctx.self.onmessage({data:msg});},
      terminate(){w.terminated=true;}};
    return w;}};
}

test('HTML：背景進度條、分批與提醒選項、下一批按鈕都在',()=>{
 const html=read('index.html');
 for(const id of ['bgScanBtn','bgScanBar','bgScanPhase','bgScanFill','bgScanTrack','bgScanCount','bgScanEta','bgScanRefreshBtn','bgPauseBtn','bgExpandBtn','bgStopBtn','optBatchSize','optNotify','nextBatchBanner','scanNextBatchBtn','resumeFacesBtn'])assert.match(html,new RegExp('id="'+id+'"'),id);
 assert.match(html,/id="bgScanBtn" class="btn btn-cloud"/,'calm sky-blue button');
 assert.match(html,/id="bgPauseBtn" class="btn btn-util"/);assert.match(html,/id="bgExpandBtn" class="btn btn-cloud"/);assert.match(html,/id="bgStopBtn" class="btn btn-danger"/);
 assert.match(html,/id="scanNextBatchBtn" class="btn btn-primary"/);
 assert.match(html,/<div id="bgScanBar"[^>]*hidden>/,'hidden until a scan runs in the background');
 assert.match(html,/id="bgScanRefreshBtn"[^>]*hidden/,'refresh pill hidden by default');
 const scan=html.slice(html.indexOf('<section id="s-scan"'),html.indexOf('</section>',html.indexOf('<section id="s-scan"')));
 for(const id of ['bgScanBtn','pauseBtn','stopBtn'])assert.match(scan,new RegExp('id="'+id+'"'),'scan screen has '+id);
 const bar=html.indexOf('id="bgScanBar"');assert.ok(bar>html.indexOf('id="projectBar"')&&bar<html.indexOf('<main'),'bar sits under the project bar, above every view');
 const select=html.slice(html.indexOf('<select id="optBatchSize"'),html.indexOf('</select>',html.indexOf('<select id="optBatchSize"')));
 assert.deepEqual([...select.matchAll(/value="(\d+)"/g)].map(m=>+m[1]),[0,200,500,1000]);
 assert.match(html,/<input type="checkbox" id="optNotify">/,'notify off by default');
 assert.ok(html.indexOf('src="scan-engine.js"')>0&&html.indexOf('src="scan-engine.js"')<html.indexOf('src="app.js"'),'helpers load before app.js');
 assert.match(html,/\.bg-scan\{position:sticky;top:0/);assert.match(html,/@media\(max-width:600px\)\{\n  \.bg-scan\{/);
 for(const theme of ['walnut','linen','darkroom','polaroid'])assert.match(html,new RegExp('\\[data-album-theme="'+theme+'"\\] \\.bg-scan'),theme+' styles the bar');
 assert.match(html,/:root\[data-theme="dark"\] \.bg-scan-phase\{/,'dark mode');
 assert.doesNotMatch(html.slice(html.indexOf('id="bgScanBar"'),html.indexOf('<nav class="wrap steps"')),/[×✕✖]/,'no cross icons');
});

test('i18n：新字串三語齊全、繁中用語',()=>{
 const I=appI18n();
 const keys=['bgScanBtn','bgBarAria','bgPhaseFast','bgPhaseFaces','bgPhasePaused','bgExpand','bgStop','bgNewItems','bgFacesLine','bgFacesModelFail','bgPeopleWaiting','bgResumeFaces','nextBatchLead','nextBatchBtn','optBatchSize','batchAll','batch200','batch500','batch1000','optNotify','notifyFastTitle','notifyFastBody','notifyFacesTitle','notifyFacesBody'];
 for(const lang of ['zh','zh-Hans','en'])for(const k of keys)assert.ok(I[lang][k],lang+' '+k);
 assert.equal(I.zh.bgScanBtn,'縮小到背景，先逛已掃好的照片');assert.equal(I.zh.bgPhaseFast,'快速掃描中');assert.equal(I.zh.bgPhaseFaces,'背景人臉辨識中');assert.equal(I.zh.bgPhasePaused,'已暫停');
 assert.equal(I.zh.nextBatchBtn,'還有 {n} 張未掃描 · 繼續掃下一批（最多 {m} 張）');assert.equal(I.zh.optBatchSize,'每次掃描張數');assert.equal(I.zh.batchAll,'全部照片');assert.equal(I.zh.optNotify,'完成時提醒（提示音與瀏覽器通知）');
 for(const v of Object.values(I.zh))assert.doesNotMatch(String(v),/什麼|借著/);
 for(const k of keys)assert.doesNotMatch(I['zh-Hans'][k],/[檔資臉掃錄]/,'zh-Hans uses simplified characters: '+k);
 for(const k of ['bgNewItems','nextBatchBtn','bgFacesLine'])for(const lang of ['zh','zh-Hans','en'])assert.match(I[lang][k],/\{n\}/,lang+' '+k+' keeps {n}');
 for(const f of ['index.html','app.js','CHANGELOG.md'])assert.doesNotMatch(read(f),/什麼|借著/,f);
});

test('Worker pool 大小：2–4 個，留一核給畫面',()=>{
 assert.equal(A.poolSize(undefined),3);assert.equal(A.poolSize(0),3);assert.equal(A.poolSize(1),2);assert.equal(A.poolSize(2),2);
 assert.equal(A.poolSize(4),3);assert.equal(A.poolSize(5),4);assert.equal(A.poolSize(16),4);assert.equal(A.poolSize('8'),4);
 const src=read('app.js');assert.match(src,/AlbumScan\.createWorkerPool\(\{ size: AlbumScan\.poolSize\(navigator\.hardwareConcurrency\), create: \(\) => new Worker\('worker\.js'\) \}\)/);
 assert.doesNotMatch(src,/analysisWorker/,'the single shared worker is gone');
});

test('Worker pool 分派：同時最多 size 個、跑真正的 worker.js、結果對回各自的工作',async()=>{
 const f=fakeWorkerFactory(),pool=A.createWorkerPool({size:3,create:f.create});
 assert.equal(pool.size,3);assert.equal(f.log.created,3);
 const job=v=>{const px=new Uint8ClampedArray(8*8*4).fill(v);return pool.run({type:'analyze',width:8,height:8,pixels:px},[px.buffer]);};
 const values=[10,40,80,120,160,200,240];const results=await Promise.all(values.map(job));
 results.forEach((r,i)=>{assert.ok(Math.abs(r.luminance-values[i])<1e-3,'result '+i+' matches its own pixels');assert.equal(r.histogram.length,24);});
 assert.ok(f.log.maxLive<=3,'never more tasks than workers');assert.ok(f.log.maxLive>=2,'tasks really run side by side');
 assert.equal(new Set(f.log.posted.map(p=>p.msg.id)).size,values.length,'every task has its own id');
 assert.ok(f.log.posted.every(p=>p.transfer.length===1),'pixel buffers are transferred');
 assert.equal(pool.busy,0);assert.equal(pool.pending,0);pool.terminate();await assert.rejects(job(1),/no workers/);
});

test('Worker pool 容錯：壞掉的 worker 被移除，全滅時退回主執行緒',async()=>{
 let n=0;const broken=()=>{n++;const w={postMessage(){setTimeout(()=>w.onerror&&w.onerror({preventDefault(){}}),1);},terminate(){w.dead=true;}};return w;};
 const pool=A.createWorkerPool({size:2,create:broken});
 await assert.rejects(pool.run({type:'analyze'}),/worker error/);await assert.rejects(pool.run({type:'analyze'}),/worker error|no workers/);
 assert.equal(pool.size,0);await assert.rejects(pool.run({}),/no workers/);
 const silent=A.createWorkerPool({size:1,create:()=>({postMessage(){},terminate(){}}),timeout:20});
 await assert.rejects(silent.run({}),/timeout/);assert.equal(silent.size,0);
 assert.equal(A.createWorkerPool({size:3,create:()=>{throw new Error('blocked');}}).size,0,'no Worker support gives an empty pool');
 const src=read('app.js'),fp=fnSource('fingerprintAsync');
 assert.match(fp,/catch \(e\) \{[\s\S]*it\.luminance = total/,'main-thread fallback');
});

test('並行快掃不共用畫布：每個 lane 有自己的 canvas，像素在 await 前取出',()=>{
 const src=read('app.js');
 assert.match(src,/const newLane = \(\) => \(\{ work: cv\(8, 8\), small: cv\(8, 8\), tA: cv\(72, 64\), tB: cv\(64, 64\) \}\)/);
 assert.match(src,/const scanLane = n => scanLanes\[n\] \|\| \(scanLanes\[n\] = newLane\(\)\)/);
 assert.doesNotMatch(src,/^const work = /m,'no single shared work canvas');
 const fp=fnSource('fingerprintAsync').replace(/\/\/.*$/gm,'');assert.match(fp,/fingerprint\(it, lane\)/);
 assert.ok(fp.indexOf('getImageData')<fp.indexOf('await'),'pixels are read before the first await');
 assert.match(fp,/new Uint8ClampedArray\(d\)/,'each task sends its own copy');
 for(const fn of ['intoWork','fingerprint','findFaces'])assert.match(fnSource(fn),/lane = MAIN_LANE/,fn+' takes a lane');
 const an=fnSource('analyze');assert.match(an,/intoWork\(bmp, bmp\.width, bmp\.height, lane\)/);assert.match(an,/fingerprintAsync\(it, lane\)/);
 const sb=fnSource('scanBatch');assert.match(sb,/AlbumScan\.runBounded\(batch\.length, AlbumScan\.poolSize\(navigator\.hardwareConcurrency\)/);assert.match(sb,/lane = scanLane\(n\)/);assert.match(sb,/analyze\(it, false, lane\)/,'Phase 1 skips faces');
 assert.match(sb,/isVideo\(it\) \? videoLock\.run/,'videos one at a time');
 assert.match(fnSource('analyzeFaces'),/FACE_LANE/,'face pass has its own lane');
});

test('runBounded：限制並行、lane 互不重疊、可中途停止',async()=>{
 let live=0,max=0;const busy=new Set(),order=[];
 const started=await A.runBounded(10,3,async(i,lane)=>{assert.ok(!busy.has(lane),'lane '+lane+' used by one task at a time');busy.add(lane);live++;max=Math.max(max,live);await tick(2+(i%3));order.push(i);live--;busy.delete(lane);});
 assert.equal(started,10);assert.equal(max,3);assert.deepEqual([...order].sort((a,b)=>a-b),[0,1,2,3,4,5,6,7,8,9]);
 let stop=false;const seen=[];const n=await A.runBounded(50,2,async i=>{seen.push(i);if(i===5)stop=true;await tick(1);},{shouldStop:()=>stop});
 assert.ok(n<50&&n===seen.length,'stops taking new work');assert.equal(await A.runBounded(0,4,async()=>{throw new Error('never');}),0);
 const lock=A.createMutex();let inside=0,overlap=false;await Promise.all([1,2,3].map(()=>lock.run(async()=>{inside++;if(inside>1)overlap=true;await tick(2);inside--;})));assert.equal(overlap,false,'mutex runs one at a time');
 await assert.rejects(lock.run(async()=>{throw new Error('x');}),/x/);assert.equal(await lock.run(()=>7),7,'a failure does not jam the lock');
});

test('分批切片與下一批文字',()=>{
 assert.deepEqual(A.batchRange(5174,0,0),{start:0,end:5174,count:5174,remaining:0});
 assert.deepEqual(A.batchRange(5174,0,200),{start:0,end:200,count:200,remaining:4974});
 assert.deepEqual(A.batchRange(5174,5000,500),{start:5000,end:5174,count:174,remaining:0});
 assert.deepEqual(A.batchRange(10,12,200),{start:10,end:10,count:0,remaining:0});
 assert.equal(A.nextBatchCount(4974,200),200);assert.equal(A.nextBatchCount(150,500),150);assert.equal(A.nextBatchCount(150,0),150);assert.equal(A.nextBatchCount(900,333),900,'unknown sizes mean all');
 assert.equal(A.normalizeBatchSize('1000'),1000);assert.equal(A.normalizeBatchSize('abc'),0);
 const src=read('app.js');assert.match(src,/batchSize: 0, notify: false/,'defaults');
 assert.match(src,/S\.set\.batchSize = AlbumScan\.normalizeBatchSize\(e\.target\.value\); saveSet\(\)/);
 const sb=fnSource('scanBatch');assert.match(sb,/AlbumScan\.batchRange\(S\.allFiles\.length, S\.batchOffset, S\.set\.batchSize\)/);assert.match(sb,/S\.items\.push\(it\)/,'next batches append');
 assert.match(sb,/S\.batchOffset = range\.start \+ done\.size/);assert.match(sb,/S\.allFiles\.splice\(range\.start, batch\.length/,'stopped items stay queued');
 assert.match(fnSource('resetRun'),/S\.allFiles = \[\]; S\.batchOffset = 0/);
 const nb=fnSource('renderNextBatch');assert.match(nb,/t\('nextBatchBtn', \{ n: remaining, m: AlbumScan\.nextBatchCount\(remaining, S\.set\.batchSize\) \}\)/);
 assert.match(fnSource('scanNextBatch'),/scanBatch\(gen\)/);
});

test('兩段式掃描狀態：快掃後立刻進時間軸、背景補人臉、保留已快取人臉',()=>{
 assert.equal(A.phaseKey('fast',false),'bgPhaseFast');assert.equal(A.phaseKey('faces',false),'bgPhaseFaces');assert.equal(A.phaseKey('faces',true),'bgPhasePaused');assert.equal(A.phaseKey(null,true),'');
 assert.equal(A.etaSeconds(10000,10,30),20);assert.equal(A.etaSeconds(1000,0,30),0);assert.equal(A.etaSeconds(1000,30,30),0);
 assert.deepEqual(A.createScanState(),{phase:null,done:0,total:0,started:0,minimized:false,fresh:0,lastRefresh:0});
 const sb=fnSource('scanBatch');
 assert.ok(sb.indexOf("go('timeline')")>-1&&sb.indexOf("go('timeline')")<sb.indexOf('startFacePass()'),'album opens before faces start');
 assert.match(sb,/if \(!stopped && S\.set\.faces\) startFacePass\(\)/);
 const an=fnSource('analyze');assert.match(an,/faces: it\.faces != null \? it\.faces : kept \? kept\.faces : null/,'cache write keeps earlier faces');assert.match(an,/it\.faces = usableFaces\(c\)/);
 assert.match(read('app.js'),/const usableFaces = c => S\.set\.faces && S\.faceReady && c && c\.engine === S\.engine/,'faces from another engine are never mixed in');
 const fp=fnSource('startFacePass');
 assert.match(fp,/S\.items\.filter\(it => it\.faces == null && !it\.err && !it\.gone\)/);assert.match(fp,/loadFaceApi\(\)/);assert.match(fp,/toast\(t\('bgFacesModelFail'\)\)/);
 assert.match(fp,/if \(bg\.done % 12 === 0\) reclusterPeople\(\)/);assert.match(fp,/reclusterPeople\(true\)/);assert.match(fp,/waitPaused\(gen, pass\)/);assert.match(fp,/pass\.cancel \|\| !liveGen\(gen\)/);
 assert.match(fnSource('analyzeFaces'),/await DB\.put\('cache', key, \{ \.\.\.fastFields\(it\), \.\.\.\(current \|\| \{\}\), v: CACHE_V, engine: S\.engine, dim: engineDim\(\), faces: it\.faces \}\)/);
 const rc=fnSource('reclusterPeople');assert.match(rc,/buildClusters\(\); renderKnownCount\(\)/);assert.match(rc,/renderPeople\(\)/);
 assert.match(fnSource('syncFaces'),/S\.faceItems\.has\(it\.id\)/,'face ids stay stable');
});

test('清空／重新開始專案：取消兩段掃描、不更新過期狀態',()=>{
 const rp=fnSource('resetProject');assert.match(rp,/S\.scanGen\+\+; await stopBackground\(\)/);assert.match(rp,/closeWorkerPool\(\)/);assert.match(rp,/S\.facePass/);
 const sb=fnSource('stopBackground');assert.match(sb,/S\.facePass\.cancel = true/);assert.match(sb,/while \(S\.scanning \|\| S\.facePass\)/);
 const scan=fnSource('scanBatch');assert.ok((scan.match(/liveGen\(gen\)/g)||[]).length>=4,'stale runs bail out');
 assert.match(fnSource('startScan'),/const gen = \+\+S\.scanGen/);
 assert.match(read('app.js'),/async function waitPaused\(gen, pass\) \{ while \(S\.paused && !S\.cancel && \(gen === undefined \|\| gen === S\.scanGen\) && !\(pass && pass\.cancel\)\)/);
});

test('背景進度條與自動重新整理規則',()=>{
 assert.equal(A.shouldAutoRefresh({fresh:0,sinceMs:99999}),false);
 assert.equal(A.shouldAutoRefresh({fresh:20,sinceMs:0}),true);assert.equal(A.shouldAutoRefresh({fresh:3,sinceMs:3000}),true);assert.equal(A.shouldAutoRefresh({fresh:3,sinceMs:500}),false);
 for(const k of ['lightboxOpen','modalOpen','typing','scrolled'])assert.equal(A.shouldAutoRefresh({fresh:50,sinceMs:9999,[k]:true}),false,k+' blocks auto refresh');
 const src=read('app.js');
 assert.match(src,/\$\('#bgScanBtn'\)\.onclick = minimizeScan; \$\('#bgExpandBtn'\)\.onclick = expandScan;/);
 assert.match(src,/\$\('#bgPauseBtn'\)\.onclick = togglePause/);assert.match(src,/\$\('#bgStopBtn'\)\.onclick = stopActive/);assert.match(src,/\$\('#bgScanRefreshBtn'\)\.onclick = \(\) => refreshViews\(true\)/);
 const mz=fnSource('minimizeScan');assert.match(mz,/S\.analyzed = true/);assert.match(mz,/go\('timeline'\)/);
 const rb=fnSource('renderBgBar');assert.match(rb,/S\.step !== 'scan'/);assert.match(rb,/t\('bgNewItems', \{ n: bg\.fresh \}\)/);assert.match(rb,/textContent/);
 const rv=fnSource('refreshViews');assert.match(rv,/window\.scrollY/);assert.doesNotMatch(rv,/closeLightbox|go\(/,'refresh keeps the lightbox and the current view');
 assert.match(fnSource('viewIsCalm'),/\$\('#lightbox'\)\.hidden/);
 assert.match(fnSource('setPaused'),/#bgPauseBtn/);
});

test('完成提醒：Web Audio 提示音、只在背景分頁時發通知、勾選時請求權限',()=>{
 const src=read('app.js'),play=fnSource('playChime'),note=fnSource('notifyDone');
 assert.match(src,/window\.AudioContext \|\| window\.webkitAudioContext/);assert.match(play,/createOscillator\(\)/);assert.match(play,/exponentialRampToValueAtTime/);assert.match(play,/try \{[\s\S]*\} catch/);
 assert.equal((play.match(/\[\d+(\.\d+)?, [\d.]+\]/g)||[]).length,2,'two notes');
 assert.match(note,/if \(!S\.set\.notify\) return/);assert.match(note,/Notification\.permission !== 'granted' \|\| !document\.hidden/);assert.match(note,/new Notification\(title/);
 assert.match(src,/S\.set\.notify && typeof Notification !== 'undefined' && Notification\.permission === 'default'\) \{ try \{ Notification\.requestPermission\(\)/);
 assert.match(fnSource('scanBatch'),/notifyDone\('fast'/);assert.match(fnSource('startFacePass'),/notifyDone\('faces'/);
 assert.doesNotMatch(src,/new Audio\(|\.mp3|\.wav|\.ogg'/,'no audio files');
});

test('安全：新程式不用 innerHTML',()=>{
 const src=read('scan-engine.js');assert.doesNotMatch(src,/innerHTML|document\./);
 for(const fn of ['renderBgBar','renderNextBatch','minimizeScan','refreshViews','notifyDone','scanBatch','startFacePass'])assert.doesNotMatch(fnSource(fn),/innerHTML|insertAdjacentHTML|outerHTML/,fn);
});

test('sw.js 快取版本與檔案清單',()=>{
 const sw=read('sw.js');assert.match(sw,/const CACHE = 'album-keeper-v3\./);assert.match(sw,/'scan-engine\.js'/);
 assert.match(read('app.js'),/const VERSION = '3\.(2\.3|[3-9]\.\d+)';/);assert.match(read('functions/api/health.ts'),/3\.(2\.3|[3-9]\.\d+)/);assert.match(read('CHANGELOG.md'),/^# v3\.(2\.3|[3-9]\.\d+)/);assert.match(read('CHANGELOG.md'),/^# v3\.2\.3$/m);
});
