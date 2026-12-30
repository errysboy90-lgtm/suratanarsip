// ============================================================================
// MODUL STITCH: Laporan & Ekspor, Log Aktivitas, Master Perusahaan/Pejabat,
// Manajemen Pengguna (RBAC), & Pengaturan (Doc Engine + Migrasi + Rahasia)
// ============================================================================
(function () {
  function downloadCsv(filename, rows) {
    if (!rows || !rows.length) { window.Toast.show('Tidak ada data untuk diekspor.', 'error'); return; }
    var keys = Object.keys(rows[0]).filter(function (k) { return k !== 'deletedAt' && k !== 'passwordHash' && k !== 'salt'; });
    var csv = [keys.join(',')].concat(rows.map(function (r) {
      return keys.map(function (k) { return '"' + String(r[k] == null ? '' : r[k]).replace(/"/g, '""') + '"'; }).join(',');
    })).join('\n');
    var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
  }

  // 1. LAPORAN & EKSPOR (Stitch UI: 8 Kategori Tabs + Filter + Auto-Sum + Ekspor Excel/PDF)
  var LAPORAN_KATEGORI = [
    { key: 'surat-masuk', id: 'getSuratMasukList', nama: 'Surat Masuk', roles: ['SUPER_ADMIN', 'ADMIN', 'STAFF'], map: function (r) { return { no: r.nomorAgenda, tgl: r.tanggalTerima, perihal: r.perihal, pihak: r.asalSurat, status: r.status, nilai: 0 }; } },
    { key: 'surat-keluar', id: 'getSuratKeluarList', nama: 'Surat Keluar', roles: ['SUPER_ADMIN', 'ADMIN', 'STAFF'], map: function (r) { return { no: r.nomorSurat || '(Draf)', tgl: r.tanggalSurat, perihal: r.perihal, pihak: r.kepada, status: r.status, nilai: 0 }; } },
    { key: 'surat-jalan', id: 'getSuratKeluarList', nama: 'Surat Jalan', roles: ['SUPER_ADMIN', 'ADMIN', 'STAFF'], filter: function (r) { return r.kodeJenis === 'SJ'; }, map: function (r) { var det = {}; try { det = JSON.parse(r.detailSj || '{}') || {}; } catch (e) {} var mats = (det.items || []).map(function (m) { return m.nama + ' (' + m.qty + ' ' + m.satuan + ')'; }).join(', '); return { no: r.nomorSurat || '(Draf)', tgl: r.tanggalSurat, perihal: r.perihal + (mats ? ' — Material: ' + mats : ''), pihak: r.kepada, status: r.status, nilai: 0 }; } },
    { key: 'nota', id: 'getSuratKeluarList', nama: 'Nota', roles: ['SUPER_ADMIN', 'ADMIN', 'STAFF'], filter: function (r) { return r.kodeJenis === 'NT'; }, map: function (r) { var det = {}; try { det = JSON.parse(r.detailSj || '{}') || {}; } catch (e) {} var items = det.items || []; var sub = items.reduce(function (s, m) { return s + (Number(m.qty || 0) * Number(m.harga || 0)); }, 0); var dsk = Number(det.diskon || 0); var dp = Number(det.dpUangMuka || 0); var dpp = (det.dpp !== undefined && det.dpp !== '') ? Number(det.dpp || 0) : Math.max(0, sub - dsk - dp); var dl = (det.dppLainnya !== undefined && det.dppLainnya !== '') ? Number(det.dppLainnya || 0) : Math.round((dpp * 11) / 12); var ppn = (det.ppn !== undefined && det.ppn !== '') ? Number(det.ppn || 0) : Math.round(dl * 0.12); var tot = Math.max(0, dpp + ppn); return { no: r.nomorSurat || '(Draf)', tgl: r.tanggalSurat, perihal: r.perihal || (items[0] ? items[0].nama : 'Nota'), pihak: r.kepada, status: det.statusBayar || r.status, nilai: tot }; } },
    { key: 'kontrak-keluar', id: 'getKontrakKeluarList', nama: 'Kontrak Keluar', roles: ['SUPER_ADMIN', 'ADMIN'], map: function (r) { return { no: r.nomorKontrak, tgl: r.tanggalMulai, perihal: r.kodeJenis + ' — ' + r.mitra, pihak: r.mitra, status: r.status, nilai: Number(r.nilaiKontrak || 0) }; } },
    { key: 'kontrak-masuk', id: 'getKontrakMasukList', nama: 'Kontrak Masuk', roles: ['SUPER_ADMIN', 'ADMIN'], map: function (r) { return { no: r.idInternal + ' / ' + r.nomorKontrak, tgl: r.tanggalMulai, perihal: r.perihal || '-', pihak: r.pihakPemberiKerja, status: r.status, nilai: Number(r.nilaiKontrak || 0) }; } },
    { key: 'efaktur', id: 'getEFakturList', nama: 'E-Faktur', roles: ['SUPER_ADMIN', 'ADMIN'], map: function (r) { return { no: r.nomorEFaktur, tgl: r.tanggalEFaktur, perihal: r.perihal || r.catatan || 'Faktur Pajak DJP', pihak: r.tujuanCustomer, status: r.statusCoretax || 'TERSIMPAN', nilai: Number(r.nilaiFaktur || 0) }; } },
    { key: 'berita-acara', id: 'getBeritaAcaraList', nama: 'Berita Acara', roles: ['SUPER_ADMIN', 'ADMIN'], map: function (r) { return { no: r.nomorBA, tgl: r.tanggalKegiatan, perihal: r.perihal, pihak: r.mitra, status: r.kodeJenis, nilai: 0 }; } },
    { key: 'arsip-penting', id: 'getArsipPentingList', nama: 'Arsip Penting', roles: ['SUPER_ADMIN', 'ADMIN'], map: function (r) { return { no: r.nomorDokumen, tgl: r.tanggalTerbit, perihal: r.judulDokumen, pihak: r.jenisDokumen, status: r.klasifikasi, nilai: 0 }; } }
  ];

  window.Router.daftar('laporan', {
    render: function (ctx) {
      var role = (window.Sesi.me && window.Sesi.me.role) || 'STAFF';
      var list = LAPORAN_KATEGORI.filter(function (j) { return j.roles.indexOf(role) !== -1; });
      var activeId = window.HST.lapKat || list[0].key;
      var activeSpec = list.filter(function (x) { return x.key === activeId; })[0] || list[0];
      window.HST.lapKat = activeSpec.key;

      return Promise.all([
        window.Q(activeSpec.id, {}),
        window.Q('getMasterPejabat', {}).catch(function () { return []; })
      ]).then(function (resAll) {
        if (ctx.basi()) return;
        var rawRows = resAll[0], pejabatList = resAll[1] || [];
        var baseRows = activeSpec.filter ? (rawRows || []).filter(activeSpec.filter) : (rawRows || []);
        var mapped = baseRows.map(activeSpec.map);
        var from = window.HST.lapFrom || '';
        var to = window.HST.lapTo || '';
        var bln = window.HST.lapBulan || '';
        var thn = window.HST.lapTahun || '';
        var stFilter = window.HST.lapStatus || 'Semua';

        var yearsSet = {};
        for (var yLoop = 2026; yLoop <= 2030; yLoop++) yearsSet[String(yLoop)] = 1;
        mapped.forEach(function (r) { var y = String(r.tgl || '').slice(0, 4); if (/^\d{4}$/.test(y)) yearsSet[y] = 1; });
        var years = Object.keys(yearsSet).sort();

        var filtered = mapped.filter(function (r) {
          var tglStr = String(r.tgl || '');
          if (thn && tglStr.slice(0, 4) !== thn) return false;
          if (bln && tglStr.slice(5, 7) !== bln) return false;
          if (from && tglStr < from) return false;
          if (to && tglStr > to) return false;
          if (stFilter !== 'Semua' && String(r.status) !== stFilter) return false;
          return true;
        });

        window.HST._lapFiltered = filtered;
        window.HST._lapTitle = activeSpec.nama;
        window.HST._lapPejabat = pejabatList;

        var totalNilai = filtered.reduce(function (s, r) { return s + (Number(r.nilai) || 0); }, 0);
        var tabsHtml = list.map(function (j) {
          var isAct = j.key === activeSpec.key;
          return '<button type="button" class="chip-filter lap-tab' + (isAct ? ' active' : '') + '" data-id="' + j.key + '">' + window.esc(j.nama) + '</button>';
        }).join('');

        var statuses = ['Semua'];
        mapped.forEach(function (r) { if (r.status && statuses.indexOf(r.status) === -1) statuses.push(r.status); });
        var stOpts = statuses.map(function (s) {
          return '<option value="' + window.esc(s) + '"' + (stFilter === s ? ' selected' : '') + '>' + (s === 'Semua' ? 'Semua Status' : window.esc(s)) + '</option>';
        }).join('');
        var namaBulan = [['01', 'Januari'], ['02', 'Februari'], ['03', 'Maret'], ['04', 'April'], ['05', 'Mei'], ['06', 'Juni'], ['07', 'Juli'], ['08', 'Agustus'], ['09', 'September'], ['10', 'Oktober'], ['11', 'November'], ['12', 'Desember']];
        var blnOpts = '<option value="">Semua Bulan</option>' + namaBulan.map(function (b) {
          return '<option value="' + b[0] + '"' + (bln === b[0] ? ' selected' : '') + '>' + b[1] + '</option>';
        }).join('');
        var thnOpts = '<option value="">Semua Tahun</option>' + years.map(function (y) {
          return '<option value="' + y + '"' + (thn === y ? ' selected' : '') + '>' + y + '</option>';
        }).join('');
        function makePejOpts(selId) {
          return '<option value="">-- Kosongkan (Garis Tanda Tangan) --</option>' + pejabatList.map(function (p) {
            return '<option value="' + window.esc(p.id) + '"' + (selId === p.id ? ' selected' : '') + '>' + window.esc(p.namaPejabat) + ' (' + window.esc(p.jabatan) + ')</option>';
          }).join('');
        }

        var trs = filtered.map(function (r) {
          var sCls = /TERBIT|SELESAI|AKTIF|TERSIMPAN|PUBLIK/i.test(r.status) ? 'badge-emerald' : /DRAF|AKAN|DIDISPOSISI|INTERNAL/i.test(r.status) ? 'badge-amber' : 'badge-cyan';
          return '<tr>' +
            '<td class="font-mono table-code">' + window.esc(r.no) + '</td>' +
            '<td class="nowrap">' + window.esc(window.fmtTgl(r.tgl)) + '</td>' +
            '<td style="max-width:260px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="' + window.esc(r.perihal) + '">' + window.esc(r.perihal) + '</td>' +
            '<td><b>' + window.esc(r.pihak || '-') + '</b></td>' +
            '<td class="nowrap"><span class="badge ' + sCls + '">' + window.esc(r.status) + '</span></td>' +
            '<td class="font-mono nowrap" style="text-align:right">' + (r.nilai ? Number(r.nilai).toLocaleString('id-ID') : '-') + '</td>' +
            '</tr>';
        }).join('') || '<tr><td colspan="6" class="text-center text-muted p-6">Tidak ada data sesuai filter.</td></tr>';

        ctx.el.innerHTML =
          '<div class="stitch-header">' +
          '  <div>' +
          '    <div class="stitch-breadcrumb" style="color:var(--primary)">' + window.ikon('chart', 14) + ' <span>PUSAT PELAPORAN &amp; AUDIT</span></div>' +
          '    <h1 class="h1">Laporan &amp; Ekspor Data</h1>' +
          '    <p class="text-sm text-muted">Ekspor laporan operasional &amp; audit trail ke format Excel (.xlsx/.csv) dan PDF resmi</p>' +
          '  </div>' +
          '  <span class="badge badge-emerald"><span class="pulse-dot pulse-dot-emerald"></span>Sinkronisasi Real-time Aktif</span>' +
          '</div>' +

          '<div class="glass-card p-6 mb-6" style="border-color:rgba(0,212,255,0.25)">' +
          '  <div class="stitch-step-head">' +
          '    <span class="stitch-step-icon stitch-step-cyan">' + window.ikon('chart', 18) + '</span>' +
          '    <div style="flex:1"><h2 class="h3">Filter &amp; Konfigurasi Laporan</h2></div>' +
          '    <span class="text-xs text-muted">Pilih jenis laporan &amp; periode</span>' +
          '  </div>' +
          '  <div class="form-group">' +
          '    <label class="form-label">Jenis Laporan (' + list.length + ' Kategori)</label>' +
          '    <div class="flex flex-wrap gap-2">' + tabsHtml + '</div>' +
          '  </div>' +
          '  <div class="grid grid-3 gap-3 items-end mb-3">' +
          '    <div class="form-group" style="margin:0"><label class="form-label">Periode Bulan</label><select id="lap-bulan" class="form-control">' + blnOpts + '</select></div>' +
          '    <div class="form-group" style="margin:0"><label class="form-label">Periode Tahun</label><select id="lap-tahun" class="form-control">' + thnOpts + '</select></div>' +
          '    <div class="form-group" style="margin:0"><label class="form-label">Filter Status</label><select id="lap-status" class="form-control">' + stOpts + '</select></div>' +
          '  </div>' +
          '  <div class="grid grid-3 gap-3 items-end mb-3">' +
          '    <div class="form-group" style="margin:0"><label class="form-label">Rentang Tanggal (Dari)</label><input type="date" id="lap-from" class="form-control" value="' + window.esc(from) + '" /></div>' +
          '    <div class="form-group" style="margin:0"><label class="form-label">Rentang Tanggal (Sampai)</label><input type="date" id="lap-to" class="form-control" value="' + window.esc(to) + '" /></div>' +
          '    <div class="flex gap-2">' +
          '      <button type="button" class="btn btn-primary btn-sm" style="flex:1;background:linear-gradient(90deg,var(--tertiary-container),var(--primary-container));color:#001f27" id="btn-lap-excel">' + window.ikon('download', 15) + ' Excel</button>' +
          '      <button type="button" class="btn btn-secondary btn-sm" style="flex:1;border-color:var(--primary-container);color:var(--primary)" id="btn-lap-pdf">PDF Kop</button>' +
          '    </div>' +
          '  </div>' +
          '  <div class="grid grid-3 gap-3 items-end">' +
          '    <div class="form-group" style="margin:0"><label class="form-label">Penanda Tangan: Disetujui</label><select id="lap-ttd-setuju" class="form-control">' + makePejOpts(window.HST.lapTtdSetuju) + '</select></div>' +
          '    <div class="form-group" style="margin:0"><label class="form-label">Penanda Tangan: Diketahui</label><select id="lap-ttd-tahu" class="form-control">' + makePejOpts(window.HST.lapTtdTahu) + '</select></div>' +
          '    <div class="form-group" style="margin:0"><label class="form-label">Penanda Tangan: Dibuat</label><select id="lap-ttd-buat" class="form-control">' + makePejOpts(window.HST.lapTtdBuat) + '</select></div>' +
          '  </div>' +
          '</div>' +

          '<div class="glass-card" style="overflow:hidden">' +
          '  <div class="p-4 flex flex-wrap items-center justify-between gap-2" style="border-bottom:1px solid var(--border-subtle);background:rgba(21,28,41,0.7)">' +
          '    <div class="flex items-center gap-2"><span style="color:var(--primary)">' + window.ikon('eye', 18) + '</span><h3 class="h3">Pratinjau Tabel Laporan: <span style="color:var(--primary)">' + window.esc(activeSpec.nama) + '</span></h3></div>' +
          '    <span class="badge badge-slate">Menampilkan ' + filtered.length + ' baris data</span>' +
          '  </div>' +
          '  <div class="table-wrap chip-panel-anim" style="border:none;border-radius:0">' +
          '    <table class="table">' +
          '      <thead><tr><th>No. Dokumen</th><th>Tanggal</th><th>Perihal / Deskripsi</th><th>Pihak Terkait</th><th>Status</th><th style="text-align:right">Nilai Transaksi (Rp)</th></tr></thead>' +
          '      <tbody>' + trs + '</tbody>' +
          '      <tfoot><tr style="background:rgba(0,212,255,0.08);border-top:2px solid rgba(0,212,255,0.35)"><td colspan="5" style="text-align:right;font-weight:700">Auto-Sum Total Nilai</td><td class="font-mono" style="text-align:right;font-weight:700;color:var(--primary)">' + Number(totalNilai || 0).toLocaleString('id-ID') + '</td></tr></tfoot>' +
          '    </table>' +
          '  </div>' +
          '</div>';
      });
    },
    afterRender: function () {
      document.querySelectorAll('.lap-tab').forEach(function (b) {
        b.onclick = function () { window.HST.lapKat = b.dataset.id; window.HST.lapStatus = 'Semua'; window.Router.muatUlang(); };
      });
      var fEl = document.getElementById('lap-from'), tEl = document.getElementById('lap-to'), sEl = document.getElementById('lap-status');
      var bEl = document.getElementById('lap-bulan'), yEl = document.getElementById('lap-tahun');
      var tsEl = document.getElementById('lap-ttd-setuju'), ttEl = document.getElementById('lap-ttd-tahu'), tbEl = document.getElementById('lap-ttd-buat');
      if (fEl) fEl.onchange = function () { window.HST.lapFrom = fEl.value; window.Router.muatUlang(); };
      if (tEl) tEl.onchange = function () { window.HST.lapTo = tEl.value; window.Router.muatUlang(); };
      if (sEl) sEl.onchange = function () { window.HST.lapStatus = sEl.value; window.Router.muatUlang(); };
      if (bEl) bEl.onchange = function () { window.HST.lapBulan = bEl.value; window.Router.muatUlang(); };
      if (yEl) yEl.onchange = function () { window.HST.lapTahun = yEl.value; window.Router.muatUlang(); };
      if (tsEl) tsEl.onchange = function () { window.HST.lapTtdSetuju = tsEl.value; };
      if (ttEl) ttEl.onchange = function () { window.HST.lapTtdTahu = ttEl.value; };
      if (tbEl) tbEl.onchange = function () { window.HST.lapTtdBuat = tbEl.value; };

      var btnEx = document.getElementById('btn-lap-excel');
      if (btnEx) btnEx.onclick = function () {
        var rows = window.HST._lapFiltered || [];
        var title = window.HST._lapTitle || 'Laporan';
        downloadCsv('Laporan_' + title.replace(/\s+/g, '_') + '.csv', rows);
        window.Toast.show('Laporan Excel/CSV berhasil diunduh.', 'success');
      };
      var btnPdf = document.getElementById('btn-lap-pdf');
      if (btnPdf) btnPdf.onclick = function () {
        var rows = window.HST._lapFiltered || [];
        var title = window.HST._lapTitle || 'Laporan';
        var escH = window.esc;
        var per = (window.Sesi.boot && window.Sesi.boot.perusahaan) || {};
        var namaPer = per.namaPerusahaan || 'PERUSAHAAN';
        var alamatPer = per.alamat || '';
        var kontakPer = [per.telepon ? 'Telp: ' + per.telepon : '', per.email ? 'Email: ' + per.email : ''].filter(Boolean).join(' | ');
        var logoHtml = per.logoUrl ? '<img src="' + escH(per.logoUrl) + '" style="max-height:54px;max-width:68px;object-fit:contain" alt="Logo" />' : '';
        var fmtTgl = function (s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? (m[3] + '-' + m[2] + '-' + m[1]) : (s || '-'); };
        var blnMap = { '01': 'Januari', '02': 'Februari', '03': 'Maret', '04': 'April', '05': 'Mei', '06': 'Juni', '07': 'Juli', '08': 'Agustus', '09': 'September', '10': 'Oktober', '11': 'November', '12': 'Desember' };
        var periodeParts = [];
        if (window.HST.lapBulan || window.HST.lapTahun) {
          periodeParts.push([blnMap[window.HST.lapBulan] || '', window.HST.lapTahun || ''].filter(Boolean).join(' '));
        }
        if (window.HST.lapFrom && window.HST.lapTo) {
          periodeParts.push(fmtTgl(window.HST.lapFrom) + ' s/d ' + fmtTgl(window.HST.lapTo));
        } else if (window.HST.lapFrom) {
          periodeParts.push('Mulai ' + fmtTgl(window.HST.lapFrom));
        } else if (window.HST.lapTo) {
          periodeParts.push('s/d ' + fmtTgl(window.HST.lapTo));
        }
        var metaParts = [];
        if (periodeParts.length) metaParts.push('Periode: ' + periodeParts.join(' | '));
        if (window.HST.lapStatus && window.HST.lapStatus !== 'Semua') metaParts.push('Status: ' + window.HST.lapStatus);
        metaParts.push('Jumlah Data: ' + rows.length);

        var totalNilai = rows.reduce(function (s, r) { return s + (Number(r.nilai) || 0); }, 0);
        var hasNilai = rows.some(function (r) { return Number(r.nilai || 0) > 0; });
        var colSpanEmpty = hasNilai ? 7 : 6;
        var pejList = window.HST._lapPejabat || [];
        function renderTtdCell(pid) {
          var p = pejList.filter(function (x) { return x.id === pid; })[0];
          if (!p) return '____________________';
          return '<b><u>' + escH(p.namaPejabat) + '</u></b>' + (p.jabatan ? '<br><span>' + escH(p.jabatan) + '</span>' : '');
        }

        var tbodyHtml = rows.map(function (r, idx) {
          return '<tr>' +
            '<td class="c">' + (idx + 1) + '</td>' +
            '<td class="mono">' + escH(r.no || '-') + '</td>' +
            '<td class="c nowrap">' + escH(fmtTgl(r.tgl)) + '</td>' +
            '<td>' + escH(r.perihal || '-') + '</td>' +
            '<td>' + escH(r.pihak || '-') + '</td>' +
            '<td class="c">' + escH(r.status || '-') + '</td>' +
            (hasNilai ? '<td class="r mono nowrap">' + (r.nilai ? escH(Number(r.nilai).toLocaleString('id-ID')) : '-') + '</td>' : '') +
            '</tr>';
        }).join('') || '<tr><td colspan="' + colSpanEmpty + '" class="c">Tidak ada data sesuai filter.</td></tr>';

        var tfootHtml = hasNilai
          ? '<tfoot><tr><td colspan="6" class="r">Total Nilai Transaksi</td><td class="r mono nowrap">' + escH(Number(totalNilai || 0).toLocaleString('id-ID')) + '</td></tr></tfoot>'
          : '';

        var nowWib = new Date(Date.now() + 7 * 3600000);
        var jamWib = nowWib.toISOString().slice(11, 16) + ' WIB';
        var tglIndo = Number(nowWib.toISOString().slice(8, 10)) + ' ' + (blnMap[nowWib.toISOString().slice(5, 7)] || '') + ' ' + nowWib.toISOString().slice(0, 4);
        var dicetakOleh = (window.Sesi.me && (window.Sesi.me.nama || window.Sesi.me.username)) || 'User';

        var html = '<!doctype html><html><head><meta charset="utf-8"><title>Pratinjau Laporan ' + escH(title) + '</title>' +
          '<style>' +
          '@page{size:A4 portrait;margin:12mm 12mm 14mm 12mm;}' +
          '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact;}' +
          'body{font-family:Arial,Helvetica,sans-serif;font-size:10.5px;color:#000;background:#e5e7eb;margin:0;padding:0;}' +
          '.toolbar{position:sticky;top:0;z-index:10;background:#111827;color:#fff;padding:10px 20px;display:flex;align-items:center;justify-content:space-between;box-shadow:0 2px 8px rgba(0,0,0,0.25);}' +
          '.toolbar .ttl{font-size:13px;font-weight:bold;}' +
          '.toolbar .btns{display:flex;gap:8px;}' +
          '.tbtn{border:none;border-radius:6px;padding:7px 14px;font-size:12px;font-weight:600;cursor:pointer;}' +
          '.tbtn-pri{background:#06b6d4;color:#042f2e;}.tbtn-sec{background:#374151;color:#fff;}' +
          '.sheet{position:relative;width:210mm;min-height:297mm;margin:16px auto;padding:14mm 14mm 22mm 14mm;background:#fff;box-shadow:0 4px 20px rgba(0,0,0,0.2);}' +
          '.kop{display:flex;align-items:center;justify-content:center;gap:14px;border-bottom:3px double #000;padding-bottom:8px;margin-bottom:12px;text-align:center;}' +
          '.kop h1{margin:0 0 3px 0;font-size:15px;letter-spacing:.5px;text-transform:uppercase;color:#000;}' +
          '.kop p{margin:1px 0;font-size:9.5px;color:#000;white-space:pre-line;}' +
          '.judul{text-align:center;margin:10px 0 12px 0;}' +
          '.judul h2{margin:0;font-size:13px;text-transform:uppercase;text-decoration:underline;color:#000;}' +
          '.meta{font-size:9.5px;margin-top:4px;color:#000;}' +
          'table{width:100%;border-collapse:collapse;table-layout:fixed;margin-top:6px;border:1.5px solid #000;}' +
          'th,td{border:1px solid #000;padding:5px 6px;vertical-align:top;word-wrap:break-word;overflow-wrap:break-word;color:#000;background:#fff;}' +
          'th{font-weight:bold;text-align:center;font-size:9.5px;text-transform:uppercase;}' +
          '.c{text-align:center;}.r{text-align:right;}.nowrap{white-space:nowrap;}.mono{font-family:Arial,Helvetica,sans-serif;font-size:10.5px;font-weight:600;}' +
          'tfoot td{font-weight:bold;}' +
          '.sign{position:absolute;bottom:10mm;left:14mm;text-align:left;font-size:9.5px;}' +
          'table.ttd-lap{width:100%;border-collapse:collapse;border:none;margin-top:28px;text-align:center;font-size:10.5px;}' +
          'table.ttd-lap td{width:33.33%;border:none;padding:4px;vertical-align:top;background:transparent;}' +
          '@media print{body{background:#fff;}.toolbar{display:none!important;}.sheet{width:auto;min-height:auto;margin:0;padding:0 0 14mm 0;box-shadow:none;}.sign{position:fixed;bottom:0;left:0;font-size:9px;}}' +
          '</style></head><body>' +
          '<div class="toolbar"><div class="ttl">Pratinjau Cetak Kertas A4 — Laporan ' + escH(title) + '</div>' +
          '<div class="btns"><button class="tbtn tbtn-pri" onclick="window.print()">Cetak / Simpan PDF</button><button class="tbtn tbtn-sec" onclick="window.close()">Tutup</button></div></div>' +
          '<div class="sheet">' +
          '<div class="kop">' + logoHtml + '<div><h1>' + escH(namaPer) + '</h1>' +
          (alamatPer ? '<p>' + escH(alamatPer) + '</p>' : '') +
          (kontakPer ? '<p>' + escH(kontakPer) + '</p>' : '') +
          '</div></div>' +
          '<div class="judul"><h2>LAPORAN ' + escH(title) + '</h2>' +
          '<div class="meta">' + escH(metaParts.join(' • ')) + '</div>' +
          '</div>' +
          '<table><thead><tr>' +
          '<th style="width:5%">No</th>' +
          '<th style="width:' + (hasNilai ? '16%' : '19%') + '">No. Dokumen</th>' +
          '<th style="width:11%">Tanggal</th>' +
          '<th style="width:' + (hasNilai ? '24%' : '33%') + '">Perihal / Deskripsi</th>' +
          '<th style="width:' + (hasNilai ? '16%' : '20%') + '">Pihak Terkait</th>' +
          '<th style="width:' + (hasNilai ? '10%' : '12%') + '">Status</th>' +
          (hasNilai ? '<th style="width:18%">Nilai (Rp)</th>' : '') +
          '</tr></thead><tbody>' + tbodyHtml + '</tbody>' + tfootHtml +
          '</table>' +
          '<table class="ttd-lap"><tr>' +
          '<td>Disetujui<br><br><br><br><br>' + renderTtdCell(window.HST.lapTtdSetuju) + '</td>' +
          '<td>Diketahui<br><br><br><br><br>' + renderTtdCell(window.HST.lapTtdTahu) + '</td>' +
          '<td>Dibuat<br><br><br><br><br>' + renderTtdCell(window.HST.lapTtdBuat) + '</td>' +
          '</tr></table>' +
          '<div class="sign">Dicetak Oleh: ' + escH(dicetakOleh) + ' ' + escH(jamWib) + ' ' + escH(tglIndo) + '</div>' +
          '</div></body></html>';

        var w = window.open('', '_blank', 'width=980,height=760');
        if (!w) { window.Toast.show('Popup diblokir browser. Izinkan popup untuk melihat pratinjau PDF Kop.', 'error'); return; }
        w.document.open();
        w.document.write(html);
        w.document.close();
        w.focus();
      };
    }
  });

  // 2. LOG AKTIVITAS (Super Admin Only)
  window.Router.daftar('log-aktivitas', {
    roles: ['SUPER_ADMIN'],
    muat: function () { return [['getLogAktivitas', {}]]; },
    render: function (ctx) {
      return window.Q('getLogAktivitas', {}).then(function (rows) {
        if (ctx.basi()) return;
        var trs = rows.map(function (l) {
          return '<tr><td class="text-xs font-mono nowrap">' + window.esc(window.formatWib ? window.formatWib(l.timestamp) : String(l.timestamp).replace('T', ' ').slice(0, 19)) + '</td><td><b>' + window.esc(l.username) + '</b></td><td><span class="badge badge-cyan">' + window.esc(l.action) + '</span></td><td>' + window.esc(l.modul) + '</td><td class="text-xs">' + window.esc(l.details) + '</td></tr>';
        }).join('') || '<tr><td colspan="5" class="text-center text-muted p-6">Belum ada log aktivitas.</td></tr>';

        ctx.el.innerHTML =
          '<div class="mb-4"><h1 class="h1">Log Aktivitas &amp; Audit Trail</h1><p class="text-sm text-muted">Rekam jejak seluruh mutasi data &amp; keamanan sistem</p></div>' +
          '<div class="table-wrap"><table class="table"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Modul</th><th>Detail</th></tr></thead><tbody>' + trs + '</tbody></table></div>';
      });
    }
  });

  // 3. MASTER PERUSAHAAN & PEJABAT + FORM TAMBAH PEJABAT
  window.Router.daftar('master-data', {
    roles: ['SUPER_ADMIN'],
    muat: function () { return [['getMasterPerusahaan', {}], ['getMasterPejabat', {}]]; },
    render: function (ctx) {
      return Promise.all([window.Q('getMasterPerusahaan', {}), window.Q('getMasterPejabat', {})]).then(function (res) {
        if (ctx.basi()) return;
        var pr = (res[0] && res[0][0]) || {};
        var pej = res[1] || [];
        var trs = pej.map(function (p) {
          return '<tr><td><b>' + window.esc(p.namaPejabat) + '</b></td><td>' + window.esc(p.jabatan) + '</td><td class="font-mono">' + window.esc(p.nip) + '</td><td><div class="flex gap-2">' +
            '<button type="button" class="btn btn-secondary btn-sm btn-view-pej" title="Lihat Detail" data-id="' + window.esc(p.id) + '">' + window.ikon('eye', 14) + '</button>' +
            '<button type="button" class="btn btn-secondary btn-sm btn-edit-pej" title="Edit" data-id="' + window.esc(p.id) + '">' + window.ikon('edit', 14) + '</button>' +
            '<button type="button" class="btn btn-danger btn-sm btn-del-pej" title="Hapus" data-id="' + window.esc(p.id) + '">' + window.ikon('trash', 14) + '</button>' +
            '</div></td></tr>';
        }).join('') || '<tr><td colspan="4" class="text-center text-muted p-4">Belum ada pejabat penandatangan.</td></tr>';

        ctx.el.innerHTML =
          '<h1 class="h1 mb-4">Master Perusahaan &amp; Pejabat</h1>' +
          '<div class="grid grid-2 gap-4">' +
          '  <div class="glass-card p-6">' +
          '    <h2 class="h2 mb-4">Identitas Perusahaan (Kop &amp; Kode Surat)</h2>' +
          '    <form id="mp-form">' +
          '      <div class="grid grid-2 gap-3">' +
          '        <div class="form-group"><label class="form-label">Kode Perusahaan (untuk Nomor Surat)</label><input id="mp-kode" class="form-control font-mono" value="' + window.esc(pr.kodePerusahaan || 'PT-ABC') + '" required /></div>' +
          '        <div class="form-group"><label class="form-label">Telepon</label><input id="mp-tel" class="form-control" value="' + window.esc(pr.telepon || '') + '" /></div>' +
          '      </div>' +
          '      <div class="form-group"><label class="form-label">Nama Perusahaan</label><input id="mp-nama" class="form-control" value="' + window.esc(pr.namaPerusahaan || '') + '" required /></div>' +
          '      <div class="form-group"><label class="form-label">Email Resmi</label><input id="mp-email" class="form-control" value="' + window.esc(pr.email || '') + '" /></div>' +
          '      <div class="form-group"><label class="form-label">Alamat Lengkap (Tekan Enter untuk baris baru)</label><textarea id="mp-alamat" class="form-control" rows="3" placeholder="Jl. ...&#10;Kec. ... Kab. ...">' + window.esc(pr.alamat || '') + '</textarea></div>' +
          '      <div class="form-group">' +
          '        <label class="form-label">Logo Perusahaan (untuk Kop Cetak Semua Berkas)</label>' +
          '        <div class="flex items-center gap-3 mb-2">' +
          '          <div id="mp-logo-prev" class="glass-card p-2 flex items-center justify-center" style="width:72px;height:72px;background:#fff;border-radius:8px;overflow:hidden">' +
          (pr.logoUrl ? '<img src="' + window.esc(pr.logoUrl) + '" style="max-width:100%;max-height:100%;object-fit:contain" />' : '<span class="text-xs" style="color:#666">No Logo</span>') +
          '          </div>' +
          '          <div style="flex:1">' +
          '            <input type="file" id="mp-logo-file" accept="image/*" class="form-control mb-2" />' +
          '            <button type="button" class="btn btn-secondary btn-sm" id="btn-mp-clear-logo">Hapus Logo</button>' +
          '          </div>' +
          '        </div>' +
          '        <input type="hidden" id="mp-logo" value="' + window.esc(pr.logoUrl || '') + '" />' +
          '      </div>' +
          '      <button type="submit" class="btn btn-primary">Simpan Data Perusahaan</button>' +
          '    </form>' +
          '  </div>' +
          '  <div class="glass-card p-6">' +
          '    <div class="flex items-center justify-between mb-4"><h2 class="h2">Pejabat Penandatangan</h2><a href="#/pejabat-form" class="btn btn-primary btn-sm">' + window.ikon('plus', 14) + ' Tambah Pejabat</a></div>' +
          '    <div class="table-wrap"><table class="table"><thead><tr><th>Nama</th><th>Jabatan</th><th>NIP / ID</th><th>Aksi</th></tr></thead><tbody>' + trs + '</tbody></table></div>' +
          '  </div>' +
          '</div>';
      });
    },
    afterRender: function () {
      var logoFileEl = document.getElementById('mp-logo-file');
      var logoValEl = document.getElementById('mp-logo');
      var logoPrevEl = document.getElementById('mp-logo-prev');
      var clearLogoBtn = document.getElementById('btn-mp-clear-logo');
      if (clearLogoBtn) clearLogoBtn.onclick = function () {
        logoValEl.value = '';
        logoPrevEl.innerHTML = '<span class="text-xs" style="color:#666">No Logo</span>';
        if (logoFileEl) logoFileEl.value = '';
      };
      if (logoFileEl) logoFileEl.onchange = function () {
        var f = logoFileEl.files && logoFileEl.files[0];
        if (!f) return;
        var reader = new FileReader();
        reader.onload = function (ev) {
          var img = new Image();
          img.onload = function () {
            var maxSide = 140;
            var ratio = Math.min(maxSide / img.width, maxSide / img.height, 1);
            var w = Math.max(1, Math.round(img.width * ratio));
            var h = Math.max(1, Math.round(img.height * ratio));
            var cv = document.createElement('canvas');
            cv.width = w; cv.height = h;
            var cx = cv.getContext('2d');
            cx.fillStyle = '#ffffff';
            cx.fillRect(0, 0, w, h);
            cx.drawImage(img, 0, 0, w, h);
            var dataUrl = cv.toDataURL('image/png');
            if (dataUrl.length > 24000) dataUrl = cv.toDataURL('image/jpeg', 0.85);
            if (dataUrl.length > 35000) dataUrl = cv.toDataURL('image/jpeg', 0.65);
            logoValEl.value = dataUrl;
            logoPrevEl.innerHTML = '<img src="' + dataUrl + '" style="max-width:100%;max-height:100%;object-fit:contain" />';
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(f);
      };
      document.getElementById('mp-form').onsubmit = function (e) {
        e.preventDefault();
        var payloadMp = {
          kodePerusahaan: document.getElementById('mp-kode').value.trim(),
          namaPerusahaan: document.getElementById('mp-nama').value.trim(),
          telepon: document.getElementById('mp-tel').value.trim(),
          email: document.getElementById('mp-email').value.trim(),
          alamat: document.getElementById('mp-alamat').value.trim(),
          logoUrl: document.getElementById('mp-logo').value
        };
        window.T('saveMasterPerusahaan', payloadMp, { sesudah: [['getMasterPerusahaan', {}], ['auth.boot', {}]] }).then(function (saved) {
          if (window.Sesi.boot) window.Sesi.boot.perusahaan = saved || payloadMp;
          window.Toast.show('Master perusahaan & logo diperbarui.', 'success');
        }).catch(function (err) { window.Toast.show(err.message, 'error'); });
      };
      document.querySelectorAll('.btn-view-pej').forEach(function (b) {
        b.onclick = function () {
          window.Q('getMasterPejabat', {}).then(function (list) {
            var p = list.filter(function (x) { return x.id === b.dataset.id; })[0];
            if (!p) return;
            window.bukaModalDetail('Detail Pejabat', [
              ['Nama Lengkap', p.namaPejabat], ['Jabatan', p.jabatan], ['NIP / ID', p.nip]
            ], p.spesimenTtdUrl);
          });
        };
      });
      document.querySelectorAll('.btn-edit-pej').forEach(function (b) {
        b.onclick = function () {
          window.Q('getMasterPejabat', {}).then(function (list) {
            var p = list.filter(function (x) { return x.id === b.dataset.id; })[0];
            if (!p) return;
            window.Modal.open('Edit & Upload Berkas Pejabat',
              '<form id="pej-ed-form">' +
              '  <div class="form-group"><label class="form-label">Nama Lengkap &amp; Gelar</label><input id="pe-nama" class="form-control" value="' + window.esc(p.namaPejabat) + '" required /></div>' +
              '  <div class="form-group"><label class="form-label">Jabatan</label><input id="pe-jab" class="form-control" value="' + window.esc(p.jabatan) + '" required /></div>' +
              '  <div class="form-group"><label class="form-label">NIP / Nomor Induk</label><input id="pe-nip" class="form-control font-mono" value="' + window.esc(p.nip || '') + '" /></div>' +
              '  <div class="form-group"><label class="form-label">Upload Spesimen TTD / Berkas (PDF/JPG/PNG, maks. 5MB)</label>' + window.renderDropzoneHtml('pej-ed', 5, p.spesimenTtdUrl) + '<input type="hidden" id="pe-ttd" value="' + window.esc(p.spesimenTtdUrl || '') + '" /></div>' +
              '  <button type="submit" class="btn btn-primary">Simpan Perubahan</button>' +
              '</form>',
              function () {
                window.bindDropzone('pej-ed', 5, function (url) { document.getElementById('pe-ttd').value = url; });
                document.getElementById('pej-ed-form').onsubmit = function (e) {
                  e.preventDefault();
                  window.T('updateMasterPejabat', {
                    id: p.id,
                    namaPejabat: document.getElementById('pe-nama').value.trim(),
                    jabatan: document.getElementById('pe-jab').value.trim(),
                    nip: document.getElementById('pe-nip').value.trim(),
                    spesimenTtdUrl: document.getElementById('pe-ttd').value
                  }, { sesudah: [['getMasterPejabat', {}]] }).then(function () {
                    window.Modal.close();
                    window.Toast.show('Data pejabat & berkas diperbarui.', 'success');
                    window.Router.muatUlang();
                  }).catch(function (err) { window.Toast.show(err.message, 'error'); });
                };
              }
            );
          });
        };
      });
      document.querySelectorAll('.btn-del-pej').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('Apakah Anda yakin ingin menonaktifkan pejabat penandatangan ini?')) return;
          window.T('deleteMasterPejabat', { id: b.dataset.id }, { sesudah: [['getMasterPejabat', {}]] })
            .then(function () { window.Toast.show('Pejabat dinonaktifkan.', 'success'); window.Router.muatUlang(); });
        };
      });
    }
  });

  window.Router.daftar('pejabat-form', {
    roles: ['SUPER_ADMIN'],
    render: function (ctx) {
      ctx.el.innerHTML =
        '<div class="mb-4"><a href="#/master-data" class="btn btn-secondary btn-sm">' + window.ikon('arrowLeft', 16) + ' Kembali</a></div>' +
        '<div class="glass-card p-6" style="max-width:640px">' +
        '  <h1 class="h2 mb-4">Tambah Pejabat Penandatangan Baru</h1>' +
        '  <form id="pej-form">' +
        '    <div class="form-group"><label class="form-label">Nama Lengkap &amp; Gelar</label><input id="pj-nama" class="form-control" required /></div>' +
        '    <div class="grid grid-2 gap-3">' +
        '      <div class="form-group"><label class="form-label">Jabatan</label><input id="pj-jab" class="form-control" required /></div>' +
        '      <div class="form-group"><label class="form-label">NIP / Nomor Induk</label><input id="pj-nip" class="form-control font-mono" /></div>' +
        '    </div>' +
        '    <div class="form-group"><label class="form-label">Upload Spesimen Tanda Tangan (PNG/JPG)</label>' + window.renderDropzoneHtml('pj', 5) + '<input type="hidden" id="pj-ttd" /></div>' +
        '    <button type="submit" class="btn btn-primary">Simpan Pejabat</button>' +
        '  </form>' +
        '</div>';
    },
    afterRender: function () {
      window.bindDropzone('pj', 5, function (url) { document.getElementById('pj-ttd').value = url; });
      document.getElementById('pej-form').onsubmit = function (e) {
        e.preventDefault();
        window.T('addMasterPejabat', {
          namaPejabat: document.getElementById('pj-nama').value.trim(),
          jabatan: document.getElementById('pj-jab').value.trim(),
          nip: document.getElementById('pj-nip').value.trim(),
          spesimenTtdUrl: document.getElementById('pj-ttd').value
        }, { sesudah: [['getMasterPejabat', {}]] }).then(function () {
          window.Toast.show('Pejabat ditambahkan.', 'success');
          window.Router.go('master-data');
        });
      };
    }
  });

  // 4. MANAJEMEN PENGGUNA & RBAC (List, Tambah, Edit)
  window.Router.daftar('pengguna', {
    roles: ['SUPER_ADMIN'],
    muat: function () { return [['getPenggunaList', {}]]; },
    render: function (ctx) {
      return window.Q('getPenggunaList', {}).then(function (rows) {
        if (ctx.basi()) return;
        var trs = rows.map(function (u) {
          var rCls = u.role === 'SUPER_ADMIN' ? 'badge-purple' : u.role === 'ADMIN' ? 'badge-cyan' : 'badge-slate';
          return '<tr>' +
            '<td class="font-mono"><b>' + window.esc(u.username) + '</b></td>' +
            '<td>' + window.esc(u.nama) + '</td>' +
            '<td>' + window.esc(u.email) + '</td>' +
            '<td><span class="badge ' + rCls + '">' + window.esc(u.role) + '</span></td>' +
            '<td><div class="flex gap-2">' +
            '<button type="button" class="btn btn-secondary btn-sm btn-view-usr" title="Lihat Detail" data-id="' + window.esc(u.id) + '">' + window.ikon('eye', 14) + '</button>' +
            '<a href="#/pengguna-edit?id=' + encodeURIComponent(u.id) + '" class="btn btn-secondary btn-sm" title="Edit RBAC">' + window.ikon('edit', 14) + '</a>' +
            '<button type="button" class="btn btn-danger btn-sm btn-del-usr" title="Hapus" data-id="' + window.esc(u.id) + '">' + window.ikon('trash', 14) + '</button>' +
            '</div></td></tr>';
        }).join('');

        ctx.el.innerHTML =
          '<div class="flex flex-wrap items-center justify-between gap-3 mb-4">' +
          '  <div><h1 class="h1">Manajemen Pengguna &amp; RBAC</h1><p class="text-sm text-muted">Enkripsi password PBKDF2-SHA256 100.000 iterasi &amp; proteksi brute-force</p></div>' +
          '  <a href="#/pengguna-form" class="btn btn-primary">' + window.ikon('plus', 16) + ' Tambah Pengguna</a>' +
          '</div>' +
          '<div class="table-wrap"><table class="table"><thead><tr><th>Username</th><th>Nama Lengkap</th><th>Email</th><th>Peran (Role)</th><th>Aksi</th></tr></thead><tbody>' + trs + '</tbody></table></div>';
      });
    },
    afterRender: function () {
      document.querySelectorAll('.btn-view-usr').forEach(function (b) {
        b.onclick = function () {
          window.Q('getPenggunaList', {}).then(function (list) {
            var u = list.filter(function (x) { return x.id === b.dataset.id; })[0];
            if (!u) return;
            window.bukaModalDetail('Detail Pengguna', [
              ['Username', u.username], ['Nama Lengkap', u.nama],
              ['Email', u.email], ['Peran (RBAC)', u.role],
              ['Status Kunci', u.lockedUntil ? 'Terkunci s/d ' + u.lockedUntil : 'Aktif']
            ]);
          });
        };
      });
      document.querySelectorAll('.btn-del-usr').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('Apakah Anda yakin ingin menonaktifkan akun pengguna ini?')) return;
          window.T('deletePengguna', { id: b.dataset.id }, { sesudah: [['getPenggunaList', {}]] })
            .then(function () { window.Toast.show('Pengguna dinonaktifkan.', 'success'); window.Router.muatUlang(); })
            .catch(function (e) { window.Toast.show(e.message, 'error'); });
        };
      });
    }
  });

  window.Router.daftar('pengguna-form', {
    roles: ['SUPER_ADMIN'],
    render: function (ctx) {
      ctx.el.innerHTML =
        '<div class="mb-4"><a href="#/pengguna" class="btn btn-secondary btn-sm">' + window.ikon('arrowLeft', 16) + ' Kembali</a></div>' +
        '<div class="glass-card p-6" style="max-width:600px">' +
        '  <h1 class="h2 mb-4">Form Tambah Pengguna</h1>' +
        '  <form id="usr-add-form">' +
        '    <div class="grid grid-2 gap-3">' +
        '      <div class="form-group"><label class="form-label">Username</label><input id="ua-user" class="form-control" placeholder="Masukkan username login" required /></div>' +
        '      <div class="form-group"><label class="form-label">Peran (RBAC)</label><select id="ua-role" class="form-control"><option value="STAFF">STAFF</option><option value="ADMIN">ADMIN</option><option value="SUPER_ADMIN">SUPER_ADMIN</option></select></div>' +
        '    </div>' +
        '    <div class="form-group"><label class="form-label">Nama Lengkap</label><input id="ua-nama" class="form-control" required /></div>' +
        '    <div class="form-group"><label class="form-label">Email (untuk notifikasi Radar)</label><input type="email" id="ua-email" class="form-control" /></div>' +
        '    <div class="form-group"><label class="form-label">Password Awal</label><input type="password" id="ua-pass" class="form-control" required minlength="6" /></div>' +
        '    <button type="submit" class="btn btn-primary">Simpan Pengguna</button>' +
        '  </form>' +
        '</div>';
    },
    afterRender: function () {
      document.getElementById('usr-add-form').onsubmit = function (e) {
        e.preventDefault();
        window.T('addPengguna', {
          username: document.getElementById('ua-user').value.trim(),
          role: document.getElementById('ua-role').value,
          nama: document.getElementById('ua-nama').value.trim(),
          email: document.getElementById('ua-email').value.trim(),
          password: document.getElementById('ua-pass').value
        }, { sesudah: [['getPenggunaList', {}]] }).then(function () {
          window.Toast.show('Pengguna berhasil dibuat.', 'success');
          window.Router.go('pengguna');
        }).catch(function (err) { window.Toast.show(err.message, 'error'); });
      };
    }
  });

  window.Router.daftar('pengguna-edit', {
    roles: ['SUPER_ADMIN'],
    render: function (ctx) {
      var id = ctx.q && ctx.q.id;
      return window.Q('getPenggunaList', {}).then(function (list) {
        if (ctx.basi()) return;
        var u = list.filter(function (x) { return x.id === id; })[0];
        if (!u) { ctx.el.innerHTML = '<p>Pengguna tidak ditemukan.</p>'; return; }
        ctx.el.innerHTML =
          '<div class="mb-4"><a href="#/pengguna" class="btn btn-secondary btn-sm">' + window.ikon('arrowLeft', 16) + ' Kembali</a></div>' +
          '<div class="glass-card p-6" style="max-width:600px">' +
          '  <h1 class="h2 mb-4">Edit Pengguna &amp; RBAC: ' + window.esc(u.username) + '</h1>' +
          '  <form id="usr-edit-form">' +
          '    <div class="grid grid-2 gap-3">' +
          '      <div class="form-group"><label class="form-label">Username</label><input id="ue-user" class="form-control" value="' + window.esc(u.username) + '" required /></div>' +
          '      <div class="form-group"><label class="form-label">Peran (RBAC)</label><select id="ue-role" class="form-control"><option value="STAFF"' + (u.role === 'STAFF' ? ' selected' : '') + '>STAFF</option><option value="ADMIN"' + (u.role === 'ADMIN' ? ' selected' : '') + '>ADMIN</option><option value="SUPER_ADMIN"' + (u.role === 'SUPER_ADMIN' ? ' selected' : '') + '>SUPER_ADMIN</option></select></div>' +
          '    </div>' +
          '    <div class="form-group"><label class="form-label">Nama Lengkap</label><input id="ue-nama" class="form-control" value="' + window.esc(u.nama) + '" required /></div>' +
          '    <div class="form-group"><label class="form-label">Email</label><input type="email" id="ue-email" class="form-control" value="' + window.esc(u.email) + '" /></div>' +
          '    <div class="form-group"><label class="form-label">Reset Password Baru (Kosongkan jika tidak diubah)</label><input type="password" id="ue-pass" class="form-control" minlength="6" /></div>' +
          '    <div class="flex gap-2"><button type="submit" class="btn btn-primary">Simpan Perubahan RBAC</button><button type="button" class="btn btn-secondary" id="btn-unlock-usr">Buka Kunci Brute-Force</button></div>' +
          '  </form>' +
          '</div>';
      });
    },
    afterRender: function (ctx) {
      var id = ctx.q && ctx.q.id;
      var form = document.getElementById('usr-edit-form');
      if (!form) return;
      form.onsubmit = function (e) {
        e.preventDefault();
        var payload = {
          id: id,
          username: document.getElementById('ue-user').value.trim(),
          nama: document.getElementById('ue-nama').value.trim(),
          email: document.getElementById('ue-email').value.trim(),
          role: document.getElementById('ue-role').value
        };
        var pw = document.getElementById('ue-pass').value;
        if (pw) payload.password = pw;
        window.T('updatePengguna', payload, { sesudah: [['getPenggunaList', {}]] }).then(function () {
          window.Toast.show('Hak akses pengguna diperbarui.', 'success');
          window.Router.go('pengguna');
        });
      };
      document.getElementById('btn-unlock-usr').onclick = function () {
        window.T('updatePengguna', { id: id, unlock: true }, { sesudah: [['getPenggunaList', {}]] })
          .then(function () { window.Toast.show('Akun dibuka kuncinya.', 'success'); });
      };
    }
  });

  // 5. PENGATURAN SISTEM + DOC ENGINE + MIGRASI DATABASE + SCRIPT PROPERTIES (Super Admin Only)
  window.Router.daftar('pengaturan', {
    roles: ['SUPER_ADMIN'],
    muat: function () { return [['de.templateList', {}]]; },
    render: function (ctx) {
      return window.Q('de.templateList', {}).catch(function () { return []; }).then(function (tpls) {
        if (ctx.basi()) return;
        var isSuper = window.Sesi.me && window.Sesi.me.role === 'SUPER_ADMIN';
        var rahasia = (window.Sesi.boot && window.Sesi.boot.rahasia) || {};
        var peny = (window.Sesi.boot && window.Sesi.boot.penyimpanan) || {};
        var tplCards = tpls.map(function (t) {
          var fields = [];
          try { fields = JSON.parse(t.bidang || '[]'); } catch (e) { }
          return '<div class="glass-card p-3 mb-2 flex items-center justify-between"><div><b>' + window.esc(t.nama) + '</b> <span class="badge badge-cyan">' + window.esc(t.kode) + '</span><div class="text-xs text-muted">Field terdeteksi: ' + fields.map(function (f) { return f.kunci; }).join(', ') + '</div></div></div>';
        }).join('');

        ctx.el.innerHTML =
          '<h1 class="h1 mb-4">Pengaturan Sistem, Doc Engine &amp; Migrasi</h1>' +
          '<div class="grid grid-2 gap-4">' +
          '  <div class="glass-card p-6">' +
          '    <h2 class="h2 mb-3">GAS Doc Engine (Template {{...}})</h2>' +
          '    <p class="text-xs text-muted mb-3">Tempel teks template dengan placeholder <code>{{NAMA_MITRA | kapital}}</code> atau <code>{{NILAI | rupiah}}</code> untuk memindai skema form otomatis.</p>' +
          '    <div class="mb-3">' + tplCards + '</div>' +
          '    <form id="de-scan-form">' +
          '      <div class="grid grid-2 gap-2"><input id="de-nama" class="form-control" placeholder="Nama Template" required /><input id="de-kode" class="form-control" placeholder="Kode (mis. SPN)" value="SPN" required /></div>' +
          '      <textarea id="de-teks" class="form-control mt-2 mb-2" placeholder="Kepada {{NAMA_MITRA | kapital}}, nilai penawaran {{NILAI_PROYEK | rupiah}} ({{NILAI_PROYEK | terbilang:rupiah}})." required></textarea>' +
          '      <button type="submit" class="btn btn-primary btn-sm">Pindai Placeholder &amp; Simpan Template</button>' +
          '    </form>' +
          '  </div>' +
          '  <div class="glass-card p-6">' +
          '    <h2 class="h2 mb-3">Ubah Password Akun</h2>' +
          '    <form id="pw-form" class="mb-6">' +
          '      <div class="form-group"><label class="form-label">Password Lama</label><input type="password" id="pw-old" class="form-control" required /></div>' +
          '      <div class="form-group"><label class="form-label">Password Baru (Min. 6 karakter)</label><input type="password" id="pw-new" class="form-control" required minlength="6" /></div>' +
          '      <button type="submit" class="btn btn-secondary btn-sm">Perbarui Password</button>' +
          '    </form>' +
          (window.CONFIG && window.CONFIG.USE_MOCK
            ? '<button type="button" class="btn btn-danger btn-sm mb-4" id="btn-reset-demo">Reset Data Demo Lokal</button>'
            : '') +
          '  </div>' +
          (isSuper
            ? '<div class="glass-card p-6" style="border-color:rgba(255,180,171,0.35)">' +
              '  <h2 class="h2 mb-2" style="color:var(--error)">Hapus Data per Modul</h2>' +
              '  <p class="text-xs text-muted mb-3">Khusus Superadmin. Pilih modul sesuai menu sidebar untuk menghapus seluruh datanya secara permanen.</p>' +
              '  <div class="form-group"><label class="form-label">Pilih Data Modul (Sidebar)</label>' +
              '    <select id="hapus-modul-select" class="form-control">' +
              '      <option value="">-- Pilih Modul --</option>' +
              '      <option value="surat-masuk">Surat Masuk</option>' +
              '      <option value="surat-keluar">Surat Keluar</option>' +
              '      <option value="kontrak-keluar">Kontrak Keluar</option>' +
              '      <option value="kontrak-masuk">Kontrak Masuk</option>' +
              '      <option value="efaktur">E-Faktur</option>' +
              '      <option value="berita-acara">Berita Acara</option>' +
              '      <option value="arsip-radar">Arsip &amp; Radar Tenggat</option>' +
              '      <option value="crm-kontak">CRM Kontak</option>' +
              '      <option value="log-aktivitas">Log Aktivitas</option>' +
              '      <option value="master-data">Perusahaan &amp; Pejabat</option>' +
              '    </select>' +
              '  </div>' +
              '  <button type="button" class="btn btn-danger btn-sm" id="btn-hapus-modul">' + window.ikon('trash', 15) + ' Hapus Data Modul Terpilih</button>' +
              '</div>' +
              '<div class="glass-card p-6" style="border-color:rgba(245,158,11,0.45)">' +
              '  <h2 class="h2 mb-2">Reset Nomor Surat Keluar</h2>' +
              '  <p class="text-xs text-muted mb-3">Khusus Superadmin. Mengatur ulang urutan nomor surat keluar (misalnya setelah uji coba) tanpa menghapus data modul lain. Isi <b>1</b> agar surat berikutnya dimulai dari <b>001</b>.</p>' +
              '  <div class="grid grid-2 gap-2">' +
              '    <div class="form-group"><label class="form-label">Tahun</label><select id="set-rst-sk-tahun" class="form-control"><option value="2026" selected>2026</option><option value="2027">2027</option><option value="2028">2028</option><option value="2029">2029</option><option value="2030">2030</option></select></div>' +
              '    <div class="form-group"><label class="form-label">Mulai dari Nomor Berikutnya</label><input type="number" id="set-rst-sk-mulai" class="form-control font-mono" min="1" value="1" /></div>' +
              '  </div>' +
              '  <button type="button" class="btn btn-danger btn-sm" id="btn-set-reset-sk-no">' + window.ikon('refresh', 15) + ' Reset Nomor Surat Keluar</button>' +
              '</div>' +
              '<div class="glass-card p-6" style="border-color:rgba(255,180,171,0.5)">' +
              '  <h2 class="h2 mb-2" style="color:var(--error)">Reset Aplikasi</h2>' +
              '  <p class="text-xs text-muted mb-3">Khusus Superadmin. Menghapus seluruh data aplikasi (Surat, Kontrak, E-Faktur, Berita Acara, Arsip, CRM, Log, Counter, Perusahaan &amp; Pejabat), <b>kecuali bagian Pengaturan dan User Manajemen Pengguna</b>.</p>' +
              '  <button type="button" class="btn btn-danger btn-sm" id="btn-reset-all-data">' + window.ikon('trash', 15) + ' Reset Aplikasi Sekarang</button>' +
              '</div>' +
              '<div class="glass-card p-6">' +
              '  <h2 class="h2 mb-3">Penyimpanan Email &amp; Google Drive</h2>' +
              '  <p class="text-xs text-muted mb-3">Atur akun email notifikasi &amp; ID folder Google Drive tempat menyimpan seluruh berkas upload dan ekspor.</p>' +
              '  <form id="drv-form">' +
              '    <div class="form-group"><label class="form-label">Email Penyimpanan / Notifikasi</label><input type="email" id="drv-email" class="form-control" value="' + window.esc(peny.email || '') + '" placeholder="admin@perusahaan.id" /></div>' +
              '    <div class="form-group"><label class="form-label">ID Folder Root Google Drive</label><input id="drv-root" class="form-control font-mono" value="' + window.esc(peny.rootFolderId || '') + '" placeholder="ID Folder Drive Utama" /></div>' +
              '    <div class="grid grid-2 gap-2">' +
              '      <div class="form-group"><label class="form-label">ID Folder Uploads</label><input id="drv-up" class="form-control font-mono" value="' + window.esc(peny.uploadsFolderId || '') + '" /></div>' +
              '      <div class="form-group"><label class="form-label">ID Folder Exports</label><input id="drv-ex" class="form-control font-mono" value="' + window.esc(peny.exportsFolderId || '') + '" /></div>' +
              '    </div>' +
              (peny.spreadsheetId ? '<div class="text-xs text-muted mb-3">Database Sheets ID: <code class="font-mono">' + window.esc(peny.spreadsheetId) + '</code></div>' : '') +
              '    <button type="submit" class="btn btn-primary btn-sm">Simpan Pengaturan Penyimpanan</button>' +
              '  </form>' +
              '</div>' +
              '<div class="glass-card p-6">' +
              '  <h2 class="h2 mb-3">Rahasia Script Properties (Tersamar)</h2>' +
              '  <p class="text-xs text-muted mb-3">Token &amp; API Key hanya disimpan di Script Properties GAS dan disamarkan saat tampil di UI.</p>' +
              '  <form id="sec-form">' +
              '    <div class="form-group"><label class="form-label">FONNTE_TOKEN (WhatsApp Gateway)</label><input id="sec-fonnte" class="form-control font-mono" placeholder="' + window.esc((rahasia.FONNTE_TOKEN && rahasia.FONNTE_TOKEN.masked) || 'Belum diatur') + '" /></div>' +
              '    <div class="form-group"><label class="form-label">WEBHOOK_SECRET</label><input id="sec-webhook" class="form-control font-mono" placeholder="' + window.esc((rahasia.WEBHOOK_SECRET && rahasia.WEBHOOK_SECRET.masked) || 'Belum diatur') + '" /></div>' +
              '    <button type="submit" class="btn btn-primary btn-sm">Simpan ke Script Properties</button>' +
              '  </form>' +
              '</div>' +
              '<div class="glass-card p-6">' +
              '  <h2 class="h2 mb-3">Utilitas Migrasi Database</h2>' +
              '  <p class="text-xs text-muted mb-3">Sinkronisasi data dari Spreadsheet versi lama tanpa menyentuh file sumber (Header-Based + Upsert Idempoten).</p>' +
              '  <div class="form-group"><label class="form-label">ID / URL Spreadsheet Sumber (Versi Lama)</label><input id="mig-src" class="form-control font-mono" placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms" /></div>' +
              '  <div class="flex gap-2 mb-3"><button type="button" class="btn btn-secondary btn-sm" id="btn-mig-dry">1. Pindai (Dry-Run)</button><button type="button" class="btn btn-primary btn-sm" id="btn-mig-run">2. Eksekusi Delta-Sync</button></div>' +
              '  <div id="mig-res" class="text-xs"></div>' +
              '</div>'
            : '') +
          '</div>';
      });
    },
    afterRender: function () {
      document.getElementById('de-scan-form').onsubmit = function (e) {
        e.preventDefault();
        window.T('de.pindaiTemplate', {
          nama: document.getElementById('de-nama').value.trim(),
          kode: document.getElementById('de-kode').value.trim(),
          teksTemplate: document.getElementById('de-teks').value
        }, { sesudah: [['de.templateList', {}]] }).then(function (res) {
          window.Toast.show('Template dipindai: ' + res.bidang.length + ' field ditemukan!', 'success');
          window.Router.muatUlang();
        }).catch(function (err) { window.Toast.show(err.message, 'error'); });
      };

      document.getElementById('pw-form').onsubmit = function (e) {
        e.preventDefault();
        window.T('changePassword', {
          oldPassword: document.getElementById('pw-old').value,
          newPassword: document.getElementById('pw-new').value
        }).then(function () { window.Toast.show('Password diperbarui.', 'success'); })
          .catch(function (err) { window.Toast.show(err.message, 'error'); });
      };

      var rst = document.getElementById('btn-reset-demo');
      if (rst) rst.onclick = function () {
        if (!confirm('Reset seluruh data demo lokal ke kondisi awal?')) return;
        window.DemoServer.reset();
        window.Data.hapusSemua();
        window.Toast.show('Data demo direset.', 'success');
        window.Router.muatUlang();
      };

      var btnHapusModul = document.getElementById('btn-hapus-modul');
      if (btnHapusModul) btnHapusModul.onclick = function () {
        var sel = document.getElementById('hapus-modul-select');
        var modul = sel ? sel.value : '';
        var label = sel && sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text : modul;
        if (!modul) { window.Toast.show('Pilih modul data terlebih dahulu.', 'error'); return; }
        if (!confirm('Konfirmasi Penghapusan: Seluruh data pada modul "' + label + '" akan dihapus secara permanen. Apakah Anda yakin ingin melanjutkan?')) return;
        window.T('hapusDataModul', { modul: modul }, { sesudah: [['auth.boot', {}], ['dash.data', {}]] }).then(function () {
          window.Data.hapusSemua();
          window.Toast.show('Data modul ' + label + ' berhasil dihapus.', 'success');
        }).catch(function (err) { window.Toast.show(err.message, 'error'); });
      };

      var btnResetSkNo = document.getElementById('btn-set-reset-sk-no');
      if (btnResetSkNo) btnResetSkNo.onclick = function () {
        var y = document.getElementById('set-rst-sk-tahun').value;
        var m = parseInt(document.getElementById('set-rst-sk-mulai').value || '1', 10);
        if (isNaN(m) || m < 1) { window.Toast.show('Nomor urut berikutnya minimal 1.', 'error'); return; }
        var preview = String(m).padStart(3, '0');
        if (!confirm('Konfirmasi Reset Nomor: Atur ulang nomor surat keluar tahun ' + y + ' agar surat berikutnya dimulai dari ' + preview + '?')) return;
        window.T('resetCounterSuratKeluar', { tahun: y, mulaiDari: m }, { sesudah: [['getCounterSuratKeluar', { tahun: y }]] }).then(function (res) {
          window.Toast.show('Nomor surat keluar tahun ' + res.tahun + ' berhasil direset. Nomor berikutnya: ' + res.nomorBerikutnya + '.', 'success');
        }).catch(function (err) { window.Toast.show((err && err.message) || 'Gagal mereset nomor surat keluar.', 'error'); });
      };

      var rstAll = document.getElementById('btn-reset-all-data');
      if (rstAll) rstAll.onclick = function () {
        var konf = prompt('Konfirmasi Reset Aplikasi\n\nSeluruh data transaksi dan arsip akan dihapus secara permanen, kecuali data Pengaturan dan Manajemen Pengguna.\n\nKetik RESET untuk mengonfirmasi:');
        if (!konf || konf.trim().toUpperCase() !== 'RESET') {
          if (konf !== null) window.Toast.show('Konfirmasi salah. Reset dibatalkan.', 'error');
          return;
        }
        window.T('resetSemuaData', { konfirmasi: 'RESET' }, { sesudah: [['auth.boot', {}], ['dash.data', {}]] }).then(function () {
          window.Data.hapusSemua();
          window.Toast.show('Aplikasi berhasil direset (Pengaturan & Manajemen Pengguna tetap dipertahankan).', 'success');
          window.Router.go('dashboard');
        }).catch(function (err) { window.Toast.show(err.message, 'error'); });
      };

      var df = document.getElementById('drv-form');
      if (df) df.onsubmit = function (e) {
        e.preventDefault();
        window.T('simpanPenyimpanan', {
          email: document.getElementById('drv-email').value.trim(),
          rootFolderId: document.getElementById('drv-root').value.trim(),
          uploadsFolderId: document.getElementById('drv-up').value.trim(),
          exportsFolderId: document.getElementById('drv-ex').value.trim()
        }, { sesudah: [['auth.boot', {}]] }).then(function (res) {
          if (window.Sesi.boot) window.Sesi.boot.penyimpanan = res;
          window.Toast.show('Pengaturan Email & Google Drive disimpan.', 'success');
        }).catch(function (err) { window.Toast.show(err.message, 'error'); });
      };

      var sf = document.getElementById('sec-form');
      if (sf) sf.onsubmit = function (e) {
        e.preventDefault();
        window.T('simpanRahasia', {
          FONNTE_TOKEN: document.getElementById('sec-fonnte').value,
          WEBHOOK_SECRET: document.getElementById('sec-webhook').value
        }).then(function () { window.Toast.show('Rahasia disimpan aman di Script Properties.', 'success'); });
      };

      function runMig(dry) {
        var src = document.getElementById('mig-src').value.trim();
        window.T('migrasi.jalankan', { sourceSpreadsheetId: src, dryRun: dry }).then(function (r) {
          document.getElementById('mig-res').innerHTML = '<div class="glass-card p-3">' +
            '<b>' + (r.dryRun ? 'HASIL DRY-RUN (BELUM MENULIS):' : 'MIGRASI SELESAI:') + '</b><br>' +
            r.summary.map(function (s) { return s.sheet + ': +' + s.inserted + ' baru, ~' + s.updated + ' update, ' + s.skipped + ' lewati'; }).join('<br>') +
            '</div>';
        }).catch(function (err) { window.Toast.show(err.message, 'error'); });
      }
      var md = document.getElementById('btn-mig-dry');
      var mr = document.getElementById('btn-mig-run');
      if (md) md.onclick = function () { runMig(true); };
      if (mr) mr.onclick = function () { if (confirm('Apakah Anda yakin ingin menjalankan proses migrasi data ke database tujuan?')) runMig(false); };
    }
  });
})();
