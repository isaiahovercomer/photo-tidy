const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
test('外部腳本保留順序並全部延後執行',()=>{
 const html=fs.readFileSync('index.html','utf8');
 const tags=[...html.matchAll(/<script\s+src="([^"]+)"([^>]*)><\/script>/g)];
 assert.deepEqual(tags.map(x=>x[1]),['insightface.js','smart-categories.js','lenso-search.js','cloud.js','photo-studio.js','timeline-views.js','platform-guides.js','scan-engine.js','curation-tools.js','local-ai-search.js','story-video.js','church-scenes.js','cache-resume.js','heic-meta.js','app.js']);
 for(const tag of tags) assert.match(tag[2],/\bdefer\b/);
});
test('首頁與 Service Worker 重新驗證，API 不快取',()=>{
 const headers=fs.readFileSync('_headers','utf8');
 for(const path of ['/','/index.html','/sw.js']) assert.ok(headers.includes(path+'\n  Cache-Control: no-cache, must-revalidate'));
 assert.ok(headers.includes('/api/*\n  Cache-Control: no-store'));
 assert.match(fs.readFileSync('sw.js','utf8'),/cache: 'reload'/);
});
