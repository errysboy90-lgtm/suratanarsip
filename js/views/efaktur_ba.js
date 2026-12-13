// ============================================================================
// MODUL STITCH: E-Faktur (Immutable Nomor) & Berita Acara (Retroaktif 5 Thn)
// ============================================================================
(function () {
  // 1. E-FAKTUR LIST
  window.Router.daftar('efaktur', {
    muat: function () { return [['getEFakturList', {}]]; },
    render: function (ctx) {
      return window.Q('getEFakturList', {}).then(function (rows) {
        if (ctx.basi()) return;
        var canEdit = window.Sesi.me && window.Sesi.me.role !== 'STAFF';
        var trs = rows.map(function (r) {
          return '<tr>' +
            '<td class="font-mono"><b>' + window.esc(r.nomorEFaktur) + '</b></td>' +
            '<td>' + window.esc(r.tujuanCustomer) + '</td>' +
            '<td>' + window.esc(r.tanggalEFaktur) + '</td>' +
            '<td class="font-mono">' + window.rupiah(r.nilaiFaktur) + '</td>' +
            '<td>' + window.esc(r.catatan || '-') + '</td>' +
            '<td><div class="flex gap-2">' +
            '<button type="button" class="btn btn-secondary btn-sm btn-view-ef" title="Lihat Detail" data-id="' + window.esc(r.id) + '">' + window.ikon('eye', 14) + '</button>' +
            (canEdit ? '<button type="button" class="btn btn-secondary btn-sm btn-edit-ef" title="Edit" data-id="' + window.esc(r.id) + '">' + window.ikon('edit', 14) + '</button>' : '') +
            (canEdit ? '<button type="button" class="btn btn-danger btn-sm btn-del-ef" title="Hapus" data-id="' + window.esc(r.id) + '">' + window.ikon('trash', 14) + '</button>' : '') +
            '</div></td></tr>';
        }).join('') || '<tr><td colspan="6" class="text-center text-muted p-6">Belum ada arsip E-Faktur.</td></tr>';

        ctx.el.innerHTML =
          window.renderNavbarModule({ showSearch: false }) +
          '<div class="flex flex-wrap items-center justify-between gap-3 mb-4">' +
          '  <div><h1 class="h1">Arsip E-Faktur (Coretax / DJP)</h1><p class="text-sm text-muted">Arsip faktur pajak keluaran/masukan terbitan Coretax DJP</p></div>' +
          (canEdit ? '<a href="#/efaktur-form" class="btn btn-primary">' + window.ikon('upload', 16) + ' Upload E-Faktur</a>' : '') +
          '</div>' +
          '<div class="table-wrap"><table class="table"><thead><tr><th>Nomor E-Faktur</th><th>Tujuan / Customer</th><th>Tanggal</th><th>Nilai Faktur</th><th>Catatan</th><th>Aksi</th></tr></thead><tbody>' + trs + '</tbody></table></div>';
      });
    },
    afterRender: function () {
      document.querySelectorAll('.btn-view-ef').forEach(function (b) {
        b.onclick = function () {
          window.Q('getEFakturById', { id: b.dataset.id }).then(function (r) {
            window.bukaModalDetail('Detail E-Faktur', [
              ['Nomor E-Faktur', r.nomorEFaktur], ['Tujuan / Customer', r.tujuanCustomer],
              ['Tanggal E-Faktur', r.tanggalEFaktur], ['Nilai Faktur', window.rupiah(r.nilaiFaktur)],
              ['Catatan', r.catatan]
            ], r.scanUrl);
          });
        };
      });
      document.querySelectorAll('.btn-edit-ef').forEach(function (b) {
        b.onclick = function () {
          window.Q('getEFakturById', { id: b.dataset.id }).then(function (r) {
            window.Modal.open('Edit E-Faktur',
              '<form id="ef-edit-form">' +
              '  <div class="form-group"><label class="form-label">Nomor E-Faktur Coretax / DJP</label><input id="ef-ed-nomor" class="form-control font-mono" value="' + window.esc(r.nomorEFaktur) + '" required /></div>' +
              '  <div class="form-group"><label class="form-label">Tujuan / Customer</label><input id="ef-ed-cust" class="form-control" value="' + window.esc(r.tujuanCustomer) + '" required /></div>' +
              '  <div class="grid grid-2 gap-3">' +
              '    <div class="form-group"><label class="form-label">Tanggal E-Faktur</label><input type="date" id="ef-ed-tgl" class="form-control" value="' + window.esc(r.tanggalEFaktur) + '" required /></div>' +
              '    <div class="form-group"><label class="form-label">Nilai Faktur (Rp)</label><input type="number" id="ef-ed-nilai" class="form-control" value="' + window.esc(r.nilaiFaktur) + '" /></div>' +
              '  </div>' +
              '  <div class="form-group"><label class="form-label">Catatan</label><input id="ef-ed-cat" class="form-control" value="' + window.esc(r.catatan || '') + '" /></div>' +
              '  <button type="submit" class="btn btn-primary">Simpan Perubahan</button>' +
              '</form>',
              function () {
                document.getElementById('ef-edit-form').onsubmit = function (e) {
                  e.preventDefault();
                  window.T('updateEFaktur', {
                    id: r.id,
                    nomorEFaktur: document.getElementById('ef-ed-nomor').value.trim(),
                    tujuanCustomer: document.getElementById('ef-ed-cust').value.trim(),
                    tanggalEFaktur: document.getElementById('ef-ed-tgl').value,
                    nilaiFaktur: Number(document.getElementById('ef-ed-nilai').value || 0),
                    catatan: document.getElementById('ef-ed-cat').value.trim()
                  }, { sesudah: [['getEFakturList', {}]] }).then(function () {
                    window.Modal.close();
                    window.Toast.show('E-Faktur berhasil diperbarui.', 'success');
                    window.Router.muatUlang();
                  }).catch(function (err) { window.Toast.show(err.message, 'error'); });
                };
              }
            );
          });
        };
      });
      document.querySelectorAll('.btn-del-ef').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('Arsipkan (soft-delete) E-Faktur ini?')) return;
          window.T('deleteEFaktur', { id: b.dataset.id }, { sesudah: [['getEFakturList', {}]] })
            .then(function () { window.Toast.show('E-Faktur dihapus (soft-delete).', 'success'); window.Router.muatUlang(); });
        };
      });
    }
  });

  // 2. FORM UPLOAD E-FAKTUR
  window.Router.daftar('efaktur-form', {
    render: function (ctx) {
      ctx.el.innerHTML =
        window.renderNavbarModule({ showSearch: false }) +
        '<div class="mb-4"><a href="#/efaktur" class="btn btn-secondary btn-sm">' + window.ikon('arrowLeft', 16) + ' Kembali</a></div>' +
        '<div class="glass-card p-6" style="max-width:700px">' +
        '  <h1 class="h2 mb-4">Upload E-Faktur Baru</h1>' +
        '  <form id="ef-form">' +
        '    <div class="grid grid-2 gap-3">' +
        '      <div class="form-group"><label class="form-label">Nomor E-Faktur Coretax / DJP</label><input id="ef-nomor" class="form-control font-mono" required placeholder="04002500001234567" /></div>' +
        '      <div class="form-group"><label class="form-label">Tujuan / Customer</label><input id="ef-cust" class="form-control" required /></div>' +
        '    </div>' +
        '    <div class="grid grid-2 gap-3">' +
        '      <div class="form-group"><label class="form-label">Tanggal E-Faktur</label><input type="date" id="ef-tgl" class="form-control" required value="' + new Date().toISOString().slice(0, 10) + '" /></div>' +
        '      <div class="form-group"><label class="form-label">Nilai Faktur (Rp)</label><input type="number" id="ef-nilai" class="form-control" min="0" /></div>' +
        '    </div>' +
        '    <div class="form-group"><label class="form-label">Catatan</label><input id="ef-cat" class="form-control" placeholder="Opsional..." /></div>' +
        '    <div class="form-group"><label class="form-label">Upload PDF E-Faktur (Maks. 10MB)</label>' + window.renderDropzoneHtml('ef', 10) + '<input type="hidden" id="ef-scan" /></div>' +
        '    <button type="submit" class="btn btn-primary">Simpan E-Faktur</button>' +
        '  </form>' +
        '</div>';
    },
    afterRender: function () {
      window.bindDropzone('ef', 10, function (url) { document.getElementById('ef-scan').value = url; });
      document.getElementById('ef-form').onsubmit = function (e) {
        e.preventDefault();
        window.T('addEFaktur', {
          nomorEFaktur: document.getElementById('ef-nomor').value.trim(),
          tujuanCustomer: document.getElementById('ef-cust').value.trim(),
          tanggalEFaktur: document.getElementById('ef-tgl').value,
          nilaiFaktur: Number(document.getElementById('ef-nilai').value || 0),
          catatan: document.getElementById('ef-cat').value.trim(),
          scanUrl: document.getElementById('ef-scan').value
        }, { sesudah: [['getEFakturList', {}], ['dash.data', {}]] }).then(function () {
          window.Toast.show('E-Faktur berhasil disimpan.', 'success');
          window.Router.go('efaktur');
        }).catch(function (err) { window.Toast.show(err.message, 'error'); });
      };
    }
  });

  // 3. BERITA ACARA LIST
  window.Router.daftar('berita-acara', {
    muat: function () { return [['getBeritaAcaraList', {}]]; },
    render: function (ctx) {
      return window.Q('getBeritaAcaraList', {}).then(function (rows) {
        if (ctx.basi()) return;
        var canEdit = window.Sesi.me && window.Sesi.me.role !== 'STAFF';
        var trs = rows.map(function (r) {
          return '<tr>' +
            '<td class="font-mono"><b>' + window.esc(r.nomorBA) + '</b></td>' +
            '<td><span class="badge badge-cyan">' + window.esc(r.kodeJenis) + '</span></td>' +
            '<td>' + window.esc(r.tanggalKegiatan) + '</td>' +
            '<td>' + window.esc(r.mitra) + '</td>' +
            '<td>' + window.esc(r.perihal) + '</td>' +
            '<td><div class="flex gap-2">' +
            '<button type="button" class="btn btn-secondary btn-sm btn-view-ba" title="Lihat Detail" data-id="' + window.esc(r.id) + '">' + window.ikon('eye', 14) + '</button>' +
            (canEdit ? '<button type="button" class="btn btn-secondary btn-sm btn-edit-ba" title="Edit" data-id="' + window.esc(r.id) + '">' + window.ikon('edit', 14) + '</button>' : '') +
            (canEdit ? '<button type="button" class="btn btn-danger btn-sm btn-del-ba" title="Hapus" data-id="' + window.esc(r.id) + '">' + window.ikon('trash', 14) + '</button>' : '') +
            '</div></td></tr>';
        }).join('') || '<tr><td colspan="6" class="text-center text-muted p-6">Belum ada Berita Acara.</td></tr>';

        ctx.el.innerHTML =
          window.renderNavbarModule({ showSearch: false }) +
          '<div class="flex flex-wrap items-center justify-between gap-3 mb-4">' +
          '  <div><h1 class="h1">Berita Acara (BAP &amp; BAST)</h1><p class="text-sm text-muted">Penomoran retroaktif per tahun tanggal kegiatan (maks. 5 tahun)</p></div>' +
          (canEdit ? '<a href="#/berita-acara-form" class="btn btn-primary">' + window.ikon('plus', 16) + ' Buat Berita Acara</a>' : '') +
          '</div>' +
          '<div class="table-wrap"><table class="table"><thead><tr><th>Nomor BA</th><th>Jenis</th><th>Tgl Kegiatan</th><th>Mitra</th><th>Perihal</th><th>Aksi</th></tr></thead><tbody>' + trs + '</tbody></table></div>';
      });
    },
    afterRender: function () {
      document.querySelectorAll('.btn-view-ba').forEach(function (b) {
        b.onclick = function () {
          window.Q('getBeritaAcaraList', {}).then(function (list) {
            var r = list.filter(function (x) { return x.id === b.dataset.id; })[0];
            if (!r) return;
            window.bukaModalDetail('Detail Berita Acara', [
              ['Nomor BA', r.nomorBA], ['Jenis', r.kodeJenis], ['Tanggal Kegiatan', r.tanggalKegiatan],
              ['Mitra', r.mitra], ['Perihal', r.perihal]
            ], r.scanUrl);
          });
        };
      });
      document.querySelectorAll('.btn-edit-ba').forEach(function (b) {
        b.onclick = function () {
          window.Q('getBeritaAcaraList', {}).then(function (list) {
            var r = list.filter(function (x) { return x.id === b.dataset.id; })[0];
            if (!r) return;
            window.Modal.open('Edit Berita Acara',
              '<form id="ba-ed-form">' +
              '  <div class="form-group"><label class="form-label">Nomor BA</label><input class="form-control font-mono" value="' + window.esc(r.nomorBA) + '" readonly disabled /></div>' +
              '  <div class="form-group"><label class="form-label">Mitra / Pihak Terkait</label><input id="ba-ed-mitra" class="form-control" value="' + window.esc(r.mitra) + '" required /></div>' +
              '  <div class="form-group"><label class="form-label">Perihal Kegiatan</label><textarea id="ba-ed-perihal" class="form-control" required>' + window.esc(r.perihal) + '</textarea></div>' +
              '  <button type="submit" class="btn btn-primary">Simpan Perubahan</button>' +
              '</form>',
              function () {
                document.getElementById('ba-ed-form').onsubmit = function (e) {
                  e.preventDefault();
                  window.T('updateBeritaAcara', {
                    id: r.id,
                    mitra: document.getElementById('ba-ed-mitra').value.trim(),
                    perihal: document.getElementById('ba-ed-perihal').value.trim()
                  }, { sesudah: [['getBeritaAcaraList', {}]] }).then(function () {
                    window.Modal.close();
                    window.Toast.show('Berita Acara diperbarui.', 'success');
                    window.Router.muatUlang();
                  }).catch(function (err) { window.Toast.show(err.message, 'error'); });
                };
              }
            );
          });
        };
      });
      document.querySelectorAll('.btn-del-ba').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('Hapus Berita Acara ini?')) return;
          window.T('deleteBeritaAcara', { id: b.dataset.id }, { sesudah: [['getBeritaAcaraList', {}]] })
            .then(function () { window.Toast.show('Berita Acara dihapus.', 'success'); window.Router.muatUlang(); });
        };
      });
    }
  });

  // 4. FORM BERITA ACARA
  window.Router.daftar('berita-acara-form', {
    render: function (ctx) {
      ctx.el.innerHTML =
        window.renderNavbarModule({ showSearch: false }) +
        '<div class="mb-4"><a href="#/berita-acara" class="btn btn-secondary btn-sm">' + window.ikon('arrowLeft', 16) + ' Kembali</a></div>' +
        '<div class="glass-card p-6" style="max-width:700px">' +
        '  <h1 class="h2 mb-4">Buat Berita Acara (BAP / BAST)</h1>' +
        '  <form id="ba-form">' +
        '    <div class="grid grid-2 gap-3">' +
        '      <div class="form-group"><label class="form-label">Jenis Berita Acara</label><select id="ba-jenis" class="form-control"><option value="BAST">BAST — Serah Terima</option><option value="BAP">BAP — Pemeriksaan</option></select></div>' +
        '      <div class="form-group"><label class="form-label">Tanggal Kegiatan (Retroaktif Maks. 5 Thn)</label><input type="date" id="ba-tgl" class="form-control" required value="' + new Date().toISOString().slice(0, 10) + '" /></div>' +
        '    </div>' +
        '    <div class="form-group"><label class="form-label">Mitra / Pihak Terkait</label><input id="ba-mitra" class="form-control" required /></div>' +
        '    <div class="form-group"><label class="form-label">Perihal Kegiatan</label><textarea id="ba-perihal" class="form-control" required></textarea></div>' +
        '    <div class="form-group"><label class="form-label">Upload Scan BA (PDF maks. 10MB)</label>' + window.renderDropzoneHtml('ba', 10) + '<input type="hidden" id="ba-scan" /></div>' +
        '    <button type="submit" class="btn btn-primary">Terbitkan Nomor BA</button>' +
        '  </form>' +
        '</div>';
    },
    afterRender: function () {
      window.bindDropzone('ba', 10, function (url) { document.getElementById('ba-scan').value = url; });
      document.getElementById('ba-form').onsubmit = function (e) {
        e.preventDefault();
        window.T('addBeritaAcara', {
          kodeJenis: document.getElementById('ba-jenis').value,
          tanggalKegiatan: document.getElementById('ba-tgl').value,
          mitra: document.getElementById('ba-mitra').value.trim(),
          perihal: document.getElementById('ba-perihal').value.trim(),
          scanUrl: document.getElementById('ba-scan').value
        }, { sesudah: [['getBeritaAcaraList', {}], ['dash.data', {}]] }).then(function (r) {
          window.Toast.show('Terbit BA: ' + r.nomorBA, 'success');
          window.Router.go('berita-acara');
        }).catch(function (err) { window.Toast.show(err.message, 'error'); });
      };
    }
  });
})();
