/* Local image classification. No image leaves the browser. */
(function () {
  'use strict';
  // Only categories that classify() can actually produce are listed.
  const labels = {
    'zh-Hant': { group_photo:'合照', gathering:'聚會', selfie:'自拍', portrait:'人像獨照', landscape:'風景', food:'美食', plant:'植物', animal:'動物', transport:'交通', qrcode:'QR 碼／條碼', screenshot:'截圖', night_lowlight:'夜景／低光', long_poster:'長圖／海報', blurry_accidental:'模糊／誤拍', gps_travel:'含 GPS 旅遊照', video_size:'大體積影片／短影音' },
    'zh-Hans': { group_photo:'合照', gathering:'聚会', selfie:'自拍', portrait:'人像独照', landscape:'风景', food:'美食', plant:'植物', animal:'动物', transport:'交通', qrcode:'二维码／条码', screenshot:'截图', night_lowlight:'夜景／低光', long_poster:'长图／海报', blurry_accidental:'模糊／误拍', gps_travel:'含 GPS 旅行照', video_size:'大体积视频／短视频' },
    en: { group_photo:'Group photos', gathering:'Gatherings', selfie:'Selfies', portrait:'Portraits', landscape:'Landscapes', food:'Food', plant:'Plants', animal:'Animals', transport:'Transport', qrcode:'QR codes / barcodes', screenshot:'Screenshots', night_lowlight:'Night / low light', long_poster:'Long images / posters', blurry_accidental:'Blurry / accidental', gps_travel:'Travel (with GPS)', video_size:'Large videos / clips' }
  };
  const keys = Object.keys(labels['zh-Hant']);
  const langKey = lang => lang === 'en' ? 'en' : lang === 'zh-Hans' || lang === 'zh-CN' ? 'zh-Hans' : 'zh-Hant';
  const labelsFor = lang => labels[langKey(lang)];
  const label = (key, lang) => labelsFor(lang)[key] || labels['zh-Hant'][key] || key;
  let session, loading, qrLoading;
  function script(src) { return new Promise((resolve, reject) => { const s = document.createElement('script'); s.src = src; s.onload = resolve; s.onerror = reject; document.head.append(s); }); }
  async function init() {
    if (!loading) loading = (async () => {
      if (!window.ort) await script('./vendor/ort/ort.wasm.min.js');
      window.ort.env.wasm.numThreads = 1; window.ort.env.wasm.wasmPaths = new URL('./vendor/ort/', location.href).href;
      session = await window.ort.InferenceSession.create('./models/classifier/mobilenetv2-12.onnx', { executionProviders: ['wasm'] });
    })().catch(e => { loading = null; throw e; });
    await loading;
  }
  function sceneVector(pools, histogram) {
    const values = Array.from(pools).slice(0, 8).concat(Array.from(histogram).slice(0, 24));
    while (values.length < 32) values.push(0);
    const norm = Math.hypot(...values); return values.map(x => norm ? x / norm : 0);
  }
  async function hasCode(canvas) {
    if (window.BarcodeDetector) { try { return (await new window.BarcodeDetector().detect(canvas)).length > 0; } catch (e) { return false; } }
    if (!qrLoading) qrLoading = script('./vendor/jsqr/jsQR.js').catch(e => { qrLoading = null; throw e; });
    await qrLoading;
    const ctx = canvas.getContext('2d'), img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return !!window.jsQR(img.data, img.width, img.height);
  }
  async function classify(source, item) {
    await init();
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 224;
    const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(source, 0, 0, 224, 224);
    const pixels = ctx.getImageData(0, 0, 224, 224).data, data = new Float32Array(3 * 224 * 224), hist = Array(24).fill(0), mean = [.485,.456,.406], std = [.229,.224,.225];
    for (let i = 0; i < 224 * 224; i++) for (let c = 0; c < 3; c++) { const v = pixels[i * 4 + c]; data[c * 224 * 224 + i] = (v / 255 - mean[c]) / std[c]; hist[c * 8 + (v >> 5)]++; }
    const result = await session.run({ [session.inputNames[0]]: new window.ort.Tensor('float32', data, [1,3,224,224]) });
    const logits = result[session.outputNames[0]].data, max = Math.max(...logits), probs = Array.from(logits, x => Math.exp(x - max)), total = probs.reduce((a,b) => a+b, 0); for (let i=0;i<probs.length;i++) probs[i] /= total;
    // ImageNet index ranges are pooled into broad, overlapping semantic groups.
    const ranges = [[0,397],[398,407],[408,461],[462,575],[576,716],[717,796],[797,924],[925,999]];
    const pools = ranges.map(([a,b]) => probs.slice(a,b+1).reduce((x,y) => x+y,0));
    const categories = [], add = x => { if (!categories.includes(x)) categories.push(x); };
    if (pools[0] > .25) add('animal');
    if (probs.slice(404, 408).reduce((a,b)=>a+b,0) + probs.slice(817, 829).reduce((a,b)=>a+b,0) > .15) add('transport');
    if (probs.slice(924, 970).reduce((a,b)=>a+b,0) > .15) add('food');
    if (probs.slice(984, 998).reduce((a,b)=>a+b,0) > .15) add('plant');   // 984-997: flowers, crops, fungi
    if (probs.slice(970, 981).reduce((a,b)=>a+b,0) > .15) add('landscape');
    const faces = item.faces || [];
    if (faces.length > 1) { add('group_photo'); add('gathering'); }
    if (faces.length === 1) { add('portrait'); if (faces[0].area > .2) add('selfie'); }
    if (item.exif?.gps) add('gps_travel');
    if (item.kind === 'video') add('video_size');
    if (item.luminance < 45) add('night_lowlight');
    if (item.sharp < 30) add('blurry_accidental');
    if (item.h > item.w * 2) add('long_poster');
    if (/screenshot|screen.shot|截圖/i.test(item.name || '')) add('screenshot');
    if (await hasCode(canvas).catch(() => false)) add('qrcode');
    return { categories, sceneVec: sceneVector(pools, hist.map(x => x / (224*224))) };
  }
  window.AlbumSmartCategories = { labels, keys, labelsFor, label, init, classify, sceneVector };
})();
