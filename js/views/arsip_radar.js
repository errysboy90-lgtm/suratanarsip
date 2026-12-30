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

        var todayIso = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
        var radarCards = radar.map(function (r) {
          var isExpired = r.sisaHari < 0;
          var cls = r.sisaHari <= 7 ? 'badge-red' : r.sisaHari <= 30 ? 'badge-amber' : 'badge-cyan';
          var badgeLabel = isExpired ? ('EXPIRED (' + Math.abs(r.sisaHari) + ' hr lalu)') : ('H-' + r.sisaHari);
          var cardStyle = isExpired ? 'background:#B22222;border-color:#B22222;color:#ffffff' : '';
          var titleStyle = isExpired ? 'color:#ffffff' : '';
          var subStyle = isExpired ? 'color:#ffffff' : '';
          var badgeInline = isExpired ? 'background:rgba(0,0,0,0.28);color:#ffffff;border-color:#ffffff' : '';
          var badgeDot = isExpired ? '<span class="pulse-dot pulse-dot-white"></span>' : (r.sisaHari <= 7 ? '<span class="pulse-dot pulse-dot-red"></span>' : '');
          return '<div class="glass-card p-4 flex items-center justify-between gap-3" style="' + cardStyle + '">' +
            '<div><div class="flex items-center gap-2 mb-1"><span class="badge ' + cls + '" style="' + badgeInline + '">' + badgeDot + badgeLabel + '</span><span class="text-xs" style="' + (subStyle || 'color:var(--text-muted)') + '">' + window.esc(r.sumber.replace('_', ' ')) + '</span></div>' +
            '<div class="h3" style="' + titleStyle + '">' + window.esc(r.judul) + '</div><div class="text-xs font-mono" style="' + (subStyle || 'color:var(--text-muted)') + '">' + window.esc(r.nomor) + ' &bull; Berakhir: ' + window.esc(window.fmtTgl(r.tanggalBerakhir)) + '</div></div>' +
            '<div class="text-xs" style="' + (subStyle || 'color:var(--text-muted)') + '">Notif: <b>' + window.esc(r.lastNotifiedStage || 'Belum') + '</b></div>' +
            '</div>';
        }).join('') || '<div class="glass-card p-5 text-sm text-muted">Semua kontrak dan arsip aman (tidak ada tenggat <= 90 hari).</div>';

        var trs = arsip.map(function (a) {
          var kCls = a.klasifikasi === 'RAHASIA' ? 'badge-red' : a.klasifikasi === 'INTERNAL' ? 'badge-purple' : 'badge-emerald';
          var isExp = a.tanggalBerakhir && String(a.tanggalBerakhir).slice(0, 10) < todayIso;
          var trStyle = isExp ? ' style="background:#B22222;color:#ffffff"' : '';
          var expBadgeStyle = isExp ? ' style="background:rgba(0,0,0,0.28);color:#ffffff;border-color:#ffffff"' : '';
          return '<tr' + trStyle + '>' +
            '<td><b>' + window.esc(a.judulDokumen) + '</b></td>' +
            '<td>' + window.esc(a.jenisDokumen) + '</td>' +
            '<td class="font-mono">' + window.esc(a.nomorDokumen) + '</td>' +
            '<td class="nowrap"><b>' + window.esc(window.fmtTgl(a.tanggalBerakhir)) + '</b>' + (isExp ? ' <span class="badge badge-red" style="background:rgba(0,0,0,0.28);color:#ffffff;border-color:#ffffff"><span class="pulse-dot pulse-dot-white"></span>EXPIRED</span>' : '') + '</td>' +
            '<td><span class="badge ' + kCls + '"' + expBadgeStyle + '>' + window.esc(a.klasifikasi) + '</span></td>' +
            '<td><div class="flex gap-2">' +
            '<button type="button" class="btn btn-secondary btn-sm btn-view-arsip" title="Lihat Detail" data-id="' + window.esc(a.id) + '">' + window.ikon('eye', 14) + '</button>' +
            '<button type="button" class="btn btn-secondary btn-sm btn-edit-arsip" title="Edit" data-id="' + window.esc(a.id) + '">' + window.ikon('edit', 14) + '</button>' +
            '<button type="button" class="btn btn-danger btn-sm btn-del-arsip" title="Hapus" data-id="' + window.esc(a.id) + '">' + window.ikon('trash', 14) + '</button>' +
            '</div></td></tr>';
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
      document.querySelectorAll('.btn-view-arsip').forEach(function (b) {
        b.onclick = function () {
          window.Q('getArsipPentingList', {}).then(function (list) {
            var r = list.filter(function (x) { return x.id === b.dataset.id; })[0];
            if (!r) return;
            window.bukaModalDetail('Detail Arsip Penting', [
              ['Judul Dokumen', r.judulDokumen], ['Jenis', r.jenisDokumen], ['Nomor', r.nomorDokumen],
              ['Tanggal Terbit', window.fmtTgl(r.tanggalTerbit)], ['Tanggal Berakhir', window.fmtTgl(r.tanggalBerakhir)], ['Klasifikasi', r.klasifikasi]
            ], r.scanUrl);
          });
        };
      });
      document.querySelectorAll('.btn-edit-arsip').forEach(function (b) {
        b.onclick = function () {
          window.Q('getArsipPentingList', {}).then(function (list) {
            var r = list.filter(function (x) { return x.id === b.dataset.id; })[0];
            if (!r) return;
            var isSuper = window.Sesi.me && window.Sesi.me.role === 'SUPER_ADMIN';
            window.Modal.open('Edit Arsip Penting',
              '<form id="ar-ed-form">' +
              '  <div class="form-group"><label class="form-label">Judul Dokumen</label><input id="ar-ed-judul" class="form-control" value="' + window.esc(r.judulDokumen) + '" required /></div>' +
              '  <div class="grid grid-2 gap-3">' +
              '    <div class="form-group"><label class="form-label">Jenis Dokumen</label><input id="ar-ed-jenis" class="form-control" value="' + window.esc(r.jenisDokumen) + '" required /></div>' +
              '    <div class="form-group"><label class="form-label">Nomor Dokumen</label><input id="ar-ed-nomor" class="form-control font-mono" value="' + window.esc(r.nomorDokumen) + '" required /></div>' +
              '  </div>' +
              '  <div class="grid grid-2 gap-3">' +
              '    <div class="form-group"><label class="form-label">Tanggal Berakhir</label><input type="date" id="ar-ed-akhir" class="form-control" value="' + window.esc(r.tanggalBerakhir) + '" required /></div>' +
              '    <div class="form-group"><label class="form-label">Klasifikasi</label><select id="ar-ed-klas" class="form-control"><option value="PUBLIK"' + (r.klasifikasi === 'PUBLIK' ? ' selected' : '') + '>PUBLIK</option><option value="INTERNAL"' + (r.klasifikasi === 'INTERNAL' ? ' selected' : '') + '>INTERNAL</option>' + (isSuper ? '<option value="RAHASIA"' + (r.klasifikasi === 'RAHASIA' ? ' selected' : '') + '>RAHASIA</option>' : '') + '</select></div>' +
              '  </div>' +
              '  <div class="form-group"><label class="form-label">Upload Berkas Scan Arsip (PDF/JPG/PNG, Maks. 10MB)</label>' + window.renderDropzoneHtml('ared', 10, r.scanUrl) + '<input type="hidden" id="ar-ed-scan" value="' + window.esc(r.scanUrl || '') + '" /></div>' +
              '  <button type="submit" class="btn btn-primary">Simpan Perubahan</button>' +
              '</form>',
              function () {
                window.bindDropzone('ared', 10, function (url) { document.getElementById('ar-ed-scan').value = url; });
                document.getElementById('ar-ed-form').onsubmit = function (e) {
                  e.preventDefault();
                  window.T('updateArsipPenting', {
                    id: r.id,
                    judulDokumen: document.getElementById('ar-ed-judul').value.trim(),
                    jenisDokumen: document.getElementById('ar-ed-jenis').value.trim(),
                    nomorDokumen: document.getElementById('ar-ed-nomor').value.trim(),
                    tanggalBerakhir: document.getElementById('ar-ed-akhir').value,
                    klasifikasi: document.getElementById('ar-ed-klas').value,
                    scanUrl: document.getElementById('ar-ed-scan').value
                  }, { sesudah: [['getArsipPentingList', {}], ['getRadarTenggat', {}]] }).then(function () {
                    window.Modal.close();
                    window.Toast.show('Arsip penting diperbarui.', 'success');
                    window.Router.muatUlang();
                  }).catch(function (err) { window.Toast.show(err.message, 'error'); });
                };
              }
            );
          });
        };
      });
      var trig = document.getElementById('btn-radar-trigger');
      if (trig) trig.onclick = function () {
        window.T('jalankanRadarManual', {}, { sesudah: [['getRadarTenggat', {}]] }).then(function (r) {
          window.Toast.show('Radar dicek: ' + r.totalRadar + ' item, ' + r.notifikasiBaru + ' notifikasi dikirim.', 'success');
          window.Router.muatUlang();
        }).catch(function (e) { window.Toast.show(e.message, 'error'); });
      };
      document.querySelectorAll('.btn-del-arsip').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('Apakah Anda yakin ingin menghapus dokumen arsip penting ini?')) return;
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
