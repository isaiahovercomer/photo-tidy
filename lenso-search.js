/* Reusable local similarity calculations. */
(function () {
  'use strict';
  function cosine(a,b) { if (!a || !b || a.length !== b.length) return -1; let dot=0, aa=0, bb=0; for (let i=0;i<a.length;i++) { dot+=a[i]*b[i]; aa+=a[i]*a[i]; bb+=b[i]*b[i]; } return aa && bb ? dot/Math.sqrt(aa*bb) : -1; }
  function bits(n) { n >>>= 0; n -= (n >>> 1) & 0x55555555; n = (n & 0x33333333) + ((n >>> 2) & 0x33333333); return (((n + (n >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; }
  function hamming(hi1,lo1,hi2,lo2) { return bits(hi1 ^ hi2) + bits(lo1 ^ lo2); }
  function distance(a,b) { const rad = Math.PI/180, dLat = (b.lat-a.lat)*rad, dLng = (b.lng-a.lng)*rad, q = Math.sin(dLat/2)**2 + Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dLng/2)**2; return 6371000*2*Math.atan2(Math.sqrt(q),Math.sqrt(Math.max(0,1-q))); }
  window.AlbumLensoSearch = { cosine, hamming, distance };
})();
