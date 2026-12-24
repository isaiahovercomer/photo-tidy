/* Pixel analysis runs here when workers are available. */
self.onmessage = ({ data: m }) => {
  try {
    if (m.type !== 'analyze') return;
    const { width: w, height: h, pixels: p } = m, gray = new Float32Array(w * h), histogram = Array(24).fill(0);
    let total = 0, sum = 0, sq = 0, n = 0;
    for (let i = 0; i < gray.length; i++) {
      const j = i * 4, v = .299 * p[j] + .587 * p[j + 1] + .114 * p[j + 2];
      gray[i] = v; total += v;
      for (let c = 0; c < 3; c++) histogram[c * 8 + (p[j + c] >> 5)]++;
    }
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, v = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - w] - gray[i + w];
      sum += v; sq += v * v; n++;
    }
    self.postMessage({ id: m.id, result: { sharp: n ? sq / n - (sum / n) ** 2 : 0, luminance: total / gray.length, histogram: histogram.map(v => v / gray.length) } });
  } catch (error) { self.postMessage({ id: m.id, error: String(error) }); }
};
