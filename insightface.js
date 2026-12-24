/* Local SCRFD detection and ArcFace recognition. Models never receive network data. */
(function () {
  'use strict';
  let detector, recognizer, loading;
  const target = [[38.2946,51.6963],[73.5318,51.5014],[56.0252,71.7366],[41.5493,92.3655],[70.7299,92.2041]];
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function tensor(c) {
    const {width:w,height:h} = c, rgba = c.getContext('2d').getImageData(0,0,w,h).data, out = new Float32Array(w*h*3);
    for (let i=0;i<w*h;i++) for(let k=0;k<3;k++) out[k*w*h+i]=(rgba[i*4+k]-127.5)/128;
    return new ort.Tensor('float32',out,[1,3,h,w]);
  }
  async function init() {
    if (detector && recognizer) return;
    if (!loading) loading = (async () => {
      if (!window.ort) await new Promise((resolve,reject) => { const s=document.createElement('script'); s.src='./vendor/ort/ort.wasm.min.js'; s.onload=resolve; s.onerror=reject; document.head.append(s); });
      ort.env.wasm.wasmPaths=new URL('./vendor/ort/', location.href).href; ort.env.wasm.numThreads=1;
      const opts={executionProviders:['wasm']};
      [detector,recognizer]=await Promise.all([ort.InferenceSession.create('./models/insightface/det_500m.onnx',opts),ort.InferenceSession.create('./models/insightface/w600k_mbf.onnx',opts)]);
    })().catch(e => { loading=null; throw e; });
    return loading;
  }
  function cosineSimilarity(a,b) { if (!a || !b || a.length!==b.length) return -1; let dot=0,aa=0,bb=0; for(let i=0;i<a.length;i++){dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i];} return aa && bb ? dot/Math.sqrt(aa*bb) : -1; }
  function align(source, points) {
    let sx=0,sy=0,dx=0,dy=0; for(let i=0;i<5;i++){sx+=points[i][0];sy+=points[i][1];dx+=target[i][0];dy+=target[i][1];} sx/=5;sy/=5;dx/=5;dy/=5;
    let denom=0,an=0,bn=0; for(let i=0;i<5;i++){const x=points[i][0]-sx,y=points[i][1]-sy,u=target[i][0]-dx,v=target[i][1]-dy;denom+=x*x+y*y;an+=x*u+y*v;bn+=x*v-y*u;}
    if (!denom) throw new Error('Invalid face landmarks');
    const a=an/denom,b=bn/denom,c=canvas(112,112),ctx=c.getContext('2d'); ctx.setTransform(a,b,-b,a,dx-(a*sx-b*sy),dy-(b*sx+a*sy));ctx.drawImage(source,0,0);return c;
  }
  function iou(a,b) { const x=Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0])), y=Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1])); const inter=x*y;return inter/((a[2]-a[0])*(a[3]-a[1])+(b[2]-b[0])*(b[3]-b[1])-inter); }
  function faceSharpness(source, box) {
    const c=canvas(64,64), ctx=c.getContext('2d'); ctx.drawImage(source,box[0],box[1],Math.max(1,box[2]-box[0]),Math.max(1,box[3]-box[1]),0,0,64,64); const d=ctx.getImageData(0,0,64,64).data; let sum=0,sq=0,n=0; const gray=i=>.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2]; for(let y=1;y<63;y++) for(let x=1;x<63;x++){const i=y*64+x,v=4*gray(i)-gray(i-1)-gray(i+1)-gray(i-64)-gray(i+64);sum+=v;sq+=v*v;n++;} return sq/n-(sum/n)**2;
  }
  function eyeContrast(source, points) {
    const distance=Math.hypot(points[1][0]-points[0][0],points[1][1]-points[0][1]); if(distance<8)return null;
    const c=canvas(32,16), ctx=c.getContext('2d'); let total=0;
    for(const p of points.slice(0,2)) { const w=distance*.34,h=distance*.22;ctx.drawImage(source,p[0]-w/2,p[1]-h/2,w,h,0,0,32,16); const d=ctx.getImageData(0,0,32,16).data; let sum=0,sq=0; for(let i=0;i<d.length;i+=4){const v=.299*d[i]+.587*d[i+1]+.114*d[i+2];sum+=v;sq+=v*v;} const n=d.length/4;total+=Math.sqrt(Math.max(0,sq/n-(sum/n)**2)); }
    return Math.min(1,total/2/40);
  }
  async function detect(source) {
    await init(); const w=source.width || source.naturalWidth,h=source.height || source.naturalHeight, scale=Math.min(640/w,640/h), c=canvas(640,640),ctx=c.getContext('2d');ctx.fillStyle='black';ctx.fillRect(0,0,640,640);ctx.drawImage(source,0,0,w*scale,h*scale);
    const outputs=await detector.run({[detector.inputNames[0]]:tensor(c)}), groups={};
    for(const name of detector.outputNames){const t=outputs[name], dims=t.dims, cols=dims[dims.length-1], rows=t.data.length/cols;if ([1,4,10].includes(cols) && [12800,3200,800].includes(rows)) (groups[rows] ||= {})[cols]=t.data;}
    const found=[]; for(const stride of [8,16,32]) {const rows=2*(640/stride)**2,g=groups[rows];if(!g || !g[1] || !g[4] || !g[10]) throw new Error('Unexpected SCRFD outputs');
      for(let i=0;i<rows;i++){const score=g[1][i];if(score<0.45)continue;const cell=Math.floor(i/2),cx=(cell%(640/stride))*stride,cy=Math.floor(cell/(640/stride))*stride,box=[(cx-g[4][i*4]*stride)/scale,(cy-g[4][i*4+1]*stride)/scale,(cx+g[4][i*4+2]*stride)/scale,(cy+g[4][i*4+3]*stride)/scale];if(Math.min(box[2]-box[0],box[3]-box[1])<20)continue;const points=[];for(let k=0;k<5;k++)points.push([(cx+g[10][i*10+k*2]*stride)/scale,(cy+g[10][i*10+k*2+1]*stride)/scale]);found.push({score,box,points});}}
    found.sort((a,b)=>b.score-a.score); const kept=[];for(const f of found)if(!kept.some(k=>iou(f.box,k.box)>0.4))kept.push(f);
    const result=[];for(const f of kept){const aligned=align(source,f.points),res=await recognizer.run({[recognizer.inputNames[0]]:tensor(aligned)}),desc=new Float32Array(res[recognizer.outputNames[0]].data);if(desc.length!==512)throw new Error('Unexpected ArcFace output');let norm=0;for(const v of desc)norm+=v*v;norm=Math.sqrt(norm);if(!norm)continue;for(let i=0;i<desc.length;i++)desc[i]/=norm;const thumb=canvas(96,96);thumb.getContext('2d').drawImage(aligned,0,0,96,96);result.push({desc,thumb:thumb.toDataURL('image/jpeg',0.82),area:(f.box[2]-f.box[0])*(f.box[3]-f.box[1])/(w*h),score:f.score,box:f.box,kps:f.points,faceSharpness:faceSharpness(source,f.box),eyeOpenness:eyeContrast(source,f.points),sourceWidth:w,sourceHeight:h,size:Math.min(f.box[2]-f.box[0],f.box[3]-f.box[1]),engine:'insightface',dim:512});}return result;
  }
  function scorePhotoFaces(faces, width, height, faceMetrics = []) {
    let openEyeCount=0, closedEyeCount=0, tiltedCount=0, blurryCount=0, quality=0, sx=0, sy=0, minX=Infinity, maxX=-Infinity;
    const clear=(faces || []).filter(f => (f.score ?? 1) >= .45);
    clear.forEach((f,i) => {
      const m=faceMetrics[i] || {}, eye=m.eyeOpenness ?? f.eyeOpenness, sharp=m.faceSharpness ?? f.faceSharpness;
      if (eye != null) { if (eye < .25) closedEyeCount++; else openEyeCount++; }
      const p=f.kps || f.points;
      if (p && p.length >= 3) { const dx=p[1][0]-p[0][0], dy=p[1][1]-p[0][1], tilt=Math.abs(Math.atan2(dy,dx)*180/Math.PI), asym=Math.abs(p[2][0]-(p[0][0]+p[1][0])/2)/Math.max(1,Math.abs(dx)); if (tilt>12 || asym>.28) tiltedCount++; else quality+=2; }
      if (sharp != null) { if (sharp < 40) blurryCount++; else quality+=2; }
      const b=f.box || f.bbox; if (b && Array.isArray(b)) { const x=(b[0]+b[2])/2, y=(b[1]+b[3])/2; sx+=x; sy+=y; minX=Math.min(minX,x); maxX=Math.max(maxX,x); }
    });
    const n=clear.length, balance=n && width && height && minX!==Infinity ? Math.max(0,1-Math.hypot(sx/n/width-.5,sy/n/height-.5)) + (maxX-minX)/width*.2 : 0;
    const tags=[]; if(n) tags.push(n+'張臉'+(openEyeCount===n?'・全睜眼':'')); if(closedEyeCount) tags.push(closedEyeCount+'人疑似閉眼'); if(tiltedCount) tags.push('側臉／歪頭'); if(blurryCount) tags.push('略偏糊');
    return { totalScore:n*100+openEyeCount*8-closedEyeCount*12-tiltedCount*5-blurryCount*5+quality+balance,faceCount:n,openEyeCount,closedEyeCount,tiltedCount,blurryCount,tags };
  }
  if (typeof window !== 'undefined') window.AlbumInsightFace={init,detect,cosineSimilarity,scorePhotoFaces};
  if (typeof module !== 'undefined' && module.exports) module.exports={scorePhotoFaces};
})();
