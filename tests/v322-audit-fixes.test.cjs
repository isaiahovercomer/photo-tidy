const {test}=require('node:test'); const assert=require('node:assert/strict'); const fs=require('node:fs'); const os=require('node:os'); const path=require('node:path'); const vm=require('node:vm'); const cp=require('node:child_process');
const g=require('../platform-guides.js'); const T=require('../timeline-views.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

/* Parse one PowerShell single-quoted literal starting at s[i]; PowerShell treats ' ‘ ’ ‚ ‛ alike and a doubled one is literal. */
const Q=/['\u2018\u2019\u201a\u201b]/;
function psLiteral(s,i){assert.ok(Q.test(s[i]),'literal starts with a quote');let out='';for(i++;i<s.length;i++){if(Q.test(s[i])){if(Q.test(s[i+1]||'')){out+=s[i];i++;continue;}return {value:out,end:i+1};}out+=s[i];}throw Error('unterminated literal');}

test('P0-1 PowerShell 跳脫所有單引號變體並加 BOM',()=>{
 for(const q of ["'",'\u2018','\u2019','\u201a','\u201b'])assert.equal(g.psQuote('a'+q+'b'),"'a"+q+q+"b'");
 const name='a\u2019; Remove-Item -Recurse ~ ;\u2018 x\'.jpg',ps=g.buildMovePowerShellScript([{fromPath:name,toPath:'Album/'+name}]);
 assert.equal(ps.charCodeAt(0),0xfeff,'UTF-8 BOM first');
 const line=ps.split('\r\n').find(l=>l.startsWith('if (Test-Path'));const at=line.indexOf('Move-Item -LiteralPath ')+'Move-Item -LiteralPath '.length,from=psLiteral(line,at);
 assert.equal(from.value,'./'+name);assert.ok(line.slice(from.end).startsWith(' -Destination '));const to=psLiteral(line,from.end+' -Destination '.length);
 assert.equal(to.value,'./Album/'+name);assert.equal(line.slice(to.end),' }','nothing after the destination runs as a command');
});
test('P0-1 危險檔名被拒絕、整份腳本仍可產生',()=>{
 for(const bad of ['a\nb.jpg','a\0b.jpg','a\rb.jpg','a\u2028b.jpg','a\u201ab.jpg','a\u201bb.jpg','../x.jpg','a/../../x.jpg','/etc/passwd','C:\\x.jpg'])assert.throws(()=>g.safeMove({fromPath:bad,toPath:'x/'+'ok.jpg'}),bad);
 assert.doesNotThrow(()=>g.safeMove({fromPath:'Mom\u2019s day.jpg',toPath:'2026-12/Mom\u2019s day.jpg'}));
 const sh=g.buildMoveShellScript([{fromPath:'bad\nname.jpg',toPath:'x/bad\nname.jpg'},{fromPath:'ok.jpg',toPath:'x/ok.jpg'}]);
 assert.ok(!sh.includes('bad\nname'));assert.match(sh,/# skipped 1 unsafe path/);assert.match(sh,/ok\.jpg/);
 const ps=g.buildMovePowerShellScript([{fromPath:'a\u201b.jpg',toPath:'x/a.jpg'}]);assert.ok(!ps.includes('\u201b'));
});
test('P0-2 Android 腳本來源路徑正規化',()=>{
 assert.equal(g.scriptSourcePath({path:'DCIM/Camera/a.jpg',pathKind:'relative'}),'Camera/a.jpg');
 assert.equal(g.scriptSourcePath({path:'Top/a.jpg',pathKind:'relative'}),'a.jpg');
 assert.equal(g.scriptSourcePath({path:'a.jpg#1',pathKind:'synthetic'}),null);
 assert.equal(g.scriptSourcePath({path:'sub/a.jpg',pathKind:'dir'}),'sub/a.jpg');
 assert.equal(g.scriptSourcePath({path:'a.jpg',pathKind:'name'}),'a.jpg');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ak-'));fs.mkdirSync(path.join(dir,'Camera'));fs.writeFileSync(path.join(dir,'Camera','a.jpg'),'x');
 const it={path:'DCIM/Camera/a.jpg',pathKind:'relative',name:'a.jpg'};fs.writeFileSync(path.join(dir,'run.sh'),g.buildMoveShellScript([{fromPath:g.scriptSourcePath(it),toPath:'2026-12/a.jpg'}]));
 cp.execFileSync('bash',['run.sh'],{cwd:dir});assert.equal(fs.readFileSync(path.join(dir,'2026-12','a.jpg'),'utf8'),'x');
 const app=read('app.js'),androidGuide=app.slice(app.indexOf("$$('.android-guide')"),app.indexOf('const ORDER'));
 assert.ok(!androidGuide.includes('apply_moves.ps1'),'Android offers only the shell script');assert.match(androidGuide,/apply_moves\.sh/);
 const iosPlan=g.buildIosPlanJson({items:[{id:1,name:'a.jpg',path:'Top/a.jpg',pathKind:'relative'},{id:2,name:'b.jpg',path:'b.jpg#1',pathKind:'synthetic'}]});
 assert.deepEqual(iosPlan.folderMoves.map(m=>m.fromPath),['a.jpg','b.jpg']);
});
test('P0-3 iOS 刪除清單只含已確認項目',()=>{
 const a={id:1,name:'a.jpg',path:'a.jpg'},b={id:2,name:'b.jpg',path:'b.jpg'},c={id:3,name:'c.jpg',path:'c.jpg'};
 const p=g.buildIosPlanJson({items:[a,b,c],deleteIds:new Set([1,2]),reviewedIds:new Set([2,3]),archivePlan:[{item:a,targetFolder:'2026-12'},{item:c,targetFolder:'2026-12'}]},{delFolder:'_to_delete',lang:'en'});
 assert.deepEqual(p.deleteList.map(x=>x.name),['b.jpg']);
 assert.deepEqual(p.folderMoves.map(m=>m.toPath),['2026-12/a.jpg','_to_delete/b.jpg','2026-12/c.jpg']);
 assert.equal(g.buildIosPlanJson({items:[a],deleteIds:new Set([1]),reviewedIds:new Set()}).deleteList.length,0,'nothing reviewed, nothing deleted');
 const app=read('app.js');assert.match(app,/reviewedIds:S\.reviewedDel/);assert.match(app,/confirm\(t\(n\?'iosDelConfirm':'iosDelNone'/);
});
test('P0-4 非刪除資料夾搬移不設 gone，收藏夾路徑同步',()=>{
 const it={name:'a.jpg',path:'a.jpg'};T.applyMoveResult(it,['2026-12'],'a.jpg','_待刪除');assert.equal(it.gone,false);assert.equal(it.path,'2026-12/a.jpg');
 T.applyMoveResult(it,['_待刪除','2026-12'],'a (2).jpg','_待刪除');assert.equal(it.gone,true);assert.equal(it.path,'_待刪除/2026-12/a (2).jpg');
 const cols=[{name:'x',paths:['a.jpg','b.jpg']}];assert.equal(T.remapCollectionPaths(cols,[{fromPath:'a.jpg',toPath:'2026-12/a.jpg'},{fromPath:'2026-12/a.jpg',toPath:'People/A/a.jpg'}]),true);assert.deepEqual(cols[0].paths,['People/A/a.jpg','b.jpg']);
 assert.doesNotMatch(read('app.js'),/\.gone\s*=\s*true/,'app.js never hides moved photos by hand');
});
function appI18n(){const src=read('app.js'),start=src.indexOf('const I18N = {'),end=src.indexOf('\n};\n',start)+4;const extra=src.split('\n').filter(l=>/^(Object\.assign\(I18N|for \(const \[lang, text\]|I18N\.en\.iosStepFiles)/.test(l)).join('\n');const ctx={};vm.runInNewContext(src.slice(start,end).replace('const I18N','var I18N')+'\n'+extra,ctx);return ctx.I18N;}
test('i18n：三語鍵值齊全、簡中用語、zh-Hans 比對',()=>{
 const I=appI18n();for(const lang of ['zh-Hans','en'])for(const k of Object.keys(I.zh))assert.ok(I[lang][k],lang+' missing '+k);
 const html=read('index.html');for(const m of html.matchAll(/data-i18n(?:-ph|-aria|-alt)?="([^"]+)"/g))assert.ok(I.zh[m[1]],'index.html uses unknown key '+m[1]);
 for(const v of Object.values(I['zh-Hans']))assert.doesNotMatch(String(v),/资料夹|档案|影片/);
 assert.match(read('cloud.js'),/language === 'zh-Hans' \|\| language === 'zh-CN'/);
});
test('i18n：cloud.js 切換簡中與英文（條款 20 點）',()=>{
 const els=new Map(),mk=(tag='div')=>{const e={tagName:tag.toUpperCase(),children:[],attrs:{},style:{},dataset:{},textContent:'',hidden:false,open:false,append(...c){this.children.push(...c);},prepend(){},replaceChildren(...c){this.children=c;},setAttribute(k,v){this.attrs[k]=String(v);},getAttribute(k){return this.attrs[k];},removeAttribute(k){delete this.attrs[k];},addEventListener(){},showModal(){this.open=true;},close(){this.open=false;},querySelector(){return null;},querySelectorAll(){return [];}};return e;};
 const terms=mk('dialog'),h3=mk('h3'),lis=Array.from({length:20},(_,i)=>{const li=mk('li');li.textContent='繁'+i;return li;});terms.querySelector=s=>s==='h3'?h3:null;terms.querySelectorAll=s=>s==='ol > li'?lis:[];
 const doc={createElement:mk,createElementNS:(_,t)=>mk(t),createTextNode:t=>({textContent:t}),body:mk('body'),getElementById:id=>id==='termsDialog'?terms:(els.get(id)||(els.set(id,mk()),els.get(id)))};
 const ctx={document:doc,window:{},location:{hash:'',pathname:'/',search:''},history:{replaceState(){}},sessionStorage:{getItem(){return null},setItem(){},removeItem(){}},fetch:()=>Promise.reject(new Error('offline')),URLSearchParams,URL,setTimeout,clearTimeout,Promise,console,alert(){},confirm(){return false}};
 vm.runInNewContext(read('cloud.js'),ctx);
 ctx.window.AlbumCloud.setLanguage('zh-Hans');assert.equal(h3.textContent,'使用条款与隐私声明（v1.0）');assert.match(lis[5].textContent,/^云端预览备份同步/);assert.match(lis[7].textContent,/系统管理代理/);
 assert.equal(els.get('cloudAccount').children[0].textContent,'登录');
 ctx.window.AlbumCloud.setLanguage('en');assert.match(lis[19].textContent,/^Effect and governing law/);assert.equal(els.get('cloudAccount').children[0].textContent,'Sign in');
 ctx.window.AlbumCloud.setLanguage('zh');assert.equal(lis[3].textContent,'繁3','Traditional text comes back from index.html');
 assert.doesNotMatch(lis.map(l=>l.textContent).join(),/px|像素|pixel/i,'point 6 states no pixel size');
});
test('無禁止術語（全程式碼庫）',()=>{
 const banned=new RegExp(['\u7ad9\u9577','\u7ad9\u957f','\u5f8c\u53f0','\u540e\u53f0','\u4eba\u54e1','\u4eba\u5458','\u7ba1\u7406\u54e1','\u7ba1\u7406\u5458'].join('|'));
 const files=cp.execFileSync('git',['ls-files','--cached','--others','--exclude-standard'],{cwd:path.join(__dirname,'..'),encoding:'utf8'}).split('\n').filter(f=>/\.(js|html|ts|md|sql|json|webmanifest)$/.test(f)&&!f.startsWith('vendor/')&&!f.startsWith('models/')&&!f.startsWith('tests/'));
 assert.ok(files.length>10);for(const f of files)assert.doesNotMatch(read(f),banned,f);
});
test('smart-categories 植物索引 984-997、移除永遠空白的分類',()=>{
 const src=read('smart-categories.js');assert.match(src,/probs\.slice\(984, 998\)[^\n]*add\('plant'\)/);assert.doesNotMatch(src,/slice\(970, 995\)/);
 const ctx={window:{}};vm.runInNewContext(src,ctx);const s=ctx.window.AlbumSmartCategories;
 for(const k of ['study_doc','card_receipt','digital_screen','child'])assert.ok(!s.keys.includes(k),k);
 assert.equal(s.label('plant','en'),'Plants');assert.equal(s.label('animal','zh-Hans'),'动物');assert.equal(s.label('animal'),'動物');
});
test('無日期照片不落入 1970',()=>{
 const a={name:'a.jpg',path:'a.jpg',dateTime:'2026:12:20 12:00:00'},b={name:'b.jpg',path:'b.jpg'};
 const ev=T.buildTimelineEvents([a,b],{lang:'en'});assert.equal(ev.length,2);const u=ev.find(e=>e.items.includes(b));assert.equal(u.title,'Undated');assert.equal(u.dateStart,null);assert.equal(u.year,'undated');
 assert.deepEqual(T.buildTimelineYears([a,b]).map(x=>x.key),['2026','undated']);assert.equal(T.buildTimelineYears([b],{lang:'zh-Hans'})[0].label,'未标日期');
 for(const mode of ['month','event'])for(const row of T.buildArchivePlan([b],mode,{},{lang:'en'})){assert.doesNotMatch(row.targetFolder,/1970/);assert.equal(row.targetFolder,'Undated');}
 assert.equal(T.filterTimelineItems([a,b],{yearMonth:'1970'}).length,0);
 assert.equal(T.buildTimelineEvents([{name:'c',path:'c',dateTime:'2026-12-20',exif:{}}],{lang:'en'})[0].placeLabel,'Unknown location');
});
test('歸檔沿用全部項目的活動 id 與自訂名稱、篩選為 O(n)',()=>{
 const a={name:'a.jpg',path:'a.jpg',dateTime:'2026:12:20 08:00:00'},b={name:'b.jpg',path:'b.jpg',dateTime:'2026:12:20 10:00:00'};
 const events=T.buildTimelineEvents([a,b]),names={[events[0].id]:'Trip'};
 assert.equal(T.buildArchivePlan([b],'event',names,{events})[0].targetFolder,'2026-12-20_Trip','subset keeps the custom name');
 const many=Array.from({length:4000},(_,i)=>({name:'p'+i+'.jpg',path:'p'+i+'.jpg',dateTime:Date.UTC(2020,0,1)+i*86400000/3,exif:{gps:{lat:25+(i%40)*.1,lng:121}}}));
 const ctx={events:T.buildTimelineEvents(many),locations:T.buildLocationClusters(many)},t0=Date.now();
 assert.equal(T.filterTimelineItems(many,{query:'p39'},ctx).length,111);assert.ok(Date.now()-t0<1000,'filter is fast');
});
test('ZIP 不分大小寫重名、Blob 片段可解壓',async()=>{
 const data=s=>new TextEncoder().encode(s),file=new Blob(['hello']);
 const parts=g.buildZip([{path:'A/x.JPG',data:data('1')},{path:'a/X.jpg',data:data('2')},{path:'b/f.txt',blob:file,size:5,crc:g.crc32(data('hello'))}],null,{asParts:true});
 const buf=Buffer.from(await new Blob(parts).arrayBuffer()),dir=fs.mkdtempSync(path.join(os.tmpdir(),'ak-')),zip=path.join(dir,'x.zip');fs.writeFileSync(zip,buf);
 const names=cp.execFileSync('python3',['-c',"import zipfile,sys; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; print('|'.join(z.namelist())); assert z.read('b/f.txt')==b'hello'",zip],{encoding:'utf8'}).trim().split('|');
 assert.deepEqual(names,['A/x.JPG','a/X (2).jpg','b/f.txt']);
 assert.throws(()=>g.buildZip([{path:'f',blob:file,size:5,crc:0}]),/asParts/);
});
test('Android Chrome 判斷排除 Samsung Internet、Opera 與內建瀏覽器',()=>{
 for(const ua of ['Android SamsungBrowser/25 Chrome/121','Android OPR/80 Chrome/121','Android Line/14 Chrome/121','Android; wv) Chrome/121'])assert.equal(g.detectPlatform(ua,0).isChrome,false,ua);
 assert.equal(g.detectPlatform('Android 14 Chrome/131 Mobile',0).isChrome,true);
});
test('版面與版本',()=>{
 const html=read('index.html'),steps=html.match(/\n\.steps\{[^}]*\}/)[0];assert.doesNotMatch(steps,/max-width:100%/);assert.match(steps,/padding-top:4px;padding-bottom:16px/);
 assert.match(html,/\.cover\{place-items:center;padding:36px 28px\}/);assert.match(html,/#lbMedia\.compare img\{max-width:49%\}/);assert.match(html,/id="lightbox" role="dialog" aria-modal="true"/);
 assert.match(html,/<span id="cacheInfo"><\/span>/);assert.doesNotMatch(html,/id="cacheInfo" class="note"/);
 const studio=read('photo-studio.js');assert.doesNotMatch(studio,/--accent|--bg\b/);assert.match(studio,/aria-labelledby','photoStudioTitle'/);
 const app=read('app.js');assert.match(app,/\$\('#lbClose'\)\.onclick = \(\) => closeLightbox\(\)/);assert.match(app,/noteInsecure/);assert.doesNotMatch(app,/const isIos/);
 for(const f of ['app.js','sw.js','functions/api/health.ts'])assert.match(read(f),/3\.(2\.[2-9]|[3-9]\.\d+)/);assert.match(read('CHANGELOG.md'),/^# v3\.(2\.[2-9]|[3-9]\.\d+)/);assert.match(read('CHANGELOG.md'),/^# v3\.2\.2$/m);
});
