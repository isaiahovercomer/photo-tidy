const {test}=require('node:test'); const assert=require('node:assert/strict'); const fs=require('node:fs'); const path=require('node:path');
const g=require('../platform-guides.js');
test('沒有手動偏好時依系統首選語言：zh 開頭顯示繁中，其他顯示英文',()=>{
  for (const [langs,lang,want] of [[['zh-TW','en'],'zh-TW','zh'],[['zh-HK'],'','zh'],[['zh-CN','en-US'],'zh-CN','zh'],[['zh'],'','zh'],[['zh-Hans-CN'],'','zh'],[['en-US','zh-TW'],'en-US','en'],[['ja-JP'],'ja','en'],[['fr'],'fr','en'],[[],'zh-TW','zh'],[undefined,'en-GB','en'],[[],'','en'],[['zu'],'','en']])
    assert.equal(g.detectUiLang(langs,lang),want,JSON.stringify(langs)+' '+lang);
});
test('手動選擇優先於系統語言',()=>{
  assert.equal(g.resolveUiLang('zh-Hans',['en-US'],'en-US'),'zh-Hans');
  assert.equal(g.resolveUiLang('zh',['en-US'],'en-US'),'zh');
  assert.equal(g.resolveUiLang('en',['zh-TW'],'zh-TW'),'en');
  assert.equal(g.resolveUiLang(null,['en-US'],'en-US'),'en');
  assert.equal(g.resolveUiLang('xx',['zh-CN'],'zh-CN'),'zh');
});

/* Browser check with a real system locale. Set PLAYWRIGHT_PATH to a playwright package (and CHROME_PATH if needed) to run it. */
let pw=null; try { pw=require(process.env.PLAYWRIGHT_PATH||'playwright'); } catch (e) { /* optional */ }
test('瀏覽器依系統語言切換並記住手動選擇',{skip:!pw&&'playwright not available (set PLAYWRIGHT_PATH)'},async()=>{
  const root=path.join(__dirname,'..'), types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
  const browser=await pw.chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{});
  try {
    const open=async (locale,width=390)=>{
      const ctx=await browser.newContext({locale,viewport:{width,height:844}});
      await ctx.route('**/*',r=>{const u=new URL(r.request().url()); if(u.host!=='album.test')return r.abort(); if(u.pathname.startsWith('/api/'))return r.fulfill({status:401,contentType:'application/json',body:'{}'}); const f=path.join(root,u.pathname==='/'?'index.html':u.pathname); if(!f.startsWith(root)||!fs.existsSync(f))return r.fulfill({status:404,body:''}); r.fulfill({status:200,contentType:types[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)});});
      const page=await ctx.newPage(); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
      await page.goto('http://album.test/'); await page.waitForFunction(()=>document.title&&document.querySelector('#langSeg [aria-pressed="true"]'));
      return {ctx,page,errors};
    };
    const state=page=>page.evaluate(()=>({lang:document.documentElement.lang,pressed:document.querySelector('#langSeg [aria-pressed="true"]').dataset.lang,title:document.title,pick:document.querySelector('[data-i18n="pickDir"]').textContent,scroll:document.documentElement.scrollWidth}));
    for (const [locale,html,pressed,pick] of [['en-US','en','en','Choose a folder'],['fr-FR','en','en','Choose a folder'],['zh-TW','zh-Hant','zh','選擇資料夾'],['zh-CN','zh-Hant','zh','選擇資料夾']]) {
      const {ctx,page,errors}=await open(locale); const s=await state(page);
      assert.equal(s.lang,html,locale); assert.equal(s.pressed,pressed,locale); assert.equal(s.pick,pick,locale); assert.ok(s.scroll<=390,locale+' no horizontal scroll'); assert.deepEqual(errors,[]);
      await ctx.close();
    }
    /* en-US system, person picks 繁中: remembered after reload; the English UI has no leftover Chinese except language names and the terms text */
    const {ctx,page}=await open('en-US');
    const leftovers=await page.evaluate(()=>{const cjk=/[㐀-鿿]/,out=[];for(const e of document.querySelectorAll('body *')){if(e.closest('script,style,#langSeg,#termsDialog ol,.ios-tools,#iosDialog'))continue;if(e.getClientRects().length===0)continue;/* 隱藏區塊要打開才會重新翻譯，只檢查看得到的文字 */for(const a of ['aria-label','title','placeholder','alt'])if(cjk.test(e.getAttribute(a)||''))out.push(a+': '+e.getAttribute(a));for(const n of e.childNodes)if(n.nodeType===3&&cjk.test(n.textContent))out.push(n.textContent.trim());}return out;});
    assert.deepEqual(leftovers,[]);
    await page.click('#langSeg [data-lang="zh"]'); assert.equal((await state(page)).pick,'選擇資料夾');
    await page.reload(); await page.waitForFunction(()=>document.querySelector('#langSeg [aria-pressed="true"]'));
    assert.equal((await state(page)).pressed,'zh');
    await page.click('#langSeg [data-lang="en"]'); await page.reload(); await page.waitForFunction(()=>document.querySelector('#langSeg [aria-pressed="true"]'));
    assert.equal((await state(page)).pressed,'en');
    await ctx.close();
  } finally { await browser.close(); }
});
