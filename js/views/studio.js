/* ============================================================================
 * e-SURAT UMKM v3.2.1 — Studio Dokumen & Cetak Massal
 *  - Header tetap dengan 4 tab jenis dokumen (SURAT_JALAN, SURAT_KELUAR, LABEL_ARSIP, KARTU_KONTRAK)
 *  - Editor 3 kolom (Template & Kolom | Kanvas Drag & Resize | Properti Kolom)
 *  - Panel bawah: Generate PDF Massal per Rentang + Per Batch + Semua + Ulang dari Awal + Lanjutkan
 * ========================================================================== */
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.Router) return;

  var R = window.Router;
  var esc = window.esc;
  var ikon = window.ikon;
  var toast = function (m, t) {
    if (window.Toast && window.Toast.show) window.Toast.show(m, t);
  };

  var JENIS_LIST = [
    { id: 'SURAT_JALAN', label: 'Surat Jalan Massal', short: 'SURAT JALAN', ukuran: [210, 297] },
    { id: 'SURAT_KELUAR', label: 'Surat Keluar Resmi', short: 'SURAT KELUAR', ukuran: [210, 297] },
    { id: 'LABEL_ARSIP', label: 'Label Arsip & Map', short: 'LABEL ARSIP', ukuran: [70, 35] },
    { id: 'KARTU_KONTRAK', label: 'Kartu Kendali Kontrak', short: 'KARTU KONTRAK', ukuran: [86, 54] }
  ];

  var KOLOM_KATALOG = {
    SURAT_JALAN: [
      { key: 'nomor', label: 'Nomor SJ', sample: '001/SJ/TSE/XII/2026' },
      { key: 'tanggal', label: 'Tgl Terbit', sample: '27-12-2026' },
      { key: 'kepada', label: 'Kepada / Tujuan', sample: 'CV Maju Jaya' },
      { key: 'alamat', label: 'Alamat Kirim', sample: 'Jl. Raya Industri No. 12, Tegal' },
      { key: 'perihal', label: 'Perihal', sample: 'Pengiriman Material Listrik' },
      { key: 'kendaraan', label: 'No. Kendaraan', sample: 'G 8821 AB' },
      { key: 'driver', label: 'Driver / Ekspedisi', sample: 'Budi Santoso' },
      { key: 'material', label: 'Daftar Material', sample: '1. Tiang Beton 9m (10 btg)\n2. Besi UNP 100 (25 btg)' },
      { key: 'status', label: 'Status', sample: 'TERBIT' },
      { key: 'penandatangan', label: 'Penandatangan', sample: 'Supriyatin' },
      { key: 'jabatan', label: 'Jabatan TTD', sample: 'QC Marketing' },
      { key: 'qr', label: 'QR Verifikasi', sample: 'SJ88A2K9P1', isQr: true }
    ],
    SURAT_KELUAR: [
      { key: 'nomor', label: 'Nomor Surat', sample: '005/SK/TSE/XII/2026' },
      { key: 'jenis', label: 'Kode Jenis', sample: 'SK' },
      { key: 'tanggal', label: 'Tgl Surat', sample: '27-12-2026' },
      { key: 'kepada', label: 'Kepada Yth.', sample: 'PT Nusantara Elektrik' },
      { key: 'perihal', label: 'Perihal', sample: 'Penawaran Harga Pengadaan Panel' },
      { key: 'status', label: 'Status', sample: 'TERBIT' },
      { key: 'penandatangan', label: 'Penandatangan', sample: 'Hadi Anwar' },
      { key: 'jabatan', label: 'Jabatan TTD', sample: 'Direktur' },
      { key: 'qr', label: 'QR Verifikasi', sample: 'A1B2C3D4E5', isQr: true }
    ],
    LABEL_ARSIP: [
      { key: 'kode', label: 'Nomor Dokumen', sample: 'ARS-2026-001' },
      { key: 'nama', label: 'Judul Dokumen', sample: 'Sertifikat NIB & SIUP' },
      { key: 'sub', label: 'Jenis & Exp', sample: 'Legalitas • Exp: 31-12-2027' },
      { key: 'kategori', label: 'Klasifikasi', sample: 'RAHASIA' },
      { key: 'qr', label: 'QR Arsip', sample: 'ARS-2026-001', isQr: true }
    ],
    KARTU_KONTRAK: [
      { key: 'nomor', label: 'No. Kontrak', sample: '002/SPK/TSE/XII/2026' },
      { key: 'nama', label: 'Mitra / Pemberi', sample: 'PT PLN Persero UP3' },
      { key: 'perihal', label: 'Perihal / Jenis', sample: 'Pengadaan Tiang & Aksesoris' },
      { key: 'nilai', label: 'Nilai Kontrak', sample: 'Rp 921.347.186' },
      { key: 'berakhir', label: 'Tgl Berakhir', sample: '30-06-2027' },
      { key: 'status', label: 'Status', sample: 'AKTIF' }
    ]
  };

  function injectStudioCSS() {
    if (typeof document === 'undefined' || document.getElementById('std-studio-style')) return;
    var st = document.createElement('style');
    st.id = 'std-studio-style';
    st.textContent = ''
      + '.std-grid3{display:grid;grid-template-columns:240px minmax(320px,1fr) 255px;gap:14px;align-items:start}'
      + '@media(max-width:1080px){.std-grid3{grid-template-columns:1fr}}'
      + '.std-panel{background:rgba(13,25,38,.78);border:1px solid rgba(56,189,248,.16);border-radius:14px;padding:14px}'
      + '.std-pill-wrap{display:flex;flex-wrap:wrap;gap:6px}'
      + '.std-pill{background:rgba(15,23,42,.8);border:1px solid rgba(148,163,184,.28);color:#e2e8f0;border-radius:8px;padding:5px 9px;font-size:11.5px;font-weight:500;cursor:pointer;transition:all .15s}'
      + '.std-pill:hover{border-color:#00d4ff;color:#fff;background:rgba(0,212,255,.12)}'
      + '.std-tpl-item{display:flex;align-items:center;gap:6px;margin-bottom:6px}'
      + '.std-tpl-btn{flex:1;text-align:center;padding:8px 10px;border-radius:9px;font-size:12px;font-weight:600;border:1px solid rgba(148,163,184,.25);background:rgba(15,23,42,.7);color:#cbd5e1;cursor:pointer;transition:all .15s}'
      + '.std-tpl-btn.aktif{background:rgba(99,102,241,.28);border-color:#818cf8;color:#fff}'
      + '.std-stage-wrap{background:rgba(6,14,24,.65);border:1px solid rgba(148,163,184,.14);border-radius:12px;padding:18px;display:flex;justify-content:center;align-items:center;min-height:420px;overflow:auto}'
      + '.std-paper{position:relative;background:#fff;border-radius:6px;box-shadow:0 16px 40px rgba(0,0,0,.5);overflow:hidden;user-select:none;touch-action:none}'
      + '.std-paper-frame{position:absolute;inset:2.2%;border:2px solid #10b981;border-radius:4px;pointer-events:none}'
      + '.std-paper-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none}'
      + '.std-box{position:absolute;box-sizing:border-box;border:1.5px dashed #f43f5e;cursor:move;display:flex;align-items:flex-start;overflow:hidden;padding:2px 4px;line-height:1.25}'
      + '.std-box.aktif{border:2px solid #00d4ff;background:rgba(0,212,255,.10);z-index:5}'
      + '.std-box-txt{width:100%;white-space:pre-wrap;word-break:break-word;pointer-events:none}'
      + '.std-handle{position:absolute;right:-3px;bottom:-3px;width:9px;height:9px;background:#00d4ff;border:1px solid #0f172a;border-radius:2px;cursor:nwse-resize}'
      + '.std-prog-track{height:6px;border-radius:999px;background:rgba(148,163,184,.18);overflow:hidden;margin:10px 0 14px}'
      + '.std-prog-fill{height:100%;background:linear-gradient(90deg,#10b981,#00d4ff);width:0%;transition:width .25s ease}'
      + '.std-btn-mint{background:#6ee7b7;color:#064e3b;border:1px solid #34d399;font-weight:700}'
      + '.std-btn-mint:hover{background:#34d399;color:#022c22}'
      + '.std-btn-indigo{background:rgba(99,102,241,.28);color:#c7d2fe;border:1px solid #818cf8;font-weight:600}'
      + '.std-btn-indigo:hover{background:rgba(99,102,241,.45);color:#fff}'
      + '.std-btn-danger-soft{background:rgba(239,68,68,.16);color:#fca5a5;border:1px solid rgba(239,68,68,.4);font-weight:600;width:100%}'
      + '.std-btn-danger-soft:hover{background:rgba(239,68,68,.28);color:#fff}';
    document.head.appendChild(st);
  }

  function cariMetaJenis(id) {
    for (var i = 0; i < JENIS_LIST.length; i++) if (JENIS_LIST[i].id === id) return JENIS_LIST[i];
    return JENIS_LIST[0];
  }

  function lsKey(jenis) {
    return 'esurat_studio_progress_' + jenis;
  }

  function muatProgress(jenis) {
    try {
      var raw = localStorage.getItem(lsKey(jenis));
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function simpanProgress(jenis, obj) {
    try {
      if (!obj) localStorage.removeItem(lsKey(jenis));
      else localStorage.setItem(lsKey(jenis), JSON.stringify(obj));
    } catch (e) {}
  }

  function defaultLayoutUntuk(jenis) {
    if (jenis === 'SURAT_JALAN') {
      return [
        { key: 'static', text: 'SURAT JALAN — {{perusahaan}}', x: 5, y: 5, w: 90, h: 6, size: 3.4, color: '#0f766e', align: 'center', bold: true },
        { key: 'nomor', x: 5, y: 14, w: 48, h: 5, size: 2.6, color: '#0f172a', align: 'left', bold: true },
        { key: 'tanggal', x: 56, y: 14, w: 39, h: 5, size: 2.4, color: '#0f766e', align: 'right', bold: true },
        { key: 'kepada', x: 5, y: 22, w: 58, h: 5, size: 2.8, color: '#0f172a', align: 'left', bold: true },
        { key: 'alamat', x: 5, y: 28, w: 58, h: 7, size: 2.2, color: '#334155', align: 'left', bold: false },
        { key: 'perihal', x: 5, y: 36, w: 58, h: 6, size: 2.3, color: '#0f172a', align: 'left', bold: false },
        { key: 'material', x: 5, y: 45, w: 90, h: 28, size: 2.2, color: '#0f172a', align: 'left', bold: false },
        { key: 'penandatangan', x: 60, y: 82, w: 35, h: 5, size: 2.4, color: '#0f172a', align: 'center', bold: true },
        { key: 'qr', x: 70, y: 22, w: 24, h: 17, size: 2.2, color: '#0f172a', align: 'center', bold: false }
      ];
    }
    if (jenis === 'SURAT_KELUAR') {
      return [
        { key: 'static', text: 'SURAT RESMI — {{perusahaan}}', x: 5, y: 5, w: 90, h: 6, size: 3.4, color: '#0f766e', align: 'center', bold: true },
        { key: 'nomor', x: 5, y: 15, w: 52, h: 5, size: 2.6, color: '#0f172a', align: 'left', bold: true },
        { key: 'status', x: 60, y: 15, w: 35, h: 5, size: 2.4, color: '#0f766e', align: 'right', bold: true },
        { key: 'kepada', x: 5, y: 24, w: 60, h: 5, size: 2.8, color: '#0f172a', align: 'left', bold: true },
        { key: 'perihal', x: 5, y: 32, w: 60, h: 10, size: 2.4, color: '#334155', align: 'left', bold: false },
        { key: 'tanggal', x: 5, y: 46, w: 45, h: 5, size: 2.2, color: '#0f766e', align: 'left', bold: true },
        { key: 'penandatangan', x: 58, y: 80, w: 36, h: 5, size: 2.4, color: '#0f172a', align: 'center', bold: true },
        { key: 'qr', x: 70, y: 24, w: 24, h: 17, size: 2.2, color: '#0f172a', align: 'center', bold: false }
      ];
    }
    if (jenis === 'LABEL_ARSIP') {
      return [
        { key: 'static', text: 'ARSIP — {{perusahaan}}', x: 5, y: 6, w: 90, h: 14, size: 8.5, color: '#0f766e', align: 'center', bold: true },
        { key: 'kode', x: 5, y: 24, w: 56, h: 14, size: 7.5, color: '#0f172a', align: 'left', bold: true },
        { key: 'nama', x: 5, y: 42, w: 58, h: 22, size: 7.2, color: '#0f172a', align: 'left', bold: true },
        { key: 'sub', x: 5, y: 68, w: 58, h: 16, size: 5.8, color: '#475569', align: 'left', bold: false },
        { key: 'qr', x: 68, y: 26, w: 26, h: 54, size: 6, color: '#0f172a', align: 'center', bold: false }
      ];
    }
    return [
      { key: 'static', text: 'KARTU KONTRAK — {{perusahaan}}', x: 5, y: 6, w: 90, h: 11, size: 5.6, color: '#0f766e', align: 'center', bold: true },
      { key: 'nomor', x: 5, y: 20, w: 52, h: 10, size: 4.5, color: '#0f172a', align: 'left', bold: true },
      { key: 'status', x: 60, y: 20, w: 35, h: 10, size: 4.2, color: '#0f766e', align: 'right', bold: true },
      { key: 'nama', x: 5, y: 34, w: 90, h: 12, size: 5.2, color: '#0f172a', align: 'left', bold: true },
      { key: 'perihal', x: 5, y: 48, w: 90, h: 12, size: 4.0, color: '#475569', align: 'left', bold: false },
      { key: 'nilai', x: 5, y: 64, w: 58, h: 14, size: 5.4, color: '#0f766e', align: 'left', bold: true },
      { key: 'berakhir', x: 65, y: 66, w: 30, h: 12, size: 4.0, color: '#b91c1c', align: 'right', bold: true }
    ];
  }

  function parseLayoutJSON(raw, jenis) {
    if (!raw) return defaultLayoutUntuk(jenis);
    try {
      var parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      var arr = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.fields) ? parsed.fields : null);
      if (arr && arr.length) return arr;
    } catch (e) {}
    return defaultLayoutUntuk(jenis);
  }

  function sampleRowUntuk(jenis) {
    var list = KOLOM_KATALOG[jenis] || [];
    var o = {};
    for (var i = 0; i < list.length; i++) o[list[i].key] = list[i].sample;
    return o;
  }

  function nilaiField(item, row, vars) {
    var org = (vars && vars.perusahaan) || (window.Sesi && window.Sesi.boot && window.Sesi.boot.perusahaan && window.Sesi.boot.perusahaan.namaPerusahaan) || 'PT ABC';
    if (item.key === 'static') {
      return String(item.text || '').replace(/\{\{(perusahaan|orgName)\}\}/gi, org);
    }
    if (row && row[item.key] != null && String(row[item.key]) !== '') return String(row[item.key]);
    return '';
  }

  function kompresPNG(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Gagal membaca file gambar.')); };
      reader.onload = function (ev) {
        var img = new Image();
        img.onerror = function () { reject(new Error('File bukan gambar valid.')); };
        img.onload = function () {
          var maxW = 1100;
          var scale = img.width > maxW ? (maxW / img.width) : 1;
          var w = Math.max(200, Math.round(img.width * scale));
          var h = Math.max(200, Math.round(img.height * scale));
          var cv = document.createElement('canvas');
          cv.width = w;
          cv.height = h;
          var ctx = cv.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          var url = cv.toDataURL('image/jpeg', 0.72);
          if (url.length > 44000) url = cv.toDataURL('image/jpeg', 0.5);
          resolve(url);
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderQRPatternCanvas(ctx, text, x, y, size) {
    var n = 21;
    var cell = size / n;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = '#0f172a';
    var seed = 0;
    var s = String(text || 'ESURAT');
    for (var i = 0; i < s.length; i++) seed = (seed * 31 + s.charCodeAt(i)) >>> 0;
    function finder(ox, oy) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + ox * cell, y + oy * cell, 7 * cell, 7 * cell);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + (ox + 1) * cell, y + (oy + 1) * cell, 5 * cell, 5 * cell);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + (ox + 2) * cell, y + (oy + 2) * cell, 3 * cell, 3 * cell);
    }
    finder(0, 0);
    finder(n - 7, 0);
    finder(0, n - 7);
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if ((r < 8 && c < 8) || (r < 8 && c >= n - 8) || (r >= n - 8 && c < 8)) continue;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        if ((seed >>> 24) % 2 === 0) ctx.fillRect(x + c * cell, y + r * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }

  function buatQRHtml(val) {
    if (window.qrSvg) {
      try {
        return '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center">' + window.qrSvg(String(val || 'ESURAT'), 120) + '</div>';
      } catch (e) {}
    }
    return '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;border:2px solid #0f172a;color:#0f172a;font-size:10px;font-weight:700;background:#fff">QR</div>';
  }

  function gambarDokumenKeCanvas(canvas, ukuranMM, bgImg, layout, row, vars) {
    var pxPerMM = ukuranMM[0] < 120 ? 8 : 4.2;
    var W = Math.round((ukuranMM[0] || 210) * pxPerMM);
    var H = Math.round((ukuranMM[1] || 297) * pxPerMM);
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    if (bgImg) {
      ctx.drawImage(bgImg, 0, 0, W, H);
    } else {
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = Math.max(3, Math.round(W * 0.004));
      var pad = Math.round(Math.min(W, H) * 0.025);
      ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
    }

    for (var i = 0; i < layout.length; i++) {
      var item = layout[i];
      var x = (Number(item.x) || 0) / 100 * W;
      var y = (Number(item.y) || 0) / 100 * H;
      var w = (Number(item.w) || 40) / 100 * W;
      var h = (Number(item.h) || 8) / 100 * H;
      var val = nilaiField(item, row, vars);

      if (item.key === 'qr' || item.key === 'QR_VERIFIKASI') {
        var sq = Math.min(w, h);
        var qx = x + (w - sq) / 2;
        var qy = y + (h - sq) / 2;
        renderQRPatternCanvas(ctx, val || 'ESURAT', qx, qy, Math.max(40, sq));
        continue;
      }

      var pct = Number(item.size) || 3;
      var fsize = Math.max(10, Math.round((pct / 100) * H));
      ctx.font = (item.bold ? '700 ' : '400 ') + fsize + 'px Inter, Arial, sans-serif';
      ctx.fillStyle = item.color || '#0f172a';
      ctx.textBaseline = 'top';
      var align = item.align || 'left';
      ctx.textAlign = align;
      var tx = align === 'center' ? (x + w / 2) : (align === 'right' ? (x + w) : x);

      var lines = val.split('\n');
      var curY = y;
      for (var l = 0; l < lines.length; l++) {
        var words = lines[l].split(' ');
        var line = '';
        for (var k = 0; k < words.length; k++) {
          var test = line ? (line + ' ' + words[k]) : words[k];
          if (ctx.measureText(test).width > w && line) {
            ctx.fillText(line, tx, curY);
            curY += fsize * 1.28;
            line = words[k];
          } else {
            line = test;
          }
        }
        if (line) {
          ctx.fillText(line, tx, curY);
          curY += fsize * 1.28;
        }
      }
    }
  }

  function muatGambar(src) {
    return new Promise(function (resolve) {
      if (!src) return resolve(null);
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  R.daftar('studio-dokumen', {
    roles: ['SUPER_ADMIN', 'ADMIN'],
    muat: function () {
      return [['doc.data', { jenis: 'SURAT_JALAN' }]];
    },
    render: function (ctx) {
      injectStudioCSS();
      return window.Q('doc.data', { jenis: 'SURAT_JALAN' }).then(function (d) {
        if (ctx.basi()) return;
        d = d || {};
        var jenis = d.jenis || 'SURAT_JALAN';
        var tabs = '';
        for (var i = 0; i < JENIS_LIST.length; i++) {
          var j = JENIS_LIST[i];
          tabs += '<button type="button" class="btn btn-sm std-jenis-btn ' + (j.id === jenis ? 'btn-primary' : 'btn-secondary') + '" data-jenis="' + esc(j.id) + '">'
            + esc(j.label)
            + '</button>';
        }

        ctx.el.innerHTML = ''
          + '<div class="flex flex-wrap items-center justify-between gap-3 mb-4">'
          + '  <div>'
          + '    <h1 class="h2">Studio Dokumen &amp; Cetak Massal</h1>'
          + '    <p class="text-sm text-muted">Unggah desain PNG Canva/Corel, atur posisi data otomatis, lalu cetak massal per rentang secara bertahap.</p>'
          + '  </div>'
          + '  <div class="flex flex-wrap gap-2">' + tabs + '</div>'
          + '</div>'
          + '<div class="std-grid3 mb-4">'
          + '  <div class="std-panel">'
          + '    <div class="flex items-center justify-between gap-2 mb-3">'
          + '      <div style="font-weight:700;font-size:13.5px;line-height:1.25">Template<br><span class="text-xs text-muted" id="stdJenisShort">(SURAT JALAN)</span></div>'
          + '      <button type="button" class="btn btn-sm std-btn-mint" id="stdBtnPngBaru">+ PNG Baru</button>'
          + '      <input type="file" id="stdUploadPng" accept="image/png,image/jpeg" style="display:none" />'
          + '    </div>'
          + '    <div id="stdTplList" class="mb-4"></div>'
          + '    <div style="border-top:1px solid var(--border-subtle);padding-top:12px">'
          + '      <div class="text-xs text-muted mb-2" style="font-weight:700">Tambah Kolom Data</div>'
          + '      <div id="stdKolomPills" class="std-pill-wrap"></div>'
          + '    </div>'
          + '  </div>'
          + '  <div class="std-panel">'
          + '    <div class="flex flex-wrap items-center justify-between gap-2 mb-3">'
          + '      <div class="flex items-center gap-2">'
          + '        <button type="button" class="btn btn-secondary btn-sm" id="stdPrevData" aria-label="Data sebelumnya">&lt;</button>'
          + '        <span class="text-sm" style="font-weight:700" id="stdDataCounter">Data 0 / 0</span>'
          + '        <button type="button" class="btn btn-secondary btn-sm" id="stdNextData" aria-label="Data berikutnya">&gt;</button>'
          + '      </div>'
          + '      <div class="flex flex-wrap gap-2">'
          + '        <button type="button" class="btn btn-secondary btn-sm" id="stdBtnResetLayout">Tata Letak Bawaan</button>'
          + '        <button type="button" class="btn btn-sm std-btn-mint" id="stdBtnSimpanTpl">Simpan Template</button>'
          + '      </div>'
          + '    </div>'
          + '    <div class="std-stage-wrap">'
          + '      <div class="std-paper" id="stdPaper"></div>'
          + '    </div>'
          + '  </div>'
          + '  <div class="std-panel">'
          + '    <h3 class="h3 mb-1" style="font-size:15px">Properti Kolom</h3>'
          + '    <div class="text-xs text-muted mb-3" id="stdPropNama">Kolom: -</div>'
          + '    <div id="stdPropForm">'
          + '      <div class="form-group" id="stdPropTeksWrap" style="display:none">'
          + '        <label class="form-label">Teks Bebas</label>'
          + '        <input class="form-control" id="stdPropTeks" placeholder="Teks atau {{perusahaan}}" />'
          + '      </div>'
          + '      <div class="grid grid-2 gap-2 mb-3">'
          + '        <div><label class="form-label">Ukuran (%)</label><input type="number" step="0.2" min="1" max="30" class="form-control" id="stdPropSize" /></div>'
          + '        <div><label class="form-label">Warna</label><input type="color" class="form-control" id="stdPropColor" style="height:38px;padding:3px" /></div>'
          + '      </div>'
          + '      <div class="grid grid-2 gap-2 mb-4">'
          + '        <div><label class="form-label">Rata</label>'
          + '          <select class="form-control" id="stdPropAlign"><option value="left">Kiri</option><option value="center">Tengah</option><option value="right">Kanan</option></select>'
          + '        </div>'
          + '        <div><label class="form-label">Tebal</label>'
          + '          <select class="form-control" id="stdPropBold"><option value="0">Normal</option><option value="1">Tebal</option></select>'
          + '        </div>'
          + '      </div>'
          + '      <button type="button" class="btn btn-sm std-btn-danger-soft" id="stdBtnHapusKolom">Hapus Kolom Ini</button>'
          + '    </div>'
          + '  </div>'
          + '</div>'
          + '<div class="std-panel">'
          + '  <div class="flex flex-wrap items-center justify-between gap-2 mb-3">'
          + '    <h3 class="h3" style="font-size:15px">Generate PDF Massal per Rentang</h3>'
          + '    <span class="text-xs text-muted" id="stdTotalTersedia">0 data tersedia</span>'
          + '  </div>'
          + '  <div class="grid grid-3 gap-3 mb-2">'
          + '    <div><label class="form-label">Dari No.</label><input type="number" class="form-control" id="stdDari" min="1" value="1" /></div>'
          + '    <div><label class="form-label">Sampai No.</label><input type="number" class="form-control" id="stdSampai" min="1" value="1" /></div>'
          + '    <div><label class="form-label">Per Batch</label><input type="number" class="form-control" id="stdPerBatch" min="1" max="500" value="50" /></div>'
          + '  </div>'
          + '  <div class="text-xs text-muted" id="stdProgressInfo">Belum ada data.</div>'
          + '  <div class="std-prog-track"><div class="std-prog-fill" id="stdProgFill"></div></div>'
          + '  <div class="flex flex-wrap gap-2">'
          + '    <button type="button" class="btn btn-sm std-btn-mint" id="stdBtnCetak">Generate PDF no. 1-1</button>'
          + '    <button type="button" class="btn btn-sm std-btn-indigo" id="stdBtnSemua">Semua (1-0)</button>'
          + '    <button type="button" class="btn btn-secondary btn-sm" id="stdBtnLanjutkan" style="display:none">Lanjutkan</button>'
          + '    <button type="button" class="btn btn-secondary btn-sm" id="stdBtnUlang">Ulang dari Awal</button>'
          + '  </div>'
          + '</div>';

        ctx._stdSeed = d;
      });
    },
    afterRender: function (ctx) {
      var state = ctx && ctx._stdSeed;
      if (!state) return;

      var jenis = state.jenis || 'SURAT_JALAN';
      var ukuran = state.ukuran || cariMetaJenis(jenis).ukuran;
      var templates = state.templates || [];
      var vars = state.vars || {};
      var rows = state.rows || [];
      var tplAktif = state.template || null;
      var bgDataUrl = (tplAktif && tplAktif.filePNG) || '';
      var layout = parseLayoutJSON(tplAktif && tplAktif.layoutJSON, jenis);
      var selectedIdx = layout.length ? 0 : -1;
      var previewIdx = 0;

      var paperEl = document.getElementById('stdPaper');
      var tplListEl = document.getElementById('stdTplList');
      var pillsEl = document.getElementById('stdKolomPills');
      var jenisShortEl = document.getElementById('stdJenisShort');
      var counterEl = document.getElementById('stdDataCounter');
      var totalEl = document.getElementById('stdTotalTersedia');
      var inpDari = document.getElementById('stdDari');
      var inpSampai = document.getElementById('stdSampai');
      var inpBatch = document.getElementById('stdPerBatch');
      var progInfo = document.getElementById('stdProgressInfo');
      var progFill = document.getElementById('stdProgFill');
      var btnCetak = document.getElementById('stdBtnCetak');
      var btnSemua = document.getElementById('stdBtnSemua');
      var btnLanjut = document.getElementById('stdBtnLanjutkan');

      var propNama = document.getElementById('stdPropNama');
      var propForm = document.getElementById('stdPropForm');
      var propTeksWrap = document.getElementById('stdPropTeksWrap');
      var propTeks = document.getElementById('stdPropTeks');
      var propSize = document.getElementById('stdPropSize');
      var propColor = document.getElementById('stdPropColor');
      var propAlign = document.getElementById('stdPropAlign');
      var propBold = document.getElementById('stdPropBold');

      function dimensiKertasPx() {
        var wMM = ukuran[0] || 210;
        var hMM = ukuran[1] || 297;
        var maxW = 500;
        var maxH = 440;
        var ratio = wMM / hMM;
        var w = maxW;
        var h = Math.round(w / ratio);
        if (h > maxH) {
          h = maxH;
          w = Math.round(h * ratio);
        }
        return { w: Math.max(240, w), h: Math.max(180, h) };
      }

      function renderTemplateList() {
        if (!tplListEl) return;
        var html = '<div class="std-tpl-item">'
          + '<button type="button" class="std-tpl-btn' + (!tplAktif ? ' aktif' : '') + '" data-tpl-id="">Desain Bawaan</button>'
          + '</div>';
        for (var i = 0; i < templates.length; i++) {
          var t = templates[i];
          var isAktif = tplAktif && tplAktif.id === t.id;
          html += '<div class="std-tpl-item">'
            + '<button type="button" class="std-tpl-btn' + (isAktif ? ' aktif' : '') + '" data-tpl-id="' + esc(t.id) + '">' + esc(t.nama || 'Template') + '</button>'
            + '<button type="button" class="btn btn-secondary btn-sm std-del-tpl" data-del-tpl="' + esc(t.id) + '" title="Hapus template" style="padding:4px 8px">&times;</button>'
            + '</div>';
        }
        tplListEl.innerHTML = html;
      }

      function renderKolomPills() {
        if (!pillsEl) return;
        var list = KOLOM_KATALOG[jenis] || [];
        var html = '';
        for (var i = 0; i < list.length; i++) {
          html += '<button type="button" class="std-pill" data-add-key="' + esc(list[i].key) + '">+ ' + esc(list[i].label) + '</button>';
        }
        html += '<button type="button" class="std-pill" data-add-key="static">+ Teks Bebas</button>';
        pillsEl.innerHTML = html;
      }

      function renderProperti() {
        var item = (selectedIdx >= 0 && layout[selectedIdx]) ? layout[selectedIdx] : null;
        if (!item) {
          if (propNama) propNama.textContent = 'Pilih kolom pada kanvas';
          if (propForm) propForm.style.opacity = '0.45';
          return;
        }
        if (propForm) propForm.style.opacity = '1';
        if (propNama) propNama.textContent = 'Kolom: ' + item.key;
        if (propTeksWrap) propTeksWrap.style.display = item.key === 'static' ? 'block' : 'none';
        if (propTeks && item.key === 'static') propTeks.value = item.text || '';
        if (propSize) propSize.value = String(item.size != null ? item.size : 3);
        if (propColor) propColor.value = item.color || '#0f172a';
        if (propAlign) propAlign.value = item.align || 'left';
        if (propBold) propBold.value = item.bold ? '1' : '0';
      }

      function renderKanvas() {
        if (!paperEl) return;
        var dim = dimensiKertasPx();
        paperEl.style.width = dim.w + 'px';
        paperEl.style.height = dim.h + 'px';
        var row = rows.length ? rows[previewIdx] : sampleRowUntuk(jenis);

        var html = bgDataUrl
          ? '<img class="std-paper-bg" src="' + bgDataUrl + '" alt="Desain Template" />'
          : '<div class="std-paper-frame"></div>';

        for (var i = 0; i < layout.length; i++) {
          var f = layout[i];
          var isSel = i === selectedIdx;
          var fsPx = Math.max(9, Math.round(((Number(f.size) || 3) / 100) * dim.h));
          var val = nilaiField(f, row, vars);
          var inner = (f.key === 'qr' || f.key === 'QR_VERIFIKASI')
            ? buatQRHtml(val || 'ESURAT')
            : '<div class="std-box-txt" style="font-size:' + fsPx + 'px;color:' + esc(f.color || '#0f172a') + ';text-align:' + esc(f.align || 'left') + ';font-weight:' + (f.bold ? '700' : '400') + '">' + esc(val) + '</div>';

          html += '<div class="std-box' + (isSel ? ' aktif' : '') + '" data-box-idx="' + i + '" '
            + 'style="left:' + (Number(f.x) || 0) + '%;top:' + (Number(f.y) || 0) + '%;width:' + (Number(f.w) || 30) + '%;height:' + (Number(f.h) || 8) + '%">'
            + inner
            + '<div class="std-handle" data-resize-idx="' + i + '"></div>'
            + '</div>';
        }
        paperEl.innerHTML = html;
      }

      function sinkronRentang() {
        var n = rows.length;
        var meta = cariMetaJenis(jenis);
        if (jenisShortEl) jenisShortEl.textContent = '(' + meta.short + ')';
        if (counterEl) counterEl.textContent = 'Data ' + (n ? (previewIdx + 1) : 0) + ' / ' + n;
        if (totalEl) totalEl.textContent = n + ' data tersedia';

        var a = Math.max(1, parseInt(inpDari && inpDari.value, 10) || 1);
        var b = Math.max(a, parseInt(inpSampai && inpSampai.value, 10) || a);
        if (n > 0 && b > n) { b = n; if (inpSampai) inpSampai.value = String(b); }
        if (btnCetak) btnCetak.textContent = 'Generate PDF no. ' + a + '-' + b;
        if (btnSemua) btnSemua.textContent = 'Semua (1-' + n + ')';

        var p = muatProgress(jenis);
        var pct = (p && p.terakhir && n > 0) ? Math.min(100, Math.round((p.terakhir / n) * 100)) : 0;
        if (progFill) progFill.style.width = pct + '%';
        if (progInfo) {
          if (!n) {
            progInfo.textContent = 'Belum ada data.';
          } else if (p && p.terakhir && p.terakhir < n) {
            progInfo.textContent = 'Progres: ' + p.terakhir + ' / ' + n + ' data sudah dicetak (' + pct + '%).';
          } else if (p && p.terakhir >= n) {
            progInfo.textContent = 'Seluruh ' + n + ' data telah dicetak.';
          } else {
            progInfo.textContent = 'Siap cetak no. ' + a + ' sampai ' + b + ' dari ' + n + ' data.';
          }
        }
        if (btnLanjut) {
          if (p && p.terakhir && p.terakhir < n) {
            var batch = parseInt(inpBatch && inpBatch.value, 10) || 50;
            var na = p.terakhir + 1;
            var nb = Math.min(n, na + batch - 1);
            btnLanjut.textContent = 'Lanjutkan no. ' + na + '-' + nb;
            btnLanjut.style.display = 'inline-flex';
          } else {
            btnLanjut.style.display = 'none';
          }
        }
      }

      function renderSemua() {
        renderTemplateList();
        renderKolomPills();
        renderKanvas();
        renderProperti();
        sinkronRentang();
      }

      function muatJenis(jenisBaru) {
        window.Q('doc.data', { jenis: jenisBaru }).then(function (res) {
          jenis = res.jenis || jenisBaru;
          ukuran = res.ukuran || cariMetaJenis(jenis).ukuran;
          templates = res.templates || [];
          vars = res.vars || {};
          rows = res.rows || [];
          tplAktif = res.template || null;
          bgDataUrl = (tplAktif && tplAktif.filePNG) || '';
          layout = parseLayoutJSON(tplAktif && tplAktif.layoutJSON, jenis);
          selectedIdx = layout.length ? 0 : -1;
          previewIdx = 0;

          var btns = document.querySelectorAll('.std-jenis-btn');
          for (var i = 0; i < btns.length; i++) {
            btns[i].className = 'btn btn-sm std-jenis-btn ' + (btns[i].getAttribute('data-jenis') === jenis ? 'btn-primary' : 'btn-secondary');
          }
          var batch = parseInt(inpBatch && inpBatch.value, 10) || 50;
          if (inpDari) inpDari.value = '1';
          if (inpSampai) inpSampai.value = String(rows.length ? Math.min(batch, rows.length) : 1);
          renderSemua();
        }).catch(function (err) {
          toast((err && err.message) || 'Gagal memuat data studio.', 'error');
        });
      }

      var dragState = null;
      if (paperEl) {
        paperEl.addEventListener('pointerdown', function (e) {
          var rHandle = e.target && e.target.closest ? e.target.closest('[data-resize-idx]') : null;
          var box = e.target && e.target.closest ? e.target.closest('[data-box-idx]') : null;
          if (!box) return;
          e.preventDefault();
          var idx = parseInt((rHandle || box).getAttribute(rHandle ? 'data-resize-idx' : 'data-box-idx'), 10);
          selectedIdx = idx;
          var rect = paperEl.getBoundingClientRect();
          dragState = {
            mode: rHandle ? 'resize' : 'move',
            idx: idx,
            startX: e.clientX,
            startY: e.clientY,
            origX: Number(layout[idx].x) || 0,
            origY: Number(layout[idx].y) || 0,
            origW: Number(layout[idx].w) || 20,
            origH: Number(layout[idx].h) || 8,
            rectW: rect.width || 1,
            rectH: rect.height || 1
          };
          renderKanvas();
          renderProperti();
        });
      }
      window.addEventListener('pointermove', function (e) {
        if (!dragState || !layout[dragState.idx]) return;
        var dxPct = ((e.clientX - dragState.startX) / dragState.rectW) * 100;
        var dyPct = ((e.clientY - dragState.startY) / dragState.rectH) * 100;
        var item = layout[dragState.idx];
        if (dragState.mode === 'move') {
          item.x = Math.round(Math.max(0, Math.min(95, dragState.origX + dxPct)) * 10) / 10;
          item.y = Math.round(Math.max(0, Math.min(95, dragState.origY + dyPct)) * 10) / 10;
        } else {
          item.w = Math.round(Math.max(5, Math.min(100 - item.x, dragState.origW + dxPct)) * 10) / 10;
          item.h = Math.round(Math.max(3, Math.min(100 - item.y, dragState.origH + dyPct)) * 10) / 10;
        }
        renderKanvas();
      });
      window.addEventListener('pointerup', function () {
        dragState = null;
      });

      var jBtns = document.querySelectorAll('.std-jenis-btn');
      for (var i = 0; i < jBtns.length; i++) {
        jBtns[i].addEventListener('click', function () { muatJenis(this.getAttribute('data-jenis')); });
      }

      if (tplListEl) {
        tplListEl.addEventListener('click', function (e) {
          var delBtn = e.target && e.target.closest ? e.target.closest('[data-del-tpl]') : null;
          if (delBtn) {
            var delId = delBtn.getAttribute('data-del-tpl');
            window.T('tpl.delete', { id: delId }, { sesudah: [['doc.data', { jenis: jenis }]] }).then(function () {
              toast('Template dihapus.', 'success');
              muatJenis(jenis);
            }).catch(function (err) { toast((err && err.message) || 'Gagal menghapus template.', 'error'); });
            return;
          }
          var btn = e.target && e.target.closest ? e.target.closest('[data-tpl-id]') : null;
          if (!btn) return;
          var id = btn.getAttribute('data-tpl-id');
          tplAktif = null;
          for (var k = 0; k < templates.length; k++) if (templates[k].id === id) tplAktif = templates[k];
          bgDataUrl = (tplAktif && tplAktif.filePNG) || '';
          layout = parseLayoutJSON(tplAktif && tplAktif.layoutJSON, jenis);
          selectedIdx = layout.length ? 0 : -1;
          renderSemua();
        });
      }

      var btnPng = document.getElementById('stdBtnPngBaru');
      var upPng = document.getElementById('stdUploadPng');
      if (btnPng && upPng) btnPng.addEventListener('click', function () { upPng.click(); });
      if (upPng) {
        upPng.addEventListener('change', function () {
          var file = this.files && this.files[0];
          if (!file) return;
          kompresPNG(file).then(function (url) {
            bgDataUrl = url;
            renderKanvas();
            toast('Gambar PNG dimuat. Klik "Simpan Template" untuk menyimpannya.', 'success');
          }).catch(function (err) { toast((err && err.message) || 'Gagal memproses gambar.', 'error'); });
          this.value = '';
        });
      }

      if (pillsEl) {
        pillsEl.addEventListener('click', function (e) {
          var btn = e.target && e.target.closest ? e.target.closest('[data-add-key]') : null;
          if (!btn) return;
          var key = btn.getAttribute('data-add-key');
          var isQr = key === 'qr';
          var baru = {
            key: key,
            text: key === 'static' ? 'Teks Bebas' : undefined,
            x: 10,
            y: Math.min(80, 12 + (layout.length % 7) * 9),
            w: isQr ? 22 : 45,
            h: isQr ? 20 : 8,
            size: ukuran[1] < 100 ? 5.5 : 2.8,
            color: '#0f172a',
            align: 'left',
            bold: false
          };
          layout.push(baru);
          selectedIdx = layout.length - 1;
          renderKanvas();
          renderProperti();
        });
      }

      var btnPrev = document.getElementById('stdPrevData');
      var btnNext = document.getElementById('stdNextData');
      if (btnPrev) btnPrev.addEventListener('click', function () {
        if (!rows.length) return;
        previewIdx = (previewIdx - 1 + rows.length) % rows.length;
        renderKanvas();
        sinkronRentang();
      });
      if (btnNext) btnNext.addEventListener('click', function () {
        if (!rows.length) return;
        previewIdx = (previewIdx + 1) % rows.length;
        renderKanvas();
        sinkronRentang();
      });

      var btnReset = document.getElementById('stdBtnResetLayout');
      if (btnReset) btnReset.addEventListener('click', function () {
        layout = defaultLayoutUntuk(jenis);
        selectedIdx = layout.length ? 0 : -1;
        renderKanvas();
        renderProperti();
      });

      var btnSimpanTpl = document.getElementById('stdBtnSimpanTpl');
      if (btnSimpanTpl) {
        btnSimpanTpl.addEventListener('click', function () {
          var namaDefault = tplAktif ? tplAktif.nama : ('Template ' + cariMetaJenis(jenis).short + ' #' + (templates.length + 1));
          btnSimpanTpl.disabled = true;
          btnSimpanTpl.textContent = 'Menyimpan...';
          window.T('tpl.save', {
            id: tplAktif ? tplAktif.id : '',
            jenis: jenis,
            nama: namaDefault,
            lebarMM: ukuran[0],
            tinggiMM: ukuran[1],
            filePNG: bgDataUrl,
            layoutJSON: JSON.stringify(layout)
          }, { sesudah: [['doc.data', { jenis: jenis }]] }).then(function () {
            toast('Template & tata letak berhasil disimpan.', 'success');
            muatJenis(jenis);
          }).catch(function (err) {
            toast((err && err.message) || 'Gagal menyimpan template.', 'error');
          }).finally(function () {
            btnSimpanTpl.disabled = false;
            btnSimpanTpl.textContent = 'Simpan Template';
          });
        });
      }

      function ubahProp(prop, val) {
        if (selectedIdx < 0 || !layout[selectedIdx]) return;
        layout[selectedIdx][prop] = val;
        renderKanvas();
      }
      if (propTeks) propTeks.addEventListener('input', function () { ubahProp('text', this.value); });
      if (propSize) propSize.addEventListener('input', function () { ubahProp('size', Number(this.value) || 2.5); });
      if (propColor) propColor.addEventListener('input', function () { ubahProp('color', this.value); });
      if (propAlign) propAlign.addEventListener('change', function () { ubahProp('align', this.value); });
      if (propBold) propBold.addEventListener('change', function () { ubahProp('bold', this.value === '1'); });

      var btnHapusKolom = document.getElementById('stdBtnHapusKolom');
      if (btnHapusKolom) btnHapusKolom.addEventListener('click', function () {
        if (selectedIdx < 0 || !layout[selectedIdx]) return;
        layout.splice(selectedIdx, 1);
        selectedIdx = layout.length ? Math.min(selectedIdx, layout.length - 1) : -1;
        renderKanvas();
        renderProperti();
      });

      if (inpDari) inpDari.addEventListener('input', sinkronRentang);
      if (inpSampai) inpSampai.addEventListener('input', sinkronRentang);
      if (inpBatch) inpBatch.addEventListener('input', function () {
        var batch = Math.max(1, parseInt(this.value, 10) || 50);
        var a = Math.max(1, parseInt(inpDari && inpDari.value, 10) || 1);
        var b = rows.length ? Math.min(rows.length, a + batch - 1) : 1;
        if (inpSampai) inpSampai.value = String(b);
        sinkronRentang();
      });

      function jalankanCetak(dari, sampai) {
        if (!rows.length) return toast('Belum ada data pada jenis dokumen ini.', 'warning');
        var a = Math.max(1, dari);
        var b = Math.min(rows.length, Math.max(a, sampai));
        muatGambar(bgDataUrl).then(function (bgImg) {
          var pages = [];
          var offCv = document.createElement('canvas');
          for (var i = a - 1; i < b; i++) {
            gambarDokumenKeCanvas(offCv, ukuran, bgImg, layout, rows[i], vars);
            pages.push(offCv.toDataURL('image/png'));
          }
          simpanProgress(jenis, { terakhir: b });
          sinkronRentang();

          var win = window.open('', '_blank');
          if (!win) return toast('Izinkan pop-up browser untuk membuka PDF cetak.', 'warning');
          var imgsHtml = '';
          for (var p = 0; p < pages.length; p++) imgsHtml += '<div class="pg"><img src="' + pages[p] + '" /></div>';
          win.document.write('<!doctype html><html><head><title>Cetak Massal ' + esc(jenis) + ' (' + a + '-' + b + ')</title>'
            + '<style>@page{size:' + ukuran[0] + 'mm ' + ukuran[1] + 'mm;margin:0}body{margin:0;background:#1e293b}'
            + '.pg{width:' + ukuran[0] + 'mm;height:' + ukuran[1] + 'mm;margin:8px auto;background:#fff;page-break-after:always}'
            + '.pg img{width:100%;height:100%;display:block;object-fit:contain}'
            + '@media print{body{background:#fff}.pg{margin:0}}</style></head><body>'
            + imgsHtml + '<script>setTimeout(function(){window.print();},350);<\/script></body></html>');
          win.document.close();
        });
      }

      if (btnCetak) btnCetak.addEventListener('click', function () {
        var a = parseInt(inpDari && inpDari.value, 10) || 1;
        var b = parseInt(inpSampai && inpSampai.value, 10) || a;
        jalankanCetak(a, b);
      });
      if (btnSemua) btnSemua.addEventListener('click', function () {
        if (!rows.length) return toast('Belum ada data pada jenis dokumen ini.', 'warning');
        jalankanCetak(1, rows.length);
      });
      if (btnLanjut) btnLanjut.addEventListener('click', function () {
        var p = muatProgress(jenis);
        var batch = parseInt(inpBatch && inpBatch.value, 10) || 50;
        var a = (p && p.terakhir ? p.terakhir : 0) + 1;
        var b = Math.min(rows.length, a + batch - 1);
        if (inpDari) inpDari.value = String(a);
        if (inpSampai) inpSampai.value = String(b);
        jalankanCetak(a, b);
      });
      var btnUlang = document.getElementById('stdBtnUlang');
      if (btnUlang) btnUlang.addEventListener('click', function () {
        simpanProgress(jenis, null);
        var batch = parseInt(inpBatch && inpBatch.value, 10) || 50;
        if (inpDari) inpDari.value = '1';
        if (inpSampai) inpSampai.value = String(rows.length ? Math.min(batch, rows.length) : 1);
        sinkronRentang();
        toast('Progres rentang direset ke awal.', 'info');
      });

      var batchInit = parseInt(inpBatch && inpBatch.value, 10) || 50;
      if (inpSampai) inpSampai.value = String(rows.length ? Math.min(batchInit, rows.length) : 1);
      renderSemua();
    }
  });
})();
