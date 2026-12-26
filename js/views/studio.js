/* ============================================================================
 * e-SURAT UMKM v3.2.1 — Studio Dokumen & Cetak Massal (/gas-studio-dokumen)
 *  - Desain PNG Canva/Corel + data live (SURAT_JALAN, SURAT_KELUAR, LABEL_ARSIP, KARTU_KONTRAK)
 *  - Tata letak persentase (x, y, w, h, size, color, align, bold) pada Canvas
 *  - Generate per rentang (Dari - Sampai) + tombol "Lanjutkan" (localStorage)
 *  - Cetak PDF A4 massal langsung dari browser tanpa library eksternal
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
    { id: 'SURAT_JALAN', label: 'Surat Jalan Massal', ukuran: [210, 297] },
    { id: 'SURAT_KELUAR', label: 'Surat Keluar Resmi', ukuran: [210, 297] },
    { id: 'LABEL_ARSIP', label: 'Label Arsip & Map', ukuran: [100, 60] },
    { id: 'KARTU_KONTRAK', label: 'Kartu Kendali Kontrak', ukuran: [148, 105] }
  ];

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
    try { localStorage.setItem(lsKey(jenis), JSON.stringify(obj)); } catch (e) {}
  }

  function defaultLayout(vars) {
    var out = [];
    var y = 16;
    for (var i = 0; i < vars.length; i++) {
      var v = vars[i];
      if (v === 'QR_VERIFIKASI') {
        out.push({ key: v, label: 'QR Verifikasi', x: 76, y: 8, w: 16, h: 16, size: 11, color: '#0f172a', align: 'center', bold: false });
      } else {
        out.push({ key: v, label: v, x: 10, y: y, w: 62, h: 6, size: i === 0 ? 18 : 13, color: '#0f172a', align: 'left', bold: i === 0 });
        y += 8;
        if (y > 86) y = 86;
      }
    }
    return out;
  }

  function kompresPNG(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Gagal membaca file PNG.')); };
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
          if (url.length > 44000) {
            url = cv.toDataURL('image/jpeg', 0.5);
          }
          resolve(url);
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderQRPattern(ctx, text, x, y, size) {
    var n = 21;
    var cell = size / n;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = '#0f172a';
    var seed = 0;
    var s = String(text || 'ESURAT');
    for (var i = 0; i < s.length; i++) seed = (seed * 31 + s.charCodeAt(i)) >>> 0;

    function finder(ox, oy) {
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
        if ((seed >>> 24) % 2 === 0) {
          ctx.fillRect(x + c * cell, y + r * cell, Math.ceil(cell), Math.ceil(cell));
        }
      }
    }
  }

  function gambarDokumenKeCanvas(canvas, ukuranMM, bgImg, layout, row) {
    var pxPerMM = 4.2;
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
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 18, W - 36, H - 36);
    }

    for (var i = 0; i < layout.length; i++) {
      var item = layout[i];
      var x = (Number(item.x) || 0) / 100 * W;
      var y = (Number(item.y) || 0) / 100 * H;
      var w = (Number(item.w) || 40) / 100 * W;
      var h = (Number(item.h) || 8) / 100 * H;
      var val = (row && row[item.key] != null) ? String(row[item.key]) : ('{{' + item.key + '}}');

      if (item.key === 'QR_VERIFIKASI') {
        var sq = Math.min(w, h);
        renderQRPattern(ctx, val, x, y, Math.max(48, sq));
        continue;
      }

      var fsize = Math.max(10, Math.round((Number(item.size) || 14) * 1.35));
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
            curY += fsize * 1.3;
            line = words[k];
          } else {
            line = test;
          }
        }
        if (line) {
          ctx.fillText(line, tx, curY);
          curY += fsize * 1.3;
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
      return window.Q('doc.data', { jenis: 'SURAT_JALAN' });
    },
    render: function (ctx) {
      var d = (ctx && ctx.data) || {};
      var jenis = d.jenis || 'SURAT_JALAN';
      var tabs = '';
      for (var i = 0; i < JENIS_LIST.length; i++) {
        var j = JENIS_LIST[i];
        tabs += '<button type="button" class="btn btn-sm std-jenis-btn ' + (j.id === jenis ? 'btn-primary' : 'btn-ghost') + '" data-jenis="' + esc(j.id) + '">'
          + esc(j.label)
          + '</button>';
      }

      return ''
        + '<div class="page-head" style="margin-bottom:16px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px">'
        + '  <div>'
        + '    <h2 style="margin:0;font-size:20px;font-weight:700">Studio Dokumen &amp; Cetak Massal</h2>'
        + '    <p style="margin:4px 0 0;font-size:13px;color:var(--text-muted)">Unggah desain PNG Canva/Corel, atur posisi data otomatis, lalu cetak massal per rentang secara bertahap.</p>'
        + '  </div>'
        + '  <div style="display:flex;gap:8px;flex-wrap:wrap">' + tabs + '</div>'
        + '</div>'
        + '<div style="display:grid;grid-template-columns:minmax(300px,420px) 1fr;gap:16px;align-items:start">'
        + '  <div class="card" style="padding:16px">'
        + '    <h3 style="margin:0 0 12px;font-size:15px">1. Template Desain &amp; Rentang Cetak</h3>'
        + '    <div style="margin-bottom:10px">'
        + '      <label class="lbl">Template Tersimpan</label>'
        + '      <div style="display:flex;gap:6px">'
        + '        <select class="inp" id="stdTplSelect" style="flex:1"></select>'
        + '        <button type="button" class="btn btn-ghost btn-sm" id="stdBtnAktifkan" title="Jadikan Aktif">Aktifkan</button>'
        + '        <button type="button" class="btn btn-ghost btn-sm" id="stdBtnHapusTpl" title="Hapus Template">Hapus</button>'
        + '      </div>'
        + '    </div>'
        + '    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">'
        + '      <div><label class="lbl">Nama Template</label><input class="inp" id="stdTplNama" placeholder="Mis. Kop SJ A4" /></div>'
        + '      <div><label class="lbl">Unggah PNG/JPG</label><input type="file" class="inp" id="stdUploadPng" accept="image/png,image/jpeg" /></div>'
        + '    </div>'
        + '    <div style="display:flex;gap:8px;margin-bottom:14px">'
        + '      <button type="button" class="btn btn-primary btn-sm" id="stdBtnSimpanTpl">' + ikon('check', 14) + ' Simpan Template</button>'
        + '      <button type="button" class="btn btn-ghost btn-sm" id="stdBtnResetLayout">Reset Posisi Field</button>'
        + '    </div>'
        + '    <div style="border-top:1px solid var(--border);padding-top:12px;margin-bottom:14px">'
        + '      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">'
        + '        <span style="font-size:13px;font-weight:700">2. Posisi Field (%)</span>'
        + '        <select class="inp" id="stdAddVar" style="width:auto;padding:4px 8px;font-size:12px"></select>'
        + '      </div>'
        + '      <div id="stdFieldList" style="max-height:240px;overflow:auto;display:flex;flex-direction:column;gap:6px"></div>'
        + '    </div>'
        + '    <div style="border-top:1px solid var(--border);padding-top:12px">'
        + '      <h3 style="margin:0 0 8px;font-size:14px">3. Generate Massal per Rentang</h3>'
        + '      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:10px">'
        + '        <div><label class="lbl">Dari (#)</label><input type="number" class="inp" id="stdDari" min="1" value="1" /></div>'
        + '        <div><label class="lbl">Sampai (#)</label><input type="number" class="inp" id="stdSampai" min="1" value="10" /></div>'
        + '        <div><label class="lbl">Pratinjau (#)</label><input type="number" class="inp" id="stdPreviewIdx" min="1" value="1" /></div>'
        + '      </div>'
        + '      <div id="stdProgressInfo" style="font-size:12px;color:var(--text-muted);margin-bottom:10px"></div>'
        + '      <div style="display:flex;gap:8px;flex-wrap:wrap">'
        + '        <button type="button" class="btn btn-primary" id="stdBtnCetak">' + ikon('printer', 15) + ' Cetak Rentang (PDF)</button>'
        + '        <button type="button" class="btn btn-ghost" id="stdBtnLanjutkan" style="display:none">Lanjutkan Batch Berikutnya</button>'
        + '      </div>'
        + '    </div>'
        + '  </div>'
        + '  <div class="card" style="padding:16px">'
        + '    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">'
        + '      <h3 style="margin:0;font-size:15px">Pratinjau Langsung (<span id="stdTotalData">0</span> data tersedia)</h3>'
        + '      <span class="badge" id="stdUkuranBadge">210 x 297 mm</span>'
        + '    </div>'
        + '    <div style="background:#0b1120;border:1px solid var(--border);border-radius:12px;padding:12px;overflow:auto;display:flex;justify-content:center">'
        + '      <canvas id="stdCanvas" style="max-width:100%;height:auto;border-radius:6px;box-shadow:0 12px 30px rgba(0,0,0,.4)"></canvas>'
        + '    </div>'
        + '  </div>'
        + '</div>'
        + '<script type="application/json" id="stdSeedJson">' + esc(JSON.stringify(d)) + '</script>';
    },
    afterRender: function () {
      var seedEl = document.getElementById('stdSeedJson');
      if (!seedEl) return;
      var state;
      try { state = JSON.parse(seedEl.textContent || '{}'); } catch (e) { return; }

      var jenis = state.jenis || 'SURAT_JALAN';
      var ukuran = state.ukuran || [210, 297];
      var templates = state.templates || [];
      var vars = state.vars || [];
      var rows = state.rows || [];
      var tplAktif = state.template || null;
      var bgDataUrl = (tplAktif && tplAktif.filePNG) || '';
      var layout = [];
      try {
        layout = tplAktif && tplAktif.layoutJSON ? JSON.parse(tplAktif.layoutJSON) : defaultLayout(vars);
      } catch (e) { layout = defaultLayout(vars); }
      if (!Array.isArray(layout) || !layout.length) layout = defaultLayout(vars);

      var bgImgObj = null;
      var cv = document.getElementById('stdCanvas');
      var selTpl = document.getElementById('stdTplSelect');
      var inpNama = document.getElementById('stdTplNama');
      var inpDari = document.getElementById('stdDari');
      var inpSampai = document.getElementById('stdSampai');
      var inpPrev = document.getElementById('stdPreviewIdx');
      var totalEl = document.getElementById('stdTotalData');
      var ukEl = document.getElementById('stdUkuranBadge');
      var fieldListEl = document.getElementById('stdFieldList');
      var addVarSel = document.getElementById('stdAddVar');
      var progInfo = document.getElementById('stdProgressInfo');
      var btnLanjut = document.getElementById('stdBtnLanjutkan');

      function sinkronInfo() {
        if (totalEl) totalEl.textContent = String(rows.length);
        if (ukEl) ukEl.textContent = ukuran[0] + ' x ' + ukuran[1] + ' mm';
        if (selTpl) {
          var opt = '<option value="">-- Template Baru / Kosong --</option>';
          for (var i = 0; i < templates.length; i++) {
            var t = templates[i];
            opt += '<option value="' + esc(t.id) + '"' + (tplAktif && tplAktif.id === t.id ? ' selected' : '') + '>'
              + esc(t.nama) + (t.aktif ? ' [AKTIF]' : '') + '</option>';
          }
          selTpl.innerHTML = opt;
        }
        if (inpNama && tplAktif) inpNama.value = tplAktif.nama || '';
        if (addVarSel) {
          var vopt = '<option value="">+ Tambah Field...</option>';
          for (var v = 0; v < vars.length; v++) vopt += '<option value="' + esc(vars[v]) + '">' + esc(vars[v]) + '</option>';
          addVarSel.innerHTML = vopt;
        }
        var p = muatProgress(jenis);
        if (progInfo) {
          if (p && p.terakhir && rows.length > p.terakhir) {
            progInfo.textContent = 'Terakhir dicetak s/d #' + p.terakhir + ' dari ' + rows.length + ' data.';
            if (btnLanjut) btnLanjut.style.display = 'inline-flex';
          } else {
            progInfo.textContent = 'Total ' + rows.length + ' baris siap dicetak.';
            if (btnLanjut) btnLanjut.style.display = 'none';
          }
        }
      }

      function renderFields() {
        if (!fieldListEl) return;
        var html = '';
        for (var i = 0; i < layout.length; i++) {
          var f = layout[i];
          html += '<div style="padding:8px;border:1px solid var(--border);border-radius:8px;background:rgba(15,23,42,.35)">'
            + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">'
            + '  <b style="font-size:12px">' + esc(f.key) + '</b>'
            + '  <button type="button" class="btn btn-ghost btn-sm std-del-field" data-idx="' + i + '" style="padding:2px 6px;font-size:11px">Hapus</button>'
            + '</div>'
            + '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;font-size:11px">'
            + '  <label>X%<input type="number" class="inp std-f-inp" data-idx="' + i + '" data-prop="x" value="' + esc(String(f.x)) + '" /></label>'
            + '  <label>Y%<input type="number" class="inp std-f-inp" data-idx="' + i + '" data-prop="y" value="' + esc(String(f.y)) + '" /></label>'
            + '  <label>W%<input type="number" class="inp std-f-inp" data-idx="' + i + '" data-prop="w" value="' + esc(String(f.w)) + '" /></label>'
            + '  <label>Size<input type="number" class="inp std-f-inp" data-idx="' + i + '" data-prop="size" value="' + esc(String(f.size || 13)) + '" /></label>'
            + '</div></div>';
        }
        fieldListEl.innerHTML = html;
      }

      function gambarPreview() {
        if (!cv) return;
        var idx = Math.max(0, (parseInt(inpPrev && inpPrev.value, 10) || 1) - 1);
        var row = rows[idx] || rows[0] || {};
        gambarDokumenKeCanvas(cv, ukuran, bgImgObj, layout, row);
      }

      function muatJenis(jenisBaru) {
        window.Q('doc.data', { jenis: jenisBaru }).then(function (res) {
          jenis = res.jenis || jenisBaru;
          ukuran = res.ukuran || [210, 297];
          templates = res.templates || [];
          vars = res.vars || [];
          rows = res.rows || [];
          tplAktif = res.template || null;
          bgDataUrl = (tplAktif && tplAktif.filePNG) || '';
          try {
            layout = tplAktif && tplAktif.layoutJSON ? JSON.parse(tplAktif.layoutJSON) : defaultLayout(vars);
          } catch (e) { layout = defaultLayout(vars); }
          if (!Array.isArray(layout) || !layout.length) layout = defaultLayout(vars);
          var btns = document.querySelectorAll('.std-jenis-btn');
          for (var i = 0; i < btns.length; i++) {
            btns[i].className = 'btn btn-sm std-jenis-btn ' + (btns[i].getAttribute('data-jenis') === jenis ? 'btn-primary' : 'btn-ghost');
          }
          if (inpDari) inpDari.value = '1';
          if (inpSampai) inpSampai.value = String(Math.min(10, Math.max(1, rows.length)));
          if (inpPrev) inpPrev.value = '1';
          muatGambar(bgDataUrl).then(function (img) {
            bgImgObj = img;
            sinkronInfo();
            renderFields();
            gambarPreview();
          });
        }).catch(function (err) {
          toast((err && err.message) || 'Gagal memuat data studio.', 'err');
        });
      }

      var jBtns = document.querySelectorAll('.std-jenis-btn');
      for (var i = 0; i < jBtns.length; i++) {
        jBtns[i].addEventListener('click', function () {
          muatJenis(this.getAttribute('data-jenis'));
        });
      }

      if (selTpl) {
        selTpl.addEventListener('change', function () {
          var id = this.value;
          tplAktif = null;
          for (var i = 0; i < templates.length; i++) if (templates[i].id === id) tplAktif = templates[i];
          bgDataUrl = (tplAktif && tplAktif.filePNG) || '';
          try {
            layout = tplAktif && tplAktif.layoutJSON ? JSON.parse(tplAktif.layoutJSON) : defaultLayout(vars);
          } catch (e) { layout = defaultLayout(vars); }
          muatGambar(bgDataUrl).then(function (img) {
            bgImgObj = img;
            if (inpNama) inpNama.value = tplAktif ? (tplAktif.nama || '') : '';
            renderFields();
            gambarPreview();
          });
        });
      }

      var upPng = document.getElementById('stdUploadPng');
      if (upPng) {
        upPng.addEventListener('change', function () {
          var file = this.files && this.files[0];
          if (!file) return;
          kompresPNG(file).then(function (url) {
            bgDataUrl = url;
            return muatGambar(url);
          }).then(function (img) {
            bgImgObj = img;
            gambarPreview();
            toast('Desain latar berhasil dimuat & dikompres.', 'ok');
          }).catch(function (err) {
            toast((err && err.message) || 'Gagal memproses gambar.', 'err');
          });
        });
      }

      if (fieldListEl) {
        fieldListEl.addEventListener('input', function (e) {
          var t = e.target;
          if (!t || !t.classList.contains('std-f-inp')) return;
          var idx = parseInt(t.getAttribute('data-idx'), 10);
          var prop = t.getAttribute('data-prop');
          if (!layout[idx]) return;
          layout[idx][prop] = Number(t.value) || 0;
          gambarPreview();
        });
        fieldListEl.addEventListener('click', function (e) {
          var btn = e.target && e.target.closest ? e.target.closest('.std-del-field') : null;
          if (!btn) return;
          var idx = parseInt(btn.getAttribute('data-idx'), 10);
          layout.splice(idx, 1);
          renderFields();
          gambarPreview();
        });
      }

      if (addVarSel) {
        addVarSel.addEventListener('change', function () {
          if (!this.value) return;
          layout.push({ key: this.value, label: this.value, x: 10, y: 50, w: 50, h: 8, size: 13, color: '#0f172a', align: 'left', bold: false });
          this.value = '';
          renderFields();
          gambarPreview();
        });
      }

      var btnReset = document.getElementById('stdBtnResetLayout');
      if (btnReset) btnReset.addEventListener('click', function () {
        layout = defaultLayout(vars);
        renderFields();
        gambarPreview();
      });

      if (inpPrev) inpPrev.addEventListener('input', gambarPreview);

      var btnSimpanTpl = document.getElementById('stdBtnSimpanTpl');
      if (btnSimpanTpl) {
        btnSimpanTpl.addEventListener('click', function () {
          var nama = (inpNama && inpNama.value.trim()) || ('Template ' + jenis);
          btnSimpanTpl.disabled = true;
          window.T('tpl.save', {
            id: tplAktif ? tplAktif.id : '',
            jenis: jenis,
            nama: nama,
            lebarMM: ukuran[0],
            tinggiMM: ukuran[1],
            filePNG: bgDataUrl,
            layoutJSON: JSON.stringify(layout)
          }, { sesudah: [['tpl.list', { jenis: jenis }], ['doc.data', { jenis: jenis }]] }).then(function () {
            toast('Template disimpan.', 'ok');
            muatJenis(jenis);
          }).catch(function (err) {
            toast((err && err.message) || 'Gagal menyimpan template.', 'err');
          }).finally(function () {
            btnSimpanTpl.disabled = false;
          });
        });
      }

      var btnAktif = document.getElementById('stdBtnAktifkan');
      if (btnAktif) btnAktif.addEventListener('click', function () {
        if (!tplAktif || !tplAktif.id) return toast('Pilih template tersimpan dulu.', 'warn');
        window.T('tpl.setAktif', { id: tplAktif.id }, { sesudah: [['doc.data', { jenis: jenis }]] }).then(function () {
          toast('Template diaktifkan.', 'ok');
          muatJenis(jenis);
        }).catch(function (err) { toast((err && err.message) || 'Gagal.', 'err'); });
      });

      var btnHapusTpl = document.getElementById('stdBtnHapusTpl');
      if (btnHapusTpl) btnHapusTpl.addEventListener('click', function () {
        if (!tplAktif || !tplAktif.id) return toast('Pilih template tersimpan dulu.', 'warn');
        window.T('tpl.delete', { id: tplAktif.id }, { sesudah: [['doc.data', { jenis: jenis }]] }).then(function () {
          toast('Template dihapus.', 'ok');
          muatJenis(jenis);
        }).catch(function (err) { toast((err && err.message) || 'Gagal.', 'err'); });
      });

      function jalankanCetak(dari, sampai) {
        if (!rows.length) return toast('Belum ada data untuk dicetak.', 'warn');
        var a = Math.max(1, dari);
        var b = Math.min(rows.length, Math.max(a, sampai));
        var pages = [];
        var offCv = document.createElement('canvas');
        for (var i = a - 1; i < b; i++) {
          gambarDokumenKeCanvas(offCv, ukuran, bgImgObj, layout, rows[i]);
          pages.push(offCv.toDataURL('image/png'));
        }
        simpanProgress(jenis, { terakhir: b, ukuranBatch: (b - a + 1) });
        sinkronInfo();

        var win = window.open('', '_blank');
        if (!win) return toast('Izinkan pop-up browser untuk membuka halaman cetak.', 'warn');
        var imgsHtml = '';
        for (var p = 0; p < pages.length; p++) {
          imgsHtml += '<div class="pg"><img src="' + pages[p] + '" /></div>';
        }
        win.document.write('<!doctype html><html><head><title>Cetak Massal ' + esc(jenis) + '</title>'
          + '<style>@page{size:' + ukuran[0] + 'mm ' + ukuran[1] + 'mm;margin:0}body{margin:0;background:#1e293b}'
          + '.pg{width:' + ukuran[0] + 'mm;height:' + ukuran[1] + 'mm;margin:8px auto;background:#fff;page-break-after:always}'
          + '.pg img{width:100%;height:100%;display:block;object-fit:contain}'
          + '@media print{body{background:#fff}.pg{margin:0}}</style></head><body>'
          + imgsHtml + '<script>setTimeout(function(){window.print();},350);<\/script></body></html>');
        win.document.close();
      }

      var btnCetak = document.getElementById('stdBtnCetak');
      if (btnCetak) btnCetak.addEventListener('click', function () {
        var a = parseInt(inpDari && inpDari.value, 10) || 1;
        var b = parseInt(inpSampai && inpSampai.value, 10) || Math.min(10, rows.length || 1);
        jalankanCetak(a, b);
      });

      if (btnLanjut) btnLanjut.addEventListener('click', function () {
        var p = muatProgress(jenis);
        if (!p || !p.terakhir) return;
        var batch = p.ukuranBatch || 10;
        var a = p.terakhir + 1;
        var b = Math.min(rows.length, a + batch - 1);
        if (inpDari) inpDari.value = String(a);
        if (inpSampai) inpSampai.value = String(b);
        jalankanCetak(a, b);
      });

      muatGambar(bgDataUrl).then(function (img) {
        bgImgObj = img;
        if (inpSampai) inpSampai.value = String(Math.min(10, Math.max(1, rows.length)));
        sinkronInfo();
        renderFields();
        gambarPreview();
      });
    }
  });
})();
