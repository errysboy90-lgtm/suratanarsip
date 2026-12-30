// ============================================================================
// MODUL STITCH: Surat Masuk (List & Form) + Surat Keluar (List & Terbit/QR)
// ============================================================================
(function () {
  // Helper Dropzone Chunking 2MB (v3.2.1)
  window.renderDropzoneHtml = function (id, maxMB, existingUrl) {
    return '<div class="dropzone" id="dz-' + id + '">' +
      '<input type="file" id="file-' + id + '" class="hidden" accept=".pdf,.jpg,.jpeg,.png" />' +
      '<div class="mb-2" style="color:var(--primary)">' + window.ikon('upload', 28) + '</div>' +
      '<div class="text-sm"><b>Klik atau seret file ke sini</b></div>' +
      '<div class="text-xs text-muted mt-1">Format PDF, JPG, atau PNG (Maksimal ' + maxMB + ' MB)</div>' +
      '<div id="dz-status-' + id + '" class="mt-3 text-xs">' + (existingUrl ? '<span class="badge badge-emerald">File terlampir</span>' : '') + '</div>' +
      '</div>';
  };

  window.bindDropzone = function (id, maxMB, onDone) {
    var dz = document.getElementById('dz-' + id);
    var inp = document.getElementById('file-' + id);
    var status = document.getElementById('dz-status-' + id);
    if (!dz || !inp) return;

    function handleFile(file) {
      if (!file) return;
      var cancelFn = null;
      status.innerHTML =
        '<div class="progress-track mb-2"><div class="progress-fill" id="pf-' + id + '" style="width:5%"></div></div>' +
        '<div class="flex items-center justify-between"><span id="pt-' + id + '">Mengunggah...</span><button type="button" class="btn btn-danger btn-sm" id="pc-' + id + '">Batal</button></div>';
      window.Uploader.uploadFile(file, {
        maxMB: maxMB,
        onInit: function (c) {
          cancelFn = c;
          var cb = document.getElementById('pc-' + id);
          if (cb) cb.onclick = function (ev) { ev.stopPropagation(); if (cancelFn) cancelFn(); };
        },
        onProgress: function (pct, idx, total, eta) {
          var pf = document.getElementById('pf-' + id);
          var pt = document.getElementById('pt-' + id);
          if (pf) pf.style.width = pct + '%';
          if (pt) pt.textContent = 'Chunk ' + idx + '/' + total + ' (' + pct + '%) • ETA ' + eta + 's';
        }
      }).then(function (res) {
        status.innerHTML = '<span class="badge badge-emerald">Terunggah: ' + window.esc(file.name) + '</span>';
        onDone(res.url || res.downloadUrl);
      }).catch(function (err) {
        status.innerHTML = '<span class="badge badge-red">' + window.esc(err.message) + '</span>';
      });
    }

    dz.onclick = function () { inp.click(); };
    inp.onchange = function () { if (inp.files[0]) handleFile(inp.files[0]); };
    dz.ondragover = function (e) { e.preventDefault(); dz.classList.add('dragover'); };
    dz.ondragleave = function () { dz.classList.remove('dragover'); };
    dz.ondrop = function (e) { e.preventDefault(); dz.classList.remove('dragover'); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); };
  };

  function fmtTglId(s) {
    var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? (m[3] + '-' + m[2] + '-' + m[1]) : (s || '-');
  }

  var IKON_PRINT = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>';
  var IKON_COPY = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  var IKON_COPY_OK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

  function salinKeClipboard(teks, onOk) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(teks).then(onOk).catch(function () {
        var ta = document.createElement('textarea');
        ta.value = teks;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) { }
        document.body.removeChild(ta);
        if (onOk) onOk();
      });
    } else {
      var ta = document.createElement('textarea');
      ta.value = teks;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) { }
      document.body.removeChild(ta);
      if (onOk) onOk();
    }
  }

  function cetakSuratKeluarTunggal(r) {
    window.Q('getMasterPejabat', {}).catch(function () { return []; }).then(function (pejabatList) {
      var per = (window.Sesi.boot && window.Sesi.boot.perusahaan) || {};
      var namaPer = per.namaPerusahaan || 'PERUSAHAAN';
      var alamatPer = per.alamat || '';
      var kontakPer = [per.telepon ? 'Telp: ' + per.telepon : '', per.email ? 'Email: ' + per.email : ''].filter(Boolean).join(' | ');
      var escH = window.esc;
      var pej = (pejabatList || []).filter(function (p) { return p.id === r.pejabatTtdId; })[0] || {};
      var verUrl = location.origin + location.pathname + '#/verifikasi?code=' + (r.verificationCode || '');
      var qrHtml = r.verificationCode ? window.qrSvg(verUrl, 80) : '';
      var logoHtml = per.logoUrl ? '<img src="' + escH(per.logoUrl) + '" style="max-height:58px;max-width:70px;object-fit:contain" alt="Logo" />' : '';
      var html = '<!doctype html><html><head><meta charset="utf-8"><title>Cetak Surat ' + escH(r.nomorSurat || '') + '</title>' +
        '<style>@page{size:A4 portrait;margin:15mm;}body{font-family:Arial,Helvetica,sans-serif;font-size:11.5px;color:#000;background:#fff;margin:0;}' +
        '.kop{display:flex;justify-content:space-between;align-items:center;border-bottom:3px double #000;padding-bottom:8px;margin-bottom:16px;}' +
        '.kop-left{display:flex;align-items:center;gap:12px;}' +
        '.kop h1{margin:0 0 2px 0;font-size:16px;text-transform:uppercase;}.kop p{margin:1px 0;font-size:10px;white-space:pre-line;}' +
        '.meta{margin-bottom:18px;line-height:1.6;}.ttd{margin-top:48px;text-align:right;}.ttd-in{display:inline-block;text-align:center;min-width:200px;}</style></head><body>' +
        '<div class="kop"><div class="kop-left">' + logoHtml + '<div><h1>' + escH(namaPer) + '</h1>' + (alamatPer ? '<p>' + escH(alamatPer) + '</p>' : '') + (kontakPer ? '<p>' + escH(kontakPer) + '</p>' : '') + '</div></div>' +
        (qrHtml ? '<div style="text-align:center">' + qrHtml + '<div style="font-size:8px;font-family:monospace">' + escH(r.verificationCode) + '</div></div>' : '') + '</div>' +
        '<div class="meta"><div><b>Nomor</b> : ' + escH(r.nomorSurat || '(Draf)') + '</div>' +
        '<div><b>Tanggal</b> : ' + escH(fmtTglId(r.tanggalSurat)) + '</div>' +
        '<div><b>Kepada Yth</b> : ' + escH(r.kepada || '-') + '</div>' +
        '<div><b>Perihal</b> : ' + escH(r.perihal || '-') + '</div></div>' +
        '<div class="ttd"><div class="ttd-in">Hormat kami,<br><b>' + escH(namaPer) + '</b><br><br><br><br><b><u>' + escH(pej.namaPejabat || '____________________') + '</u></b>' +
        (pej.jabatan ? '<br><span>' + escH(pej.jabatan) + '</span>' : '') + '</div></div></body></html>';
      var w = window.open('', '_blank', 'width=900,height=700');
      if (!w) { window.Toast.show('Popup diblokir browser.', 'error'); return; }
      w.document.open(); w.document.write(html); w.document.close(); w.focus();
      setTimeout(function () { w.print(); }, 250);
    });
  }

  function parseSjDetail(r) {
    try { return JSON.parse(r.detailSj || '{}') || {}; } catch (e) { return {}; }
  }

  var NOTA_CATATAN_DEFAULT =
    '1. Barang yang sudah dibeli tidak dapat dikembalikan atau ditukar tanpa persetujuan.\n' +
    '2. Komplain kerusakan atau kekurangan barang maksimal 1x24 jam setelah barang diterima.\n' +
    '3. Nota ini merupakan bukti pembayaran yang sah.';

  function rpNota(n) {
    return 'Rp ' + Math.round(Number(n || 0)).toLocaleString('id-ID');
  }

  function cetakNotaMassal(itemsList) {
    if (!itemsList || !itemsList.length) {
      window.Toast.show('Tidak ada Surat Keluar Nota (NT) untuk dicetak.', 'error');
      return;
    }
    window.Q('getMasterPejabat', {}).catch(function () { return []; }).then(function (pejabatList) {
      var per = (window.Sesi.boot && window.Sesi.boot.perusahaan) || {};
      var namaPer = per.namaPerusahaan || 'PERUSAHAAN';
      var alamatPer = per.alamat || '';
      var kontakPer = [per.telepon ? 'Telp: ' + per.telepon : '', per.email ? 'Email: ' + per.email : ''].filter(Boolean).join(' | ');
      var escH = window.esc;
      var logoHtml = per.logoUrl ? '<img src="' + escH(per.logoUrl) + '" style="max-height:56px;max-width:72px;object-fit:contain" alt="Logo" />' : '';

      var pagesHtml = itemsList.map(function (r, pageIdx) {
        var det = parseSjDetail(r);
        var items = (det.items && det.items.length) ? det.items : [];
        var pej = (pejabatList || []).filter(function (p) { return p.id === r.pejabatTtdId; })[0] || {};
        var ttdNama = (det.penandatangan !== undefined) ? String(det.penandatangan || '').trim() : (pej.namaPejabat || '');
        var pejByName = ttdNama ? ((pejabatList || []).filter(function (p) { return p.namaPejabat === ttdNama; })[0] || {}) : {};
        var ttdJab = ttdNama ? (det.penandatanganJabatan || pejByName.jabatan || pej.jabatan || '') : '';
        var verUrl = location.origin + location.pathname + '#/verifikasi?code=' + (r.verificationCode || '');
        var qrHtml = r.verificationCode ? window.qrSvg(verUrl, 72) : '';

        var subtotal = 0;
        var rowsHtml = items.map(function (m, i) {
          var qty = Number(m.qty || 0);
          var harga = Number(m.harga || 0);
          var sub = qty * harga;
          subtotal += sub;
          return '<tr>' +
            '<td class="c">' + (i + 1) + '</td>' +
            '<td>' + escH(m.nama || '') + '</td>' +
            '<td class="c">' + escH(String(m.qty || '')) + '</td>' +
            '<td class="c">' + escH(m.satuan || '') + '</td>' +
            '<td class="r">' + (harga ? rpNota(harga) : 'Rp 0') + '</td>' +
            '<td class="r">' + (sub ? rpNota(sub) : 'Rp 0') + '</td>' +
            '</tr>';
        }).join('');
        var diskon = Number(det.diskon || 0);
        var dpUangMuka = Number(det.dpUangMuka || 0);
        var dpp = (det.dpp !== undefined && det.dpp !== '') ? Number(det.dpp || 0) : Math.max(0, subtotal - diskon - dpUangMuka);
        var dppLainnya = (det.dppLainnya !== undefined && det.dppLainnya !== '') ? Number(det.dppLainnya || 0) : Math.round((dpp * 11) / 12);
        var ppn = (det.ppn !== undefined && det.ppn !== '') ? Number(det.ppn || 0) : Math.round(dppLainnya * 0.12);
        var totalAkhir = Math.max(0, dpp + ppn);
        var rawCat = det.catatan !== undefined ? String(det.catatan) : NOTA_CATATAN_DEFAULT;
        var catLines = rawCat.split(/\r?\n/).filter(function (l) { return l.trim() !== ''; }).map(function (l) {
          return '<div>' + escH(l) + '</div>';
        }).join('');
        var transferText = String(det.infoTransfer || '').trim();
        var mengNama = String(det.mengetahuiNama || '').trim();
        var mengJab = mengNama ? String(det.mengetahuiJabatan || '').trim() : '';
        var penNama = String(det.penerima || '').trim();

        var penHtml = penNama ? '<span class="ttd-name-filled">' + escH(penNama) + '</span>' : '<span class="ttd-line-empty">&nbsp;</span>';
        var mengHtml = mengNama ? '<span class="ttd-name-filled">' + escH(mengNama) + '</span>' : '<span class="ttd-line-empty">&nbsp;</span>';
        var hormatHtml = ttdNama ? '<span class="ttd-name-filled">' + escH(ttdNama) + '</span>' : '<span class="ttd-line-empty">&nbsp;</span>';

        return '<div class="nota-page' + (pageIdx < itemsList.length - 1 ? ' page-break' : '') + '">' +
          '<div class="kop">' +
          '  <div class="kop-left">' + logoHtml + '<div><h1>' + escH(namaPer) + '</h1>' +
          (alamatPer ? '<p>' + escH(alamatPer) + '</p>' : '') +
          (kontakPer ? '<p>' + escH(kontakPer) + '</p>' : '') + '</div></div>' +
          (qrHtml ? '<div style="text-align:center">' + qrHtml + '<div style="font-size:8px;font-family:monospace">' + escH(r.verificationCode) + '</div></div>' : '') +
          '</div>' +
          '<div class="info-grid">' +
          '  <table class="info-box"><thead><tr><th colspan="2">INFORMASI TRANSAKSI</th></tr></thead><tbody>' +
          '    <tr><td class="lbl">No. Nota</td><td><b>' + escH(r.nomorSurat || '(Otomatis)') + '</b></td></tr>' +
          '    <tr><td class="lbl">Tanggal</td><td>' + escH(fmtTglId(r.tanggalSurat)) + '</td></tr>' +
          '    <tr><td class="lbl">Metode Bayar</td><td>' + escH(det.metodeBayar || '-') + '</td></tr>' +
          '    <tr><td class="lbl">Status</td><td><b>' + escH(det.statusBayar || '-') + '</b></td></tr>' +
          '  </tbody></table>' +
          '  <table class="info-box"><thead><tr><th colspan="2">DATA PEMBELI / PELANGGAN</th></tr></thead><tbody>' +
          '    <tr><td class="lbl">Nama Pembeli</td><td><b>' + escH(r.kepada || '-') + '</b></td></tr>' +
          '    <tr><td class="lbl">Alamat</td><td>' + escH(det.alamat || '-') + '</td></tr>' +
          '    <tr><td class="lbl">No. Telepon</td><td>' + escH(det.telepon || '-') + '</td></tr>' +
          '    <tr><td class="lbl">No. PO</td><td>' + escH(det.noPo || '-') + '</td></tr>' +
          '  </tbody></table>' +
          '</div>' +
          '<table class="tbl-items"><thead><tr>' +
          '  <th style="width:6%">No.</th><th style="width:39%">Nama Barang &amp; Spesifikasi</th><th style="width:12%">Qty</th><th style="width:11%">Satuan</th><th style="width:15%">Harga Satuan</th><th style="width:17%">Subtotal</th>' +
          '</tr></thead><tbody>' + rowsHtml + '</tbody></table>' +
          '<div class="bottom-grid">' +
          '  <div class="cat-col">' +
          (catLines ? '<h4>Catatan &amp; Ketentuan:</h4>' + catLines : '') +
          (transferText ? '<div class="tf-box"><b>Pembayaran via Transfer:</b>\n' + escH(transferText) + '</div>' : '') +
          '  </div>' +
          '  <div class="tot-col"><table class="tbl-tot">' +
          '    <tr><td class="k">Subtotal</td><td class="v">' + rpNota(subtotal) + '</td></tr>' +
          (diskon > 0 ? '    <tr><td class="k">Diskon</td><td class="v">' + rpNota(diskon) + '</td></tr>' : '') +
          '    <tr><td class="k">DP / Uang Muka</td><td class="v">' + rpNota(dpUangMuka) + '</td></tr>' +
          '    <tr><td class="k">DPP</td><td class="v">' + rpNota(dpp) + '</td></tr>' +
          '    <tr><td class="k">DPP Lainnya (11/12)</td><td class="v">' + rpNota(dppLainnya) + '</td></tr>' +
          '    <tr><td class="k">PPN 12%</td><td class="v">' + rpNota(ppn) + '</td></tr>' +
          '    <tr class="grand"><td>TOTAL AKHIR</td><td style="text-align:right;white-space:nowrap">' + rpNota(totalAkhir) + '</td></tr>' +
          '  </table></div>' +
          '</div>' +
          '<div class="ttd-grid">' +
          '  <div class="ttd-box"><b>Tanda Terima / Pembeli</b><div class="ttd-space"></div><div>' + penHtml + '</div></div>' +
          '  <div class="ttd-box"><b>Mengetahui</b><div class="ttd-space"></div><div>' + mengHtml + '</div>' + (mengJab ? '<div style="font-size:10px;margin-top:3px">' + escH(mengJab) + '</div>' : '') + '</div>' +
          '  <div class="ttd-box"><b>Hormat kami</b><div style="font-weight:700;margin-top:2px">' + escH(namaPer) + '</div><div class="ttd-space" style="height:44px"></div><div>' + hormatHtml + '</div>' + (ttdJab ? '<div style="font-size:10px;margin-top:3px">' + escH(ttdJab) + '</div>' : '') + '</div>' +
          '</div>' +
          '</div>';
      }).join('');

      var html = '<!doctype html><html><head><meta charset="utf-8"><title>Cetak Nota' + (itemsList.length > 1 ? ' Massal (' + itemsList.length + ')' : ' ' + escH(itemsList[0].nomorSurat || '(Draf)')) + '</title>' +
        '<style>' +
        '@page{size:A4 portrait;margin:12mm;}' +
        '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact;}' +
        'body{font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#000;background:#fff;margin:0;padding:0;}' +
        '.page-break{page-break-after:always;}' +
        '.kop{display:flex;justify-content:space-between;align-items:center;border-bottom:3px double #000;padding-bottom:8px;margin-bottom:14px;}' +
        '.kop-left{display:flex;align-items:center;gap:12px;}' +
        '.kop h1{margin:0 0 2px 0;font-size:16px;color:#000;text-transform:uppercase;}' +
        '.kop p{margin:1px 0;font-size:10px;color:#000;white-space:pre-line;}' +
        '.info-grid{display:flex;gap:14px;margin-bottom:14px;}' +
        '.info-box{flex:1;border:1px solid #000;border-collapse:collapse;width:100%;}' +
        '.info-box th{background:#fff;color:#000;text-align:left;padding:6px 8px;font-size:11px;letter-spacing:.3px;border-bottom:1.5px solid #000;font-weight:700;}' +
        '.info-box td{padding:5px 8px;border-bottom:1px solid #000;font-size:11px;color:#000;}' +
        '.info-box td.lbl{width:38%;color:#000;border-right:1px solid #000;}' +
        '.tbl-items{width:100%;border-collapse:collapse;margin-bottom:14px;}' +
        '.tbl-items thead th{background:#fff;color:#000;padding:7px 8px;font-size:11px;border:1px solid #000;border-bottom:2px solid #000;font-weight:700;}' +
        '.tbl-items tbody td{padding:6px 8px;border:1px solid #000;height:26px;color:#000;background:#fff;}' +
        '.c{text-align:center;}.r{text-align:right;white-space:nowrap;}' +
        '.bottom-grid{display:flex;gap:16px;align-items:flex-start;margin-bottom:26px;}' +
        '.cat-col{flex:1.15;font-size:10.5px;line-height:1.5;color:#000;}' +
        '.cat-col h4{margin:0 0 4px 0;font-size:11px;color:#000;}' +
        '.tf-box{margin-top:8px;border:1px solid #000;padding:7px 9px;background:#fff;font-size:10.5px;white-space:pre-line;}' +
        '.tot-col{flex:0.9;}' +
        '.tbl-tot{width:100%;border-collapse:collapse;}' +
        '.tbl-tot td{padding:6px 10px;border:1px solid #000;font-size:11px;background:#fff;color:#000;}' +
        '.tbl-tot td.k{font-weight:700;width:48%;}' +
        '.tbl-tot td.v{text-align:right;font-weight:600;white-space:nowrap;}' +
        '.tbl-tot tr.grand td{background:#fff;color:#000;font-size:12.5px;font-weight:700;border-top:2px solid #000;padding:8px 10px;}' +
        '.ttd-grid{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-top:22px;padding:0 10px;}' +
        '.ttd-box{flex:1;text-align:center;font-size:11px;color:#000;}' +
        '.ttd-space{height:58px;}' +
        '.ttd-name-filled{display:inline-block;padding:0 2px 2px 2px;border-bottom:1px solid #000;font-weight:700;}' +
        '.ttd-line-empty{display:inline-block;width:150px;border-bottom:1px solid #000;}' +
        '</style></head><body>' + pagesHtml + '</body></html>';

      var w = window.open('', '_blank', 'width=920,height=740');
      if (!w) { window.Toast.show('Popup diblokir browser. Izinkan pop-up untuk mencetak Nota.', 'error'); return; }
      w.document.open(); w.document.write(html); w.document.close(); w.focus();
      setTimeout(function () { w.print(); }, 250);
    });
  }

  function cetakNota(r) {
    cetakNotaMassal([r]);
  }

  function cetakSuratJalanMassal(items) {
    if (!items || !items.length) {
      window.Toast.show('Tidak ada Surat Jalan (SJ) untuk dicetak.', 'error');
      return;
    }
    window.Q('getMasterPejabat', {}).catch(function () { return []; }).then(function (pejabatList) {
      var per = (window.Sesi.boot && window.Sesi.boot.perusahaan) || {};
      var namaPer = per.namaPerusahaan || 'PERUSAHAAN';
      var alamatPer = per.alamat || '';
      var kontakPer = [per.telepon ? 'Telp: ' + per.telepon : '', per.email ? 'Email: ' + per.email : ''].filter(Boolean).join(' | ');
      var escH = window.esc;
      var pMap = {};
      (pejabatList || []).forEach(function (p) { pMap[p.id] = p; });

      var pagesHtml = items.map(function (r, idx) {
        var det = parseSjDetail(r);
        var mats = (det.items && det.items.length) ? det.items : [];
        var pej = pMap[r.pejabatTtdId] || {};
        var verUrl = location.origin + location.pathname + '#/verifikasi?code=' + (r.verificationCode || '');
        var qrHtml = r.verificationCode ? window.qrSvg(verUrl, 74) : '';
        var matRows = mats.map(function (m, i) {
          return '<tr>' +
            '<td class="c">' + (i + 1) + '</td>' +
            '<td>' + escH(m.nama || '-') + '</td>' +
            '<td class="c">' + escH(m.qty || '-') + '</td>' +
            '<td class="c">' + escH(m.satuan || '-') + '</td>' +
            '<td>' + escH(m.ket || '-') + '</td>' +
            '</tr>';
        }).join('') || '<tr><td colspan="5" class="c">' + escH(r.perihal || 'Pengiriman material sesuai surat jalan') + '</td></tr>';

        var hormatNama = det.penandatangan || '';
        var pejByName = (pejabatList || []).filter(function (p) { return p.namaPejabat === hormatNama; })[0] || {};
        var hormatJab = det.penandatanganJabatan || pejByName.jabatan || (hormatNama ? pej.jabatan : '') || '';
        var logoHtml = per.logoUrl ? '<img src="' + escH(per.logoUrl) + '" class="kop-logo" alt="Logo" />' : '';
        var penerimaHtml = det.penerimaNama ? '<b><u>' + escH(det.penerimaNama) + '</u></b>' : '____________________';
        var mengetahuiHtml = det.mengetahuiNama
          ? '<b><u>' + escH(det.mengetahuiNama) + '</u></b>' + (det.mengetahuiJabatan ? '<br><span>' + escH(det.mengetahuiJabatan) + '</span>' : '')
          : '____________________';
        var hormatHtml = hormatNama
          ? '<b><u>' + escH(hormatNama) + '</u></b>' + (hormatJab ? '<br><span>' + escH(hormatJab) + '</span>' : '')
          : '____________________';

        return '<div class="sj-page' + (idx < items.length - 1 ? ' page-break' : '') + '">' +
          '<div class="kop"><div class="kop-left">' + logoHtml + '<div><h1>' + escH(namaPer) + '</h1>' +
          (alamatPer ? '<p>' + escH(alamatPer) + '</p>' : '') +
          (kontakPer ? '<p>' + escH(kontakPer) + '</p>' : '') +
          '</div></div>' + (qrHtml ? '<div class="qr">' + qrHtml + '<div class="qrc">' + escH(r.verificationCode) + '</div></div>' : '') +
          '</div>' +
          '<div class="judul"><h2>SURAT JALAN</h2><div class="nosj">Nomor: <b>' + escH(r.nomorSurat || '(DRAF)') + '</b></div></div>' +
          '<table class="info"><tr>' +
          '<td style="width:55%">' +
          '<div><b>Kepada Yth:</b> ' + escH(r.kepada || '-') + '</div>' +
          (det.alamat ? '<div><b>Alamat:</b> ' + escH(det.alamat) + '</div>' : '') +
          '<div><b>Perihal:</b> ' + escH(r.perihal || '-') + '</div>' +
          '</td>' +
          '<td style="width:45%">' +
          '<div><b>Tanggal:</b> ' + escH(fmtTglId(r.tanggalSurat)) + '</div>' +
          (det.kendaraan ? '<div><b>No. Kendaraan:</b> ' + escH(det.kendaraan) + '</div>' : '') +
          (det.driver ? '<div><b>Driver / Ekspedisi:</b> ' + escH(det.driver) + '</div>' : '') +
          '</td></tr></table>' +
          '<table class="mat"><thead><tr>' +
          '<th style="width:6%">No</th><th style="width:44%">Nama Material / Barang</th><th style="width:12%">Qty</th><th style="width:14%">Satuan</th><th style="width:24%">Keterangan</th>' +
          '</tr></thead><tbody>' + matRows + '</tbody></table>' +
          '<table class="ttd"><tr>' +
          '<td>Penerima<br><br><br><br><br>' + penerimaHtml + '</td>' +
          '<td>Mengetahui<br><br><br><br><br>' + mengetahuiHtml + '</td>' +
          '<td>Hormat kami<br><b>' + escH(namaPer) + '</b><br><br><br><br>' + hormatHtml + '</td>' +
          '</tr></table>' +
          '</div>';
      }).join('');

      var html = '<!doctype html><html><head><meta charset="utf-8"><title>Cetak Surat Jalan (Mail Merge)</title>' +
        '<style>' +
        '@page{size:A4 portrait;margin:12mm;}' +
        '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact;}' +
        'body{font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#000;background:#fff;margin:0;padding:0;}' +
        '.page-break{page-break-after:always;}' +
        '.kop{display:flex;justify-content:space-between;align-items:center;border-bottom:3px double #000;padding-bottom:8px;margin-bottom:10px;}' +
        '.kop-left{display:flex;align-items:center;gap:12px;}' +
        '.kop-logo{max-height:58px;max-width:70px;object-fit:contain;}' +
        '.kop h1{margin:0 0 2px 0;font-size:16px;text-transform:uppercase;}' +
        '.kop p{margin:1px 0;font-size:10px;white-space:pre-line;}' +
        '.qr{text-align:center;}.qrc{font-family:"Courier New",monospace;font-size:8px;margin-top:2px;}' +
        '.judul{text-align:center;margin:8px 0 12px 0;}' +
        '.judul h2{margin:0;font-size:14px;text-decoration:underline;letter-spacing:1px;}' +
        '.nosj{font-size:11px;margin-top:3px;font-family:"Courier New",monospace;}' +
        'table.info{width:100%;border-collapse:collapse;margin-bottom:10px;font-size:10.5px;}' +
        'table.info td{vertical-align:top;padding:3px 4px;}' +
        'table.mat{width:100%;border-collapse:collapse;table-layout:fixed;margin-bottom:18px;border:1.5px solid #000;}' +
        'table.mat th,table.mat td{border:1px solid #000;padding:5px 6px;word-wrap:break-word;}' +
        'table.mat th:first-child,table.mat td:first-child{border-left:1.5px solid #000;}' +
        'table.mat th:last-child,table.mat td:last-child{border-right:1.5px solid #000;}' +
        'table.mat th{text-align:center;font-size:10px;text-transform:uppercase;}' +
        '.c{text-align:center;}' +
        'table.ttd{width:100%;border-collapse:collapse;margin-top:24px;text-align:center;font-size:10.5px;}' +
        'table.ttd td{width:33.33%;vertical-align:top;}' +
        '</style></head><body>' + pagesHtml + '</body></html>';

      var w = window.open('', '_blank', 'width=900,height=700');
      if (!w) { window.Toast.show('Popup diblokir browser. Izinkan popup untuk mencetak Surat Jalan.', 'error'); return; }
      w.document.open();
      w.document.write(html);
      w.document.close();
      w.focus();
      setTimeout(function () { w.print(); }, 250);
    });
  }

  function cetakTerpilihGabungan(selectedList) {
    if (!selectedList || !selectedList.length) {
      window.Toast.show('Centang minimal 1 surat pada kolom Pilih untuk dicetak sekaligus.', 'error');
      return;
    }
    var onlySj = selectedList.every(function (r) { return r.kodeJenis === 'SJ'; });
    if (onlySj) { cetakSuratJalanMassal(selectedList); return; }
    var onlyNt = selectedList.every(function (r) { return r.kodeJenis === 'NT'; });
    if (onlyNt) { cetakNotaMassal(selectedList); return; }

    window.Q('getMasterPejabat', {}).catch(function () { return []; }).then(function (pejabatList) {
      var per = (window.Sesi.boot && window.Sesi.boot.perusahaan) || {};
      var namaPer = per.namaPerusahaan || 'PERUSAHAAN';
      var alamatPer = per.alamat || '';
      var kontakPer = [per.telepon ? 'Telp: ' + per.telepon : '', per.email ? 'Email: ' + per.email : ''].filter(Boolean).join(' | ');
      var escH = window.esc;
      var pMap = {};
      (pejabatList || []).forEach(function (p) { pMap[p.id] = p; });
      var logoHtml = per.logoUrl ? '<img src="' + escH(per.logoUrl) + '" class="kop-logo" alt="Logo" />' : '';

      var pagesHtml = selectedList.map(function (r, idx) {
        var brk = idx < selectedList.length - 1 ? ' page-break' : '';
        var verUrl = location.origin + location.pathname + '#/verifikasi?code=' + (r.verificationCode || '');
        var qrHtml = r.verificationCode ? window.qrSvg(verUrl, 74) : '';
        var pej = pMap[r.pejabatTtdId] || {};

        if (r.kodeJenis === 'SJ') {
          var detSj = parseSjDetail(r);
          var mats = (detSj.items && detSj.items.length) ? detSj.items : [];
          var matRows = mats.map(function (m, i) {
            return '<tr><td class="c">' + (i + 1) + '</td><td>' + escH(m.nama || '-') + '</td><td class="c">' + escH(m.qty || '-') + '</td><td class="c">' + escH(m.satuan || '-') + '</td><td>' + escH(m.ket || '-') + '</td></tr>';
          }).join('') || '<tr><td colspan="5" class="c">' + escH(r.perihal || 'Pengiriman material sesuai surat jalan') + '</td></tr>';
          var hormatNama = detSj.penandatangan || '';
          var pejByName = (pejabatList || []).filter(function (p) { return p.namaPejabat === hormatNama; })[0] || {};
          var hormatJab = detSj.penandatanganJabatan || pejByName.jabatan || (hormatNama ? pej.jabatan : '') || '';
          var penerimaHtml = detSj.penerimaNama ? '<b><u>' + escH(detSj.penerimaNama) + '</u></b>' : '____________________';
          var mengetahuiHtml = detSj.mengetahuiNama
            ? '<b><u>' + escH(detSj.mengetahuiNama) + '</u></b>' + (detSj.mengetahuiJabatan ? '<br><span>' + escH(detSj.mengetahuiJabatan) + '</span>' : '')
            : '____________________';
          var hormatHtml = hormatNama
            ? '<b><u>' + escH(hormatNama) + '</u></b>' + (hormatJab ? '<br><span>' + escH(hormatJab) + '</span>' : '')
            : '____________________';
          return '<div class="doc-sj' + brk + '">' +
            '<div class="kop"><div class="kop-left">' + logoHtml + '<div><h1>' + escH(namaPer) + '</h1>' + (alamatPer ? '<p>' + escH(alamatPer) + '</p>' : '') + (kontakPer ? '<p>' + escH(kontakPer) + '</p>' : '') + '</div></div>' + (qrHtml ? '<div class="qr">' + qrHtml + '<div class="qrc">' + escH(r.verificationCode) + '</div></div>' : '') + '</div>' +
            '<div class="judul"><h2>SURAT JALAN</h2><div class="nosj">Nomor: <b>' + escH(r.nomorSurat || '(DRAF)') + '</b></div></div>' +
            '<table class="info"><tr><td style="width:55%"><div><b>Kepada Yth:</b> ' + escH(r.kepada || '-') + '</div>' + (detSj.alamat ? '<div><b>Alamat:</b> ' + escH(detSj.alamat) + '</div>' : '') + '<div><b>Perihal:</b> ' + escH(r.perihal || '-') + '</div></td>' +
            '<td style="width:45%"><div><b>Tanggal:</b> ' + escH(fmtTglId(r.tanggalSurat)) + '</div>' + (detSj.kendaraan ? '<div><b>No. Kendaraan:</b> ' + escH(detSj.kendaraan) + '</div>' : '') + (detSj.driver ? '<div><b>Driver / Ekspedisi:</b> ' + escH(detSj.driver) + '</div>' : '') + '</td></tr></table>' +
            '<table class="mat"><thead><tr><th style="width:6%">No</th><th style="width:44%">Nama Material / Barang</th><th style="width:12%">Qty</th><th style="width:14%">Satuan</th><th style="width:24%">Keterangan</th></tr></thead><tbody>' + matRows + '</tbody></table>' +
            '<table class="ttd-sj"><tr><td>Penerima<br><br><br><br><br>' + penerimaHtml + '</td><td>Mengetahui<br><br><br><br><br>' + mengetahuiHtml + '</td><td>Hormat kami<br><b>' + escH(namaPer) + '</b><br><br><br><br>' + hormatHtml + '</td></tr></table>' +
            '</div>';
        }

        if (r.kodeJenis === 'NT') {
          var detNt = parseSjDetail(r);
          var items = (detNt.items && detNt.items.length) ? detNt.items : [];
          var ttdNama = (detNt.penandatangan !== undefined) ? String(detNt.penandatangan || '').trim() : (pej.namaPejabat || '');
          var pejNt = ttdNama ? ((pejabatList || []).filter(function (p) { return p.namaPejabat === ttdNama; })[0] || {}) : {};
          var ttdJab = ttdNama ? (detNt.penandatanganJabatan || pejNt.jabatan || pej.jabatan || '') : '';
          var subtotal = 0;
          var rowsHtml = items.map(function (m, i) {
            var q = Number(m.qty || 0), h = Number(m.harga || 0), sub = q * h;
            subtotal += sub;
            return '<tr><td class="c">' + (i + 1) + '</td><td>' + escH(m.nama || '') + '</td><td class="c">' + escH(String(m.qty || '')) + '</td><td class="c">' + escH(m.satuan || '') + '</td><td class="r">' + (h ? rpNota(h) : 'Rp 0') + '</td><td class="r">' + (sub ? rpNota(sub) : 'Rp 0') + '</td></tr>';
          }).join('');
          var diskon = Number(detNt.diskon || 0);
          var dpUangMuka = Number(detNt.dpUangMuka || 0);
          var dpp = (detNt.dpp !== undefined && detNt.dpp !== '') ? Number(detNt.dpp || 0) : Math.max(0, subtotal - diskon - dpUangMuka);
          var dppLainnya = (detNt.dppLainnya !== undefined && detNt.dppLainnya !== '') ? Number(detNt.dppLainnya || 0) : Math.round((dpp * 11) / 12);
          var ppn = (detNt.ppn !== undefined && detNt.ppn !== '') ? Number(detNt.ppn || 0) : Math.round(dppLainnya * 0.12);
          var totalAkhir = Math.max(0, dpp + ppn);
          var rawCat = detNt.catatan !== undefined ? String(detNt.catatan) : NOTA_CATATAN_DEFAULT;
          var catLines = rawCat.split(/\r?\n/).filter(function (l) { return l.trim() !== ''; }).map(function (l) { return '<div>' + escH(l) + '</div>'; }).join('');
          var transferText = String(detNt.infoTransfer || '').trim();
          var mengNama = String(detNt.mengetahuiNama || '').trim();
          var mengJab = mengNama ? String(detNt.mengetahuiJabatan || '').trim() : '';
          var penNama = String(detNt.penerima || '').trim();
          var penHtml = penNama ? '<span class="ttd-name-filled">' + escH(penNama) + '</span>' : '<span class="ttd-line-empty">&nbsp;</span>';
          var mengHtml = mengNama ? '<span class="ttd-name-filled">' + escH(mengNama) + '</span>' : '<span class="ttd-line-empty">&nbsp;</span>';
          var hormatNtHtml = ttdNama ? '<span class="ttd-name-filled">' + escH(ttdNama) + '</span>' : '<span class="ttd-line-empty">&nbsp;</span>';
          return '<div class="doc-nt' + brk + '">' +
            '<div class="kop"><div class="kop-left">' + logoHtml + '<div><h1>' + escH(namaPer) + '</h1>' + (alamatPer ? '<p>' + escH(alamatPer) + '</p>' : '') + (kontakPer ? '<p>' + escH(kontakPer) + '</p>' : '') + '</div></div>' + (qrHtml ? '<div class="qr">' + qrHtml + '<div class="qrc">' + escH(r.verificationCode) + '</div></div>' : '') + '</div>' +
            '<div class="info-grid">' +
            '  <table class="info-box"><thead><tr><th colspan="2">INFORMASI TRANSAKSI</th></tr></thead><tbody>' +
            '    <tr><td class="lbl">No. Nota</td><td><b>' + escH(r.nomorSurat || '(Otomatis)') + '</b></td></tr>' +
            '    <tr><td class="lbl">Tanggal</td><td>' + escH(fmtTglId(r.tanggalSurat)) + '</td></tr>' +
            '    <tr><td class="lbl">Metode Bayar</td><td>' + escH(detNt.metodeBayar || '-') + '</td></tr>' +
            '    <tr><td class="lbl">Status</td><td><b>' + escH(detNt.statusBayar || '-') + '</b></td></tr>' +
            '  </tbody></table>' +
            '  <table class="info-box"><thead><tr><th colspan="2">DATA PEMBELI / PELANGGAN</th></tr></thead><tbody>' +
            '    <tr><td class="lbl">Nama Pembeli</td><td><b>' + escH(r.kepada || '-') + '</b></td></tr>' +
            '    <tr><td class="lbl">Alamat</td><td>' + escH(detNt.alamat || '-') + '</td></tr>' +
            '    <tr><td class="lbl">No. Telepon</td><td>' + escH(detNt.telepon || '-') + '</td></tr>' +
            '    <tr><td class="lbl">No. PO</td><td>' + escH(detNt.noPo || '-') + '</td></tr>' +
            '  </tbody></table>' +
            '</div>' +
            '<table class="tbl-items"><thead><tr><th style="width:6%">No.</th><th style="width:39%">Nama Barang &amp; Spesifikasi</th><th style="width:12%">Qty</th><th style="width:11%">Satuan</th><th style="width:15%">Harga Satuan</th><th style="width:17%">Subtotal</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>' +
            '<div class="bottom-grid">' +
            '  <div class="cat-col">' + (catLines ? '<h4>Catatan &amp; Ketentuan:</h4>' + catLines : '') + (transferText ? '<div class="tf-box"><b>Pembayaran via Transfer:</b>\n' + escH(transferText) + '</div>' : '') + '</div>' +
            '  <div class="tot-col"><table class="tbl-tot">' +
            '    <tr><td class="k">Subtotal</td><td class="v">' + rpNota(subtotal) + '</td></tr>' +
            (diskon > 0 ? '    <tr><td class="k">Diskon</td><td class="v">' + rpNota(diskon) + '</td></tr>' : '') +
            '    <tr><td class="k">DP / Uang Muka</td><td class="v">' + rpNota(dpUangMuka) + '</td></tr>' +
            '    <tr><td class="k">DPP</td><td class="v">' + rpNota(dpp) + '</td></tr>' +
            '    <tr><td class="k">DPP Lainnya (11/12)</td><td class="v">' + rpNota(dppLainnya) + '</td></tr>' +
            '    <tr><td class="k">PPN 12%</td><td class="v">' + rpNota(ppn) + '</td></tr>' +
            '    <tr class="grand"><td>TOTAL AKHIR</td><td style="text-align:right;white-space:nowrap">' + rpNota(totalAkhir) + '</td></tr>' +
            '  </table></div>' +
            '</div>' +
            '<div class="ttd-grid">' +
            '  <div class="ttd-box"><b>Tanda Terima / Pembeli</b><div class="ttd-space"></div><div>' + penHtml + '</div></div>' +
            '  <div class="ttd-box"><b>Mengetahui</b><div class="ttd-space"></div><div>' + mengHtml + '</div>' + (mengJab ? '<div style="font-size:10px;margin-top:3px">' + escH(mengJab) + '</div>' : '') + '</div>' +
            '  <div class="ttd-box"><b>Hormat kami</b><div style="font-weight:700;margin-top:2px">' + escH(namaPer) + '</div><div class="ttd-space" style="height:44px"></div><div>' + hormatNtHtml + '</div>' + (ttdJab ? '<div style="font-size:10px;margin-top:3px">' + escH(ttdJab) + '</div>' : '') + '</div>' +
            '</div>' +
            '</div>';
        }

        return '<div class="doc-umum' + brk + '">' +
          '<div class="kop"><div class="kop-left">' + logoHtml + '<div><h1>' + escH(namaPer) + '</h1>' + (alamatPer ? '<p>' + escH(alamatPer) + '</p>' : '') + (kontakPer ? '<p>' + escH(kontakPer) + '</p>' : '') + '</div></div>' + (qrHtml ? '<div class="qr">' + qrHtml + '<div class="qrc">' + escH(r.verificationCode) + '</div></div>' : '') + '</div>' +
          '<div class="meta-umum"><div><b>Nomor</b> : ' + escH(r.nomorSurat || '(Draf)') + '</div><div><b>Tanggal</b> : ' + escH(fmtTglId(r.tanggalSurat)) + '</div><div><b>Kepada Yth</b> : ' + escH(r.kepada || '-') + '</div><div><b>Perihal</b> : ' + escH(r.perihal || '-') + '</div></div>' +
          '<div class="ttd-umum"><div class="ttd-umum-in">Hormat kami,<br><b>' + escH(namaPer) + '</b><br><br><br><br><b><u>' + escH(pej.namaPejabat || '____________________') + '</u></b>' + (pej.jabatan ? '<br><span>' + escH(pej.jabatan) + '</span>' : '') + '</div></div>' +
          '</div>';
      }).join('');

      var html = '<!doctype html><html><head><meta charset="utf-8"><title>Cetak Surat Terpilih (' + selectedList.length + ' Dokumen)</title>' +
        '<style>' +
        '@page{size:A4 portrait;margin:12mm;}' +
        '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact;}' +
        'body{font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#000;background:#fff;margin:0;padding:0;}' +
        '.page-break{page-break-after:always;}' +
        '.kop{display:flex;justify-content:space-between;align-items:center;border-bottom:3px double #000;padding-bottom:8px;margin-bottom:12px;}' +
        '.kop-left{display:flex;align-items:center;gap:12px;}' +
        '.kop-logo{max-height:58px;max-width:72px;object-fit:contain;}' +
        '.kop h1{margin:0 0 2px 0;font-size:16px;color:#000;text-transform:uppercase;}' +
        '.kop p{margin:1px 0;font-size:10px;color:#000;white-space:pre-line;}' +
        '.qr{text-align:center;}.qrc{font-family:"Courier New",monospace;font-size:8px;margin-top:2px;}' +
        '.c{text-align:center;}.r{text-align:right;white-space:nowrap;}' +
        '.doc-sj .judul{text-align:center;margin:8px 0 12px 0;}.doc-sj .judul h2{margin:0;font-size:14px;text-decoration:underline;letter-spacing:1px;}.doc-sj .nosj{font-size:11px;margin-top:3px;font-family:"Courier New",monospace;}' +
        '.doc-sj table.info{width:100%;border-collapse:collapse;margin-bottom:10px;font-size:10.5px;}.doc-sj table.info td{vertical-align:top;padding:3px 4px;}' +
        '.doc-sj table.mat{width:100%;border-collapse:collapse;table-layout:fixed;margin-bottom:18px;border:1.5px solid #000;}.doc-sj table.mat th,.doc-sj table.mat td{border:1px solid #000;padding:5px 6px;word-wrap:break-word;}.doc-sj table.mat th:first-child,.doc-sj table.mat td:first-child{border-left:1.5px solid #000;}.doc-sj table.mat th:last-child,.doc-sj table.mat td:last-child{border-right:1.5px solid #000;}.doc-sj table.mat th{text-align:center;font-size:10px;text-transform:uppercase;}' +
        '.doc-sj table.ttd-sj{width:100%;border-collapse:collapse;margin-top:24px;text-align:center;font-size:10.5px;}.doc-sj table.ttd-sj td{width:33.33%;vertical-align:top;}' +
        '.doc-nt .info-grid{display:flex;gap:14px;margin-bottom:14px;}.doc-nt .info-box{flex:1;border:1px solid #000;border-collapse:collapse;width:100%;}.doc-nt .info-box th{background:#fff;color:#000;text-align:left;padding:6px 8px;font-size:11px;border-bottom:1.5px solid #000;font-weight:700;}.doc-nt .info-box td{padding:5px 8px;border-bottom:1px solid #000;font-size:11px;color:#000;}.doc-nt .info-box td.lbl{width:38%;border-right:1px solid #000;}' +
        '.doc-nt .tbl-items{width:100%;border-collapse:collapse;margin-bottom:14px;}.doc-nt .tbl-items thead th{background:#fff;color:#000;padding:7px 8px;font-size:11px;border:1px solid #000;border-bottom:2px solid #000;font-weight:700;}.doc-nt .tbl-items tbody td{padding:6px 8px;border:1px solid #000;height:26px;color:#000;background:#fff;}' +
        '.doc-nt .bottom-grid{display:flex;gap:16px;align-items:flex-start;margin-bottom:26px;}.doc-nt .cat-col{flex:1.15;font-size:10.5px;line-height:1.5;}.doc-nt .cat-col h4{margin:0 0 4px 0;font-size:11px;}.doc-nt .tf-box{margin-top:8px;border:1px solid #000;padding:7px 9px;background:#fff;font-size:10.5px;white-space:pre-line;}.doc-nt .tot-col{flex:0.9;}.doc-nt .tbl-tot{width:100%;border-collapse:collapse;}.doc-nt .tbl-tot td{padding:6px 10px;border:1px solid #000;font-size:11px;background:#fff;color:#000;}.doc-nt .tbl-tot td.k{font-weight:700;width:48%;}.doc-nt .tbl-tot td.v{text-align:right;font-weight:600;white-space:nowrap;}.doc-nt .tbl-tot tr.grand td{font-size:12.5px;font-weight:700;border-top:2px solid #000;padding:8px 10px;}' +
        '.doc-nt .ttd-grid{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-top:22px;padding:0 10px;}.doc-nt .ttd-box{flex:1;text-align:center;font-size:11px;}.doc-nt .ttd-space{height:58px;}.doc-nt .ttd-name-filled{display:inline-block;padding:0 2px 2px 2px;border-bottom:1px solid #000;font-weight:700;}.doc-nt .ttd-line-empty{display:inline-block;width:150px;border-bottom:1px solid #000;}' +
        '.doc-umum .meta-umum{margin:16px 0 24px 0;line-height:1.7;font-size:11.5px;}.doc-umum .ttd-umum{margin-top:48px;text-align:right;}.doc-umum .ttd-umum-in{display:inline-block;text-align:center;min-width:200px;}' +
        '</style></head><body>' + pagesHtml + '</body></html>';

      var w = window.open('', '_blank', 'width=920,height=740');
      if (!w) { window.Toast.show('Popup diblokir browser. Izinkan pop-up untuk mencetak surat terpilih.', 'error'); return; }
      w.document.open(); w.document.write(html); w.document.close(); w.focus();
      setTimeout(function () { w.print(); }, 250);
    });
  }

  function bukaModalTerbitSukses(r) {
    var url = location.origin + location.pathname + '#/verifikasi?code=' + (r.verificationCode || '');
    var nt = r && r.notaTerkait;
    var ntBox = nt
      ? '<div class="glass-card p-3 mb-3 flex items-center justify-between gap-2" style="border-color:rgba(16,185,129,0.5)">' +
        '  <div style="text-align:left"><div class="text-xs text-muted">NOTA (NT) OTOMATIS TERHUBUNG</div><div class="font-mono text-sm" style="color:var(--emerald);font-weight:700">' + window.esc(nt.nomorSurat || '(Draf Nota)') + '</div></div>' +
        (nt.nomorSurat ? '  <button type="button" class="btn btn-secondary btn-sm" id="btn-copy-nota-terbit">Salin No. Nota</button>' : '') +
        '</div>'
      : '';
    window.Modal.open('Surat Keluar Berhasil Diterbitkan',
      '<div class="text-center">' +
      '  <div class="text-xs text-muted mb-2">NOMOR SURAT RESMI (OTOMATIS)</div>' +
      '  <div class="glass-card p-3 mb-3 flex items-center justify-between gap-2" style="border-color:var(--primary-container)">' +
      '    <span id="terbit-nomor-text" class="font-mono h3" style="color:var(--primary);user-select:all">' + window.esc(r.nomorSurat) + '</span>' +
      '    <button type="button" class="btn btn-primary btn-sm" id="btn-copy-nomor-terbit">Salin Nomor</button>' +
      '  </div>' +
      ntBox +
      '  <div class="mb-3" style="display:inline-block">' + window.qrSvg(url, 150) + '</div>' +
      '  <div class="text-xs text-muted mb-3">Kode Verifikasi QR: <b class="font-mono" style="user-select:all">' + window.esc(r.verificationCode) + '</b></div>' +
      '  <div class="flex justify-center gap-2">' +
      '    <button type="button" class="btn btn-secondary btn-sm" id="btn-copy-kode-terbit">Salin Kode QR</button>' +
      (r.kodeJenis === 'SJ' ? '    <button type="button" class="btn btn-primary btn-sm" id="btn-print-sj-terbit">Cetak Surat Jalan</button>' : '') +
      '    <button type="button" class="btn btn-primary btn-sm" onclick="Modal.close()">Tutup</button>' +
      '  </div>' +
      '</div>',
      function () {
        var pSj = document.getElementById('btn-print-sj-terbit');
        if (pSj) pSj.onclick = function () { cetakSuratJalanMassal([r]); };
        var cNt = document.getElementById('btn-copy-nota-terbit');
        if (cNt && nt && nt.nomorSurat) cNt.onclick = function () {
          salinKeClipboard(nt.nomorSurat, function () {
            window.Toast.show('Nomor Nota disalin: ' + nt.nomorSurat, 'success');
          });
        };
        document.getElementById('btn-copy-nomor-terbit').onclick = function () {
          salinKeClipboard(r.nomorSurat || '', function () {
            window.Toast.show('Nomor surat disalin: ' + r.nomorSurat, 'success');
          });
        };
        document.getElementById('btn-copy-kode-terbit').onclick = function () {
          salinKeClipboard(r.verificationCode || '', function () {
            window.Toast.show('Kode verifikasi disalin: ' + r.verificationCode, 'success');
          });
        };
      }
    );
  }

  // 1. SURAT MASUK LIST
  window.Router.daftar('surat-masuk', {
    muat: function () { return [['getSuratMasukList', {}]]; },
    render: function (ctx) {
      return window.Q('getSuratMasukList', {}).then(function (rows) {
        if (ctx.basi()) return;
        var me = window.Sesi.me || {};
        var canEdit = me.role === 'SUPER_ADMIN' || me.role === 'ADMIN';
        var qSearch = (window.HST.smSearch || '').toLowerCase();
        var filtered = rows.filter(function (r) {
          return !qSearch || (r.nomorAgenda + ' ' + r.asalSurat + ' ' + r.perihal).toLowerCase().indexOf(qSearch) !== -1;
        });

        var trs = filtered.map(function (r) {
          var stClass = r.status === 'SELESAI' ? 'badge-emerald' : r.status === 'DIDISPOSISI' ? 'badge-cyan' : 'badge-amber';
          return '<tr>' +
            '<td class="font-mono table-code">' + window.esc(r.nomorAgenda) + '</td>' +
            '<td class="nowrap">' + window.esc(fmtTglId(r.tanggalTerima)) + '</td>' +
            '<td><b>' + window.esc(r.asalSurat) + '</b></td>' +
            '<td style="max-width:240px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="' + window.esc(r.perihal) + '">' + window.esc(r.perihal) + '</td>' +
            '<td class="nowrap">' + window.esc(r.disposisi) + '</td>' +
            '<td class="nowrap"><span class="badge ' + stClass + '">' + window.esc(r.status) + '</span></td>' +
            '<td class="nowrap">' + (r.scanUrl ? '<a href="' + window.esc(r.scanUrl) + '" target="_blank" rel="noopener" class="scan-link">' + window.ikon('contract', 15) + ' Lihat Scan</a>' : '<span class="text-xs text-muted">-</span>') + '</td>' +
            '<td class="nowrap"><div class="flex items-center gap-1">' +
            '<button type="button" class="btn-act btn-act-view btn-view-sm" title="Lihat Detail" data-id="' + window.esc(r.id) + '">' + window.ikon('eye', 16) + '</button>' +
            (canEdit ? '<a href="#/surat-masuk-form?id=' + encodeURIComponent(r.id) + '" class="btn-act" title="Edit">' + window.ikon('edit', 16) + '</a>' : '') +
            (canEdit ? '<button type="button" class="btn-act btn-act-del btn-del-sm" title="Hapus" data-id="' + window.esc(r.id) + '">' + window.ikon('trash', 16) + '</button>' : '') +
            '</div></td></tr>';
        }).join('') || '<tr><td colspan="8" class="text-center text-muted p-6">Belum ada data surat masuk.</td></tr>';

        ctx.el.innerHTML =
          '<div class="mb-6">' +
          '  <div class="flex flex-wrap items-center justify-between gap-3 mb-4">' +
          '    <div><h1 class="h1 mb-2">Daftar Surat Masuk</h1><p class="text-sm text-muted mb-0">Register surat masuk &amp; disposisi (maks. upload 5MB)</p></div>' +
          (canEdit ? '    <a href="#/surat-masuk-form" class="btn btn-primary">' + window.ikon('plus', 16) + ' Tambah Surat Masuk</a>' : '') +
          '  </div>' +
          '  <div class="glass-card p-4 mb-4"><input id="sm-search" class="form-control" placeholder="Cari nomor agenda, asal surat, atau perihal..." value="' + window.esc(window.HST.smSearch || '') + '" /></div>' +
          '</div>' +
          '<div class="table-wrap"><table class="table"><thead><tr><th>No. Agenda</th><th>Tgl Terima</th><th>Asal Surat</th><th>Perihal</th><th>Disposisi</th><th>Status</th><th>Scan</th><th>Aksi</th></tr></thead><tbody>' + trs + '</tbody></table></div>';
      });
    },
    afterRender: function () {
      var s = document.getElementById('sm-search');
      if (s) s.oninput = window.debounce(function () { window.HST.smSearch = s.value; window.Router.muatUlang(); }, 250);

      document.querySelectorAll('.btn-view-sm').forEach(function (b) {
        b.onclick = function () {
          window.Q('getSuratMasukById', { id: b.dataset.id }).then(function (r) {
            window.bukaModalDetail('Detail Surat Masuk', [
              ['No. Agenda', r.nomorAgenda], ['Tanggal Terima', fmtTglId(r.tanggalTerima)],
              ['Asal Surat', r.asalSurat], ['Perihal', r.perihal],
              ['Disposisi', r.disposisi], ['Status', r.status], ['Dicatat Oleh', r.createdBy]
            ], r.scanUrl);
          });
        };
      });
      document.querySelectorAll('.btn-del-sm').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('Apakah Anda yakin ingin menghapus data surat masuk ini?')) return;
          window.T('deleteSuratMasuk', { id: b.dataset.id }, { sesudah: [['getSuratMasukList', {}], ['dash.data', {}]] })
            .then(function () { window.Toast.show('Surat masuk dihapus.', 'success'); window.Router.muatUlang(); })
            .catch(function (e) { window.Toast.show(e.message, 'error'); });
        };
      });
    }
  });

  // 2. FORM TAMBAH / EDIT SURAT MASUK
  window.Router.daftar('surat-masuk-form', {
    render: function (ctx) {
      var editId = ctx.q && ctx.q.id;
      var req = editId ? window.Q('getSuratMasukById', { id: editId }) : Promise.resolve({});
      return req.then(function (d) {
        if (ctx.basi()) return;
        d = d || {};

        ctx.el.innerHTML =
          '<div class="mb-4"><a href="#/surat-masuk" class="btn btn-secondary btn-sm">' + window.ikon('arrowLeft', 16) + ' Kembali</a></div>' +
          '<div class="glass-card p-6" style="max-width:860px">' +
          '  <h1 class="h2 mb-4">' + (editId ? 'Edit Surat Masuk' : 'Tambah Surat Masuk Baru') + '</h1>' +
          '  <form id="sm-form">' +
          '    <div class="grid grid-2 gap-3">' +
          '      <div class="form-group"><label class="form-label">Tanggal Terima</label><input type="date" id="sm-tgl" class="form-control" value="' + window.esc(d.tanggalTerima || new Date().toISOString().slice(0, 10)) + '" required /></div>' +
          '      <div class="form-group"><label class="form-label">Mitra / Asal Surat / Instansi</label><input id="sm-asal" class="form-control" required value="' + window.esc(d.asalSurat || '') + '" placeholder="Ketik manual nama mitra / instansi pengirim" /></div>' +
          '    </div>' +
          '    <div class="form-group"><label class="form-label">Perihal (maks. 500 karakter)</label><textarea id="sm-perihal" class="form-control" maxlength="500" required>' + window.esc(d.perihal || '') + '</textarea></div>' +
          '    <div class="grid grid-2 gap-3">' +
          '      <div class="form-group"><label class="form-label">Disposisi Kepada</label><select id="sm-disp" class="form-control"><option' + (d.disposisi === 'Direktur Utama' ? ' selected' : '') + '>Direktur Utama</option><option' + (d.disposisi === 'Manajer Pengadaan' ? ' selected' : '') + '>Manajer Pengadaan</option><option' + (d.disposisi === 'Bagian Keuangan' ? ' selected' : '') + '>Bagian Keuangan</option></select></div>' +
          '      <div class="form-group"><label class="form-label">Status</label><select id="sm-status" class="form-control"><option value="DICATAT"' + (d.status === 'DICATAT' ? ' selected' : '') + '>DICATAT</option><option value="DIDISPOSISI"' + (d.status === 'DIDISPOSISI' ? ' selected' : '') + '>DIDISPOSISI</option><option value="SELESAI"' + (d.status === 'SELESAI' ? ' selected' : '') + '>SELESAI</option></select></div>' +
          '    </div>' +
          '    <div class="form-group"><label class="form-label">Upload Scan Dokumen (PDF/JPG/PNG, maks. 5MB)</label>' + window.renderDropzoneHtml('sm', 5, d.scanUrl) + '<input type="hidden" id="sm-scan" value="' + window.esc(d.scanUrl || '') + '" /></div>' +
          '    <button type="submit" class="btn btn-primary" id="btn-sm-save">' + (editId ? 'Simpan Perubahan' : 'Simpan Surat Masuk') + '</button>' +
          '  </form>' +
          '</div>';
      });
    },
    afterRender: function (ctx) {
      var editId = ctx.q && ctx.q.id;
      window.bindDropzone('sm', 5, function (url) { document.getElementById('sm-scan').value = url; });
      document.getElementById('sm-form').onsubmit = function (e) {
        e.preventDefault();
        var btn = document.getElementById('btn-sm-save');
        btn.disabled = true;
        var payload = {
          id: editId,
          tanggalTerima: document.getElementById('sm-tgl').value,
          kontakId: '',
          asalSurat: document.getElementById('sm-asal').value.trim(),
          perihal: document.getElementById('sm-perihal').value.trim(),
          disposisi: document.getElementById('sm-disp').value,
          status: document.getElementById('sm-status').value,
          scanUrl: document.getElementById('sm-scan').value
        };
        var action = editId ? 'updateSuratMasuk' : 'addSuratMasuk';
        window.T(action, payload, { sesudah: [['getSuratMasukList', {}], ['dash.data', {}]] }).then(function () {
          window.Toast.show('Surat masuk berhasil disimpan!', 'success');
          window.Router.go('surat-masuk');
        }).catch(function (err) {
          btn.disabled = false;
          window.Toast.show(err.message, 'error');
        });
      };
    }
  });

  // 3. SURAT KELUAR LIST
  window.Router.daftar('surat-keluar', {
    muat: function () { return [['getSuratKeluarList', {}]]; },
    render: function (ctx) {
      return window.Q('getSuratKeluarList', {}).then(function (rows) {
        if (ctx.basi()) return;
        var me = window.Sesi.me || {};
        var isSuper = me.role === 'SUPER_ADMIN';
        var canEdit = me.role === 'SUPER_ADMIN' || me.role === 'ADMIN';
        var trs = rows.map(function (r) {
          var stClass = r.status === 'TERBIT' ? 'badge-emerald' : r.status === 'DITARIK' ? 'badge-red' : 'badge-amber';
          var stDot = r.status === 'TERBIT' ? 'pulse-dot-emerald' : r.status === 'DITARIK' ? 'pulse-dot-red' : 'pulse-dot-amber';
          var chkCls = 'sk-chk' + (r.kodeJenis === 'SJ' ? ' sj-chk' : (r.kodeJenis === 'NT' ? ' nt-chk' : ''));
          var chk = '<input type="checkbox" class="' + chkCls + '" value="' + window.esc(r.id) + '" title="Pilih untuk Cetak Sekaligus" />';
          return '<tr>' +
            '<td class="text-center">' + chk + '</td>' +
            '<td class="font-mono table-code">' + (r.nomorSurat
              ? '<span style="display:inline-flex;align-items:center;gap:6px"><span>' + window.esc(r.nomorSurat) + '</span><button type="button" class="btn-act btn-act-view btn-copy-no-sk" style="min-width:26px;min-height:26px;padding:3px" title="Salin Nomor Surat" aria-label="Salin Nomor Surat" data-no="' + window.esc(r.nomorSurat) + '">' + IKON_COPY + '</button></span>'
              : '<span class="text-muted">(Draf)</span>') + '</td>' +
            '<td class="nowrap"><span class="badge badge-cyan">' + window.esc(r.kodeJenis) + '</span></td>' +
            '<td class="nowrap">' + window.esc(fmtTglId(r.tanggalSurat)) + '</td>' +
            '<td><b>' + window.esc(r.kepada) + '</b></td>' +
            '<td style="max-width:240px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="' + window.esc(r.perihal) + '">' + window.esc(r.perihal) + '</td>' +
            '<td class="nowrap"><span class="badge ' + stClass + '"><span class="pulse-dot ' + stDot + '"></span>' + window.esc(r.status) + '</span></td>' +
            '<td class="nowrap"><div class="flex items-center gap-1">' +
            '<button type="button" class="btn-act btn-act-view btn-view-sk" title="Lihat Detail" data-id="' + window.esc(r.id) + '">' + window.ikon('eye', 16) + '</button>' +
            '<button type="button" class="btn-act btn-act-view btn-print-sk" title="Cetak" data-id="' + window.esc(r.id) + '">' + IKON_PRINT + '</button>' +
            (canEdit ? '<button type="button" class="btn-act btn-edit-sk" title="Edit" data-id="' + window.esc(r.id) + '">' + window.ikon('edit', 16) + '</button>' : '') +
            (r.status === 'DRAF' && canEdit ? '<button type="button" class="btn btn-success btn-sm btn-terbit-sk" data-id="' + window.esc(r.id) + '">Terbitkan</button>' : '') +
            (r.status === 'TERBIT' ? '<button type="button" class="btn-act btn-act-view btn-qr-sk" title="Lihat QR" data-code="' + window.esc(r.verificationCode) + '" data-no="' + window.esc(r.nomorSurat) + '">' + window.ikon('qr', 16) + '</button>' : '') +
            (r.status === 'TERBIT' && canEdit ? '<button type="button" class="btn btn-danger btn-sm btn-tarik-sk" data-id="' + window.esc(r.id) + '">Tarik</button>' : '') +
            (canEdit ? '<button type="button" class="btn-act btn-act-del btn-del-sk" title="Hapus" data-id="' + window.esc(r.id) + '">' + window.ikon('trash', 16) + '</button>' : '') +
            '</div></td></tr>';
        }).join('') || '<tr><td colspan="8" class="text-center text-muted p-6">Belum ada surat keluar.</td></tr>';

        window._skRowsCache = rows;
        ctx.el.innerHTML =
          '<div class="flex flex-wrap items-center justify-between gap-3 mb-4">' +
          '  <div><h1 class="h1">Daftar Surat Keluar</h1><p class="text-sm text-muted">19 jenis dokumen keluar dengan penomoran atomik global &amp; QR Code</p></div>' +
          '  <div class="flex flex-wrap gap-2">' +
          '    <button type="button" class="btn btn-primary" id="btn-sk-print-selected">' + IKON_PRINT + ' Cetak Terpilih <span id="sk-sel-count"></span></button>' +
          '    <button type="button" class="btn btn-secondary" id="btn-sk-print-sj">' + window.ikon('download', 16) + ' Cetak Massal SJ (Mail Merge)</button>' +
          '    <button type="button" class="btn btn-secondary" id="btn-sk-print-nt">' + IKON_PRINT + ' Cetak Massal Nota</button>' +
          (isSuper ? '    <button type="button" class="btn btn-danger" id="btn-sk-reset-no">' + window.ikon('refresh', 16) + ' Reset Nomor</button>' : '') +
          (canEdit ? '    <a href="#/surat-keluar-form" class="btn btn-primary">' + window.ikon('plus', 16) + ' Buat / Terbitkan Surat</a>' : '') +
          '  </div>' +
          '</div>' +
          '<div class="table-wrap"><table class="table"><thead><tr><th style="width:46px;text-align:center"><input type="checkbox" id="sk-chk-all" title="Pilih Semua" /></th><th>Nomor Surat</th><th>Jenis</th><th>Tanggal</th><th>Kepada</th><th>Perihal</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' + trs + '</tbody></table></div>';
      });
    },
    afterRender: function () {
      document.querySelectorAll('.btn-copy-no-sk').forEach(function (b) {
        b.onclick = function (e) {
          e.stopPropagation();
          var no = b.dataset.no || '';
          if (!no) return;
          salinKeClipboard(no, function () {
            b.innerHTML = IKON_COPY_OK;
            b.style.color = 'var(--emerald)';
            window.Toast.show('Nomor surat disalin: ' + no, 'success');
            setTimeout(function () {
              b.innerHTML = IKON_COPY;
              b.style.color = '';
            }, 1400);
          });
        };
      });
      function updateSkSelCount() {
        var chks = Array.prototype.slice.call(document.querySelectorAll('.sk-chk'));
        var checked = chks.filter(function (c) { return c.checked; });
        var cntEl = document.getElementById('sk-sel-count');
        if (cntEl) cntEl.textContent = checked.length ? ('(' + checked.length + ')') : '';
        var allChk = document.getElementById('sk-chk-all');
        if (allChk) allChk.checked = chks.length > 0 && checked.length === chks.length;
      }
      var chkAllEl = document.getElementById('sk-chk-all');
      if (chkAllEl) chkAllEl.onchange = function () {
        document.querySelectorAll('.sk-chk').forEach(function (c) { c.checked = chkAllEl.checked; });
        updateSkSelCount();
      };
      document.querySelectorAll('.sk-chk').forEach(function (c) {
        c.onchange = updateSkSelCount;
      });
      var btnPrintSel = document.getElementById('btn-sk-print-selected');
      if (btnPrintSel) btnPrintSel.onclick = function () {
        var checkedIds = Array.prototype.slice.call(document.querySelectorAll('.sk-chk:checked')).map(function (c) { return c.value; });
        var rowsAll = window._skRowsCache || [];
        var targets = rowsAll.filter(function (r) { return checkedIds.indexOf(r.id) !== -1; });
        cetakTerpilihGabungan(targets);
      };
      var btnPrintSj = document.getElementById('btn-sk-print-sj');
      if (btnPrintSj) btnPrintSj.onclick = function () {
        var checkedIds = Array.prototype.slice.call(document.querySelectorAll('.sj-chk:checked')).map(function (c) { return c.value; });
        var allSj = (window._skRowsCache || []).filter(function (r) { return r.kodeJenis === 'SJ'; });
        var targets = checkedIds.length ? allSj.filter(function (r) { return checkedIds.indexOf(r.id) !== -1; }) : allSj;
        cetakSuratJalanMassal(targets);
      };
      var btnPrintNt = document.getElementById('btn-sk-print-nt');
      if (btnPrintNt) btnPrintNt.onclick = function () {
        var checkedIds = Array.prototype.slice.call(document.querySelectorAll('.nt-chk:checked')).map(function (c) { return c.value; });
        var allNt = (window._skRowsCache || []).filter(function (r) { return r.kodeJenis === 'NT'; });
        var targets = checkedIds.length ? allNt.filter(function (r) { return checkedIds.indexOf(r.id) !== -1; }) : allNt;
        cetakNotaMassal(targets);
      };
      var btnResetNo = document.getElementById('btn-sk-reset-no');
      if (btnResetNo) btnResetNo.onclick = function () {
        var thnNow = String(new Date(Date.now() + 7 * 3600000).getUTCFullYear());
        window.Q('getCounterSuratKeluar', { tahun: thnNow }, { paksa: true }).catch(function () {
          return { tahun: thnNow, nomorTerakhir: 0, nomorBerikutnya: '001' };
        }).then(function (info) {
          var thnOpts = ['2026', '2027', '2028', '2029', '2030'].map(function (y) {
            return '<option value="' + y + '"' + (y === info.tahun ? ' selected' : '') + '>' + y + '</option>';
          }).join('');
          window.Modal.open('Reset Nomor Surat Keluar',
            '<p class="text-xs text-muted mb-3">Gunakan fitur ini untuk mengatur ulang urutan nomor surat keluar setelah uji coba. Surat yang sudah terbit sebelumnya tidak akan dihapus.</p>' +
            '<div class="glass-card p-3 mb-4" id="sk-cnt-info">' +
            '  <div class="text-xs text-muted">Status Counter Tahun <b id="sk-cnt-thn-lbl">' + window.esc(info.tahun) + '</b></div>' +
            '  <div class="text-sm mt-1">Nomor Terakhir: <b class="font-mono" id="sk-cnt-last">' + window.esc(String(info.nomorTerakhir).padStart(3, '0')) + '</b> &bull; Nomor Berikutnya: <b class="font-mono" style="color:var(--primary)" id="sk-cnt-next">' + window.esc(info.nomorBerikutnya) + '</b></div>' +
            '</div>' +
            '<form id="sk-reset-no-form">' +
            '  <div class="grid grid-2 gap-3">' +
            '    <div class="form-group"><label class="form-label">Tahun Counter</label><select id="sk-rst-tahun" class="form-control">' + thnOpts + '</select></div>' +
            '    <div class="form-group"><label class="form-label">Mulai dari Nomor Berikutnya</label><input type="number" id="sk-rst-mulai" class="form-control font-mono" min="1" value="1" required /></div>' +
            '  </div>' +
            '  <div class="text-xs text-muted mb-4">Isi <b>1</b> agar surat keluar berikutnya dimulai kembali dari <b>001/...</b></div>' +
            '  <div class="flex gap-2 justify-end">' +
            '    <button type="button" class="btn btn-secondary btn-sm" id="sk-rst-cancel">Batal</button>' +
            '    <button type="submit" class="btn btn-danger btn-sm" id="sk-rst-submit">' + window.ikon('refresh', 15) + ' Reset Nomor Sekarang</button>' +
            '  </div>' +
            '</form>',
            function () {
              var selThn = document.getElementById('sk-rst-tahun');
              var btnBatal = document.getElementById('sk-rst-cancel');
              if (btnBatal) btnBatal.onclick = function () { window.Modal.close(); };
              if (selThn) selThn.onchange = function () {
                var y = selThn.value;
                window.Q('getCounterSuratKeluar', { tahun: y }, { paksa: true }).then(function (d) {
                  var e1 = document.getElementById('sk-cnt-thn-lbl');
                  var e2 = document.getElementById('sk-cnt-last');
                  var e3 = document.getElementById('sk-cnt-next');
                  if (e1) e1.textContent = d.tahun;
                  if (e2) e2.textContent = String(d.nomorTerakhir).padStart(3, '0');
                  if (e3) e3.textContent = d.nomorBerikutnya;
                }).catch(function () { });
              };
              document.getElementById('sk-reset-no-form').onsubmit = function (e) {
                e.preventDefault();
                var y = document.getElementById('sk-rst-tahun').value;
                var m = parseInt(document.getElementById('sk-rst-mulai').value || '1', 10);
                if (isNaN(m) || m < 1) { window.Toast.show('Nomor urut minimal 1.', 'error'); return; }
                var preview = String(m).padStart(3, '0');
                if (!confirm('Konfirmasi Reset Nomor: Atur ulang nomor surat keluar tahun ' + y + ' agar surat berikutnya dimulai dari ' + preview + '?')) return;
                var btn = document.getElementById('sk-rst-submit');
                if (btn) { btn.disabled = true; btn.textContent = 'Memproses...'; }
                window.T('resetCounterSuratKeluar', { tahun: y, mulaiDari: m }, { sesudah: [['getCounterSuratKeluar', { tahun: y }]] }).then(function (res) {
                  window.Modal.close();
                  window.Toast.show('Nomor surat keluar tahun ' + res.tahun + ' berhasil direset. Nomor berikutnya: ' + res.nomorBerikutnya + '.', 'success');
                }).catch(function (err) {
                  if (btn) { btn.disabled = false; btn.textContent = 'Reset Nomor Sekarang'; }
                  window.Toast.show((err && err.message) || 'Gagal mereset nomor surat keluar.', 'error');
                });
              };
            }
          );
        });
      };
      document.querySelectorAll('.btn-print-sk').forEach(function (b) {
        b.onclick = function () {
          var r = (window._skRowsCache || []).filter(function (x) { return x.id === b.dataset.id; })[0];
          if (!r) return;
          if (r.kodeJenis === 'SJ') { cetakSuratJalanMassal([r]); return; }
          if (r.kodeJenis === 'NT') { cetakNota(r); return; }
          cetakSuratKeluarTunggal(r);
        };
      });
      document.querySelectorAll('.btn-view-sk').forEach(function (b) {
        b.onclick = function () {
          window.Q('getSuratKeluarById', { id: b.dataset.id }).then(function (r) {
            window.bukaModalDetail('Detail Surat Keluar', [
              ['Nomor Surat', r.nomorSurat || '(Draf)'], ['Jenis', r.kodeJenis],
              ['Tanggal', fmtTglId(r.tanggalSurat)], ['Kepada', r.kepada],
              ['Perihal', r.perihal], ['Status', r.status], ['Kode QR', r.verificationCode]
            ], r.scanUrl);
          });
        };
      });
      document.querySelectorAll('.btn-edit-sk').forEach(function (b) {
        b.onclick = function () {
          Promise.all([
            window.Q('getSuratKeluarById', { id: b.dataset.id }),
            window.Q('getMasterPejabat', {}).catch(function () { return []; })
          ]).then(function (res) {
            var r = res[0], pejabat = res[1] || [];
            if (r.kodeJenis === 'NT') {
              var nd = parseSjDetail(r);
              var ntTtdOpts = '<option value="">-- Kosongkan --</option>' + pejabat.map(function (p) {
                var sel = nd.penandatangan === p.namaPejabat ? ' selected' : '';
                return '<option value="' + window.esc(p.namaPejabat) + '" data-jabatan="' + window.esc(p.jabatan || '') + '"' + sel + '>' + window.esc(p.namaPejabat) + ' — ' + window.esc(p.jabatan) + '</option>';
              }).join('');
              var ntMengOpts = '<option value="">-- Kosongkan (Opsional) --</option>' + pejabat.map(function (p) {
                var sel = nd.mengetahuiNama === p.namaPejabat ? ' selected' : '';
                return '<option value="' + window.esc(p.namaPejabat) + '" data-jabatan="' + window.esc(p.jabatan || '') + '"' + sel + '>' + window.esc(p.namaPejabat) + ' — ' + window.esc(p.jabatan) + '</option>';
              }).join('');
              window.Modal.open('Edit Nota Penjualan / Transaksi (NT)',
                '<form id="sk-ed-form">' +
                '  <div class="grid grid-2 gap-3 mb-3">' +
                '    <div class="glass-card p-3">' +
                '      <div class="text-xs text-muted mb-2" style="font-weight:700;letter-spacing:.04em">INFORMASI TRANSAKSI</div>' +
                '      <div class="form-group"><label class="form-label">No. Nota</label><input class="form-control font-mono" value="' + window.esc(r.nomorSurat || '(Draf — Otomatis saat Terbit)') + '" readonly disabled /></div>' +
                '      <div class="form-group"><label class="form-label">Tanggal</label><input type="date" id="sk-ed-tgl" class="form-control" value="' + window.esc(String(r.tanggalSurat || '').slice(0, 10)) + '" required /></div>' +
                '      <div class="grid grid-2 gap-2">' +
                '        <div class="form-group"><label class="form-label">Metode Bayar</label><select id="nt-ed-metode" class="form-control"><option value="Transfer Bank"' + (nd.metodeBayar === 'Transfer Bank' ? ' selected' : '') + '>Transfer Bank</option><option value="Tunai"' + (nd.metodeBayar === 'Tunai' ? ' selected' : '') + '>Tunai</option><option value="Tempo / Kredit"' + (nd.metodeBayar === 'Tempo / Kredit' ? ' selected' : '') + '>Tempo / Kredit</option><option value="Giro / Cek"' + (nd.metodeBayar === 'Giro / Cek' ? ' selected' : '') + '>Giro / Cek</option></select></div>' +
                '        <div class="form-group"><label class="form-label">Status</label><select id="nt-ed-status" class="form-control"><option value="Lunas"' + (nd.statusBayar === 'Lunas' ? ' selected' : '') + '>Lunas</option><option value="Belum Lunas"' + (nd.statusBayar === 'Belum Lunas' ? ' selected' : '') + '>Belum Lunas</option><option value="DP / Sebagian"' + (nd.statusBayar === 'DP / Sebagian' ? ' selected' : '') + '>DP / Sebagian</option></select></div>' +
                '      </div>' +
                '    </div>' +
                '    <div class="glass-card p-3">' +
                '      <div class="text-xs text-muted mb-2" style="font-weight:700;letter-spacing:.04em">DATA PEMBELI / PELANGGAN</div>' +
                '      <div class="form-group"><label class="form-label">Nama Pembeli</label><input id="sk-ed-kepada" class="form-control" value="' + window.esc(r.kepada || '') + '" required /></div>' +
                '      <div class="form-group"><label class="form-label">Alamat</label><input id="nt-ed-alamat" class="form-control" value="' + window.esc(nd.alamat || '') + '" /></div>' +
                '      <div class="grid grid-2 gap-2">' +
                '        <div class="form-group"><label class="form-label">No. Telepon</label><input id="nt-ed-telp" class="form-control" value="' + window.esc(nd.telepon || '') + '" /></div>' +
                '        <div class="form-group"><label class="form-label">No. PO</label><input id="nt-ed-po" class="form-control font-mono" value="' + window.esc(nd.noPo || '') + '" /></div>' +
                '      </div>' +
                '    </div>' +
                '  </div>' +
                '  <div class="form-group"><label class="form-label">Perihal / Keterangan Ringkas</label><input id="sk-ed-perihal" class="form-control" value="' + window.esc(r.perihal || '') + '" required /></div>' +
                '  <div class="mb-2 flex items-center justify-between"><label class="form-label" style="margin:0">Daftar Barang &amp; Spesifikasi</label><button type="button" class="btn btn-secondary btn-sm" id="btn-nt-ed-add">+ Tambah Barang</button></div>' +
                '  <div class="table-wrap mb-3"><table class="table"><thead><tr><th>Nama Barang &amp; Spesifikasi</th><th style="width:130px;min-width:115px">Qty</th><th style="width:95px">Satuan</th><th style="width:135px">Harga Satuan</th><th style="width:135px">Subtotal</th><th style="width:42px"></th></tr></thead><tbody id="nt-ed-body"></tbody></table></div>' +
                '  <div class="grid grid-2 gap-3 mb-3">' +
                '    <div>' +
                '      <div class="form-group"><label class="form-label">Catatan &amp; Ketentuan</label><textarea id="nt-ed-catatan" class="form-control" rows="4">' + window.esc(nd.catatan !== undefined ? nd.catatan : NOTA_CATATAN_DEFAULT) + '</textarea></div>' +
                '      <div class="form-group"><label class="form-label">Pembayaran via Transfer (Tekan Enter untuk baris baru)</label><textarea id="nt-ed-transfer" class="form-control" rows="3" placeholder="Bank BCA 1234567890&#10;a.n. PT Tiga Saudara Elektrik">' + window.esc(nd.infoTransfer || '') + '</textarea></div>' +
                '    </div>' +
                '    <div class="glass-card p-3">' +
                '      <div class="flex justify-between text-sm mb-2"><span>Subtotal</span><b id="nt-ed-sub" class="font-mono">Rp 0</b></div>' +
                '      <div class="form-group"><label class="form-label">Diskon (Rp)</label><input type="number" id="nt-ed-diskon" class="form-control" min="0" value="' + window.esc(String(nd.diskon || 0)) + '" /></div>' +
                '      <div class="form-group"><label class="form-label">DP / Uang Muka (Rp)</label><input type="number" id="nt-ed-dp" class="form-control" min="0" value="' + window.esc(String(nd.dpUangMuka || 0)) + '" /></div>' +
                '      <div class="form-group"><label class="form-label">DPP (Rp)</label><input type="number" id="nt-ed-dpp" class="form-control" min="0" value="' + (nd.dpp !== undefined && nd.dpp !== '' ? window.esc(String(nd.dpp)) : '') + '" placeholder="Otomatis Subtotal - Diskon - DP" /></div>' +
                '      <div class="form-group"><label class="form-label">DPP Lainnya (Rp) <span class="text-xs text-muted">(Otomatis 11/12 DPP)</span></label><input type="number" id="nt-ed-dpplain" class="form-control" min="0" value="' + (nd.dppLainnya !== undefined && nd.dppLainnya !== '' ? window.esc(String(nd.dppLainnya)) : '') + '" placeholder="Otomatis 11/12 DPP" /></div>' +
                '      <div class="form-group"><label class="form-label">PPN 12% (Rp) <button type="button" class="btn btn-secondary btn-sm" id="nt-ed-ppn0" style="padding:1px 6px;font-size:10px;margin-left:6px">Tanpa PPN</button> <button type="button" class="btn btn-secondary btn-sm" id="nt-ed-ppnauto" style="padding:1px 6px;font-size:10px">Otomatis 12%</button></label><input type="number" id="nt-ed-ppn" class="form-control" min="0" value="' + (nd.ppn !== undefined && nd.ppn !== '' ? window.esc(String(nd.ppn)) : '') + '" placeholder="Otomatis 12% x DPP Lainnya" /></div>' +
                '      <div class="flex justify-between items-center p-2" style="border-radius:8px;background:rgba(30,58,95,.65);border:1px solid #c89b3c"><span style="color:#eab308;font-weight:700">TOTAL AKHIR</span><b id="nt-ed-total" class="font-mono" style="color:#eab308;font-size:15px">Rp 0</b></div>' +
                '    </div>' +
                '  </div>' +
                '  <div class="grid grid-3 gap-3 mb-3">' +
                '    <div class="form-group"><label class="form-label">Tanda Terima / Pembeli</label><input id="nt-ed-penerima" class="form-control" value="' + window.esc(nd.penerima || '') + '" placeholder="Nama pembeli / penerima" /></div>' +
                '    <div class="form-group"><label class="form-label">Mengetahui (Opsional)</label><select id="nt-ed-meng" class="form-control">' + ntMengOpts + '</select></div>' +
                '    <div class="form-group"><label class="form-label">Hormat kami</label><select id="nt-ed-ttd" class="form-control">' + ntTtdOpts + '</select></div>' +
                '  </div>' +
                '  <div class="form-group"><label class="form-label">Upload Berkas Scan (PDF/JPG/PNG, maks. 10MB)</label>' + window.renderDropzoneHtml('sk-ed', 10, r.scanUrl) + '<input type="hidden" id="sk-ed-scan" value="' + window.esc(r.scanUrl || '') + '" /></div>' +
                '  <div class="flex flex-wrap gap-2">' +
                '    <button type="submit" class="btn btn-primary">Simpan Perubahan Nota</button>' +
                '    <button type="button" class="btn btn-secondary" id="btn-nt-ed-print">' + IKON_PRINT + ' Cetak Nota</button>' +
                '  </div>' +
                '</form>',
                function () {
                  var tbody = document.getElementById('nt-ed-body');
                  var edDppInp = document.getElementById('nt-ed-dpp');
                  var edDppLainInp = document.getElementById('nt-ed-dpplain');
                  var edPpnInp = document.getElementById('nt-ed-ppn');
                  var edDpInp = document.getElementById('nt-ed-dp');
                  function hitungEd(autoMode) {
                    var sub = 0;
                    Array.prototype.slice.call(tbody.querySelectorAll('tr')).forEach(function (tr) {
                      var q = Number(tr.querySelector('.nt-ed-q').value || 0);
                      var h = Number(tr.querySelector('.nt-ed-h').value || 0);
                      var s = q * h;
                      sub += s;
                      tr.querySelector('.nt-ed-s').textContent = rpNota(s);
                    });
                    var dsk = Number(document.getElementById('nt-ed-diskon').value || 0);
                    var dp = Number((edDpInp && edDpInp.value) || 0);
                    if (autoMode === true) {
                      var dppAuto = Math.max(0, sub - dsk - dp);
                      edDppInp.value = dppAuto;
                    }
                    var dpp = Number(edDppInp.value || 0);
                    if (autoMode === true || autoMode === 'fromDpp') {
                      var dlAuto = dpp > 0 ? Math.round((dpp * 11) / 12) : 0;
                      edDppLainInp.value = dlAuto;
                      edPpnInp.value = dlAuto > 0 ? Math.round(dlAuto * 0.12) : 0;
                    }
                    var dl = Number(edDppLainInp.value || 0);
                    var ppn = Number(edPpnInp.value || 0);
                    document.getElementById('nt-ed-sub').textContent = rpNota(sub);
                    document.getElementById('nt-ed-total').textContent = rpNota(Math.max(0, dpp + ppn));
                    return { sub: sub, dsk: dsk, dpp: dpp, dl: dl, ppn: ppn, dp: dp };
                  }
                  function addEdNtRow(m, skipAuto) {
                    var tr = document.createElement('tr');
                    tr.innerHTML =
                      '<td><input class="form-control nt-ed-n" value="' + window.esc((m && m.nama) || '') + '" placeholder="Nama barang & spesifikasi" /></td>' +
                      '<td><input type="number" class="form-control nt-ed-q" style="min-width:95px" value="' + window.esc((m && m.qty) || 1) + '" min="0" /></td>' +
                      '<td><input class="form-control nt-ed-u" value="' + window.esc((m && m.satuan) || 'Pcs') + '" /></td>' +
                      '<td><input type="number" class="form-control nt-ed-h" value="' + window.esc((m && m.harga) || 0) + '" min="0" /></td>' +
                      '<td class="font-mono nowrap nt-ed-s" style="vertical-align:middle">Rp 0</td>' +
                      '<td><button type="button" class="btn btn-danger btn-sm nt-ed-del">&times;</button></td>';
                    tr.querySelector('.nt-ed-q').oninput = function () { hitungEd(true); };
                    tr.querySelector('.nt-ed-h').oninput = function () { hitungEd(true); };
                    tr.querySelector('.nt-ed-del').onclick = function () { if (tbody.children.length > 1) { tr.remove(); hitungEd(true); } };
                    tbody.appendChild(tr);
                    hitungEd(!skipAuto);
                  }
                  var hadSavedTax = (nd.dpp !== undefined && nd.dpp !== '') || (nd.dppLainnya !== undefined && nd.dppLainnya !== '') || (nd.ppn !== undefined && nd.ppn !== '');
                  ((nd.items && nd.items.length) ? nd.items : [{}]).forEach(function (m) { addEdNtRow(m, hadSavedTax); });
                  if (hadSavedTax && (!edDppInp.value)) {
                    var initCalc = hitungEd(false);
                    edDppInp.value = Math.max(0, initCalc.sub - initCalc.dsk);
                  }
                  hitungEd(!hadSavedTax);
                  document.getElementById('btn-nt-ed-add').onclick = function () { addEdNtRow({}, false); };
                  document.getElementById('nt-ed-diskon').oninput = function () { hitungEd(true); };
                  edDppInp.oninput = function () { hitungEd('fromDpp'); };
                  edDppLainInp.oninput = function () {
                    var dl = Number(edDppLainInp.value || 0);
                    edPpnInp.value = dl > 0 ? Math.round(dl * 0.12) : 0;
                    hitungEd(false);
                  };
                  edPpnInp.oninput = function () { hitungEd(false); };
                  if (edDpInp) edDpInp.oninput = function () { hitungEd(true); };
                  document.getElementById('nt-ed-ppn0').onclick = function () { edPpnInp.value = 0; hitungEd(false); };
                  document.getElementById('nt-ed-ppnauto').onclick = function () { hitungEd('fromDpp'); };
                  window.bindDropzone('sk-ed', 10, function (url) { document.getElementById('sk-ed-scan').value = url; });

                  function kumpulDetailEd() {
                    var ttdSel = document.getElementById('nt-ed-ttd');
                    var ttdNama = ttdSel ? ttdSel.value : '';
                    var ttdJab = (ttdSel && ttdSel.options[ttdSel.selectedIndex]) ? (ttdSel.options[ttdSel.selectedIndex].dataset.jabatan || '') : '';
                    var mengSel = document.getElementById('nt-ed-meng');
                    var mengNama = mengSel ? mengSel.value : '';
                    var mengJab = (mengSel && mengSel.options[mengSel.selectedIndex]) ? (mengSel.options[mengSel.selectedIndex].dataset.jabatan || '') : '';
                    var items = Array.prototype.slice.call(tbody.querySelectorAll('tr')).map(function (tr) {
                      return {
                        nama: tr.querySelector('.nt-ed-n').value.trim(),
                        qty: Number(tr.querySelector('.nt-ed-q').value || 0),
                        satuan: tr.querySelector('.nt-ed-u').value.trim(),
                        harga: Number(tr.querySelector('.nt-ed-h').value || 0)
                      };
                    }).filter(function (x) { return x.nama; });
                    return JSON.stringify({
                      jenisForm: 'NOTA',
                      metodeBayar: document.getElementById('nt-ed-metode').value,
                      statusBayar: document.getElementById('nt-ed-status').value,
                      alamat: document.getElementById('nt-ed-alamat').value.trim(),
                      telepon: document.getElementById('nt-ed-telp').value.trim(),
                      noPo: document.getElementById('nt-ed-po').value.trim(),
                      items: items,
                      diskon: Number(document.getElementById('nt-ed-diskon').value || 0),
                      dpp: Number(edDppInp.value || 0),
                      dppLainnya: Number(edDppLainInp.value || 0),
                      ppn: Number(edPpnInp.value || 0),
                      dpUangMuka: Number((edDpInp && edDpInp.value) || 0),
                      catatan: document.getElementById('nt-ed-catatan').value,
                      infoTransfer: document.getElementById('nt-ed-transfer').value.trim(),
                      penerima: document.getElementById('nt-ed-penerima').value.trim(),
                      mengetahuiNama: mengNama,
                      mengetahuiJabatan: mengJab,
                      penandatangan: ttdNama,
                      penandatanganJabatan: ttdJab
                    });
                  }
                  document.getElementById('btn-nt-ed-print').onclick = function () {
                    cetakNota({
                      nomorSurat: r.nomorSurat,
                      verificationCode: r.verificationCode,
                      pejabatTtdId: r.pejabatTtdId,
                      tanggalSurat: document.getElementById('sk-ed-tgl').value,
                      kepada: document.getElementById('sk-ed-kepada').value.trim(),
                      perihal: document.getElementById('sk-ed-perihal').value.trim(),
                      detailSj: kumpulDetailEd()
                    });
                  };
                  document.getElementById('sk-ed-form').onsubmit = function (e) {
                    e.preventDefault();
                    window.T('updateSuratKeluarDraf', {
                      id: r.id,
                      tanggalSurat: document.getElementById('sk-ed-tgl').value,
                      kepada: document.getElementById('sk-ed-kepada').value.trim(),
                      perihal: document.getElementById('sk-ed-perihal').value.trim(),
                      detailSj: kumpulDetailEd(),
                      scanUrl: document.getElementById('sk-ed-scan').value
                    }, { sesudah: [['getSuratKeluarList', {}]] }).then(function () {
                      window.Modal.close();
                      window.Toast.show('Nota berhasil diperbarui.', 'success');
                      window.Router.muatUlang();
                    }).catch(function (err) { window.Toast.show(err.message, 'error'); });
                  };
                }
              );
              return;
            }
            if (r.kodeJenis === 'SJ') {
              var det = parseSjDetail(r);
              var sjTtdOpts = '<option value="">-- Kosongkan (Garis Tanda Tangan) --</option>' + pejabat.map(function (p) {
                var sel = det.penandatangan === p.namaPejabat ? ' selected' : '';
                return '<option value="' + window.esc(p.namaPejabat) + '" data-jabatan="' + window.esc(p.jabatan || '') + '"' + sel + '>' + window.esc(p.namaPejabat) + ' — ' + window.esc(p.jabatan) + '</option>';
              }).join('');
              window.Modal.open('Edit Surat Jalan (SJ)',
                '<form id="sk-ed-form">' +
                (r.nomorSurat ? '<div class="form-group"><label class="form-label">Nomor Surat Jalan (Terkunci)</label><input class="form-control font-mono" value="' + window.esc(r.nomorSurat) + '" readonly disabled /></div>' : '') +
                '  <div class="grid grid-3 gap-3">' +
                '    <div class="form-group"><label class="form-label">Tanggal Surat</label><input type="date" id="sk-ed-tgl" class="form-control" value="' + window.esc(String(r.tanggalSurat || '').slice(0, 10)) + '" required /></div>' +
                '    <div class="form-group"><label class="form-label">Kepada / Tujuan</label><input id="sk-ed-kepada" class="form-control" value="' + window.esc(r.kepada) + '" required /></div>' +
                '    <div class="form-group"><label class="form-label">Penanda Tangan (Hormat kami)</label><select id="sj-ed-ttd" class="form-control">' + sjTtdOpts + '</select></div>' +
                '  </div>' +
                '  <div class="form-group"><label class="form-label">Perihal</label><textarea id="sk-ed-perihal" class="form-control" required>' + window.esc(r.perihal) + '</textarea></div>' +
                '  <div class="grid grid-3 gap-3">' +
                '    <div class="form-group"><label class="form-label">Alamat Tujuan</label><input id="sj-ed-alamat" class="form-control" value="' + window.esc(det.alamat || '') + '" /></div>' +
                '    <div class="form-group"><label class="form-label">No. Kendaraan</label><input id="sj-ed-kendaraan" class="form-control font-mono" value="' + window.esc(det.kendaraan || '') + '" /></div>' +
                '    <div class="form-group"><label class="form-label">Driver / Ekspedisi</label><input id="sj-ed-driver" class="form-control" value="' + window.esc(det.driver || '') + '" /></div>' +
                '  </div>' +
                '  <div class="grid grid-3 gap-3">' +
                '    <div class="form-group"><label class="form-label">Nama Penerima</label><input id="sj-ed-penerima" class="form-control" value="' + window.esc(det.penerimaNama || '') + '" /></div>' +
                '    <div class="form-group"><label class="form-label">Nama Mengetahui</label><input id="sj-ed-meng-nama" class="form-control" value="' + window.esc(det.mengetahuiNama || '') + '" /></div>' +
                '    <div class="form-group"><label class="form-label">Jabatan Mengetahui</label><input id="sj-ed-meng-jab" class="form-control" value="' + window.esc(det.mengetahuiJabatan || '') + '" /></div>' +
                '  </div>' +
                '  <div class="mb-2 flex items-center justify-between">' +
                '    <label class="form-label" style="margin:0">Daftar Material / Barang</label>' +
                '    <button type="button" class="btn btn-secondary btn-sm" id="btn-sj-ed-add-mat">+ Tambah Baris Material</button>' +
                '  </div>' +
                '  <div class="table-wrap mb-3"><table class="table"><thead><tr><th>Nama Material</th><th style="width:130px;min-width:115px">Qty</th><th style="width:100px">Satuan</th><th>Keterangan</th><th style="width:46px"></th></tr></thead><tbody id="sj-ed-mat-body"></tbody></table></div>' +
                '  <div class="form-group"><label class="form-label">Upload Berkas Scan (PDF/JPG/PNG, maks. 10MB)</label>' + window.renderDropzoneHtml('sk-ed', 10, r.scanUrl) + '<input type="hidden" id="sk-ed-scan" value="' + window.esc(r.scanUrl || '') + '" /></div>' +
                '  <button type="submit" class="btn btn-primary">Simpan Perubahan Surat Jalan</button>' +
                '</form>',
                function () {
                  var edMatBody = document.getElementById('sj-ed-mat-body');
                  function addEdRow(m) {
                    var tr = document.createElement('tr');
                    tr.innerHTML =
                      '<td><input class="form-control sj-ed-m-nama" value="' + window.esc((m && m.nama) || '') + '" placeholder="Nama material" /></td>' +
                      '<td><input type="number" class="form-control sj-ed-m-qty" style="min-width:95px" value="' + window.esc((m && m.qty) || 1) + '" min="0" /></td>' +
                      '<td><input class="form-control sj-ed-m-sat" value="' + window.esc((m && m.satuan) || 'Pcs') + '" placeholder="Pcs/Unit" /></td>' +
                      '<td><input class="form-control sj-ed-m-ket" value="' + window.esc((m && m.ket) || '') + '" placeholder="Ket." /></td>' +
                      '<td><button type="button" class="btn btn-danger btn-sm sj-ed-m-del">&times;</button></td>';
                    tr.querySelector('.sj-ed-m-del').onclick = function () { if (edMatBody.children.length > 1) tr.remove(); };
                    edMatBody.appendChild(tr);
                  }
                  var initItems = (det.items && det.items.length) ? det.items : [{}];
                  initItems.forEach(addEdRow);
                  document.getElementById('btn-sj-ed-add-mat').onclick = function () { addEdRow({}); };
                  window.bindDropzone('sk-ed', 10, function (url) { document.getElementById('sk-ed-scan').value = url; });
                  document.getElementById('sk-ed-form').onsubmit = function (e) {
                    e.preventDefault();
                    var ttdSel = document.getElementById('sj-ed-ttd');
                    var ttdNama = ttdSel ? ttdSel.value : '';
                    var ttdJab = (ttdSel && ttdSel.options[ttdSel.selectedIndex]) ? (ttdSel.options[ttdSel.selectedIndex].dataset.jabatan || '') : '';
                    var mats = Array.prototype.slice.call(edMatBody.querySelectorAll('tr')).map(function (tr) {
                      return {
                        nama: tr.querySelector('.sj-ed-m-nama').value.trim(),
                        qty: tr.querySelector('.sj-ed-m-qty').value,
                        satuan: tr.querySelector('.sj-ed-m-sat').value.trim(),
                        ket: tr.querySelector('.sj-ed-m-ket').value.trim()
                      };
                    }).filter(function (m) { return m.nama; });
                    var newDet = JSON.stringify({
                      alamat: document.getElementById('sj-ed-alamat').value.trim(),
                      kendaraan: document.getElementById('sj-ed-kendaraan').value.trim(),
                      driver: document.getElementById('sj-ed-driver').value.trim(),
                      penandatangan: ttdNama,
                      penandatanganJabatan: ttdJab,
                      penerimaNama: document.getElementById('sj-ed-penerima').value.trim(),
                      mengetahuiNama: document.getElementById('sj-ed-meng-nama').value.trim(),
                      mengetahuiJabatan: document.getElementById('sj-ed-meng-jab').value.trim(),
                      items: mats
                    });
                    window.T('updateSuratKeluarDraf', {
                      id: r.id,
                      tanggalSurat: document.getElementById('sk-ed-tgl').value,
                      kepada: document.getElementById('sk-ed-kepada').value.trim(),
                      perihal: document.getElementById('sk-ed-perihal').value.trim(),
                      detailSj: newDet,
                      scanUrl: document.getElementById('sk-ed-scan').value
                    }, { sesudah: [['getSuratKeluarList', {}]] }).then(function () {
                      window.Modal.close();
                      window.Toast.show('Surat Jalan berhasil diperbarui.', 'success');
                      window.Router.muatUlang();
                    }).catch(function (err) { window.Toast.show(err.message, 'error'); });
                  };
                }
              );
              return;
            }
            window.Modal.open(r.status === 'DRAF' ? 'Edit Draf Surat Keluar' : 'Edit & Upload Berkas Surat Keluar',
              '<form id="sk-ed-form">' +
              (r.nomorSurat ? '<div class="form-group"><label class="form-label">Nomor Surat (Terkunci)</label><input class="form-control font-mono" value="' + window.esc(r.nomorSurat) + '" readonly disabled /></div>' : '') +
              '  <div class="grid grid-2 gap-3">' +
              '    <div class="form-group"><label class="form-label">Tanggal Surat</label><input type="date" id="sk-ed-tgl" class="form-control" value="' + window.esc(String(r.tanggalSurat || '').slice(0, 10)) + '" required /></div>' +
              '    <div class="form-group"><label class="form-label">Kepada / Tujuan</label><input id="sk-ed-kepada" class="form-control" value="' + window.esc(r.kepada) + '" required /></div>' +
              '  </div>' +
              '  <div class="form-group"><label class="form-label">Perihal</label><textarea id="sk-ed-perihal" class="form-control" required>' + window.esc(r.perihal) + '</textarea></div>' +
              '  <div class="form-group"><label class="form-label">Upload Berkas Scan (PDF/JPG/PNG, maks. 10MB)</label>' + window.renderDropzoneHtml('sk-ed', 10, r.scanUrl) + '<input type="hidden" id="sk-ed-scan" value="' + window.esc(r.scanUrl || '') + '" /></div>' +
              '  <button type="submit" class="btn btn-primary">Simpan Perubahan</button>' +
              '</form>',
              function () {
                window.bindDropzone('sk-ed', 10, function (url) { document.getElementById('sk-ed-scan').value = url; });
                document.getElementById('sk-ed-form').onsubmit = function (e) {
                  e.preventDefault();
                  window.T('updateSuratKeluarDraf', {
                    id: r.id,
                    tanggalSurat: document.getElementById('sk-ed-tgl').value,
                    kepada: document.getElementById('sk-ed-kepada').value.trim(),
                    perihal: document.getElementById('sk-ed-perihal').value.trim(),
                    scanUrl: document.getElementById('sk-ed-scan').value
                  }, { sesudah: [['getSuratKeluarList', {}]] }).then(function () {
                    window.Modal.close();
                    window.Toast.show('Surat keluar & berkas diperbarui.', 'success');
                    window.Router.muatUlang();
                  }).catch(function (err) { window.Toast.show(err.message, 'error'); });
                };
              }
            );
          });
        };
      });
      document.querySelectorAll('.btn-terbit-sk').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('Konfirmasi Penerbitan: Terbitkan surat ini sekarang? Nomor surat resmi dan QR Code verifikasi akan diterbitkan secara permanen.')) return;
          window.T('terbitkanSuratKeluar', { id: b.dataset.id }, { sesudah: [['getSuratKeluarList', {}], ['dash.data', {}], ['getPublicDashboard', {}]] })
            .then(function (r) { window.Router.muatUlang(); bukaModalTerbitSukses(r); })
            .catch(function (e) { window.Toast.show(e.message, 'error'); });
        };
      });
      document.querySelectorAll('.btn-del-sk').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('Apakah Anda yakin ingin menghapus data surat keluar ini?')) return;
          window.T('deleteSuratKeluarDraf', { id: b.dataset.id }, { sesudah: [['getSuratKeluarList', {}]] })
            .then(function () { window.Toast.show('Surat keluar berhasil dihapus.', 'success'); window.Router.muatUlang(); })
            .catch(function (e) { window.Toast.show(e.message, 'error'); });
        };
      });
      document.querySelectorAll('.btn-tarik-sk').forEach(function (b) {
        b.onclick = function () {
          var alasan = prompt('Konfirmasi Penarikan Surat (Void)\n\nMasukkan alasan penarikan dokumen (keterangan ini akan ditampilkan saat QR Code dipindai):', 'Revisi data dokumen');
          if (!alasan) return;
          window.T('tarikSuratKeluar', { id: b.dataset.id, alasanPublik: alasan }, { sesudah: [['getSuratKeluarList', {}]] })
            .then(function () { window.Toast.show('Surat ditarik (DITARIK).', 'info'); window.Router.muatUlang(); })
            .catch(function (e) { window.Toast.show(e.message, 'error'); });
        };
      });
      document.querySelectorAll('.btn-qr-sk').forEach(function (b) {
        b.onclick = function () {
          var code = b.dataset.code, no = b.dataset.no;
          var url = location.origin + location.pathname + '#/verifikasi?code=' + code;
          window.Modal.open('QR Code Verifikasi Surat',
            '<div class="text-center">' +
            '  <div class="mb-3" style="display:inline-block">' + window.qrSvg(url, 180) + '</div>' +
            '  <div class="h3 font-mono mb-1">' + window.esc(no) + '</div>' +
            '  <div class="text-sm text-muted mb-4">Kode Verifikasi: <b class="font-mono">' + window.esc(code) + '</b></div>' +
            '  <a href="#/verifikasi?code=' + encodeURIComponent(code) + '" onclick="Modal.close()" class="btn btn-primary btn-sm">Uji Halaman Verifikasi Publik</a>' +
            '</div>');
        };
      });
    }
  });

  // 4. FORM BUAT & TERBITKAN SURAT KELUAR (Terintegrasi Doc Engine)
  window.Router.daftar('surat-keluar-form', {
    muat: function () { return [['getJenisSuratList', {}], ['getMasterPejabat', {}], ['getSuratKeluarList', {}]]; },
    render: function (ctx) {
      return Promise.all([
        window.Q('getJenisSuratList', {}),
        window.Q('getMasterPejabat', {}),
        window.Q('getSuratKeluarList', {}).catch(function () { return []; })
      ]).then(function (res) {
        if (ctx.basi()) return;
        var jenis = (res[0] || []).slice(), pejabat = res[1] || [], allSk = res[2] || [];
        var sjList = allSk.filter(function (x) { return x && x.kodeJenis === 'SJ'; });
        ctx._sjList = sjList;
        if (!jenis.some(function (j) { return String(j.kodeJenis) === 'NT'; })) {
          jenis.push({ kodeJenis: 'NT', namaJenis: 'Nota', modul: 'SK', counterType: 'GLOBAL', isActive: 'true' });
        }
        var jOpts = jenis.map(function (j) { return '<option value="' + window.esc(j.kodeJenis) + '">' + window.esc(j.kodeJenis) + ' — ' + window.esc(j.namaJenis) + '</option>'; }).join('');
        var pOpts = pejabat.map(function (p) { return '<option value="' + window.esc(p.id) + '">' + window.esc(p.namaPejabat) + ' (' + window.esc(p.jabatan) + ')</option>'; }).join('');
        var sjTtdOpts = '<option value="">-- Kosongkan (Garis Tanda Tangan) --</option>' + pejabat.map(function (p) {
          return '<option value="' + window.esc(p.namaPejabat) + '" data-jabatan="' + window.esc(p.jabatan || '') + '">' + window.esc(p.namaPejabat) + ' — ' + window.esc(p.jabatan) + '</option>';
        }).join('');
        var sjPickOpts = '<option value="">-- Pilih Nomor Surat Jalan (SJ) untuk isi otomatis --</option>' + sjList.map(function (s) {
          var nItems = 0;
          try { nItems = ((JSON.parse(s.detailSj || '{}') || {}).items || []).length; } catch (e) { }
          var lbl = (s.nomorSurat || '(Draf SJ)') + ' — ' + (s.kepada || '-') + ' (' + fmtTglId(s.tanggalSurat) + ', ' + nItems + ' barang)';
          return '<option value="' + window.esc(s.id) + '">' + window.esc(lbl) + '</option>';
        }).join('');

        ctx.el.innerHTML =
          '<div class="mb-4"><a href="#/surat-keluar" class="btn btn-secondary btn-sm">' + window.ikon('arrowLeft', 16) + ' Kembali</a></div>' +
          '<div class="glass-card p-6" style="max-width:1040px">' +
          '  <h1 class="h2 mb-4">Buat &amp; Terbitkan Surat Keluar</h1>' +
          '  <form id="sk-form">' +
          '    <div class="grid grid-3 gap-3">' +
          '      <div class="form-group"><label class="form-label">Jenis Surat (19 Kode)</label><select id="sk-jenis" class="form-control">' + jOpts + '</select></div>' +
          '      <div class="form-group"><label class="form-label">Tanggal Surat</label><input type="date" id="sk-tgl" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '" required /></div>' +
          '      <div class="form-group"><label class="form-label">Pejabat Penandatangan</label><select id="sk-pejabat" class="form-control">' + pOpts + '</select></div>' +
          '    </div>' +
          '    <div class="form-group"><label class="form-label">Mitra / Kepada / Tujuan</label><input id="sk-kepada" class="form-control" required placeholder="Ketik manual nama mitra / perusahaan / instansi tujuan" /></div>' +
          '    <div class="form-group"><label class="form-label">Perihal Surat</label><textarea id="sk-perihal" class="form-control" required placeholder="Ringkasan perihal surat..."></textarea></div>' +
          '    <div id="sk-sj-box" class="glass-card p-4 mb-4" style="display:none;border-color:rgba(0,212,255,0.3)">' +
          '      <h3 class="h3 mb-3" style="color:var(--primary)">Detail Khusus Surat Jalan (SJ) &amp; Daftar Material</h3>' +
          '      <div class="grid grid-2 gap-3 mb-3">' +
          '        <div class="form-group"><label class="form-label">Alamat Tujuan</label><input id="sj-alamat" class="form-control" placeholder="Alamat pengiriman..." /></div>' +
          '        <div class="form-group"><label class="form-label">Penanda Tangan (Hormat kami)</label><select id="sj-ttd" class="form-control">' + sjTtdOpts + '</select></div>' +
          '      </div>' +
          '      <div class="grid grid-2 gap-3 mb-3">' +
          '        <div class="form-group"><label class="form-label">No. Kendaraan</label><input id="sj-kendaraan" class="form-control font-mono" placeholder="DA 1234 XX" /></div>' +
          '        <div class="form-group"><label class="form-label">Driver / Ekspedisi</label><input id="sj-driver" class="form-control" placeholder="Nama driver" /></div>' +
          '      </div>' +
          '      <div class="grid grid-3 gap-3 mb-3">' +
          '        <div class="form-group"><label class="form-label">Nama Penerima (Opsional)</label><input id="sj-penerima" class="form-control" placeholder="Nama penerima" /></div>' +
          '        <div class="form-group"><label class="form-label">Nama Mengetahui (Opsional)</label><input id="sj-mengetahui-nama" class="form-control" placeholder="Nama mengetahui" /></div>' +
          '        <div class="form-group"><label class="form-label">Jabatan Mengetahui (Opsional)</label><input id="sj-mengetahui-jab" class="form-control" placeholder="Jabatan mengetahui" /></div>' +
          '      </div>' +
          '      <div class="mb-2 flex items-center justify-between">' +
          '        <label class="form-label" style="margin:0">Daftar Material / Barang</label>' +
          '        <button type="button" class="btn btn-secondary btn-sm" id="btn-sj-add-mat">+ Tambah Baris Material</button>' +
          '      </div>' +
          '      <div class="table-wrap mb-4"><table class="table"><thead><tr><th>Nama Material</th><th style="width:130px;min-width:115px">Qty</th><th style="width:100px">Satuan</th><th>Keterangan</th><th style="width:46px"></th></tr></thead><tbody id="sj-mat-body"></tbody></table></div>' +
          '      <div class="p-3 glass-card mb-3" style="border-color:rgba(200,155,60,0.45)">' +
          '        <label class="flex items-center gap-2 text-sm" style="cursor:pointer"><input type="checkbox" id="sj-link-nota" checked /> <b>Terhubung ke Nota (NT)</b> <span class="badge badge-emerald">Otomatis</span></label>' +
          '        <p class="text-xs text-muted mt-1" style="margin-bottom:0">Saat disimpan, Nota (NT) langsung dibuat &amp; terisi otomatis dalam 1 eksekusi yang sama (tanggal, tujuan, alamat, No. PO = No. SJ, penanda tangan &amp; seluruh daftar barang).</p>' +
          '      </div>' +
          '      <div class="p-3 glass-card" style="border-color:rgba(255,255,255,0.08)">' +
          '        <label class="flex items-center gap-2 text-sm" style="cursor:pointer"><input type="checkbox" id="sj-bulk-chk" /> <b>Mode Mail Merge — Terbitkan &amp; Cetak Banyak Tujuan Sekaligus</b></label>' +
          '        <div id="sj-bulk-area" class="mt-3" style="display:none">' +
          '          <p class="text-xs text-muted mb-2">Masukkan 1 tujuan per baris (bisa copy-paste dari Excel, pisahkan kolom dengan <code>|</code> atau Tab): <code>Kepada | Alamat | No. Kendaraan | Driver</code></p>' +
          '          <textarea id="sj-bulk-lines" class="form-control font-mono" rows="4" placeholder="PT PLN UP2K Kalsel | Jl. Panglima Batur | DA 1001 AA | Budi&#10;PT PLN UP2K Kalteng | Jl. Tjilik Riwut | KH 2002 BB | Andi"></textarea>' +
          '        </div>' +
          '      </div>' +
          '    </div>' +
          '    <div id="sk-nota-box" class="glass-card p-4 mb-4" style="display:none;border-color:rgba(200,155,60,0.45)">' +
          '      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">' +
          '        <h3 class="h3" style="color:#eab308;margin:0">Form Khusus Nota Penjualan / Transaksi (NT)</h3>' +
          '        <button type="button" class="btn btn-secondary btn-sm" id="btn-nt-preview-print">' + IKON_PRINT + ' Pratinjau &amp; Cetak Nota</button>' +
          '      </div>' +
          '      <div class="glass-card p-3 mb-3" style="border-color:rgba(29,78,216,0.35)">' +
          '        <div class="form-group" style="margin-bottom:0">' +
          '          <label class="form-label" for="sk-nt-from-sj"><b>Tarik Data Otomatis dari Surat Jalan (Opsional)</b></label>' +
          '          <select id="sk-nt-from-sj" class="form-control">' + sjPickOpts + '</select>' +
          '          <div class="text-xs text-muted mt-1">Memilih nomor Surat Jalan langsung mengisi seluruh kolom Nota (tanggal, tujuan, alamat, No. PO, penanda tangan) dan daftar barang secara otomatis tanpa mengetik ulang.</div>' +
          '        </div>' +
          '      </div>' +
          '      <div class="grid grid-2 gap-3 mb-3">' +
          '        <div class="glass-card p-3">' +
          '          <div class="text-xs text-muted mb-2" style="font-weight:700;letter-spacing:.05em">INFORMASI TRANSAKSI</div>' +
          '          <div class="grid grid-2 gap-2">' +
          '            <div class="form-group"><label class="form-label">Metode Bayar</label><select id="nt-metode" class="form-control"><option value="Transfer Bank">Transfer Bank</option><option value="Tunai">Tunai</option><option value="Tempo / Kredit">Tempo / Kredit</option><option value="Giro / Cek">Giro / Cek</option></select></div>' +
          '            <div class="form-group"><label class="form-label">Status</label><select id="nt-status" class="form-control"><option value="Lunas">Lunas</option><option value="Belum Lunas">Belum Lunas</option><option value="DP / Sebagian">DP / Sebagian</option></select></div>' +
          '          </div>' +
          '        </div>' +
          '        <div class="glass-card p-3">' +
          '          <div class="text-xs text-muted mb-2" style="font-weight:700;letter-spacing:.05em">DATA PEMBELI / PELANGGAN</div>' +
          '          <div class="form-group"><label class="form-label">Alamat Pembeli</label><input id="nt-alamat" class="form-control" placeholder="Alamat lengkap pembeli..." /></div>' +
          '          <div class="grid grid-2 gap-2">' +
          '            <div class="form-group"><label class="form-label">No. Telepon</label><input id="nt-telp" class="form-control" placeholder="08xx / (0283)..." /></div>' +
          '            <div class="form-group"><label class="form-label">No. PO</label><input id="nt-po" class="form-control font-mono" placeholder="Nomor PO (opsional)" /></div>' +
          '          </div>' +
          '        </div>' +
          '      </div>' +
          '      <div class="mb-2 flex items-center justify-between">' +
          '        <label class="form-label" style="margin:0">Daftar Barang &amp; Spesifikasi</label>' +
          '        <button type="button" class="btn btn-secondary btn-sm" id="btn-nt-add-row">+ Tambah Barang</button>' +
          '      </div>' +
          '      <div class="table-wrap mb-3"><table class="table"><thead><tr><th>Nama Barang &amp; Spesifikasi</th><th style="width:130px;min-width:115px">Qty</th><th style="width:95px">Satuan</th><th style="width:135px">Harga Satuan</th><th style="width:135px">Subtotal</th><th style="width:44px"></th></tr></thead><tbody id="nt-items-body"></tbody></table></div>' +
          '      <div class="grid grid-2 gap-3 mb-3">' +
          '        <div>' +
          '          <div class="form-group"><label class="form-label">Catatan &amp; Ketentuan</label><textarea id="nt-catatan" class="form-control" rows="4">' + window.esc(NOTA_CATATAN_DEFAULT) + '</textarea></div>' +
          '          <div class="form-group"><label class="form-label">Pembayaran via Transfer (Tekan Enter untuk baris baru)</label><textarea id="nt-transfer" class="form-control" rows="3" placeholder="Bank Mandiri / BCA No. Rek ...&#10;a.n. Nama Pemilik Rekening"></textarea></div>' +
          '        </div>' +
          '        <div class="glass-card p-3">' +
          '          <div class="flex justify-between text-sm mb-2"><span>Subtotal</span><b id="nt-sub-txt" class="font-mono">Rp 0</b></div>' +
          '          <div class="form-group"><label class="form-label">Diskon (Rp)</label><input type="number" id="nt-diskon" class="form-control" min="0" value="0" /></div>' +
          '          <div class="form-group"><label class="form-label">DP / Uang Muka (Rp)</label><input type="number" id="nt-dp" class="form-control" min="0" value="0" /></div>' +
          '          <div class="form-group"><label class="form-label">DPP (Rp)</label><input type="number" id="nt-dpp" class="form-control" min="0" placeholder="Otomatis Subtotal - Diskon - DP" /></div>' +
          '          <div class="form-group"><label class="form-label">DPP Lainnya (Rp) <span class="text-xs text-muted">(Otomatis 11/12 DPP)</span></label><input type="number" id="nt-dpplain" class="form-control" min="0" placeholder="Otomatis 11/12 DPP" /></div>' +
          '          <div class="form-group"><label class="form-label">PPN 12% (Rp) <button type="button" class="btn btn-secondary btn-sm" id="nt-ppn-0" style="padding:1px 6px;font-size:10px;margin-left:6px">Tanpa PPN</button> <button type="button" class="btn btn-secondary btn-sm" id="nt-ppn-auto" style="padding:1px 6px;font-size:10px">Otomatis 12%</button></label><input type="number" id="nt-ppn" class="form-control" min="0" placeholder="Otomatis 12% x DPP Lainnya" /></div>' +
          '          <div class="flex justify-between items-center p-3" style="border-radius:10px;background:rgba(30,58,95,.75);border:1px solid #c89b3c"><span style="color:#eab308;font-weight:700">TOTAL AKHIR</span><b id="nt-total-txt" class="font-mono" style="color:#eab308;font-size:16px">Rp 0</b></div>' +
          '        </div>' +
          '      </div>' +
          '      <div class="grid grid-3 gap-3">' +
          '        <div class="form-group"><label class="form-label">Tanda Terima / Pembeli (Opsional)</label><input id="nt-penerima" class="form-control" placeholder="Nama penerima / pembeli" /></div>' +
          '        <div class="form-group"><label class="form-label">Mengetahui (Opsional)</label><select id="nt-mengetahui" class="form-control">' + sjTtdOpts + '</select></div>' +
          '        <div class="form-group"><label class="form-label">Hormat kami</label><select id="nt-ttd" class="form-control">' + sjTtdOpts + '</select></div>' +
          '      </div>' +
          '    </div>' +
          '    <div class="flex flex-wrap gap-3">' +
          '      <button type="submit" class="btn btn-secondary" data-mode="DRAF" id="btn-sk-draf">Simpan sebagai Draf</button>' +
          '      <button type="submit" class="btn btn-primary" data-mode="TERBIT" id="btn-sk-terbit">' + window.ikon('check', 16) + ' Simpan &amp; Langsung Terbitkan</button>' +
          '      <button type="button" class="btn btn-secondary" id="btn-sk-print-nota" style="display:none">' + IKON_PRINT + ' Cetak Nota</button>' +
          '    </div>' +
          '  </form>' +
          '</div>';
      });
    },
    afterRender: function (ctx) {
      var mode = 'DRAF';
      document.getElementById('btn-sk-draf').onclick = function () { mode = 'DRAF'; };
      document.getElementById('btn-sk-terbit').onclick = function () { mode = 'TERBIT'; };

      var jSel = document.getElementById('sk-jenis');
      var sjBox = document.getElementById('sk-sj-box');
      var notaBox = document.getElementById('sk-nota-box');
      var btnPrintNota = document.getElementById('btn-sk-print-nota');
      var ntBody = document.getElementById('nt-items-body');
      var matBody = document.getElementById('sj-mat-body');
      var bulkChk = document.getElementById('sj-bulk-chk');
      var bulkArea = document.getElementById('sj-bulk-area');
      var kepadaEl = document.getElementById('sk-kepada');

      function hitungNota(autoMode) {
        if (!ntBody) return { sub: 0, dsk: 0, dpp: 0, dl: 0, ppn: 0, dp: 0 };
        var sub = 0;
        Array.prototype.slice.call(ntBody.querySelectorAll('tr')).forEach(function (tr) {
          var q = Number(tr.querySelector('.nt-q').value || 0);
          var h = Number(tr.querySelector('.nt-h').value || 0);
          var s = q * h;
          sub += s;
          tr.querySelector('.nt-s').textContent = rpNota(s);
        });
        var dsk = Number((document.getElementById('nt-diskon') || {}).value || 0);
        var dppInp = document.getElementById('nt-dpp');
        var dlInp = document.getElementById('nt-dpplain');
        var ppnInp = document.getElementById('nt-ppn');
        var dpInp = document.getElementById('nt-dp');
        var dp = Number((dpInp || {}).value || 0);
        if (autoMode !== false && autoMode !== 'fromDpp') {
          var dppAuto = Math.max(0, sub - dsk - dp);
          if (dppInp) dppInp.value = dppAuto > 0 ? dppAuto : '';
        }
        var dpp = Number((dppInp || {}).value || 0);
        if (autoMode !== false) {
          var dlAuto = dpp > 0 ? Math.round((dpp * 11) / 12) : 0;
          if (dlInp) dlInp.value = dlAuto > 0 ? dlAuto : '';
          if (ppnInp) ppnInp.value = dlAuto > 0 ? Math.round(dlAuto * 0.12) : '';
        }
        var dl = Number((dlInp || {}).value || 0);
        var ppn = Number((ppnInp || {}).value || 0);
        var subEl = document.getElementById('nt-sub-txt');
        var totEl = document.getElementById('nt-total-txt');
        if (subEl) subEl.textContent = rpNota(sub);
        if (totEl) totEl.textContent = rpNota(Math.max(0, dpp + ppn));
        return { sub: sub, dsk: dsk, dpp: dpp, dl: dl, ppn: ppn, dp: dp };
      }

      function addNtRow(nama, qty, sat, harga) {
        if (!ntBody) return;
        var tr = document.createElement('tr');
        tr.innerHTML =
          '<td><input class="form-control nt-n" value="' + window.esc(nama || '') + '" placeholder="Nama barang & spesifikasi" /></td>' +
          '<td><input type="number" class="form-control nt-q" style="min-width:95px" value="' + window.esc(qty || 1) + '" min="0" /></td>' +
          '<td><input class="form-control nt-u" value="' + window.esc(sat || 'Pcs') + '" placeholder="Pcs/Rim" /></td>' +
          '<td><input type="number" class="form-control nt-h" value="' + window.esc(harga || 0) + '" min="0" /></td>' +
          '<td class="font-mono nowrap nt-s" style="vertical-align:middle">Rp 0</td>' +
          '<td><button type="button" class="btn btn-danger btn-sm nt-del">&times;</button></td>';
        tr.querySelector('.nt-q').oninput = function () { hitungNota(true); };
        tr.querySelector('.nt-h').oninput = function () { hitungNota(true); };
        tr.querySelector('.nt-del').onclick = function () { if (ntBody.children.length > 1) { tr.remove(); hitungNota(true); } };
        ntBody.appendChild(tr);
        hitungNota(true);
      }

      function collectNotaDetail() {
        var ttdSel = document.getElementById('nt-ttd');
        var ttdNama = ttdSel ? ttdSel.value : '';
        var ttdJab = (ttdSel && ttdSel.options[ttdSel.selectedIndex]) ? (ttdSel.options[ttdSel.selectedIndex].dataset.jabatan || '') : '';
        var mengSel = document.getElementById('nt-mengetahui');
        var mengNama = mengSel ? mengSel.value : '';
        var mengJab = (mengSel && mengSel.options[mengSel.selectedIndex]) ? (mengSel.options[mengSel.selectedIndex].dataset.jabatan || '') : '';
        var catEl = document.getElementById('nt-catatan');
        var items = ntBody ? Array.prototype.slice.call(ntBody.querySelectorAll('tr')).map(function (tr) {
          return {
            nama: tr.querySelector('.nt-n').value.trim(),
            qty: Number(tr.querySelector('.nt-q').value || 0),
            satuan: tr.querySelector('.nt-u').value.trim(),
            harga: Number(tr.querySelector('.nt-h').value || 0)
          };
        }).filter(function (x) { return x.nama; }) : [];
        return JSON.stringify({
          jenisForm: 'NOTA',
          metodeBayar: (document.getElementById('nt-metode') || {}).value || 'Transfer Bank',
          statusBayar: (document.getElementById('nt-status') || {}).value || 'Lunas',
          alamat: ((document.getElementById('nt-alamat') || {}).value || '').trim(),
          telepon: ((document.getElementById('nt-telp') || {}).value || '').trim(),
          noPo: ((document.getElementById('nt-po') || {}).value || '').trim(),
          items: items,
          diskon: Number((document.getElementById('nt-diskon') || {}).value || 0),
          dpp: Number((document.getElementById('nt-dpp') || {}).value || 0),
          dppLainnya: Number((document.getElementById('nt-dpplain') || {}).value || 0),
          ppn: Number((document.getElementById('nt-ppn') || {}).value || 0),
          dpUangMuka: Number((document.getElementById('nt-dp') || {}).value || 0),
          catatan: catEl ? catEl.value : '',
          infoTransfer: ((document.getElementById('nt-transfer') || {}).value || '').trim(),
          penerima: ((document.getElementById('nt-penerima') || {}).value || '').trim(),
          mengetahuiNama: mengNama,
          mengetahuiJabatan: mengJab,
          penandatangan: ttdNama,
          penandatanganJabatan: ttdJab
        });
      }

      function previewCetakNotaForm() {
        cetakNota({
          nomorSurat: '(PRATINJAU)',
          verificationCode: '',
          pejabatTtdId: (document.getElementById('sk-pejabat') || {}).value || '',
          tanggalSurat: (document.getElementById('sk-tgl') || {}).value || '',
          kepada: ((document.getElementById('sk-kepada') || {}).value || '').trim(),
          perihal: ((document.getElementById('sk-perihal') || {}).value || '').trim(),
          detailSj: collectNotaDetail()
        });
      }

      function addMatRow(nama, qty, sat, ket) {
        var tr = document.createElement('tr');
        tr.innerHTML =
          '<td><input class="form-control sj-m-nama" value="' + window.esc(nama || '') + '" placeholder="Nama material" /></td>' +
          '<td><input type="number" class="form-control sj-m-qty" style="min-width:95px" value="' + window.esc(qty || 1) + '" min="0" /></td>' +
          '<td><input class="form-control sj-m-sat" value="' + window.esc(sat || 'Pcs') + '" placeholder="Pcs/Unit" /></td>' +
          '<td><input class="form-control sj-m-ket" value="' + window.esc(ket || '') + '" placeholder="Ket." /></td>' +
          '<td><button type="button" class="btn btn-danger btn-sm sj-m-del">&times;</button></td>';
        tr.querySelector('.sj-m-del').onclick = function () { if (matBody.children.length > 1) tr.remove(); };
        matBody.appendChild(tr);
      }
      function toggleSj() {
        var isSj = jSel && jSel.value === 'SJ';
        var isNt = jSel && jSel.value === 'NT';
        if (sjBox) sjBox.style.display = isSj ? 'block' : 'none';
        if (notaBox) notaBox.style.display = isNt ? 'block' : 'none';
        if (btnPrintNota) btnPrintNota.style.display = isNt ? 'inline-flex' : 'none';
        if (isSj && matBody && !matBody.children.length) addMatRow('', 1, 'Unit', '');
        if (isNt && ntBody && !ntBody.children.length) addNtRow('', 1, 'Pcs', 0);
        if (!isSj && bulkChk) { bulkChk.checked = false; if (bulkArea) bulkArea.style.display = 'none'; kepadaEl.required = true; }
      }
      if (jSel) { jSel.onchange = toggleSj; toggleSj(); }
      var btnAddMat = document.getElementById('btn-sj-add-mat');
      if (btnAddMat) btnAddMat.onclick = function () { addMatRow('', 1, 'Unit', ''); };
      var btnAddNt = document.getElementById('btn-nt-add-row');
      if (btnAddNt) btnAddNt.onclick = function () { addNtRow('', 1, 'Pcs', 0); };
      if (document.getElementById('nt-diskon')) document.getElementById('nt-diskon').oninput = function () { hitungNota(true); };
      if (document.getElementById('nt-dpp')) document.getElementById('nt-dpp').oninput = function () { hitungNota('fromDpp'); };
      if (document.getElementById('nt-dpplain')) document.getElementById('nt-dpplain').oninput = function () {
        var dl = Number(this.value || 0);
        var ppnInp = document.getElementById('nt-ppn');
        if (ppnInp) ppnInp.value = dl > 0 ? Math.round(dl * 0.12) : 0;
        hitungNota(false);
      };
      if (document.getElementById('nt-ppn')) document.getElementById('nt-ppn').oninput = function () { hitungNota(false); };
      if (document.getElementById('nt-dp')) document.getElementById('nt-dp').oninput = function () { hitungNota(true); };
      if (document.getElementById('nt-ppn-0')) document.getElementById('nt-ppn-0').onclick = function () { document.getElementById('nt-ppn').value = 0; hitungNota(false); };
      if (document.getElementById('nt-ppn-auto')) document.getElementById('nt-ppn-auto').onclick = function () { hitungNota('fromDpp'); };
      if (document.getElementById('btn-nt-preview-print')) document.getElementById('btn-nt-preview-print').onclick = previewCetakNotaForm;
      if (btnPrintNota) btnPrintNota.onclick = previewCetakNotaForm;
      var selFromSj = document.getElementById('sk-nt-from-sj');
      if (selFromSj) selFromSj.onchange = function () {
        var sjId = selFromSj.value;
        if (!sjId) return;
        var list = (ctx && ctx._sjList) || [];
        var sj = list.filter(function (x) { return x.id === sjId; })[0];
        if (!sj) return;
        var det = {};
        try { det = JSON.parse(sj.detailSj || '{}') || {}; } catch (e) { det = {}; }
        if (sj.tanggalSurat && document.getElementById('sk-tgl')) document.getElementById('sk-tgl').value = String(sj.tanggalSurat).slice(0, 10);
        if (sj.kepada && document.getElementById('sk-kepada')) document.getElementById('sk-kepada').value = sj.kepada;
        if (document.getElementById('sk-perihal')) {
          var pr = sj.perihal || sj.kepada || '';
          document.getElementById('sk-perihal').value = /^nota\b/i.test(pr) ? pr : ('Nota ' + pr);
        }
        if (sj.pejabatTtdId && document.getElementById('sk-pejabat')) document.getElementById('sk-pejabat').value = sj.pejabatTtdId;
        if (document.getElementById('nt-alamat')) document.getElementById('nt-alamat').value = det.alamat || '';
        if (document.getElementById('nt-po')) document.getElementById('nt-po').value = sj.nomorSurat || '';
        if (document.getElementById('nt-penerima')) document.getElementById('nt-penerima').value = det.penerimaNama || '';
        var mengEl = document.getElementById('nt-mengetahui');
        if (mengEl && det.mengetahuiNama) {
          for (var mi = 0; mi < mengEl.options.length; mi++) {
            if (mengEl.options[mi].value === det.mengetahuiNama) { mengEl.selectedIndex = mi; break; }
          }
        }
        var ttdEl = document.getElementById('nt-ttd');
        if (ttdEl && det.penandatangan) {
          for (var ti = 0; ti < ttdEl.options.length; ti++) {
            if (ttdEl.options[ti].value === det.penandatangan) { ttdEl.selectedIndex = ti; break; }
          }
        }
        var sjItems = (det.items || []).filter(function (m) { return m && m.nama; });
        if (ntBody && sjItems.length) {
          ntBody.innerHTML = '';
          sjItems.forEach(function (m) {
            addNtRow(m.nama, Number(m.qty || 1), m.satuan || 'Pcs', 0);
          });
        }
        hitungNota(true);
        window.Toast.show('Data Nota & ' + sjItems.length + ' barang berhasil ditarik dari SJ ' + (sj.nomorSurat || '(Draf)') + '.', 'success');
      };
      if (bulkChk) bulkChk.onchange = function () {
        if (bulkArea) bulkArea.style.display = bulkChk.checked ? 'block' : 'none';
        kepadaEl.required = !bulkChk.checked;
      };

      function collectMats() {
        if (!matBody) return [];
        return Array.prototype.slice.call(matBody.querySelectorAll('tr')).map(function (tr) {
          return {
            nama: tr.querySelector('.sj-m-nama').value.trim(),
            qty: tr.querySelector('.sj-m-qty').value,
            satuan: tr.querySelector('.sj-m-sat').value.trim(),
            ket: tr.querySelector('.sj-m-ket').value.trim()
          };
        }).filter(function (m) { return m.nama; });
      }

      document.getElementById('sk-form').onsubmit = function (e) {
        e.preventDefault();
        var kode = document.getElementById('sk-jenis').value;
        var pejabatId = document.getElementById('sk-pejabat').value;
        var perihal = document.getElementById('sk-perihal').value.trim();
        var mats = kode === 'SJ' ? collectMats() : [];

        var ttdSel = document.getElementById('sj-ttd');
        var ttdNama = ttdSel ? ttdSel.value : '';
        var ttdJab = (ttdSel && ttdSel.options[ttdSel.selectedIndex]) ? (ttdSel.options[ttdSel.selectedIndex].dataset.jabatan || '') : '';
        var penNama = document.getElementById('sj-penerima') ? document.getElementById('sj-penerima').value.trim() : '';
        var mengNama = document.getElementById('sj-mengetahui-nama') ? document.getElementById('sj-mengetahui-nama').value.trim() : '';
        var mengJab = document.getElementById('sj-mengetahui-jab') ? document.getElementById('sj-mengetahui-jab').value.trim() : '';

        var linkNota = kode === 'SJ' && !!(document.getElementById('sj-link-nota') && document.getElementById('sj-link-nota').checked);

        if (kode === 'SJ' && bulkChk && bulkChk.checked) {
          var rawLines = (document.getElementById('sj-bulk-lines').value || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
          if (!rawLines.length) { window.Toast.show('Isi minimal 1 baris tujuan pada Mode Mail Merge.', 'error'); return; }
          var batchItems = [];
          rawLines.forEach(function (line) {
            var cols = line.indexOf('|') !== -1 ? line.split('|') : line.split('\t');
            var kpd = (cols[0] || '').trim();
            if (!kpd) return;
            var det = JSON.stringify({
              alamat: (cols[1] || document.getElementById('sj-alamat').value || '').trim(),
              kendaraan: (cols[2] || document.getElementById('sj-kendaraan').value || '').trim(),
              driver: (cols[3] || document.getElementById('sj-driver').value || '').trim(),
              penandatangan: ttdNama,
              penandatanganJabatan: ttdJab,
              penerimaNama: penNama,
              mengetahuiNama: mengNama,
              mengetahuiJabatan: mengJab,
              items: mats
            });
            batchItems.push({
              tanggalSurat: document.getElementById('sk-tgl').value,
              pejabatTtdId: pejabatId,
              kontakId: '',
              kepada: kpd,
              perihal: perihal,
              detailSj: det
            });
          });
          if (!batchItems.length) { window.Toast.show('Isi minimal 1 baris tujuan yang valid.', 'error'); return; }
          window.T('simpanSuratJalanBatch', {
            items: batchItems,
            tanggalSurat: document.getElementById('sk-tgl').value,
            pejabatTtdId: pejabatId,
            perihal: perihal,
            langsungTerbit: mode === 'TERBIT',
            buatNotaOtomatis: linkNota
          }, { sesudah: [['getSuratKeluarList', {}], ['dash.data', {}], ['getPublicDashboard', {}]] }).then(function (res) {
            var sjCreated = (res && res.sjList) || [];
            var ntCount = (res && res.totalNota) || 0;
            window.Toast.show(sjCreated.length + ' Surat Jalan' + (ntCount ? (' + ' + ntCount + ' Nota (NT) otomatis') : '') + ' berhasil diproses!', 'success');
            window.Router.go('surat-keluar');
            setTimeout(function () { cetakSuratJalanMassal(sjCreated); }, 200);
          }).catch(function (err) { window.Toast.show(err.message, 'error'); });
          return;
        }

        var detailSj = kode === 'SJ' ? JSON.stringify({
          alamat: document.getElementById('sj-alamat').value.trim(),
          kendaraan: document.getElementById('sj-kendaraan').value.trim(),
          driver: document.getElementById('sj-driver').value.trim(),
          penandatangan: ttdNama,
          penandatanganJabatan: ttdJab,
          penerimaNama: penNama,
          mengetahuiNama: mengNama,
          mengetahuiJabatan: mengJab,
          items: mats
        }) : (kode === 'NT' ? collectNotaDetail() : '');

        var payload = {
          kodeJenis: kode,
          tanggalSurat: document.getElementById('sk-tgl').value,
          pejabatTtdId: pejabatId,
          kontakId: '',
          kepada: document.getElementById('sk-kepada').value.trim(),
          perihal: perihal,
          detailSj: detailSj,
          langsungTerbit: mode === 'TERBIT',
          buatNotaOtomatis: linkNota
        };
        var sesudahList = mode === 'TERBIT'
          ? [['getSuratKeluarList', {}], ['dash.data', {}], ['getPublicDashboard', {}]]
          : [['getSuratKeluarList', {}]];
        window.T('addSuratKeluar', payload, { sesudah: sesudahList }).then(function (hasil) {
          if (mode === 'TERBIT') {
            window.Router.go('surat-keluar');
            setTimeout(function () { bukaModalTerbitSukses(hasil); }, 120);
            return;
          }
          var msg = (hasil && hasil.notaTerkait)
            ? 'Draf Surat Jalan & Draf Nota (NT) otomatis berhasil disimpan.'
            : 'Draf surat keluar disimpan.';
          window.Toast.show(msg, 'success');
          window.Router.go('surat-keluar');
        }).catch(function (err) { window.Toast.show(err.message, 'error'); });
      };
    }
  });
})();
