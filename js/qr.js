/* Generador de códigos QR propio (modo byte, corrección M, versiones 1-10). Sin librerías externas.
   Uso: HDQR.svg('https://...', {color:'#12263F', margen:4}) -> cadena SVG */
(function (g) {
  var EXP = [], LOG = [], x = 1, i;
  for (i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  function mul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
  function gen(n) { var p = [1], j, q; for (i = 0; i < n; i++) { q = new Array(p.length + 1).fill(0); for (j = 0; j < p.length; j++) { q[j] ^= p[j]; q[j + 1] ^= mul(p[j], EXP[i]); } p = q; } return p; }
  function rem(data, n) { var gp = gen(n), r = new Array(n).fill(0), k, f; for (k = 0; k < data.length; k++) { f = data[k] ^ r[0]; r.shift(); r.push(0); for (var m = 0; m < n; m++) r[m] ^= mul(gp[m + 1], f); } return r; }
  // [bloques grupo1, datos g1, bloques g2, datos g2, ec por bloque]  (nivel M)
  var V = { 1: [1, 16, 0, 0, 10], 2: [1, 28, 0, 0, 16], 3: [1, 44, 0, 0, 26], 4: [2, 32, 0, 0, 18], 5: [2, 43, 0, 0, 24], 6: [4, 27, 0, 0, 16], 7: [4, 31, 0, 0, 18], 8: [2, 38, 2, 39, 22], 9: [3, 36, 2, 37, 22], 10: [4, 43, 1, 44, 26] };
  var AL = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50] };
  function utf8(s) { return Array.prototype.slice.call(new TextEncoder().encode(s)); }
  function bit(v, k) { return ((v >>> k) & 1) !== 0; }

  function encode(texto) {
    var bytes = utf8(texto), ver, cap;
    for (ver = 1; ver <= 10; ver++) { var b = V[ver]; cap = b[0] * b[1] + b[2] * b[3]; if (4 + (ver < 10 ? 8 : 16) + 8 * bytes.length <= cap * 8) break; }
    if (ver > 10) throw new Error('Texto demasiado largo para el QR');
    var bits = [];
    function put(v, n) { for (var k = n - 1; k >= 0; k--) bits.push((v >>> k) & 1); }
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(function (c) { put(c, 8); });
    put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    var data = []; for (i = 0; i < bits.length; i += 8) { var v = 0; for (var k = 0; k < 8; k++) v = (v << 1) | bits[i + k]; data.push(v); }
    for (var pad = 0xEC; data.length < cap; pad ^= 0xEC ^ 0x11) data.push(pad);
    var b = V[ver], blocks = [], ecs = [], pos = 0, n;
    for (n = 0; n < b[0] + b[2]; n++) { var len = n < b[0] ? b[1] : b[3], blk = data.slice(pos, pos + len); pos += len; blocks.push(blk); ecs.push(rem(blk, b[4])); }
    var out = [], maxLen = b[3] || b[1];
    for (i = 0; i < maxLen; i++) blocks.forEach(function (blk) { if (i < blk.length) out.push(blk[i]); });
    for (i = 0; i < b[4]; i++) ecs.forEach(function (e) { out.push(e[i]); });
    return { ver: ver, words: out };
  }

  function build(texto) {
    var enc = encode(texto), ver = enc.ver, size = 17 + 4 * ver, mod = [], fn = [], r, c;
    for (r = 0; r < size; r++) { mod.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    function set(xx, yy, v) { mod[yy][xx] = v; fn[yy][xx] = true; }
    function finder(cx, cy) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var xx = cx + dx, yy = cy + dy; if (xx >= 0 && xx < size && yy >= 0 && yy < size) { var d = Math.max(Math.abs(dx), Math.abs(dy)); set(xx, yy, d !== 2 && d !== 4); } } }
    for (i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    var al = AL[ver], last = al.length - 1;
    al.forEach(function (ay, ia) { al.forEach(function (ax, ib) {
      if ((ia === 0 && ib === 0) || (ia === 0 && ib === last) || (ia === last && ib === 0)) return;
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }); });
    function formato(mask) {
      var d = (0 << 3) | mask, rm = d, k;                        // nivel M = 00
      for (k = 0; k < 10; k++) rm = (rm << 1) ^ ((rm >>> 9) * 0x537);
      var bts = ((d << 10) | rm) ^ 0x5412;
      for (k = 0; k <= 5; k++) set(8, k, bit(bts, k));
      set(8, 7, bit(bts, 6)); set(8, 8, bit(bts, 7)); set(7, 8, bit(bts, 8));
      for (k = 9; k < 15; k++) set(14 - k, 8, bit(bts, k));
      for (k = 0; k < 8; k++) set(size - 1 - k, 8, bit(bts, k));
      for (k = 8; k < 15; k++) set(8, size - 15 + k, bit(bts, k));
      set(8, size - 8, true);
    }
    formato(0);
    if (ver >= 7) {
      var rv = ver; for (i = 0; i < 12; i++) rv = (rv << 1) ^ ((rv >>> 11) * 0x1F25);
      var vb = (ver << 12) | rv;
      for (i = 0; i < 18; i++) { var a = size - 11 + (i % 3), bb = Math.floor(i / 3); set(a, bb, bit(vb, i)); set(bb, a, bit(vb, i)); }
    }
    // datos
    var idx = 0, total = enc.words.length * 8;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) for (var j = 0; j < 2; j++) {
        var xx = right - j, up = ((right + 1) & 2) === 0, yy = up ? size - 1 - vert : vert;
        if (!fn[yy][xx] && idx < total) { mod[yy][xx] = bit(enc.words[idx >>> 3], 7 - (idx & 7)); idx++; }
      }
    }
    var masks = [
      function (a, b) { return (a + b) % 2 === 0; }, function (a, b) { return b % 2 === 0; },
      function (a) { return a % 3 === 0; }, function (a, b) { return (a + b) % 3 === 0; },
      function (a, b) { return (Math.floor(a / 3) + Math.floor(b / 2)) % 2 === 0; },
      function (a, b) { return (a * b) % 2 + (a * b) % 3 === 0; },
      function (a, b) { return ((a * b) % 2 + (a * b) % 3) % 2 === 0; },
      function (a, b) { return (((a + b) % 2) + (a * b) % 3) % 2 === 0; }];
    function penal(m) {
      var p = 0, y, xx, run, dark = 0;
      function linea(get) { var rr = 1, pr = get(0), s = 0, h = 0; for (var k = 1; k < size; k++) { var cur = get(k); if (cur === pr) { rr++; } else { if (rr >= 5) s += 3 + rr - 5; rr = 1; pr = cur; } } if (rr >= 5) s += 3 + rr - 5; return s; }
      for (y = 0; y < size; y++) { p += linea(function (k) { return m[y][k]; }); p += linea(function (k) { return m[k][y]; }); }
      for (y = 0; y < size - 1; y++) for (xx = 0; xx < size - 1; xx++) { var v = m[y][xx]; if (v === m[y][xx + 1] && v === m[y + 1][xx] && v === m[y + 1][xx + 1]) p += 3; }
      var pat1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], pat2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
      function coincide(get, s, pat) { for (var k = 0; k < 11; k++) if ((get(s + k) ? 1 : 0) !== pat[k]) return false; return true; }
      for (y = 0; y < size; y++) for (xx = 0; xx <= size - 11; xx++) {
        if (coincide(function (k) { return m[y][k]; }, xx, pat1) || coincide(function (k) { return m[y][k]; }, xx, pat2)) p += 40;
        if (coincide(function (k) { return m[k][y]; }, xx, pat1) || coincide(function (k) { return m[k][y]; }, xx, pat2)) p += 40;
      }
      for (y = 0; y < size; y++) for (xx = 0; xx < size; xx++) if (m[y][xx]) dark++;
      var tot = size * size; p += 10 * (Math.ceil(Math.abs(dark * 20 - tot * 10) / tot) - 1);
      return p;
    }
    var best = null, bestP = 1e9, bestM = 0;
    for (var mk = 0; mk < 8; mk++) {
      var cand = mod.map(function (row) { return row.slice(); });
      for (r = 0; r < size; r++) for (c = 0; c < size; c++) if (!fn[r][c] && masks[mk](c, r)) cand[r][c] = !cand[r][c];
      var pp = penal(cand); if (pp < bestP) { bestP = pp; best = cand; bestM = mk; }
    }
    // re-escribe la información de formato con la máscara elegida
    mod = best; formato(bestM);
    return { size: size, mod: mod };
  }

  function svg(texto, o) {
    o = o || {}; var q = build(texto), m = o.margen == null ? 4 : o.margen, s = q.size + 2 * m, d = '';
    for (var r = 0; r < q.size; r++) for (var c = 0; c < q.size; c++) if (q.mod[r][c]) d += 'M' + (c + m) + ' ' + (r + m) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + s + ' ' + s + '" shape-rendering="crispEdges" role="img" aria-label="Código QR"><rect width="' + s + '" height="' + s + '" fill="' + (o.fondo || '#fff') + '"/><path d="' + d + '" fill="' + (o.color || '#000') + '"/></svg>';
  }
  g.HDQR = { svg: svg, build: build };
})(window);
