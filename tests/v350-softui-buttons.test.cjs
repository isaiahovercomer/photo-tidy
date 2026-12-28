const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const ROOT=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
function appI18n(){const src=read('app.js'),start=src.indexOf('const I18N = {'),end=src.indexOf('\n};\n',start)+4;const extra=src.split('\n').filter(l=>/^(Object\.assign\(I18N|for \(const \[lang, text\]|I18N\.en\.iosStepFiles)/.test(l)).join('\n');const ctx={};vm.runInNewContext(src.slice(start,end).replace('const I18N','var I18N')+'\n'+extra,ctx);return ctx.I18N;}
const css=()=>read('softui.css');
const rule=(c,sel)=>{const i=c.indexOf(sel+'{');assert.ok(i>=0,sel);return c.slice(i,c.indexOf('}',i));};
/* the pre-paint script and app.js agree, with a stub localStorage */
function themeFns(saved){const src=read('app.js'),a=src.indexOf('const ALBUM_THEMES'),b=src.indexOf('function applyAlbumTheme(');const store=new Map(saved?[['ak_album_theme',saved]]:[]);const ctx={localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,v)},$:()=>null};vm.runInNewContext(src.slice(a,b).replace(/\blet currentAlbumTheme\b/,'var currentAlbumTheme').replace(/\bconst (ALBUM_THEMES|DEFAULT_ALBUM_THEME|themeNameKeys|THEME_COLORS)\b/g,'var $1'),ctx);return {ctx,store};}
/* run the real pre-paint script against a stub localStorage; returns the html dataset and the storage after it */
function prePaint(init={}){const html=read('index.html'),m=html.match(/<script>\/\* set the theme before the first paint[^]*?\*\/\n([\s\S]*?)<\/script>/);assert.ok(m,'pre-paint script');const root={dataset:{}};const store=new Map(Object.entries({'pt.theme':'"light"',...init}));vm.runInNewContext(m[1],{localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v))},matchMedia:()=>({matches:false}),document:{documentElement:root},JSON});return {...root.dataset,store};}

test('v3.5.0 一次性轉換：所有瀏覽器先換成 Soft UI，保留淺／深色；之後的選擇照常保存',()=>{
 const M='ak_theme_migrated_v350';
 // first visit ever: Soft UI, nothing forced into storage except the marker
 let r=prePaint();assert.equal(r.albumTheme,'softui');assert.equal(r.theme,'light');assert.equal(r.store.get(M),'1');assert.equal(r.store.has('ak_album_theme'),false);
 // Isaiah's saved concept D (polaroid): switched once, light/dark kept
 for(const mode of ['light','dark']){r=prePaint({ak_album_theme:'polaroid','pt.theme':JSON.stringify(mode)});assert.equal(r.albumTheme,'softui',mode);assert.equal(r.theme,mode,mode+' kept');assert.equal(r.store.get('ak_album_theme'),'softui');assert.equal(r.store.get('pt.theme'),JSON.stringify(mode));}
 for(const th of ['linen','walnut'])assert.equal(prePaint({ak_album_theme:th}).albumTheme,'softui',th);
 // darkroom was a dark theme: it stays dark under Soft UI
 r=prePaint({ak_album_theme:'darkroom','pt.theme':'"light"'});assert.equal(r.albumTheme,'softui');assert.equal(r.theme,'dark');assert.equal(r.store.get('pt.theme'),'"dark"');
 // after the migration, a chosen theme is kept on every later visit
 for(const th of ['softui','polaroid','linen','walnut','darkroom']){r=prePaint({ak_album_theme:th,[M]:'1'});assert.equal(r.albumTheme,th,th+' persists after migration');assert.equal(r.store.get('ak_album_theme'),th);}
 r=prePaint({ak_album_theme:'darkroom',[M]:'1','pt.theme':'"light"'});assert.equal(r.theme,'light','no second migration touches the mode');
 assert.equal(prePaint({ak_album_theme:'bogus',[M]:'1'}).albumTheme,'softui');
 // app.js reads the same key with the same default and saves picker choices
 assert.equal(themeFns(null).ctx.albumTheme(),'softui');for(const th of ['polaroid','linen','walnut','darkroom'])assert.equal(themeFns(th).ctx.albumTheme(),th,th);
 assert.deepEqual([...themeFns(null).ctx.ALBUM_THEMES],['softui','linen','polaroid','walnut','darkroom']);
 assert.equal(themeFns(null).ctx.themeColor('softui',false),'#EAE8E2');assert.equal(themeFns(null).ctx.themeColor('softui',true),'#161A23');
 const app=read('app.js');assert.match(app,/if\(changed\)\{\n    try\{localStorage\.setItem\('ak_album_theme',v\);\}catch\(e\)\{\}/);
 assert.match(app,/if\(v==='darkroom'\) setTheme\('dark'\); else if\(v!=='softui'\|\|prev==='darkroom'\) setTheme\('light'\); else applyTheme\(\);/,'Soft UI keeps the light or dark mode');
 assert.doesNotMatch(app,/softuiIntro|has-new|ak_softui_intro/,'the old one-time hint is gone');
 const html=read('index.html');assert.ok(html.indexOf('ak_theme_migrated_v350')<html.indexOf('<link rel="stylesheet" href="softui.css">'),'migration runs before first paint');
 assert.match(html,/<meta name="theme-color" content="#EAE8E2">/);
});

test('主題視窗：Soft UI 迷你預覽卡排第一，原四款主題照舊',()=>{
 const html=read('index.html'),dlg=html.slice(html.indexOf('<dialog id="themePickerDlg"'),html.indexOf('</dialog>',html.indexOf('<dialog id="themePickerDlg"')));
 const ids=[...dlg.matchAll(/data-theme-option="([a-z]+)"/g)].map(m=>m[1]);assert.deepEqual(ids,['softui','polaroid','linen','walnut','darkroom']);
 assert.match(dlg,/<button type="button" class="theme-option" role="radio" aria-checked="true" data-theme-option="softui"><span class="theme-preview preview-softui" aria-hidden="true"><i><\/i><i><\/i><i><\/i><b><\/b><\/span><span class="theme-option-name" data-i18n="themeSoftui">柔和立體 Soft UI<\/span>/);
 assert.equal((dlg.match(/aria-checked="true"/g)||[]).length,1,'one checked option');
 assert.match(html,/<strong id="themePickerCurrent">柔和立體 Soft UI<\/strong>/);
 const c=css();for(const sel of ['.preview-softui','.preview-softui i','.preview-softui b','.theme-picker[data-theme="softui"] .theme-swatch'])assert.ok(c.includes(sel+'{'),sel);
 assert.match(c,/@media\(min-width:900px\)\{\.theme-options\{grid-template-columns:repeat\(5,minmax\(0,1fr\)\)\}\}/);
 assert.match(c,/\.theme-picker\[data-theme="softui"\] \.theme-swatch\{display:block;flex:none;width:28px;height:22px;box-sizing:border-box;border:1px solid/,'complete swatch');
 assert.match(c,/:root\[data-theme="dark"\] \.theme-picker\[data-theme="softui"\] \.theme-swatch\{/,'dark swatch');
 assert.doesNotMatch(c,/theme-swatch\{[^}]*inset 0 -5px 0 #F26430/,'no clipped half-pill');
 assert.match(c,/#themePickerDlg>\.dialog-footer\{position:sticky;bottom:-22px/,'sticky 關閉');
});

test('Soft UI 色票與陰影完全沿用「這首我會」neumorph.css',()=>{
 const c=css(),light=rule(c,':root[data-album-theme="softui"][data-theme="light"]'),dark=rule(c,':root[data-album-theme="softui"][data-theme="dark"]');
 const L={'--nm-bg':'#EAE8E2','--nm-card':'#F2F0EB','--nm-hi':'rgba(255,255,255,.88)','--nm-lo':'rgba(174,170,158,.42)','--nm-lo-strong':'rgba(160,155,142,.6)','--nm-groove':'#E0DDD5','--nm-fg':'#1B1F2A','--nm-muted':'#646A78','--nm-accent':'#F26430','--nm-accent-2':'#F29F3D','--nm-accent-ink':'#C2410C','--nm-on-accent':'#FFFFFF','--nm-line':'rgba(120,116,104,.18)'};
 const D={'--nm-bg':'#161A23','--nm-card':'#1E232F','--nm-hi':'rgba(255,255,255,.06)','--nm-lo':'rgba(6,8,14,.65)','--nm-lo-strong':'rgba(4,5,10,.85)','--nm-groove':'#131720','--nm-fg':'#F5F3EE','--nm-muted':'#9AA2B2','--nm-accent':'#F26430','--nm-accent-2':'#F2B33D','--nm-accent-ink':'#F2B33D','--nm-on-accent':'#FFFFFF','--nm-line':'rgba(255,255,255,.07)'};
 for(const [k,v] of Object.entries(L))assert.ok(light.includes(k+':'+v+';'),'light '+k);
 for(const [k,v] of Object.entries(D))assert.ok(dark.includes(k+':'+v+';'),'dark '+k);
 const base=rule(c,':root[data-album-theme="softui"]');
 for(const d of ['--nm-raise:7px 7px 16px var(--nm-lo),-7px -7px 16px var(--nm-hi)','--nm-raise-sm:4px 4px 9px var(--nm-lo),-4px -4px 9px var(--nm-hi)','--nm-sink:inset 4px 4px 8px var(--nm-lo),inset -4px -4px 8px var(--nm-hi)','--nm-sink-sm:inset 2px 2px 5px var(--nm-lo),inset -2px -2px 5px var(--nm-hi)','--nm-grad:linear-gradient(90deg,var(--nm-accent),var(--nm-accent-2))'])assert.ok(base.includes(d),d);
 assert.match(base,/--nm-font:"Noto Sans TC","PingFang TC","Microsoft JhengHei"/);
 // readable CTA: deep warm ink on the source gradient instead of white
 assert.match(base,/--su-cta-ink:#2A1608/);assert.match(c,/\.btn\.primary,[^{]*\{background:var\(--nm-grad\);color:var\(--su-cta-ink\)/);
 // active states press in
 for(const sel of [':root[data-album-theme="softui"] .steps button.on',':root[data-album-theme="softui"] .btn[aria-pressed="true"]',':root[data-album-theme="softui"] .hub #langSeg button[aria-pressed="true"]'])assert.match(rule(c,sel),/box-shadow:var\(--nm-sink-sm\)/,sel);
 assert.match(c,/\.seg button\[aria-pressed="true"\],[^{]*\{[^}]*box-shadow:var\(--nm-sink-sm\)/);
 assert.match(c,/input\[type=checkbox\]:not\(\[role=switch\]\)\{-webkit-appearance:none;appearance:none/);assert.match(c,/\.sync-toggle input:checked::after\{transform:translateX\(20px\)/);
 // six functional tints
 for(const t of ['btn-cloud','btn-warm','btn-admin','btn-danger','btn-util','primary'])assert.ok(c.includes(':root[data-album-theme="softui"] .btn.'+t),t);
});

test('按鈕三級尺寸：L 52px／M 42px／S 36px，所有主題共用同一組變數',()=>{
 const c=css(),tok=rule(c,':root');
 for(const d of ['--btn-l-h:52px','--btn-l-fs:16.5px','--btn-l-fw:800','--btn-m-h:42px','--btn-m-fs:14px','--btn-s-h:36px','--btn-s-fs:13px'])assert.ok(tok.includes(d),d);
 assert.match(c,/:root body \.btn\.btn-l,[^{]*\{min-height:var\(--btn-l-h\);[^}]*font-size:var\(--btn-l-fs\);font-weight:var\(--btn-l-fw\)/);
 assert.match(c,/:root body \.btn\.btn-m,:root body #batchBar \.bar-actions \.btn\{min-height:var\(--btn-m-h\)/);
 assert.match(c,/:root body \.btn\.btn-s,:root body \.btn-sm,:root body #projectBar \.btn,[^{]*\{min-height:var\(--btn-s-h\)/);
 assert.ok(!/\[data-album-theme="softui"\][^{]*\.btn\.btn-[lms]\{min-height/.test(c),'sizes are not theme-scoped');
 const html=read('index.html'),cls=id=>{const m=html.match(new RegExp('<button id="'+id+'" class="([^"]+)"'));assert.ok(m,id);return m[1].split(' ');};
 for(const id of ['pickDir','simAct','pplAct','orgMove','restartBtn'])assert.ok(cls(id).includes('btn-l'),id+' L');
 for(const id of ['pickFiles','batchFavBtn','batchDeleteBtn','collectionsBtn','driveDone','dlgOk','dlgCancel'])assert.ok(cls(id).includes('btn-m'),id+' M');
 for(const id of ['reselectBtn','restartProjectBtn','clearProjectBtn','batchSelectModeBtn','batchSelectAllBtn','batchDeselectBtn'])assert.ok(cls(id).includes('btn-s'),id+' S');
 assert.match(c,/#pickPhotosOnly\.btn,:root body #resumeCacheBtn\.btn\{min-height:var\(--btn-l-h\)/,'iOS photo-only and resume are L');
 const cloud=read('cloud.js');
 for(const s of ["history.className += ' btn-cloud btn-s'","proxy.className += ' btn-admin btn-s'","logout.className += ' btn-danger btn-s btn-logout'","drive.className += ' btn-cloud btn-m btn-drive'","cloud.className += ' btn-cloud btn-m'","login.className += ' btn-cloud btn-m'","sync.setAttribute('role','switch')"])assert.ok(cloud.includes(s),s);
 assert.match(read('story-video.js'),/exp=btn\('btn primary btn-story btn-l',t\('svExport'\)\)/);
 assert.match(read('app.js'),/pf\.classList\.toggle\('btn-l', lay\.pickFilesPrimary\); pf\.classList\.toggle\('btn-m', !lay\.pickFilesPrimary\);/);
});

test('工具列：匯出併入專案列、批次列分左右兩區、未選取時停用',()=>{
 const html=read('index.html'),header=html.slice(html.indexOf('</header>'),html.indexOf('<main'));
 assert.doesNotMatch(header,/class="wrap new-controls" id="topExportBar"/,'no giant export row');
 const pb=html.slice(html.indexOf('<div id="projectBar"'),html.indexOf('<div id="bgScanBar"'));
 assert.match(pb,/<div id="topExportBar" class="export-chips" role="group"[^>]*hidden><button class="btn btn-util btn-s exportCsv"[^>]*data-i18n="exportCsvShort"[^>]*>匯出 CSV<\/button><button class="btn btn-util btn-s exportMd"[^>]*data-i18n="exportMdShort"[^>]*>匯出 Markdown<\/button><\/div><\/div>/);
 const bb=html.slice(html.indexOf('<div id="batchBar"'),html.indexOf('<main'));
 const sel=bb.indexOf('class="bar-zone bar-select"'),act=bb.indexOf('class="bar-zone bar-actions"');assert.ok(sel>0&&act>sel);
 for(const id of ['batchSelectModeBtn','batchSelectAllBtn','batchDeselectBtn','batchCount'])assert.ok(bb.indexOf('id="'+id+'"')>sel&&bb.indexOf('id="'+id+'"')<act,id+' left');
 for(const id of ['cullModeBtn','batchStoryBtn','batchFavBtn','batchDeleteBtn'])assert.ok(bb.indexOf('id="'+id+'"')>act,id+' right');
 const app=read('app.js');
 assert.match(app,/\$\('#batchDeleteBtn'\)\.disabled=\$\('#batchFavBtn'\)\.disabled=\$\('#batchDeselectBtn'\)\.disabled=!S\.selected\.size;/);
 assert.match(app,/\$\('#batchBar'\)\.classList\.toggle\('has-selection',S\.selected\.size>0\);/);
 assert.match(app,/const teb = \$\('#topExportBar'\); if \(teb\) teb\.hidden = \(!S\.items\.length && !S\.log\.length\);/,'export visibility unchanged');
 assert.match(app,/\$\$\('\.exportCsv'\)\.forEach\(b => b\.onclick = \(\) => exportReport\('csv'\)\)/);
 assert.match(app,/\$\$\('\[data-i18n-title\]'\)\.forEach\(e => \{ e\.title = t\(e\.dataset\.i18nTitle\); \}\);/);
 assert.match(read('cloud.js'),/backup\.append\(cloud,syncLabel\); if \(collectionsBtn\) backup\.append\(collectionsBtn\);/);
 const c=css();assert.match(c,/#batchBar \.bar-actions\{margin-left:auto;justify-content:flex-end\}/);assert.match(c,/#projectBar #topExportBar\{order:5;display:flex/);
 assert.match(c,/@media\(max-width:640px\)\{[\s\S]*\.hub \.tools\{display:contents\}/,'compact phone header');
 assert.match(c,/\.hub \.account-actions\{display:contents\}/,'account chips share one row');
 assert.match(c,/#projectBar #topExportBar\{order:1;flex:none;flex-wrap:nowrap;margin:0 0 0 auto/,'export chips beside the name on phones');
 assert.match(c,/#projectBar\.project-bar::after\{content:"";order:2;flex:1 0 100%/,'pills on the second row');
});

test('三語 i18n、用字規範、零交叉圖示、零 innerHTML',()=>{
 const I=appI18n(),keys=['themeSoftui','themeSoftuiCaption','exportMdShort','exportGroup','batchSelectZone','batchActionZone','exportCsvShort'];
 for(const l of ['zh','zh-Hans','en'])for(const k of keys)assert.ok(I[l][k],l+'.'+k);
 assert.equal(I.zh.themeSoftui,'柔和立體 Soft UI');assert.equal(I['zh-Hans'].themeSoftui,'柔和立体 Soft UI');assert.equal(I.en.themeSoftui,'Soft UI Sculpted');
 assert.equal(I.zh.exportMdShort,'匯出 Markdown');assert.equal(I['zh-Hans'].exportMdShort,'导出 Markdown');
 for(const f of ['app.js','index.html','softui.css','cloud.js','CHANGELOG.md']){const s=read(f);assert.ok(!s.includes('借著'),f);assert.ok(!s.includes('什麼'),f);assert.doesNotMatch(s,/[✝✞✟]/,f);}
 const app=read('app.js'),block=app.slice(app.indexOf('const ALBUM_THEMES'),app.indexOf('Object.assign(I18N.zh,{themeSoftui'));assert.ok(block.length>500);assert.doesNotMatch(block,/innerHTML|insertAdjacentHTML|outerHTML|\beval\(/);
 assert.doesNotMatch(css(),/@import|url\(\s*["']?https?:/,'no external assets');
});

test('版本 3.5.0 一致，softui.css 進入離線快取',()=>{
 assert.match(read('app.js'),/const VERSION = '3\.5\.0';/);
 assert.match(read('sw.js'),/const CACHE = 'album-keeper-v3\.5\.0-softui';/);
 assert.match(read('sw.js'),/const SHELL = \[[^\]]*'softui\.css'/);
 assert.match(read('functions/api/health.ts'),/version: '3\.5\.0'/);
 assert.match(read('CHANGELOG.md'),/^# v3\.5\.0 — 2026-12-28/);
 const html=read('index.html');assert.ok(html.indexOf('<link rel="stylesheet" href="softui.css">')>html.indexOf('</style>'),'loaded after the inline styles');
});
