// ============================================================================
// ISO/IEC 18004 QR CODE GENERATOR (Pure JS, Zero CDN, Byte Mode, ECC-M)
// Menghasilkan QR Code asli yang terbaca kamera Android/iOS & QR Scanner
// ============================================================================
(function () {
  var GF_EXP = new Array(512), GF_LOG = new Array(256);
  (function initGF() {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) GF_EXP[j] = GF_EXP[j - 255];
  })();

  function gfMul(a, b) {
    return (a === 0 || b === 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGenerator(ecLen) {
    var poly = [1];
    for (var i = 0; i < ecLen; i++) {
      var next = new Array(poly.length + 1).fill(0);
      var factor = GF_EXP[i];
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    var gen = rsGenerator(ecLen);
    var res = data.slice().concat(new Array(ecLen).fill(0));
    for (var i = 0; i < data.length; i++) {
      var coef = res[i];
      if (coef !== 0) {
        for (var j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  // Tabel kapasitas ECC-M (Version 1..10): [totalDataCodewords, ecPerBlock, numBlocksG1, dataG1, numBlocksG2, dataG2]
  var VER_M = [
    null,
    [16, 10, 1, 16, 0, 0],
    [28, 16, 1, 28, 0, 0],
    [44, 26, 1, 44, 0, 0],
    [64, 18, 2, 32, 0, 0],
    [86, 24, 2, 43, 0, 0],
    [108, 16, 4, 27, 0, 0],
    [124, 18, 4, 31, 0, 0],
    [154, 22, 2, 38, 2, 39],
    [182, 22, 3, 36, 2, 37],
    [216, 26, 4, 43, 1, 44]
  ];

  var ALIGN_POS = [
    null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
    [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]
  ];

  function encodeQrMatrix(text) {
    var bytes = [];
    var s = unescape(encodeURIComponent(String(text || '')));
    for (var i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));

    var ver = 1;
    for (; ver <= 10; ver++) {
      var cap = VER_M[ver][0];
      var hdrBits = 4 + (ver < 10 ? 8 : 16);
      if (hdrBits + bytes.length * 8 <= cap * 8) break;
    }
    if (ver > 10) ver = 10;

    var spec = VER_M[ver];
    var totalDataCw = spec[0], ecPerBlk = spec[1];
    var bits = [];
    function pushBits(val, len) {
      for (var b = len - 1; b >= 0; b--) bits.push((val >> b) & 1);
    }

    pushBits(4, 4); // Byte mode
    pushBits(bytes.length, ver < 10 ? 8 : 16);
    bytes.forEach(function (b) { pushBits(b, 8); });
    var maxBits = totalDataCw * 8;
    for (var t = 0; t < 4 && bits.length < maxBits; t++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    var padBytes = [0xec, 0x11], pi = 0;
    while (bits.length < maxBits) { pushBits(padBytes[pi % 2], 8); pi++; }

    var dataCw = [];
    for (var k = 0; k < bits.length; k += 8) {
      var v = 0;
      for (var b2 = 0; b2 < 8; b2++) v = (v << 1) | bits[k + b2];
      dataCw.push(v);
    }

    var blocks = [], ecBlocks = [], offset = 0;
    for (var g = 0; g < spec[2]; g++) {
      var blk = dataCw.slice(offset, offset + spec[3]);
      offset += spec[3];
      blocks.push(blk);
      ecBlocks.push(rsEncode(blk, ecPerBlk));
    }
    for (var g2 = 0; g2 < spec[4]; g2++) {
      var blk2 = dataCw.slice(offset, offset + spec[5]);
      offset += spec[5];
      blocks.push(blk2);
      ecBlocks.push(rsEncode(blk2, ecPerBlk));
    }

    var finalCw = [];
    var maxDataLen = Math.max(spec[3], spec[5] || 0);
    for (var c = 0; c < maxDataLen; c++) {
      blocks.forEach(function (blk) { if (c < blk.length) finalCw.push(blk[c]); });
    }
    for (var c2 = 0; c2 < ecPerBlk; c2++) {
      ecBlocks.forEach(function (ec) { finalCw.push(ec[c2]); });
    }

    var size = ver * 4 + 17;
    var mat = Array.from({ length: size }, function () { return new Array(size).fill(null); });
    var isFunc = Array.from({ length: size }, function () { return new Array(size).fill(false); });

    function setMod(r, c, val, fn) {
      mat[r][c] = val ? 1 : 0;
      if (fn) isFunc[r][c] = true;
    }

    function drawFinder(r0, c0) {
      for (var dr = -1; dr <= 7; dr++) {
        for (var dc = -1; dc <= 7; dc++) {
          var r = r0 + dr, c = c0 + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          var on = (dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6) &&
            (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setMod(r, c, on, true);
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    var ap = ALIGN_POS[ver];
    for (var ai = 0; ai < ap.length; ai++) {
      for (var aj = 0; aj < ap.length; aj++) {
        var ar = ap[ai], ac = ap[aj];
        if (isFunc[ar][ac]) continue;
        for (var dr2 = -2; dr2 <= 2; dr2++) {
          for (var dc2 = -2; dc2 <= 2; dc2++) {
            var on2 = Math.max(Math.abs(dr2), Math.abs(dc2)) !== 1;
            setMod(ar + dr2, ac + dc2, on2, true);
          }
        }
      }
    }

    for (var i2 = 8; i2 < size - 8; i2++) {
      setMod(6, i2, i2 % 2 === 0, true);
      setMod(i2, 6, i2 % 2 === 0, true);
    }
    setMod(size - 8, 8, 1, true);

    for (var fi = 0; fi < 9; fi++) {
      if (fi !== 6) { isFunc[8][fi] = true; isFunc[fi][8] = true; }
    }
    for (var fi2 = 0; fi2 < 8; fi2++) {
      isFunc[8][size - 1 - fi2] = true;
      isFunc[size - 1 - fi2][8] = true;
    }

    var bitIdx = 0, totalBits = finalCw.length * 8;
    var dir = -1, col = size - 1;
    while (col > 0) {
      if (col === 6) col--;
      for (var rowStep = 0; rowStep < size; rowStep++) {
        var r = dir === -1 ? (size - 1 - rowStep) : rowStep;
        for (var dc3 = 0; dc3 < 2; dc3++) {
          var c3 = col - dc3;
          if (!isFunc[r][c3]) {
            var bit = 0;
            if (bitIdx < totalBits) {
              bit = (finalCw[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            mat[r][c3] = bit;
          }
        }
      }
      dir *= -1;
      col -= 2;
    }

    for (var mr = 0; mr < size; mr++) {
      for (var mc = 0; mc < size; mc++) {
        if (!isFunc[mr][mc] && ((mr + mc) % 2 === 0)) {
          mat[mr][mc] ^= 1;
        }
      }
    }

    var fmt = 0x5412;
    for (var fb = 0; fb < 15; fb++) {
      var fbit = (fmt >> fb) & 1;
      if (fb < 6) mat[fb][8] = fbit;
      else if (fb < 8) mat[fb + 1][8] = fbit;
      else mat[size - 15 + fb][8] = fbit;

      if (fb < 8) mat[8][size - 1 - fb] = fbit;
      else if (fb < 9) mat[8][7] = fbit;
      else mat[8][14 - fb] = fbit;
    }

    return mat;
  }

  window.qrSvg = function (text, sizePx) {
    sizePx = sizePx || 160;
    var mat = encodeQrMatrix(text);
    var n = mat.length;
    var quiet = 4;
    var total = n + quiet * 2;
    var rects = '';
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (mat[r][c]) {
          rects += '<rect x="' + (c + quiet) + '" y="' + (r + quiet) + '" width="1" height="1" fill="#000000"/>';
        }
      }
    }
    return '<svg width="' + sizePx + '" height="' + sizePx + '" viewBox="0 0 ' + total + ' ' + total + '" shape-rendering="crispEdges" style="background:#ffffff;border-radius:8px;display:block" aria-label="QR Code Verifikasi">' +
      '<rect width="' + total + '" height="' + total + '" fill="#ffffff"/>' +
      rects + '</svg>';
  };
})();
