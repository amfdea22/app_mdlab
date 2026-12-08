/* =========================================================
   MEDLAB — Gerador de QR Code padrão ISO-18004 (Byte, EC-L)
   Suporta Versões 1 a 10 (até 271 bytes) — escaneável real!
   ========================================================= */
(function () {
  window.MEDLAB = window.MEDLAB || {};

  // GF(256) com polinômio primitivo 0x11D
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let x = 1, i = 0; i < 255; i++) {
    EXP[i] = x; LOG[x] = i;
    x <<= 1; if (x & 0x100) x ^= 0x11D;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const gfMul = (a, b) => (a && b) ? EXP[LOG[a] + LOG[b]] : 0;

  function rsGenPoly(deg) {
    let poly = [1];
    for (let i = 0; i < deg; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    const gen = rsGenPoly(ecLen);
    const out = new Uint8Array(data.length + ecLen);
    out.set(data);
    for (let i = 0; i < data.length; i++) {
      const coef = out[i];
      if (!coef) continue;
      for (let j = 0; j < gen.length; j++) out[i + j] ^= gfMul(gen[j], coef);
    }
    return out.slice(data.length);
  }

  // Tabela EC-L (Versões 1..10): [dataCodewords, ecPerBlock, blocks1, data1, blocks2, data2, alignCoords]
  const VERSIONS = [
    null,
    [19, 7, 1, 19, 0, 0, []],
    [34, 10, 1, 34, 0, 0, [6, 18]],
    [55, 15, 1, 55, 0, 0, [6, 22]],
    [80, 20, 1, 80, 0, 0, [6, 26]],
    [108, 26, 1, 108, 0, 0, [6, 30]],
    [136, 18, 2, 68, 0, 0, [6, 34]],
    [156, 20, 2, 78, 0, 0, [6, 22, 38]],
    [194, 24, 2, 97, 0, 0, [6, 24, 42]],
    [232, 30, 2, 116, 0, 0, [6, 26, 46]],
    [274, 18, 2, 68, 2, 69, [6, 28, 50]]
  ];

  // Version info bits (Versões 7..10)
  const VER_BITS = { 7: 0x07C94, 8: 0x085BC, 9: 0x09A99, 10: 0x0A4D3 };
  // Format info para EC-L (01) + Mask 0 (000) -> 01000 -> BCH + XOR 0x5412 = 0x77C4
  const FORMAT_L_M0 = 0x77C4;

  function encodeBytes(str) {
    const bytes = new TextEncoder().encode(String(str || ''));
    let ver = 1;
    while (ver <= 10) {
      const cap = VERSIONS[ver][0];
      const hdrBytes = ver < 10 ? 2 : 3;
      if (bytes.length + hdrBytes <= cap) break;
      ver++;
    }
    if (ver > 10) ver = 10;
    const [totalData, ecLen, b1, d1, b2, d2, align] = VERSIONS[ver];
    const maxBytes = totalData - (ver < 10 ? 2 : 3);
    const payload = bytes.slice(0, maxBytes);

    // Bit buffer: Mode 0100 (Byte), Length (8 ou 16 bits), Payload, Terminator, Pad
    const bits = [];
    const push = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    push(0b0100, 4);
    push(payload.length, ver < 10 ? 8 : 16);
    payload.forEach(b => push(b, 8));
    const maxBits = totalData * 8;
    push(0, Math.min(4, maxBits - bits.length));
    while (bits.length % 8) bits.push(0);
    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let v = 0; for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
      codewords.push(v);
    }
    let padToggle = 0;
    while (codewords.length < totalData) codewords.push((padToggle++ & 1) ? 0x11 : 0xEC);

    // Blocos + Reed-Solomon + intercalação
    const dataBlocks = [], ecBlocks = [];
    let off = 0;
    for (let i = 0; i < b1; i++) { const sl = codewords.slice(off, off + d1); off += d1; dataBlocks.push(sl); ecBlocks.push(rsEncode(sl, ecLen)); }
    for (let i = 0; i < b2; i++) { const sl = codewords.slice(off, off + d2); off += d2; dataBlocks.push(sl); ecBlocks.push(rsEncode(sl, ecLen)); }

    const finalBytes = [];
    const maxD = Math.max(d1, d2);
    for (let i = 0; i < maxD; i++) dataBlocks.forEach(bl => { if (i < bl.length) finalBytes.push(bl[i]); });
    for (let i = 0; i < ecLen; i++) ecBlocks.forEach(bl => finalBytes.push(bl[i]));

    // Matriz
    const size = ver * 4 + 17;
    const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
    const setF = (r, c, v) => { if (r >= 0 && r < size && c >= 0 && c < size) { grid[r][c] = v; isFunc[r][c] = 1; } };

    // Finder patterns + separadores
    const finder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        const sep = r === -1 || r === 7 || c === -1 || c === 7;
        setF(r0 + r, c0 + c, sep ? 0 : (border || inner ? 1 : 0));
      }
    };
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0);

    // Alignment patterns
    for (const r0 of align) for (const c0 of align) {
      if (isFunc[r0][c0]) continue;
      for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) {
        setF(r0 + r, c0 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1 ? 1 : 0);
      }
    }

    // Timing patterns + dark module
    for (let i = 8; i < size - 8; i++) {
      if (!isFunc[6][i]) setF(6, i, i % 2 === 0 ? 1 : 0);
      if (!isFunc[i][6]) setF(i, 6, i % 2 === 0 ? 1 : 0);
    }
    setF(size - 8, 8, 1);

    // Format info (EC-L, Mask 0)
    for (let i = 0; i < 15; i++) {
      const bit = (FORMAT_L_M0 >>> i) & 1;
      if (i < 6) setF(i, 8, bit);
      else if (i < 8) setF(i + 1, 8, bit);
      else setF(size - 15 + i, 8, bit);
      if (i < 8) setF(8, size - 1 - i, bit);
      else if (i < 9) setF(8, 15 - i, bit);
      else setF(8, 14 - i, bit);
    }

    // Version info (ver >= 7)
    if (VER_BITS[ver]) {
      const vb = VER_BITS[ver];
      for (let i = 0; i < 18; i++) {
        const bit = (vb >>> i) & 1;
        const a = Math.floor(i / 3), b = size - 11 + (i % 3);
        setF(a, b, bit); setF(b, a, bit);
      }
    }

    // Posicionamento dos bits em zigue-zague + Mask 0 ((r + c) % 2 === 0)
    let bitIdx = 0;
    const totalBits = finalBytes.length * 8;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      const upward = ((right + 1) & 2) === 0;
      for (let step = 0; step < size; step++) {
        const r = upward ? size - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = right - dx;
          if (isFunc[r][c]) continue;
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (finalBytes[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          if ((r + c) % 2 === 0) bit ^= 1;
          grid[r][c] = bit;
        }
      }
    }
    return { size, grid };
  }

  function toSVG(text, px = 168) {
    const { size, grid } = encodeBytes(text);
    const q = 2; // quiet zone
    const vb = size + q * 2;
    let d = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] === 1) d += `M${c + q},${r + q}h1v1h-1z`;
      }
    }
    return `<svg class="qr-svg" width="${px}" height="${px}" viewBox="0 0 ${vb} ${vb}" shape-rendering="crispEdges" role="img" aria-label="QR Code">
      <rect width="${vb}" height="${vb}" rx="1.5" fill="#FFFFFF"/>
      <path d="${d}" fill="#0F172A"/>
    </svg>`;
  }

  window.MEDLAB.qr = { encodeBytes, toSVG };
})();
