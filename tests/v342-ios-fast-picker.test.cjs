const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const G=require('../platform-guides.js');
const ROOT=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
function appI18n(){const src=read('app.js'),start=src.indexOf('const I18N = {'),end=src.indexOf('\n};\n',start)+4;const extra=src.split('\n').filter(l=>/^(Object\.assign\(I18N|for \(const \[lang, text\]|I18N\.en\.iosStepFiles)/.test(l)).join('\n');const ctx={};vm.runInNewContext(src.slice(start,end).replace('const I18N','var I18N')+'\n'+extra,ctx);return ctx.I18N;}
function fnSource(name){const src=read('app.js');let i=src.indexOf('async function '+name+'(');if(i<0)i=src.indexOf('function '+name+'(');assert.ok(i>=0,name);let depth=0,j=src.indexOf('{',i);for(let k=j;k<src.length;k++){if(src[k]==='{')depth++;else if(src[k]==='}'&&--depth===0)return src.slice(i,k+1);}return src.slice(i);}
const tag=(html,id)=>{const m=html.match(new RegExp('<(?:input|button)[^>]*id="'+id+'"[^>]*>'));assert.ok(m,id);return m[0];};
const UA={iphone:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1',ipad:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',android:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',mac:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'};

/* A tiny DOM: just enough for renderPick, renderHub and quickAction to run as written in app.js. */
function fakeDom(){const els=new Map();const mk=id=>{const e={id,hidden:false,textContent:'',dataset:{},clicks:0,classes:new Set(),click(){this.clicks++;},closest(){return {hidden:false};},classList:{toggle:(c,on)=>{on?e.classes.add(c):e.classes.delete(c);}}};return e;};
 for(const id of ['pickDir','pickPhotosOnly','pickFiles','fileInput','photoOnlyInput','iosSpeedTip','pickNote','optSub','lastDir','resumeCacheBanner','qbPickLabel','hubGreeting'])els.set(id,mk(id));
 els.get('pickDir').classes.add('primary');els.get('pickPhotosOnly').classes.add('primary');els.get('pickPhotosOnly').hidden=true;els.get('iosSpeedTip').hidden=true;
 return {els,$:s=>els.get(s.replace(/^#/,''))||null};}
function runPick(ua,touch,{dir=false,lang='zh'}={}){
 const I=appI18n(),dom=fakeDom(),src=read('app.js');
 const layoutLine=src.split('\n').find(l=>l.startsWith('const pickLayout = '));assert.ok(layoutLine,'pickLayout helper');
 const ctx={AlbumPlatformGuides:G,platform:G.detectPlatform(ua,touch),S:{dirBlocked:false,items:[],scanning:false,step:'pick',lang},$:dom.$,dirApi:()=>dir,canDir:()=>dir,navigator:{},window:{isSecureContext:true},renderKnownCount(){},go(){},hubUserName:'',t:k=>{assert.ok(k in I[lang],lang+'.'+k);return I[lang][k];}};
 vm.runInNewContext(layoutLine.replace('const pickLayout','var pickLayout')+'\n'+fnSource('renderHub')+'\n'+fnSource('renderPick')+'\n'+fnSource('quickAction')+'\nrenderPick();',ctx);
 return {e:id=>dom.els.get(id),quick:()=>ctx.quickAction('pick'),platform:ctx.platform,I:I[lang]};
}

test('index.html：#pickPhotosOnly 在 #pickFiles 前，#photoOnlyInput 緊鄰 #fileInput，只收照片（含 HEIC／HEIF）',()=>{
 const html=read('index.html'),row=html.slice(html.indexOf('<div class="pickrow">'),html.indexOf('</div>',html.indexOf('<div class="pickrow">')));
 const btn=tag(html,'pickPhotosOnly');
 for(const a of ['class="btn primary"','type="button"','data-i18n="pickPhotosOnly"',' hidden'])assert.ok(btn.includes(a),a);
 assert.ok(row.indexOf('id="pickPhotosOnly"')>=0&&row.indexOf('id="pickPhotosOnly"')<row.indexOf('id="pickFiles"'),'before #pickFiles inside .pickrow');
 const input=tag(html,'photoOnlyInput'),accept=input.match(/accept="([^"]+)"/)[1].split(',');
 assert.deepEqual(accept,['image/heic','image/heif','image/jpeg','image/png','image/webp','image/*']);
 assert.ok(!accept.some(a=>a.startsWith('video')),'no video types');
 assert.match(input,/\bmultiple\b/);assert.match(input,/\bhidden\b/);
 assert.ok(row.indexOf('id="fileInput"')<row.indexOf('id="photoOnlyInput"'),'right after #fileInput');
 assert.match(tag(html,'fileInput'),/accept="image\/\*,video\/\*"/,'the photos-and-videos input is unchanged');
 // the tip sits in #s-pick, above #pickNote, hidden until iOS shows it
 const pick=html.slice(html.indexOf('<section id="s-pick"'),html.indexOf('</section>',html.indexOf('<section id="s-pick"')));
 assert.ok(pick.indexOf('id="iosSpeedTip"')>0&&pick.indexOf('id="iosSpeedTip"')<pick.indexOf('id="pickNote"'));
 assert.match(pick,/<div id="iosSpeedTip" class="ios-speed-tip" role="note" hidden>/);
 assert.match(html,/\[hidden\]\{display:none!important\}/,'[hidden] wins over .ios-speed-tip display:flex');
});

test('pickerLayout：iOS（含 iPad）只選照片優先，桌機與 Android 維持原樣',()=>{
 for(const [ua,touch] of [[UA.iphone,5],[UA.ipad,5]]){const p=G.detectPlatform(ua,touch);assert.equal(p.isIOS,true);
  assert.deepEqual(G.pickerLayout({isIOS:p.isIOS,canDir:false}),{pickDirHidden:true,photoOnlyHidden:false,tipHidden:false,pickFilesPrimary:false,pickFilesKey:'pickFilesWithVideo',quickKey:'quickPickPhotos',quickTarget:'photoOnlyInput',reselectInput:'photoOnlyInput'});}
 for(const [ua,touch] of [[UA.android,5],[UA.mac,0]]){const p=G.detectPlatform(ua,touch);assert.equal(p.isIOS,false);
  assert.deepEqual(G.pickerLayout({isIOS:false,canDir:true}),{pickDirHidden:false,photoOnlyHidden:true,tipHidden:true,pickFilesPrimary:false,pickFilesKey:'pickFiles',quickKey:'pickDir',quickTarget:'pickDir',reselectInput:'fileInput'});
  assert.deepEqual(G.pickerLayout({isIOS:false,canDir:false}),{pickDirHidden:true,photoOnlyHidden:true,tipHidden:true,pickFilesPrimary:true,pickFilesKey:'pickFiles',quickKey:'pickFiles',quickTarget:'pickFiles',reselectInput:'fileInput'});}
 assert.equal(G.pickerLayout().photoOnlyHidden,true,'no options: the old layout');
});

test('renderPick／快捷列（實際執行 app.js）：iPhone、iPad 顯示只選照片與提示卡，Android／桌機不顯示',()=>{
 for(const [ua,touch] of [[UA.iphone,5],[UA.ipad,5]]){const r=runPick(ua,touch);
  assert.equal(r.e('pickPhotosOnly').hidden,false);assert.ok(r.e('pickPhotosOnly').classes.has('primary'),'terracotta primary');
  assert.equal(r.e('pickDir').hidden,true);assert.equal(r.e('iosSpeedTip').hidden,false);
  assert.equal(r.e('pickFiles').hidden,false);assert.ok(!r.e('pickFiles').classes.has('primary'),'secondary');
  assert.equal(r.e('pickFiles').textContent,'選擇照片與影片');assert.equal(r.e('pickFiles').dataset.i18n,'pickFilesWithVideo','language switches keep the iOS label');
  assert.equal(r.e('qbPickLabel').textContent,'只選照片');
  r.quick();assert.equal(r.e('photoOnlyInput').clicks,1,'quick bar opens the photos-only input');assert.equal(r.e('fileInput').clicks+r.e('pickFiles').clicks,0);}
 const android=runPick(UA.android,5,{dir:true});
 assert.equal(android.e('pickPhotosOnly').hidden,true);assert.equal(android.e('iosSpeedTip').hidden,true);assert.equal(android.e('pickDir').hidden,false);
 assert.equal(android.e('pickFiles').textContent,'選擇檔案');assert.ok(!android.e('pickFiles').classes.has('primary'));assert.equal(android.e('qbPickLabel').textContent,'選擇資料夾');
 android.quick();assert.equal(android.e('pickDir').clicks,1);assert.equal(android.e('photoOnlyInput').clicks,0);
 const desk=runPick(UA.mac,0,{dir:false});
 assert.equal(desk.e('pickPhotosOnly').hidden,true);assert.equal(desk.e('iosSpeedTip').hidden,true);assert.equal(desk.e('pickDir').hidden,true);
 assert.ok(desk.e('pickFiles').classes.has('primary'));assert.equal(desk.e('qbPickLabel').textContent,'選擇檔案');
 desk.quick();assert.equal(desk.e('pickFiles').clicks,1);
 // every language keeps the iOS labels
 for(const [lang,files,quick] of [['zh-Hans','选择照片与视频','只选照片'],['en','Choose photos & videos','Photos only']]){const r=runPick(UA.iphone,5,{lang});assert.equal(r.e('pickFiles').textContent,files);assert.equal(r.e('qbPickLabel').textContent,quick);}
});

test('按鈕接線：同步開啟 #photoOnlyInput、選完清空 value、重新選取在 iOS 預設只選照片且保留清空確認',()=>{
 const src=read('app.js');
 assert.match(src,/\$\('#pickPhotosOnly'\)\.onclick = \(\) => \$\('#photoOnlyInput'\)\.click\(\);/);
 assert.match(src,/\$\('#photoOnlyInput'\)\.onchange = e => \{ const list = e\.target\.files; pickFiles\(list\); e\.target\.value = ''; \};/);
 assert.match(src,/\$\('#reselectBtn'\)\.onclick=async\(\)=>\{if\(await resetProject\(\)\)\{if\(canDir\(\)\)pickDir\(\);else \$\('#'\+pickLayout\(\)\.reselectInput\)\.click\(\);\}\};/);
 assert.match(fnSource('resetProject'),/await ask\(\{title:t\('clearProject'\),body:t\('resetProjectConfirm'\)/,'reset confirmation unchanged');
 assert.match(src,/\$\('#pickDir'\)\.onclick = pickDir;/);assert.match(src,/\$\('#pickFiles'\)\.onclick = \(\) => \$\('#fileInput'\)\.click\(\);/);
 // the photos picked through either input go through the same filter
 const ctx={S:{set:{vids:false}},isImageName:n=>/\.(jpe?g|png|webp|heic|heif)$/i.test(n),isVideoName:n=>/\.mov$/i.test(n),startScan(){ctx.started=true;}};
 vm.runInNewContext(fnSource('pickFiles')+'\npickFiles([{name:"IMG_1.HEIC",type:"image/heic"},{name:"IMG_2.JPG",type:"image/jpeg"},{name:"IMG_3.MOV",type:"video/quicktime"}]);',ctx);
 assert.deepEqual([...ctx.S.source.files].map(f=>f.name),['IMG_1.HEIC','IMG_2.JPG']);assert.equal(ctx.started,true);
});

test('三語 i18n 與用字規範',()=>{
 const I=appI18n(),keys=['pickPhotosOnly','pickFilesWithVideo','quickPickPhotos','iosSpeedTip'];
 for(const l of ['zh','zh-Hans','en'])for(const k of keys)assert.ok(typeof I[l][k]==='string'&&I[l][k].trim(),l+'.'+k);
 assert.equal(I.zh.pickPhotosOnly,'只選照片（較快，不含影片）');assert.equal(I.zh.pickFilesWithVideo,'選擇照片與影片');assert.equal(I.zh.quickPickPhotos,'只選照片');
 assert.equal(I.zh.iosSpeedTip,'iPhone 加速小提示：點開照片圖庫後，按左下角「選項」→ 格式改選「目前格式」可省去系統轉檔；建議每次先選 50～100 張，分析後會自動存在本機快取。');
 assert.equal(I['zh-Hans'].iosSpeedTip,'iPhone 加速小提示：打开照片图库后，点左下角「选项」→ 格式改选「当前」可省去系统转码；建议每次先选 50～100 张，分析后会自动保存在本机缓存。');
 assert.equal(I.en.iosSpeedTip,'iPhone speed tip: in the photo picker, tap "Options" (bottom-left) → choose "Current" format to skip transcoding; select 50–100 photos per batch and your progress is cached locally.');
 for(const l of ['zh','zh-Hans','en'])for(const k of keys){const s=I[l][k];assert.doesNotMatch(s,/[✝✞✟✚✛✜]/);assert.ok(!s.includes('借著')&&!s.includes('什麼')&&!s.includes('裡'),l+'.'+k);}
 const html=read('index.html');assert.ok(html.includes('>只選照片（較快，不含影片）</button>'));
 for(const f of ['app.js','index.html','platform-guides.js','CHANGELOG.md']){const s=read(f);assert.ok(!s.includes('借著'),f);assert.ok(!s.includes('什麼'),f);}
});

test('樣式：暖色提示卡支援深色模式，按鈕與提示在 360／390 px 不撐寬',()=>{
 const html=read('index.html');
 assert.match(html,/\.ios-speed-tip\{display:flex;[^}]*min-width:0;/);
 assert.match(html,/\.ios-speed-tip p\{min-width:0;overflow-wrap:anywhere\}/);
 assert.match(html,/:root\[data-theme="dark"\] \.ios-speed-tip\{/);
 assert.match(html,/\.pickrow \.btn\{min-width:0;overflow-wrap:anywhere\}/);
 const block=read('app.js').split('\n').filter(l=>/pickLayout|pickPhotosOnly|photoOnlyInput|iosSpeedTip/.test(l)).join('\n');
 assert.doesNotMatch(block,/innerHTML|insertAdjacentHTML|outerHTML/);
});

test('版本 3.4.3 起一致（v3.5.0 起由 v350 測試鎖定新版號）',()=>{
 const v=read('app.js').match(/const VERSION = '(3\.\d+\.\d+)';/)[1],ve=v.replace(/\./g,'\\.');
 assert.match(read('sw.js'),new RegExp("const CACHE = 'album-keeper-v"+ve+"-"));assert.match(read('sw.js'),/'heic-meta\.js'/);
 assert.match(read('functions/api/health.ts'),new RegExp("version: '"+ve+"'"));
 assert.match(read('CHANGELOG.md'),/^# v3\.4\.3 — /m);
});
