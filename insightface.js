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
  async function detect(source) {
    await init(); const w=source.width || source.naturalWidth,h=source.height || source.naturalHeight, scale=Math.min(640/w,640/h), c=canvas(640,640),ctx=c.getContext('2d');ctx.fillStyle='black';ctx.fillRect(0,0,640,640);ctx.drawImage(source,0,0,w*scale,h*scale);
    const outputs=await detector.run({[detector.inputNames[0]]:tensor(c)}), groups={};
    for(const name of detector.outputNames){const t=outputs[name], dims=t.dims, cols=dims[dims.length-1], rows=t.data.length/cols;if ([1,4,10].includes(cols) && [12800,3200,800].includes(rows)) (groups[rows] ||= {})[cols]=t.data;}
    const found=[]; for(const stride of [8,16,32]) {const rows=2*(640/stride)**2,g=groups[rows];if(!g || !g[1] || !g[4] || !g[10]) throw new Error('Unexpected SCRFD outputs');
      for(let i=0;i<rows;i++){const score=g[1][i];if(score<0.45)continue;const cell=Math.floor(i/2),cx=(cell%(640/stride))*stride,cy=Math.floor(cell/(640/stride))*stride,box=[(cx-g[4][i*4]*stride)/scale,(cy-g[4][i*4+1]*stride)/scale,(cx+g[4][i*4+2]*stride)/scale,(cy+g[4][i*4+3]*stride)/scale];if(Math.min(box[2]-box[0],box[3]-box[1])<20)continue;const points=[];for(let k=0;k<5;k++)points.push([(cx+g[10][i*10+k*2]*stride)/scale,(cy+g[10][i*10+k*2+1]*stride)/scale]);found.push({score,box,points});}}
    found.sort((a,b)=>b.score-a.score); const kept=[];for(const f of found)if(!kept.some(k=>iou(f.box,k.box)>0.4))kept.push(f);
    const result=[];for(const f of kept){const aligned=align(source,f.points),res=await recognizer.run({[recognizer.inputNames[0]]:tensor(aligned)}),desc=new Float32Array(res[recognizer.outputNames[0]].data);if(desc.length!==512)throw new Error('Unexpected ArcFace output');let norm=0;for(const v of desc)norm+=v*v;norm=Math.sqrt(norm);if(!norm)continue;for(let i=0;i<desc.length;i++)desc[i]/=norm;const thumb=canvas(96,96);thumb.getContext('2d').drawImage(aligned,0,0,96,96);result.push({desc,thumb:thumb.toDataURL('image/jpeg',0.82),area:(f.box[2]-f.box[0])*(f.box[3]-f.box[1])/(w*h),score:f.score,size:Math.min(f.box[2]-f.box[0],f.box[3]-f.box[1]),engine:'insightface',dim:512});}return result;
  }
  window.AlbumInsightFace={init,detect,cosineSimilarity};
})();
