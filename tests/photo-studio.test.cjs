'use strict';
const assert = require('node:assert/strict');
const studio = require('../photo-studio.js');
function image(w,h,fn){const data=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=fn(x,y);data.set([p[0],p[1],p[2],255],(y*w+x)*4);}return {width:w,height:h,data};}
const tilted=image(240,160,(x,y)=> y>80+Math.tan(4*Math.PI/180)*(x-120)?[220,220,220]:[20,20,20]);
assert.ok(Math.abs(studio.estimateHorizonAngle(tilted)+4)<1.5,'counter-rotation follows tilted horizon');
const params=studio.computeAutoColorParams(image(80,80,(x)=>[45+x/8,70+x/8,90+x/8]));
assert.ok(params.wbR>params.wbB && params.exposure>0,'dim tinted image is brightened and balanced');
const alpha=new Float32Array(30*15);for(let y=4;y<11;y++)for(let x=3;x<9;x++)alpha[y*30+x]=1;for(let y=4;y<11;y++)for(let x=21;x<27;x++)alpha[y*30+x]=1;
const selected=studio.selectConnectedMaskComponent(alpha,30,15,5,7);
assert.ok(selected[7*30+5]>.9 && selected[7*30+24]===0,'selects only the clicked component');
const w=40,h=40, mask=new Uint8Array(w*h), input=image(w,h,()=>[80,120,160]).data;
for(let y=14;y<26;y++)for(let x=14;x<26;x++){mask[y*w+x]=255;input.set([230,20,30,255],(y*w+x)*4);}
const result=studio.inpaintImageData(input,mask,w,h);
let error=0;for(let i=0;i<w*h;i++)if(mask[i])for(let c=0;c<3;c++)error+=Math.abs(result[i*4+c]-[80,120,160][c]);
assert.ok(error/(12*12*3)<5,'fills hole with surrounding background');
console.log('photo-studio tests passed');
