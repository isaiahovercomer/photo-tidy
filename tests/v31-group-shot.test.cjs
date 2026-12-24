const { test } = require('node:test');
const assert = require('node:assert/strict');
const { scorePhotoFaces } = require('../insightface.js');
const face = (x, options = {}) => ({ box:[x,100,x+100,220], score:.99, kps:[[x+30,140],[x+70,140],[x+50,160],[x+35,190],[x+65,190]], eyeOpenness:.8, faceSharpness:200, ...options });
test('more open clear faces are preferred', () => {
 const good = [face(50),face(200),face(350)];
 const result = scorePhotoFaces(good,500,400);
 assert.ok(result.totalScore > scorePhotoFaces([face(50),face(200,{eyeOpenness:.1}),face(350)],500,400).totalScore);
 assert.ok(result.totalScore > scorePhotoFaces(good.slice(0,2),500,400).totalScore);
 assert.match(result.tags.join(' '),/全睜眼/);
 assert.match(scorePhotoFaces([face(50,{eyeOpenness:.1})],500,400).tags.join(' '),/疑似閉眼/);
});
test('frontal sharp faces beat tilted blurry faces', () => {
 const bad = face(50,{kps:[[80,140],[120,160],[100,170],[85,190],[115,190]],faceSharpness:2});
 const result = scorePhotoFaces([bad],500,400);
 assert.ok(scorePhotoFaces([face(50)],500,400).totalScore > result.totalScore);
 assert.match(result.tags.join(' '),/側臉／歪頭/); assert.match(result.tags.join(' '),/略偏糊/);
});
