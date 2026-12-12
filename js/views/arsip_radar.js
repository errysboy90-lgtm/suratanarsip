// ============================================================================
// MODUL STITCH: Arsip Penting & Radar Tenggat (H-90/60/30/7 + Server RAHASIA Filter)
// ============================================================================
(function () {
  window.Router.daftar('arsip-radar', {
    roles: ['SUPER_ADMIN', 'ADMIN'],
    muat: function () { return [['getArsipPentingList', {}], ['getRadarTenggat', {}]]; },
    render: function (ctx) {
      return Promise.all([window.Q('getArsipPentingList', {}), window.Q('getRadarTenggat', {})]).then(function (res) {
        if (ctx.basi()) return;
        var arsip = res[0] || [], radar = res[1] || [];
        var isSuper = window.Sesi.me && window.Sesi.me.role === 'SUPER_ADMIN';

        var radarCards = radar.map(function (r) {
          var cls = r.sisaHari <= 7 ? 'badge-red' : r.sisaHari <= 30 ? 'badge-amber' : 'badge-cyan';
          return '<div class="glass-card p-4 flex items-center justify-between gap-3">' +
            '<div><div class="flex items-center gap-2 mb-1"><span class="badge ' + cls + '">H-' + r.sisaHari + '</span><span class="text-xs text-muted">' + window.esc(r.sumber.replace('_', ' ')) + '</span></div>' +
            '<div class="h3">' + window.esc(r.judul) + '</div><div class="text-xs text-muted font-mono">' + window.esc(r.nomor) + ' &bull; Berakhir: ' + window.esc(r.tanggalBerakhir) + '</div></div>' +
            '<div class="text-xs text-muted">Notif: <b>' + window.esc(r.lastNotifiedStage || 'Belum') + '</b></div>' +
            '</div>';
        }).join('') || '<div class="glass-card p-5 text-sm text-muted">Semua kontrak dan arsip aman (tidak ada tenggat <= 90 hari).</div>';

        var trs = arsip.map(function (a) {
          var kCls = a.klasifikasi === 'RAHASIA' ? 'badge-red' : a.klasifikasi === 'INTERNAL' ? 'badge-purple' : 'badge-emerald';
          return '<tr>' +
            '<td><b>' + window.esc(a.judulDokumen) + '</b></td>' +
            '<td>' + window.esc(a.jenisDokumen) + '</td>' +
            '<td class="font-mono">' + window.esc(a.nomorDokumen) + '</td>' +
            '<td>' + window.esc(a.tanggalBerakhir) + '</td>' +
            '<td><span class="badge ' + kCls + '">' + window.esc(a.klasifikasi) + '</span></td>' +
            '<td><button type="button" class="btn btn-danger btn-sm btn-del-arsip" data-id="' + window.esc(a.id) + '">' + window.ikon('trash', 14) + '</button></td></tr>';
        }).join('') || '<tr><td colspan="6" class="text-center text-muted p-6">Belum ada arsip penting.</td></tr>';

        ctx.el.innerHTML =
          '<div class="flex flex-wrap items-center justify-between gap-3 mb-4">' +
          '  <div><h1 class="h1">Arsip Penting &amp; Radar Tenggat</h1><p class="text-sm text-muted">Pemantauan jatuh tempo H-90, H-60, H-30, H-7 (Klasifikasi RAHASIA khusus Super Admin)</p></div>' +
          '  <div class="flex gap-2">' +
          (isSuper ? '<button type="button" class="btn btn-secondary" id="btn-radar-trigger">' + window.ikon('bell', 16) + ' Jalankan Radar Manual</button>' : '') +
          '    <a href="#/arsip-form" class="btn btn-primary">' + window.ikon('plus', 16) + ' Tambah Arsip Penting</a>' +
          '  </div>' +
          '</div>' +
          '<h2 class="h2 mb-3">Radar Tenggat Aktif</h2>' +
          '<div class="grid grid-2 gap-3 mb-6">' + radarCards + '</div>' +
          '<h2 class="h2 mb-3">Daftar Arsip Penting</h2>' +
          '<div class="table-wrap"><table class="table"><thead><tr><th>Judul Dokumen</th><th>Jenis</th><th>Nomor</th><th>Berakhir</th><th>Klasifikasi</th><th>Aksi</th></tr></thead><tbody>' + trs + '</tbody></table></div>';
      });
    },
    afterRender: function () {
      var trig = document.getElementById('btn-radar-trigger');
      if (trig) trig.onclick = function () {
        window.T('jalankanRadarManual', {}, { sesudah: [['getRadarTenggat', {}]] }).then(function (r) {
          window.Toast.show('Radar dicek: ' + r.totalRadar + ' item, ' + r.notifikasiBaru + ' notifikasi dikirim.', 'success');
          window.Router.muatUlang();
        }).catch(function (e) { window.Toast.show(e.message, 'error'); });
      };
      document.querySelectorAll('.btn-del-arsip').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('Hapus arsip penting ini?')) return;
          window.T('deleteArsipPenting', { id: b.dataset.id }, { sesudah: [['getArsipPentingList', {}], ['getRadarTenggat', {}]] })
            .then(function () { window.Toast.show('Arsip dihapus.', 'success'); window.Router.muatUlang(); });
        };
      });
    }
  });

  window.Router.daftar('arsip-form', {
    roles: ['SUPER_ADMIN', 'ADMIN'],
    render: function (ctx) {
      var isSuper = window.Sesi.me && window.Sesi.me.role === 'SUPER_ADMIN';
      ctx.el.innerHTML =
        '<div class="mb-4"><a href="#/arsip-radar" class="btn btn-secondary btn-sm">' + window.ikon('arrowLeft', 16) + ' Kembali</a></div>' +
        '<div class="glass-card p-6" style="max-width:700px">' +
        '  <h1 class="h2 mb-4">Tambah Arsip Penting</h1>' +
        '  <form id="ar-form">' +
        '    <div class="form-group"><label class="form-label">Judul Dokumen</label><input id="ar-judul" class="form-control" required placeholder="Contoh: NIB / SIUP / Sertifikat ISO" /></div>' +
        '    <div class="grid grid-2 gap-3">' +
        '      <div class="form-group"><label class="form-label">Jenis Dokumen</label><input id="ar-jenis" class="form-control" required value="Sertifikat / Izin" /></div>' +
        '      <div class="form-group"><label class="form-label">Nomor Dokumen</label><input id="ar-nomor" class="form-control font-mono" required /></div>' +
        '    </div>' +
        '    <div class="grid grid-3 gap-3">' +
        '      <div class="form-group"><label class="form-label">Tanggal Terbit</label><input type="date" id="ar-terbit" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '" /></div>' +
        '      <div class="form-group"><label class="form-label">Tanggal Berakhir (Radar)</label><input type="date" id="ar-akhir" class="form-control" required /></div>' +
        '      <div class="form-group"><label class="form-label">Klasifikasi</label><select id="ar-klas" class="form-control"><option value="PUBLIK">PUBLIK</option><option value="INTERNAL" selected>INTERNAL</option>' + (isSuper ? '<option value="RAHASIA">RAHASIA (Super Admin Only)</option>' : '') + '</select></div>' +
        '    </div>' +
        '    <div class="form-group"><label class="form-label">Upload Scan Arsip (PDF/JPG/PNG maks. 10MB)</label>' + window.renderDropzoneHtml('ar', 10) + '<input type="hidden" id="ar-scan" /></div>' +
        '    <button type="submit" class="btn btn-primary">Simpan Arsip</button>' +
        '  </form>' +
        '</div>';
    },
    afterRender: function () {
      window.bindDropzone('ar', 10, function (url) { document.getElementById('ar-scan').value = url; });
      document.getElementById('ar-form').onsubmit = function (e) {
        e.preventDefault();
        window.T('addArsipPenting', {
          judulDokumen: document.getElementById('ar-judul').value.trim(),
          jenisDokumen: document.getElementById('ar-jenis').value.trim(),
          nomorDokumen: document.getElementById('ar-nomor').value.trim(),
          tanggalTerbit: document.getElementById('ar-terbit').value,
          tanggalBerakhir: document.getElementById('ar-akhir').value,
          klasifikasi: document.getElementById('ar-klas').value,
          scanUrl: document.getElementById('ar-scan').value
        }, { sesudah: [['getArsipPentingList', {}], ['getRadarTenggat', {}]] }).then(function () {
          window.Toast.show('Arsip penting disimpan.', 'success');
          window.Router.go('arsip-radar');
        }).catch(function (err) { window.Toast.show(err.message, 'error'); });
      };
    }
  });
})();
