const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const C=require('../church-scenes.js'),V=require('../story-video.js'),P=require('../platform-guides.js');
const ROOT=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
function appI18n(){const src=read('app.js'),start=src.indexOf('const I18N = {'),end=src.indexOf('\n};\n',start)+4;const extra=src.split('\n').filter(l=>/^(Object\.assign\(I18N|for \(const \[lang, text\]|I18N\.en\.iosStepFiles)/.test(l)).join('\n');const ctx={};vm.runInNewContext(src.slice(start,end).replace('const I18N','var I18N')+'\n'+extra,ctx);return ctx.I18N;}
const at=(y,m,d,h=12,mi=0)=>new Date(y,m-1,d,h,mi).getTime();
const HIST={warm:[0,0,.05,.1,.15,.2,.25,.25, 0,.05,.15,.25,.25,.2,.1,0, .2,.3,.25,.15,.1,0,0,0],blue:[.2,.3,.25,.15,.1,0,0,0, 0,.1,.2,.3,.2,.1,.1,0, 0,0,.05,.1,.15,.2,.25,.25],green:[.2,.3,.2,.15,.1,.05,0,0, 0,0,.1,.2,.3,.2,.1,.1, .2,.3,.2,.15,.1,.05,0,0],grey:Array(24).fill(.125)};
const gradA=()=>Array.from({length:256},(_,i)=>(i%16)*12+Math.floor(i/16));            // left→right ramp
const gradB=()=>Array.from({length:256},(_,i)=>255-(i%16)*12-Math.floor(i/16));        // the opposite structure
let nid=0;const photo=(o={})=>Object.assign({id:++nid,name:'IMG_'+nid+'.jpg',path:'album/IMG_'+nid+'.jpg',kind:'photo',size:2e6,histogram:HIST.grey,gray:gradA()},o);
// a point about 100 m and about 300 m north of the hall
const HALL={lat:24.1477,lng:120.6736},NEAR={lat:24.1477+100/111320,lng:120.6736},FAR={lat:24.1477+300/111320,lng:120.6736};
const CROSS=/[✝✞✟✠✙✚✛✜†‡☦☨☩⛪✕✖✗✘×+]/u;

/* 0. rename */
test('全站更名：主恢復相簿收納師／主恢复相册收纳师／Lord\'s Recovery Album Keeper',()=>{
 const html=read('index.html');
 assert.match(html,/<title>主恢復相簿收納師<\/title>/);
 assert.match(html,/<meta name="claude:search" content="主恢復相簿收納師是/);assert.match(html,/Lord's Recovery Album Keeper, photo and video organizer/);
 assert.match(html,/<meta property="og:title" content="主恢復相簿收納師 Lord's Recovery Album Keeper">/);
 assert.match(html,/<h1 data-i18n="appName">主恢復相簿收納師<\/h1>/);
 const I=appI18n();assert.equal(I.zh.appName,'主恢復相簿收納師');assert.equal(I['zh-Hans'].appName,'主恢复相册收纳师');assert.equal(I.en.appName,"Lord's Recovery Album Keeper");
 assert.match(I.zh.mdTitle,/^主恢復相簿收納師/);assert.match(I['zh-Hans'].mdTitle,/^主恢复相册收纳师/);assert.match(I.en.mdTitle,/^Lord's Recovery Album Keeper/);
 const man=JSON.parse(read('manifest.webmanifest'));assert.equal(man.name,'主恢復相簿收納師');assert.equal(man.short_name,'主恢復相簿');
 assert.equal(V.BRAND,"Lord's Recovery Album Keeper");
 assert.equal(P.buildIosPlanJson({items:[],deleteIds:new Set(),events:[],people:[],categories:[],archivePlan:[]}).app,"Lord's Recovery Album Keeper",'exported plan header');
 assert.match(read('platform-guides.js'),/app:"Lord's Recovery Album Keeper"/);
 assert.match(read('sw.js'),/^\/\* 主恢復相簿收納師 Lord's Recovery Album Keeper/);
 assert.match(read('README.md'),/^# 主恢復相簿收納師 Lord's Recovery Album Keeper/);assert.match(read('DEPLOY-LOG.md'),/^# 主恢復相簿收納師 Lord's Recovery Album Keeper/);
 for(const f of ['index.html','app.js','manifest.webmanifest','story-video.js','platform-guides.js','sw.js','README.md','church-scenes.js']){
  const src=read(f);assert.doesNotMatch(src,/相簿收納大師|相册收纳大师|相簿收纳大师/,f);
  assert.doesNotMatch(src.replace(/Lord's Recovery Album Keeper/g,'').replace(/Album Keeper Backup/g,''),/Album Keeper(?![-_\w])/,f+' still shows the old English name');
 }
 assert.doesNotMatch(read('DEPLOY-LOG.md').split('\n')[0],/^# Album Keeper/);
 // existing Google Drive backups stay in the same folder; deployment identifiers are unchanged
 assert.match(read('cloud.js'),/folder\('Album Keeper Backup'\)/);assert.match(read('sw.js'),/k\.startsWith\('album-keeper-'\)/);assert.match(read('index.html'),/https:\/\/album-keeper\.pages\.dev\//);
});

/* 1. scenes */
test('12 類主恢復聚會行動：id 順序、三語標籤與說明、暖色色票與非十字圖示',()=>{
 assert.deepEqual(C.SCENE_IDS,['lords_day','prayer','home_group','conference','gospel','baptism','children','youth_college','blending','morning_revival','hymn_service','hall_life']);
 const want={lords_day:['主日聚會（擘餅／申言）','主日聚会（擘饼／申言）',"Lord's Day Meeting"],prayer:['禱告聚會','祷告聚会','Prayer Meeting'],home_group:['小排與家聚會（愛筵）','小排与家聚会（爱筵）','Home Group & Love Feast'],conference:['特會與訓練（含 FTTT／錄影訓練）','特会与训练（含 FTTT／录影训练）','Conference & Training'],gospel:['福音出訪與福音棚','福音出访与福音棚','Gospel Outreach'],baptism:['受浸喜樂','受浸喜乐','Baptism Joy'],children:['兒童排與親子相調','儿童排与亲子相调',"Children's Meeting & Family"],youth_college:['青少年與大專相調','青少年与大专相调','Youth & College Blending'],blending:['戶外相調與團體合照','户外相调与团体合照','Blending & Group Photo'],morning_revival:['晨興與讀經追求','晨兴与读经追求','Morning Revival & Bible Study'],hymn_service:['詩歌與服事排練','诗歌与服事排练','Hymns & Service Rehearsal'],hall_life:['會所與召會生活點滴','会所与召会生活点滴','Meeting Hall & Church Life']};
 for(const s of C.SCENES){
  assert.deepEqual([C.sceneLabel(s.id,'zh'),C.sceneLabel(s.id,'zh-Hans'),C.sceneLabel(s.id,'en')],want[s.id],s.id);
  for(const l of ['zh','zh-Hans','en'])assert.ok(C.sceneDesc(s.id,l).length>3,s.id+' desc '+l);
  assert.match(s.color,/^#[0-9a-f]{6}$/i);assert.ok(s.icon&&!CROSS.test(s.icon),s.id+' icon');
  assert.ok(Array.isArray(C.CHURCH_CLIP_PROMPTS[s.id])&&C.CHURCH_CLIP_PROMPTS[s.id].length>=2,s.id+' clip');
  for(const p of C.CHURCH_CLIP_PROMPTS[s.id])assert.match(p,/^a [\x20-\x7e]+$/,'English prompt '+p);
 }
 assert.equal(Object.keys(C.CHURCH_CLIP_PROMPTS).length,12);
 assert.equal(C.DB_NAME,'album-keeper-church');assert.equal(C.STORE,'exemplars');
 const I=appI18n(),keys=['churchNav','churchTabScenes','churchTabCompare','churchTabThenNow','churchAll','churchSetExemplar','churchManage','churchStoryScene','churchSelectAll','churchSelectFirst','churchGranYear','churchGranMonth','churchGranWeek','churchCompareStory','churchMinGap','gap7','gap30','gap180','tnTitle','tnSlider','tnStory','tnModeSlider','tnModeSide','tnBefore','tnAfter','tnRange','reasonPlace','reasonScene','reasonPeople','exTitle','exVenue','exVenuePh','exSave','exSaved','exManageTitle','exRemove','exClearAll','exClearConfirm','svThenNowWipe','svNostalgicTitle','svNostalgicPlain'];
 for(const l of ['zh','zh-Hans','en'])for(const k of keys)assert.ok(I[l][k],l+'.'+k);
 assert.equal(I.zh.churchNav,'聚會與時光');assert.equal(I.zh.churchTabScenes,'聚會行動分類');assert.equal(I.zh.churchTabCompare,'歷年同類對照');assert.equal(I.zh.churchTabThenNow,'滄海桑田・時光比對');
 assert.equal(I.zh.churchSetExemplar,'設為場景範例');assert.equal(I.zh.churchManage,'管理範例');assert.equal(I.zh.churchStoryScene,'生成本類故事短片');
 assert.deepEqual([I.zh.churchGranYear,I.zh.churchGranMonth,I.zh.churchGranWeek],['依年份・歷年對照','依月份・跨月對照','依週次・每週對照']);
 assert.deepEqual([I.zh.gap7,I.zh.gap30,I.zh.gap180],['≥ 7 天','≥ 30 天','跨年 ≥ 180 天']);
 assert.deepEqual([I.zh.reasonPlace,I.zh.reasonScene,I.zh.reasonPeople],['同地點','同場景','同批人物']);
 assert.equal(I.zh.svThenNowWipe,'時光推拉比對');assert.equal(I['zh-Hans'].svThenNowWipe,'时光推拉比对');assert.equal(I.en.svThenNowWipe,'Then & Now Wipe');
 assert.deepEqual([I.zh.tnSlider,I.zh.tnStory,I.zh.tnModeSlider,I.zh.tnModeSide],['互動滑桿比對','生成滄海桑田短片','互動滑桿對照','並排對照']);
 assert.equal(I.zh.churchCompareStory,'生成歷年回顧短片');
});

/* 2. tier 1 */
test('第一層：星期與時段',()=>{
 const sc=o=>C.classifyChurchScene(photo(o));
 assert.equal(sc({mtime:at(2026,12,20,10)}).sceneId,'lords_day','Sunday 10:00');
 assert.equal(sc({mtime:at(2026,12,20,8,30)}).sceneId,'lords_day','Sunday 08:30 edge');
 assert.equal(sc({mtime:at(2026,12,22,20)}).sceneId,'prayer','Tuesday 20:00');
 assert.equal(sc({mtime:at(2026,12,25,19)}).sceneId,'home_group','Friday 19:00');
 assert.equal(sc({mtime:at(2026,12,26,21,30)}).sceneId,'home_group','Saturday 21:30');
 assert.equal(sc({mtime:at(2026,12,23,6)}).sceneId,'morning_revival','Wednesday 06:00');
 assert.equal(sc({mtime:at(2026,12,26,15),categories:['landscape']}).sceneId,'blending','Saturday afternoon outdoors');
 assert.equal(sc({mtime:at(2026,12,26,15),histogram:HIST.green}).sceneId,'blending','green outdoor colour');
 assert.notEqual(sc({mtime:at(2026,12,26,15)}).sceneId,'blending','afternoon indoors is not blending');
 assert.equal(sc({exif:{dateTime:at(2026,12,20,10)},mtime:at(2026,12,22,20)}).sceneId,'lords_day','EXIF date wins over file time');
 assert.equal(sc({dateTime:'2026:12:22 20:15:00'}).sceneId,'prayer','EXIF string date');
 const none=sc({mtime:at(2026,12,23,15)});assert.equal(none.sceneId,'hall_life');assert.equal(none.tier,'fallback');
 assert.equal(sc({mtime:at(2026,12,20,10)}).tier,'heuristic');
});
test('第一層：資料夾與檔名關鍵字（繁簡英、不分大小寫）勝過時段',()=>{
 const sc=(p,o={})=>C.classifyChurchScene(photo(Object.assign({path:p,name:p.split('/').pop(),mtime:at(2026,12,20,10)},o))).sceneId;
 const cases={lords_day:['2024/主日擘餅/a.jpg','申言/x.jpg','Table Meeting/1.jpg',"Lord's Day/2.jpg",'lords day/3.jpg'],prayer:['週二禱告/a.jpg','祷告会/b.jpg','PRAYER/c.jpg'],home_group:['小排/a.jpg','愛筵/b.jpg','爱宴/c.jpg','Love Feast/d.jpg','home group/e.jpg'],conference:['冬季特會/a.jpg','FTTT/b.jpg','錄影訓練/c.jpg','Video Training/d.jpg','成全聚會/e.jpg'],gospel:['福音出訪/a.jpg','扣门/b.jpg','tract/c.jpg','Outreach/d.jpg'],baptism:['受浸/a.jpg','浸池/b.jpg','Baptism/c.jpg'],children:['兒童排/a.jpg','亲子/b.jpg','Kids/c.jpg','小羊/d.jpg'],youth_college:['大專/a.jpg','校园/b.jpg','Campus/c.jpg','特大/d.jpg'],blending:['郊遊/a.jpg','团体照/b.jpg','Retreat/c.jpg'],morning_revival:['晨興/a.jpg','生命读经/b.jpg','Bible/c.jpg'],hymn_service:['詩歌/a.jpg','练唱/b.jpg','Choir/c.jpg','Piano/d.jpg'],hall_life:['會所/a.jpg','召会/b.jpg','Meeting Hall/c.jpg','服事/d.jpg']};
 for(const [id,paths] of Object.entries(cases))for(const p of paths)assert.equal(id==='lords_day'?sc(p,{mtime:at(2026,12,22,20)}):sc(p),id,p);
 assert.ok(C.classifyChurchScene(photo({path:'福音/a.jpg'})).reasons.includes('keyword'));
 for(const id of C.SCENE_IDS)assert.ok(C.KEYWORDS[id] instanceof RegExp&&C.KEYWORDS[id].flags.includes('i'),id);
});
test('第一層：畫面與中繼資料線索',()=>{
 const sc=o=>C.classifyChurchScene(photo(o));
 const many=Array(8).fill({area:.02,score:.9});
 assert.ok(['blending','conference','lords_day'].includes(sc({faces:many}).sceneId),'many faces');
 assert.equal(sc({categories:['food']}).sceneId,'home_group','food');
 assert.equal(sc({smartCat:'food'}).sceneId,'home_group','smartCat alias');
 assert.equal(sc({histogram:HIST.warm,luminance:120}).sceneId,'home_group','warm indoor table colours');
 assert.ok(['blending','gospel'].includes(sc({categories:['landscape']}).sceneId),'outdoor');
 assert.ok(['conference','morning_revival'].includes(sc({categories:['screenshot']}).sceneId),'screen / slide');
 assert.ok(['conference','morning_revival'].includes(sc({category:'document'}).sceneId),'document category');
 const t1=C.tier1Scores(photo({faces:many}));assert.ok(t1.scores.blending>0&&t1.scores.conference>0&&t1.scores.lords_day>0);
 assert.equal(sc({hist:HIST.warm,luminance:120}).sceneId,'home_group','item.hist alias');
});

/* 3. tier 2 + 3 */
test('第二層：CLIP 原型只在提供向量時加強（不下載）',()=>{
 const protos=Object.fromEntries(C.SCENE_IDS.map((id,i)=>{const v=new Float32Array(12);v[i]=1;return[id,v];}));
 const vec=new Float32Array(12);vec[5]=1;   // baptism
 const r=C.classifyChurchScene(photo({}),{clipVec:vec,clipPrototypes:protos});assert.equal(r.sceneId,'baptism');assert.equal(r.tier,'clip');
 assert.equal(C.classifyChurchScene(photo({}),{clipPrototypes:protos}).sceneId,'hall_life','no vector, no change');
 const src=read('church-scenes.js');assert.doesNotMatch(src,/import\(|fetch\(|loadClip|<script/,'church-scenes never downloads CLIP');
});
test('第三層：3～5 張範例自學、場所標記、GPS 場所加分與 IndexedDB 儲存',async()=>{
 await C.clearExemplars();assert.deepEqual(await C.loadExemplars(),[]);
 const keyOf=it=>it.path;
 const ex1=photo({path:'x/pool1.jpg',histogram:HIST.blue,gray:gradB(),gps:HALL,mtime:at(2025,5,3,15)});
 const target=photo({path:'y/IMG_9.jpg',histogram:HIST.blue,gray:gradB(),mtime:at(2026,12,20,10)});   // Sunday morning: tier 1 says lords_day
 assert.equal(C.classifyChurchScene(target).sceneId,'lords_day');
 const rec=C.createExemplar(ex1,'baptism',{venueLabel:' 一會所 ',keyOf});
 for(const k of ['id','sceneId','venueLabel','itemKey','name','hist','dhash','clipVec','gps','addedAt'])assert.ok(k in rec,k);
 assert.equal(rec.venueLabel,'一會所');assert.equal(rec.itemKey,'x/pool1.jpg');assert.match(rec.dhash,/^[0-9a-f]{16}$/);assert.equal(rec.hist.length,24);assert.deepEqual(rec.gps,HALL);
 assert.throws(()=>C.createExemplar(ex1,'nope'));
 await C.saveExemplar(rec);await C.saveExemplar(C.createExemplar(photo({path:'z/x.jpg',histogram:HIST.warm,gray:gradA()}),'home_group',{keyOf}));
 const list=await C.loadExemplars();assert.equal(list.length,2);assert.deepEqual(C.exemplarCounts(list).baptism,1);assert.deepEqual(C.exemplarCounts(list).home_group,1);
 const r=C.classifyChurchScene(target,{exemplars:list,keyOf});assert.equal(r.sceneId,'baptism','learned exemplar beats the Sunday-morning guess');assert.equal(r.tier,'exemplar');assert.equal(r.matchedVenue,'一會所');
 assert.ok(r.reasons.includes('exemplar'));
 // the exemplar photo itself
 assert.equal(C.classifyChurchScene(ex1,{exemplars:list,keyOf}).sceneId,'baptism');
 // a different-looking photo at the same venue (≤150 m) gets the GPS venue bonus; 300 m away does not
 const noise=()=>Array(256).fill(0).map((_,i)=>(i*37)%255),near=photo({histogram:HIST.green,gray:noise(),gps:NEAR}),far=photo({histogram:HIST.green,gray:noise(),gps:FAR});
 const rn=C.classifyChurchScene(near,{exemplars:list,keyOf});assert.equal(rn.sceneId,'baptism');assert.equal(rn.matchedVenue,'一會所');
 assert.notEqual(C.classifyChurchScene(far,{exemplars:list,keyOf}).sceneId,'baptism');
 // unrelated photo keeps its own scene
 assert.equal(C.classifyChurchScene(photo({path:'禱告/a.jpg',histogram:HIST.grey,gray:Array(256).fill(90)}),{exemplars:list,keyOf}).sceneId,'prayer');
 // same colours but a different structure is not a match (histograms of unrelated photos are often alike)
 const tex=k=>Array.from({length:256},(_,i)=>((i*37+k*(i%16))%255)),exT=C.createExemplar(photo({histogram:HIST.warm,gray:tex(0)}),'hymn_service',{keyOf});
 assert.equal(C.classifyChurchScene(photo({path:'禱告/q.jpg',histogram:HIST.warm,gray:tex(0).map(v=>255-v)}),{exemplars:[exT],keyOf}).sceneId,'prayer');
 assert.equal(C.classifyChurchScene(photo({histogram:HIST.warm,gray:tex(0)}),{exemplars:[exT],keyOf}).sceneId,'hymn_service','same structure and colours');
 await C.removeExemplar(rec.id);assert.equal((await C.loadExemplars()).length,1);await C.clearExemplars();assert.equal((await C.loadExemplars()).length,0);
 const album=C.classifyAlbumChurchScenes([target,ex1,photo({gone:true}),photo({err:true})],{exemplars:[rec],keyOf});
 assert.equal(album.total,2);assert.equal(album.counts.baptism,2);assert.equal(album.sceneOf(target),'baptism');assert.equal(C.SCENE_IDS.reduce((a,id)=>a+album.counts[id],0),2);
});
test('相似度工具：dHash、直方圖餘弦、Haversine',()=>{
 const tex=k=>Array.from({length:256},(_,i)=>((i*37+k*(i%16))%255)),a=C.dhashFromGray(tex(0)),b=C.dhashFromGray(tex(0).map(v=>255-v));assert.match(a,/^[0-9a-f]{16}$/);assert.equal(C.dhashSimilarity(a,a),1);assert.ok(C.dhashSimilarity(a,b)<.3,'inverted texture');
 assert.equal(C.dhashFromGray(gradA()),'0000000000000000');assert.equal(C.dhashSimilarity(C.dhashFromGray(gradA()),C.dhashFromGray(Array(256).fill(90))),null,'flat or smooth frames are not evidence of the same scene');
 assert.equal(C.dhashFromGray([1,2,3]),null);assert.equal(C.hamming('0f','f0'),8);
 assert.ok(Math.abs(C.cosine([1,0],[1,0])-1)<1e-9);assert.equal(C.cosine(null,[1]),null);
 const d=C.haversine(HALL,NEAR);assert.ok(d>95&&d<105,'≈100 m: '+d);assert.ok(C.haversine(HALL,FAR)>290);assert.equal(C.haversine(null,HALL),Infinity);
 assert.deepEqual(C.gpsOf({exif:{gps:HALL}}),HALL);assert.equal(C.gpsOf({}),null);
});

/* 4. periods */
test('歷年／月份／週次同類對照：groupSceneByPeriod',()=>{
 const items=[photo({path:'主日/a.jpg',mtime:at(2022,3,6,10)}),photo({path:'主日/b.jpg',mtime:at(2024,3,3,10)}),photo({path:'主日/c.jpg',mtime:at(2024,3,10,10)}),photo({path:'主日/d.jpg',mtime:at(2026,1,4,10)}),photo({path:'禱告/e.jpg',mtime:at(2024,3,5,20)}),photo({path:'主日/f.jpg',mtime:0}),photo({path:'主日/g.jpg',mtime:at(2024,1,1),gone:true})];
 const years=C.groupSceneByPeriod(items,'lords_day','year');assert.deepEqual(years.map(p=>p.label),['2022','2024','2026']);assert.deepEqual(years.map(p=>p.count),[1,2,1]);
 assert.ok(years[1].items[0].mtime<years[1].items[1].mtime,'chronological inside a period');
 assert.deepEqual(C.groupSceneByPeriod(items,'lords_day','month').map(p=>p.key),['2022-03','2024-03','2026-01']);
 assert.deepEqual(C.groupSceneByPeriod(items,'lords_day','week').map(p=>p.key),['2022-W09','2024-W09','2024-W10','2026-W01']);
 assert.deepEqual(C.groupSceneByPeriod(items,'all','year').map(p=>[p.key,p.count]),[['2022',1],['2024',3],['2026',1]]);
 assert.deepEqual(C.groupSceneByPeriod(items,'prayer','year').map(p=>p.key),['2024']);
 assert.deepEqual(C.groupSceneByPeriod(items,'lords_day','bogus').map(p=>p.key),['2022','2024','2026'],'unknown granularity falls back to year');
 assert.deepEqual(C.groupSceneByPeriod(items,'prayer','year',{sceneOf:()=>'prayer'}).map(p=>p.count),[1,3,1],'sceneOf override');
 for(const [ts,w] of [[at(2026,1,1),'2026-W01'],[at(2024,12,30),'2025-W01'],[at(2021,1,3),'2020-W53'],[at(2020,12,31),'2020-W53'],[at(2026,12,25),'2026-W52']])assert.equal(C.isoWeek(ts),w);
});

/* 5. then & now */
test('滄海桑田：同地點（≤150 m）、最少相隔天數與時間排序',()=>{
 const flat=Array(256).fill(0).map((_,i)=>(i*37)%255);
 const a=photo({gps:HALL,mtime:at(2022,6,12),histogram:HIST.warm,gray:gradA()}),b=photo({gps:NEAR,mtime:at(2026,8,20),histogram:HIST.blue,gray:flat}),c=photo({gps:FAR,mtime:at(2024,1,1),histogram:HIST.green,gray:gradB()});
 const s=C.findTimeLapseMatches([b,c,a],{minGapDays:30});assert.equal(s.length,1);assert.deepEqual(s[0].items.map(x=>x.id),[a.id,b.id],'oldest → newest, 300 m away excluded');
 assert.deepEqual(s[0].reasons,['same_place']);assert.deepEqual(s[0].dates,['2022.06','2026.08']);assert.ok(s[0].confidence>.7&&s[0].confidence<=1);
 assert.equal(s[0].spanDays,Math.round((at(2026,8,20)-at(2022,6,12))/864e5));
 // gap filter
 const x=photo({gps:HALL,mtime:at(2026,3,1),gray:gradA()}),y=photo({gps:HALL,mtime:at(2026,3,11),gray:gradB(),histogram:HIST.blue});
 assert.equal(C.findTimeLapseMatches([x,y],{minGapDays:7}).length,1,'10 days ≥ 7');assert.equal(C.findTimeLapseMatches([x,y],{minGapDays:30}).length,0,'10 days < 30');assert.equal(C.findTimeLapseMatches([x,y]).length,0,'default 30');
 const z=photo({gps:HALL,mtime:at(2026,6,1),gray:gradB(),histogram:HIST.green});assert.equal(C.findTimeLapseMatches([x,z],{minGapDays:180}).length,0,'92 days < 180');assert.equal(C.findTimeLapseMatches([x,z],{minGapDays:30}).length,1);
});
test('滄海桑田：同場景（dHash＋直方圖，或 CLIP ≥ 0.78）',()=>{
 const a=photo({mtime:at(2023,5,1),histogram:HIST.warm,gray:gradA()}),b=photo({mtime:at(2025,5,1),histogram:HIST.warm,gray:gradA().map(v=>v+3)}),c=photo({mtime:at(2024,5,1),histogram:HIST.blue,gray:gradB()});
 const s=C.findTimeLapseMatches([a,b,c]);assert.equal(s.length,1);assert.deepEqual(s[0].items.map(x=>x.id),[a.id,b.id]);assert.deepEqual(s[0].reasons,['same_scene']);
 assert.ok(C.visualSimilarity({hist:HIST.warm,dhash:C.dhashFromGray(gradA())},{hist:HIST.warm,dhash:C.dhashFromGray(gradA())})>.99);
 const p=photo({mtime:at(2023,1,1),histogram:HIST.warm,gray:gradA()}),q=photo({mtime:at(2024,1,1),histogram:HIST.blue,gray:gradB()});
 const clip=new Map([[p,[1,0,0]],[q,[.9,.3,0]]]);
 assert.equal(C.findTimeLapseMatches([p,q]).length,0);assert.deepEqual(C.findTimeLapseMatches([p,q],{clipOf:it=>clip.get(it)})[0].reasons,['same_scene'],'CLIP ≥ 0.78');
});
test('滄海桑田：同批人物（共同 ≥ 2 人，或 1 人＋同類聚會＋相似 ≥ 0.62）',()=>{
 const flat=Array(256).fill(0).map((_,i)=>(i*37)%255);
 const a=photo({mtime:at(2021,7,1),histogram:HIST.warm,gray:flat}),b=photo({mtime:at(2025,9,1),histogram:HIST.blue,gray:flat}),c=photo({mtime:at(2023,1,1),histogram:HIST.green,gray:gradB()});
 const people=new Map([[a,['p1','p2','p3']],[b,['p2','p3']],[c,['p9']]]);
 const s=C.findTimeLapseMatches([a,b,c],{peopleOf:it=>people.get(it)});assert.equal(s.length,1);assert.deepEqual(s[0].reasons,['same_people']);assert.deepEqual(s[0].items.map(x=>x.id),[a.id,b.id]);
 const one=new Map([[a,['p1']],[b,['p1']]]);
 assert.equal(C.findTimeLapseMatches([a,b],{peopleOf:it=>one.get(it)}).length,0,'one shared person alone is not enough');
 const d=photo({mtime:at(2025,9,1),histogram:HIST.blue,gray:flat});one.set(d,['p1']);
 const vis=C.visualSimilarity({hist:a.histogram,dhash:C.dhashFromGray(a.gray)},{hist:d.histogram,dhash:C.dhashFromGray(d.gray)});assert.ok(vis>=.62&&vis<.85,'between thresholds: '+vis);
 assert.deepEqual(C.findTimeLapseMatches([a,d],{peopleOf:it=>one.get(it),sceneOf:()=>'lords_day'})[0].reasons,['same_people'],'one shared person + same scene + look-alike');
 assert.equal(C.findTimeLapseMatches([a,d],{peopleOf:it=>one.get(it),sceneOf:it=>it===a?'lords_day':'prayer'}).length,0);
});
test('滄海桑田：多年系列 2～8 張、不同日期、依跨度與信心排序',()=>{
 const items=[];for(let y=2015;y<=2026;y++){items.push(photo({gps:HALL,mtime:at(y,4,5,10)}));items.push(photo({gps:HALL,mtime:at(y,4,5,11)}));}
 const two=[photo({gps:FAR,mtime:at(2025,1,1),histogram:HIST.blue,gray:gradB()}),photo({gps:FAR,mtime:at(2025,6,1),histogram:HIST.warm,gray:Array(256).fill(0).map((_,i)=>(i*37)%255)})];
 const s=C.findTimeLapseMatches([...two,...items]);assert.equal(s.length,2);
 assert.equal(s[0].items.length,8,'at most 8');assert.equal(new Set(s[0].dates.map(String)).size,8,'distinct dates');assert.equal(s[0].dates[0],'2015.04');assert.equal(s[0].dates[7],'2026.04');
 for(let i=1;i<s[0].items.length;i++)assert.ok(C.timeOf(s[0].items[i-1])<C.timeOf(s[0].items[i]));
 assert.ok(s[0].spanDays>s[1].spanDays,'longest span first');assert.equal(s[1].items.length,2);
 assert.deepEqual(s.map(x=>x.id),['tl-0','tl-1']);
 assert.deepEqual(C.findTimeLapseMatches([]),[]);assert.deepEqual(C.findTimeLapseMatches([photo({gps:HALL,mtime:0}),photo({gps:HALL,mtime:at(2020,1,1)})]),[],'undated skipped');
 assert.deepEqual(C.findTimeLapseMatches([photo({gps:HALL,mtime:at(2020,1,1),gone:true}),photo({gps:HALL,mtime:at(2024,1,1)})]),[],'removed skipped');
});
test('時間跨度格式與復古日期戳記',()=>{
 assert.equal(C.formatTimeSpan(at(2022,6,10),at(2026,8,20),'zh'),'相隔 4 年 2 個月 · 2022/06 → 2026/08');
 assert.equal(C.formatTimeSpan(at(2026,8,20),at(2022,6,10),'zh'),'相隔 4 年 2 個月 · 2022/06 → 2026/08','order-independent');
 assert.equal(C.formatTimeSpan(at(2022,6,10),at(2026,8,20),'zh-Hans'),'相隔 4 年 2 个月 · 2022/06 → 2026/08');
 assert.equal(C.formatTimeSpan(at(2022,6,10),at(2026,8,20),'en'),'4 yrs 2 mos apart · 2022/06 → 2026/08');
 assert.equal(C.formatTimeSpan(at(2024,3,1),at(2026,3,1),'zh'),'相隔 2 年 · 2024/03 → 2026/03');
 assert.equal(C.formatTimeSpan(at(2026,1,1),at(2026,4,2),'zh'),'相隔 3 個月 · 2026/01 → 2026/04');
 assert.equal(C.formatTimeSpan(at(2026,1,1),at(2026,1,13),'zh'),'相隔 12 天 · 2026/01 → 2026/01');
 assert.equal(C.formatTimeSpan(at(2025,1,1),at(2026,2,1),'en'),'1 yr 1 mo apart · 2025/01 → 2026/02');
 assert.equal(C.formatTimeSpan(at(2026,1,1),at(2026,1,2),'en'),'1 day apart · 2026/01 → 2026/01');
 assert.deepEqual(C.spanParts(at(2022,6,20),at(2026,8,10)),{years:4,months:1,days:Math.round((at(2026,8,10)-at(2022,6,20))/864e5)},'day of month not reached yet');
 assert.equal(C.dateStamp(at(2022,6,3)),'2022.06');assert.equal(C.dateStamp(at(2022,6,3),'day'),'2022.06.03');assert.equal(C.dateStamp(0),'');
});

/* 6. story video */
function fakeCtx(){
 const calls=[];const grad={addColorStop(){}};
 const g=new Proxy({},{get(target,k){if(k in target)return target[k];if(k==='measureText')return s=>({width:String(s).length*10});if(k==='createLinearGradient'||k==='createRadialGradient')return()=>grad;return(...a)=>{calls.push([k,...a]);};},set(target,k,v){target[k]=v;return true;}});
 return{g,calls};
}
test('故事短片：第四種轉場 thenNowWipe（時光推拉比對）與懷舊暈影、年份戳記',()=>{
 assert.deepEqual(Object.keys(V.TRANSITIONS),['crossfade','polaroid','kenburns','thenNowWipe']);assert.equal(V.TRANSITIONS.thenNowWipe,'svThenNowWipe');
 const img={width:400,height:300},slides=[{img},{img},{img}],plan=V.planTimeline(3,{slide:3.5});
 const mid=plan.intro+plan.slide-.3,{g,calls}=fakeCtx();
 const f=V.renderFrame(g,1280,720,plan,mid,slides,{transition:'thenNowWipe',stamps:['2022.06','2024.03','2026.08'],nostalgic:true});
 assert.equal(f.phase,'slide');assert.ok(f.mix>0);
 assert.ok(calls.some(c=>c[0]==='clip'),'curtain clip');assert.ok(calls.some(c=>c[0]==='rect'&&c[4]===720&&c[3]>0&&c[3]<1280),'partial-width reveal');
 const texts=calls.filter(c=>c[0]==='fillText').map(c=>c[1]);assert.ok(texts.includes('2022')&&texts.includes('2024')&&texts.includes('2026'),'year progression '+texts);assert.ok(texts.some(s=>/^\d{4}\.\d\d$/.test(s)),'film date stamp');
 assert.deepEqual(V.stampTimeline(['2022.06','2024.03','2026.08'],1),{labels:['2022','2024','2026'],current:1});
 assert.deepEqual(V.stampTimeline(['2026.01','2026.05'],1),{labels:['2026.01','2026.05'],current:1},'one year → months');
 const o=fakeCtx();V.renderFrame(o.g,1280,720,plan,plan.outroStart+1,slides,{transition:'crossfade',outro:'謝謝觀看'});assert.ok(o.calls.some(c=>c[0]==='fillText'&&c[1]==="Lord's Recovery Album Keeper"),'outro brand default');
 const z=fakeCtx();V.drawFrame(z.g,1280,720,plan,plan.outroStart+1,slides,{transition:'crossfade',outro:'x',brand:'主恢復相簿收納師'});assert.ok(z.calls.some(c=>c[0]==='fillText'&&c[1]==='主恢復相簿收納師'),'localized brand');
 const plain=fakeCtx();V.drawFrame(plain.g,1280,720,plan,mid,slides,{transition:'crossfade'});assert.ok(!plain.calls.some(c=>c[0]==='clip'),'old transitions unchanged');
 assert.match(read('story-video.js'),/card\(g,W,H,opts\.outro,opts\.brand\|\|BRAND,a,last\)/);
 assert.match(read('story-video.js'),/const brandText=t\('appName'\)/,'studio passes the localized app name');
});
test('故事短片：nostalgicCompare 依時間由舊到新、預設時光推拉與鋼琴、懷舊標題',()=>{
 const scoreOf=it=>({total:it.q});
 const items=[photo({q:10,mtime:at(2026,8,1)}),photo({q:99,mtime:at(2024,3,1)}),photo({q:50,mtime:at(2022,6,1)}),photo({q:70,mtime:at(2025,1,1)})];
 const p=V.planStoryVideo(items,{scoreOf,nostalgicCompare:true});
 assert.equal(p.nostalgic,true);assert.equal(p.transition,'thenNowWipe');assert.equal(p.music,'piano');
 assert.deepEqual(p.candidates.filter(r=>r.include).map(r=>r.item.mtime),[at(2022,6,1),at(2024,3,1),at(2025,1,1),at(2026,8,1)],'chronological, not by score');
 assert.equal(p.title,'滄海桑田・2022 → 2026 時光比對');assert.deepEqual(p.stamps,['2022.06','2024.03','2025.01','2026.08']);
 const tr=(k,v)=>({svNostalgicTitle:'Then & Now · {a} → {b}'}[k]||k).replace('{a}',v&&v.a).replace('{b}',v&&v.b);
 assert.equal(V.planStoryVideo(items,{scoreOf,nostalgicCompare:true,t:tr}).title,'Then & Now · 2022 → 2026');
 assert.equal(V.planStoryVideo(items,{scoreOf,nostalgicCompare:true,title:'自訂'}).title,'自訂');
 const many=Array.from({length:20},(_,i)=>photo({q:i,mtime:at(2006+i,1,1)}));const pm=V.planStoryVideo(many,{scoreOf,nostalgicCompare:true}).candidates.filter(r=>r.include);
 assert.equal(pm.length,12);assert.equal(pm[0].item.mtime,at(2006,1,1),'keeps the oldest');assert.equal(pm[11].item.mtime,at(2025,1,1),'keeps the newest');
 const normal=V.planStoryVideo(items,{scoreOf});assert.equal(normal.nostalgic,false);assert.equal(normal.transition,'crossfade');assert.equal(normal.music,'guitar');
 assert.deepEqual(V.curateStory(items,{scoreOf}).ids,normal.ids,'regular studio unchanged');
 assert.equal(V.nostalgicTitle([photo({mtime:at(2026,1,1)}),photo({mtime:at(2026,8,1)})]),'滄海桑田・2026.01 → 2026.08 時光比對');
 assert.equal(V.openStoryVideoDialog,V.openStudio);assert.equal(V.renderFrame,V.drawFrame);
 const src=read('story-video.js');assert.match(src,/nostalgicCompare/);assert.match(src,/sv-nostalgic/);
});

/* 7. integration */
test('整合：index.html、app.js、sw.js 與 health.ts v3.4.x 以後',()=>{
 const html=read('index.html');
 const nav=html.slice(html.indexOf('<nav class="wrap steps"'),html.indexOf('</nav>',html.indexOf('<nav class="wrap steps"')));
 assert.match(nav,/data-step="timeline"[^>]*>時間軸<\/button><button[^>]*data-step="picks"[^>]*>精選佳作<\/button><button[^>]*data-step="places"[^>]*>地點與活動<\/button><button[^>]*data-step="church" disabled data-i18n="churchNav">聚會與時光<\/button>/);
 assert.match(html,/<section id="s-church" class="panel" hidden>/);assert.match(html,/id="churchPanel"/);
 assert.match(html,/<dialog id="thenNowDlg" class="fs-dlg tn-dlg"/);assert.match(html,/<dialog id="churchExemplarDlg"/);assert.match(html,/<dialog id="churchManageDlg"/);
 const lb=html.slice(html.indexOf('<div id="lightbox"'),html.indexOf('<nav id="mobileQuickBar"'));assert.match(lb,/id="lbExemplar"[^>]*data-i18n="churchSetExemplar">設為場景範例</);
 const app=html.indexOf('<script src="app.js" defer>'),cs=html.indexOf('<script src="church-scenes.js" defer>');assert.ok(cs>0&&cs<app,'church-scenes.js loads before app.js');
 for(const sel of ['.church-grid','.cmp-wall','.tn-stage','.tn-divider','.tn-range','.ex-grid','[data-album-theme="walnut"] .cmp-col','[data-album-theme="linen"] .cmp-col','[data-album-theme="darkroom"] .cmp-col','[data-album-theme="polaroid"] .cmp-col',':root[data-theme="dark"] .tn-pol'])assert.ok(html.includes(sel),sel);
 const src=read('app.js');assert.match(src,/const ORDER = \[[^\]]*'places', 'church'/);assert.match(src,/batchViews = new Set\(\[[^\]]*'church'/);assert.match(src,/else if \(S\.step === 'church'\) renderChurch\(\);/);
 assert.match(src,/\$\('#lbExemplar'\)\.onclick/);assert.match(src,/AlbumChurchScenes\.mountChurchPanel/);assert.match(src,/AlbumChurchScenes\.openThenNowDialog/);assert.match(src,/nostalgicCompare: !!opts\.nostalgicCompare/);
 // v3.4.1+ bumps the version; this test now checks that the v3.4.0 files stay cached and every version agrees
 const v=src.match(/const VERSION = '(3\.\d+\.\d+)';/)[1],ve=v.replace(/\./g,'\\.');
 const sw=read('sw.js');assert.match(sw,new RegExp("const CACHE = 'album-keeper-v"+ve+"-"));assert.match(sw,/'church-scenes\.js'/);
 assert.match(read('functions/api/health.ts'),new RegExp("version: '"+ve+"'"));assert.match(read('CHANGELOG.md'),/^# v3\.4\.0/m);
 const cjs=read('church-scenes.js');assert.match(cjs,/root\.AlbumChurchScenes=factory\(\)/);assert.match(cjs,/module\.exports=factory\(\)/);
 for(const id of ['thenNowPanel'])assert.ok(cjs.includes("'"+id+"'"),id);
 assert.match(cjs,/type='range';range\.min='0';range\.max='100';range\.value='50'/);assert.match(cjs,/pointerdown/);assert.match(cjs,/clipPath='inset\(0 0 0 '\+pos\+'%\)'/);
 for(const f of ['openExemplarPicker','openExemplarManager','openThenNowDialog','mountChurchPanel','loadExemplars','saveExemplar','removeExemplar','clearExemplars','extractExemplarSignature','classifyChurchScene','classifyAlbumChurchScenes','groupSceneByPeriod','findTimeLapseMatches'])assert.equal(typeof C[f],'function',f);
});
test('安全：新程式只用 createElement／textContent，沒有 innerHTML、eval 或 HTML 字串',()=>{
 for(const f of ['church-scenes.js','story-video.js']){const src=read(f);assert.doesNotMatch(src,/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function\(/,f);}
 const app=read('app.js'),block=app.slice(app.indexOf('/* ---------- v3.4.0'),app.indexOf('/* ---------- start ---------- */'));assert.ok(block.length>1500);assert.doesNotMatch(block,/innerHTML|insertAdjacentHTML|\beval\(/);
 assert.doesNotMatch(read('church-scenes.js'),/['"]<[a-z]/i,'no HTML strings');
});
test('文字規範：全站沒有「借著」「什麼」，新文案沒有十字圖示',()=>{
 const files=[];const walk=d=>{for(const e of fs.readdirSync(path.join(ROOT,d),{withFileTypes:true})){if(['.git','vendor','models','.wrangler','node_modules','icons'].includes(e.name))continue;const p=path.join(d,e.name);if(e.isDirectory())walk(p);else if(/\.(js|cjs|html|md|ts|json|webmanifest|sql|toml)$/.test(e.name))files.push(p);}};walk('.');
 assert.ok(files.length>20);
 for(const f of files){if(f.startsWith('tests')||f==='.pr-quality-gate.json'||f.startsWith(path.join('tools','pr-quality-gate')))continue;   // tests and the PR quality gate name the typos they guard against
 const s=read(f);assert.ok(!s.includes('借著'),f+' 借著');assert.ok(!s.includes('什麼'),f+' 什麼');}
 const I=appI18n();
 for(const l of ['zh','zh-Hans','en'])for(const [k,v] of Object.entries(I[l]))if(/^(church|tn|ex|reason|gap|tier|venue|svThenNow|svNostalgic)/.test(k))assert.ok(!CROSS.test(v.replace(/\+/g,'')),l+'.'+k+' '+v);
 assert.ok(I.zh.churchEmpty.includes('藉著'),'uses 藉著');assert.ok(I.zh.churchCompareLead.includes('甚麼'),'uses 甚麼');
 for(const s of C.SCENES)assert.ok(!CROSS.test(s.icon));
});
