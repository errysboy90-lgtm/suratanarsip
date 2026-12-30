// ============================================================================
// MODUL STITCH: Kontrak Keluar (List & Form) + Kontrak Masuk (List & Form)
// ============================================================================
(function () {
  function isKontrakExp(r) {
    var todayIso = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
    return r.status === 'BERAKHIR' || (r.tanggalBerakhir && String(r.tanggalBerakhir).slice(0, 10) < todayIso);
  }
  function badgeStatus(st, isExp) {
    if (st === 'BERAKHIR' || isExp) return '<span class="badge badge-red" style="background:rgba(0,0,0,0.28);color:#ffffff;border-color:#ffffff"><span class="pulse-dot pulse-dot-white"></span>BERAKHIR</span>';
    if (st === 'AKAN_BERAKHIR') return '<span class="badge badge-amber"><span class="pulse-dot pulse-dot-amber"></span>AKAN BERAKHIR</span>';
    return '<span class="badge badge-emerald"><span class="pulse-dot pulse-dot-emerald"></span>AKTIF</span>';
  }

  // 1. KONTRAK KELUAR LIST
  window.Router.daftar('kontrak-keluar', {
    muat: function () { return [['getKontrakKeluarList', {}]]; },
    render: function (ctx) {
      return window.Q('getKontrakKeluarList', {}).then(function (rows) {
        if (ctx.basi()) return;
        var canEdit = window.Sesi.me && window.Sesi.me.role !== 'STAFF';
        var trs = rows.map(function (r) {
          var isExp = isKontrakExp(r);
          var trStyle = isExp ? ' style="background:#B22222;color:#ffffff"' : '';
          var codeStyle = isExp ? ' style="color:#ffffff"' : '';
          var actStyle = isExp ? ' style="color:#ffffff"' : '';
          return '<tr' + trStyle + '>' +
            '<td class="font-mono table-code"' + codeStyle + '>' + window.esc(r.nomorKontrak) + '</td>' +
            '<td class="nowrap"><span class="badge badge-purple"' + (isExp ? ' style="background:rgba(0,0,0,0.28);color:#ffffff;border-color:#ffffff"' : '') + '>' + window.esc(r.kodeJenis) + '</span></td>' +
            '<td><b>' + window.esc(r.mitra) + '</b></td>' +
            '<td class="font-mono nowrap">' + window.rupiah(r.nilaiKontrak) + '</td>' +
            '<td class="nowrap">' + window.esc(window.fmtTgl(r.tanggalMulai)) + ' s/d ' + window.esc(window.fmtTgl(r.tanggalBerakhir)) + '</td>' +
            '<td class="nowrap">' + badgeStatus(r.status, isExp) + '</td>' +
            '<td class="nowrap"><div class="flex items-center gap-1">' +
            '<button type="button" class="btn-act btn-act-view btn-view-kk"' + actStyle + ' title="Lihat Detail" data-id="' + window.esc(r.id) + '">' + window.ikon('eye', 16) + '</button>' +
            (canEdit ? '<button type="button" class="btn-act btn-edit-kk"' + actStyle + ' title="Edit" data-id="' + window.esc(r.id) + '">' + window.ikon('edit', 16) + '</button>' : '') +
            (canEdit ? '<button type="button" class="btn-act btn-act-del btn-del-kk"' + actStyle + ' title="Hapus" data-id="' + window.esc(r.id) + '">' + window.ikon('trash', 16) + '</button>' : '') +
            '</div></td></tr>';
        }).join('') || '<tr><td colspan="7" class="text-center text-muted p-6">Belum ada kontrak keluar.</td></tr>';

        ctx.el.innerHTML =
          '<div class="flex flex-wrap items-center justify-between gap-3 mb-4">' +
          '  <div><h1 class="h1">Kontrak Keluar</h1><p class="text-sm text-muted">PO, SPK, Kontrak &amp; Addendum terintegrasi Radar Tenggat</p></div>' +
          (canEdit ? '<a href="#/kontrak-keluar-form" class="btn btn-primary">' + window.ikon('plus', 16) + ' Buat Kontrak Keluar</a>' : '') +
          '</div>' +
          '<div class="table-wrap"><table class="table"><thead><tr><th>Nomor Kontrak</th><th>Jenis</th><th>Mitra / Vendor</th><th>Nilai Kontrak</th><th>Masa Berlaku</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' + trs + '</tbody></table></div>';
      });
    },
    afterRender: function () {
      document.querySelectorAll('.btn-view-kk').forEach(function (b) {
        b.onclick = function () {
          window.Q('getKontrakKeluarById', { id: b.dataset.id }).then(function (r) {
            window.bukaModalDetail('Detail Kontrak Keluar', [
              ['Nomor Kontrak', r.nomorKontrak], ['Jenis', r.kodeJenis], ['Mitra / Vendor', r.mitra],
              ['Nilai Kontrak', window.rupiah(r.nilaiKontrak)], ['Tanggal Mulai', window.fmtTgl(r.tanggalMulai)],
              ['Tanggal Berakhir', window.fmtTgl(r.tanggalBerakhir)], ['Status', r.status]
            ], r.scanUrl);
          });
        };
      });
      document.querySelectorAll('.btn-edit-kk').forEach(function (b) {
        b.onclick = function () {
          window.Q('getKontrakKeluarById', { id: b.dataset.id }).then(function (r) {
            window.Modal.open('Edit & Upload Berkas Kontrak Keluar',
              '<form id="kk-ed-form">' +
              '  <div class="form-group"><label class="form-label">Nomor Kontrak</label><input class="form-control font-mono" value="' + window.esc(r.nomorKontrak) + '" readonly disabled /></div>' +
              '  <div class="grid grid-2 gap-3">' +
              '    <div class="form-group"><label class="form-label">Nama Mitra</label><input id="kk-ed-mitra" class="form-control" value="' + window.esc(r.mitra) + '" required /></div>' +
              '    <div class="form-group"><label class="form-label">Nilai Kontrak (Rp)</label><input type="number" id="kk-ed-nilai" class="form-control" value="' + window.esc(r.nilaiKontrak) + '" required /></div>' +
              '  </div>' +
              '  <div class="grid grid-2 gap-3">' +
              '    <div class="form-group"><label class="form-label">Tanggal Mulai</label><input type="date" id="kk-ed-mulai" class="form-control" value="' + window.esc(r.tanggalMulai) + '" required /></div>' +
              '    <div class="form-group"><label class="form-label">Tanggal Berakhir</label><input type="date" id="kk-ed-akhir" class="form-control" value="' + window.esc(r.tanggalBerakhir) + '" required /></div>' +
              '  </div>' +
              '  <div class="form-group"><label class="form-label">Upload Berkas Scan Kontrak (PDF/JPG/PNG, maks. 10MB)</label>' + window.renderDropzoneHtml('kk-ed', 10, r.scanUrl) + '<input type="hidden" id="kk-ed-scan" value="' + window.esc(r.scanUrl || '') + '" /></div>' +
              '  <button type="submit" class="btn btn-primary">Simpan Perubahan</button>' +
              '</form>',
              function () {
                window.bindDropzone('kk-ed', 10, function (url) { document.getElementById('kk-ed-scan').value = url; });
                document.getElementById('kk-ed-form').onsubmit = function (e) {
                  e.preventDefault();
                  window.T('updateKontrakKeluar', {
                    id: r.id,
                    mitra: document.getElementById('kk-ed-mitra').value.trim(),
                    nilaiKontrak: Number(document.getElementById('kk-ed-nilai').value || 0),
                    tanggalMulai: document.getElementById('kk-ed-mulai').value,
                    tanggalBerakhir: document.getElementById('kk-ed-akhir').value,
                    scanUrl: document.getElementById('kk-ed-scan').value
                  }, { sesudah: [['getKontrakKeluarList', {}]] }).then(function () {
                    window.Modal.close();
                    window.Toast.show('Kontrak keluar & berkas diperbarui.', 'success');
                    window.Router.muatUlang();
                  }).catch(function (err) { window.Toast.show(err.message, 'error'); });
                };
              }
            );
          });
        };
      });
      document.querySelectorAll('.btn-del-kk').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('Apakah Anda yakin ingin menghapus data kontrak keluar ini?')) return;
          window.T('deleteKontrakKeluar', { id: b.dataset.id }, { sesudah: [['getKontrakKeluarList', {}]] })
            .then(function () { window.Toast.show('Kontrak dihapus.', 'success'); window.Router.muatUlang(); });
        };
      });
    }
  });

  // 2. FORM KONTRAK KELUAR
  window.Router.daftar('kontrak-keluar-form', {
    muat: function () { return [['getKontakList', {}]]; },
    render: function (ctx) {
      return window.Q('getKontakList', {}).catch(function () { return []; }).then(function (kontak) {
        if (ctx.basi()) return;
        var kOpts = '<option value="">-- Pilih Mitra --</option>' + kontak.map(function (k) { return '<option value="' + window.esc(k.id) + '" data-nama="' + window.esc(k.namaKontak) + '">' + window.esc(k.namaKontak) + '</option>'; }).join('');
        ctx.el.innerHTML =
          '<div class="mb-4"><a href="#/kontrak-keluar" class="btn btn-secondary btn-sm">' + window.ikon('arrowLeft', 16) + ' Kembali</a></div>' +
          '<div class="glass-card p-6" style="max-width:720px">' +
          '  <h1 class="h2 mb-4">Buat Kontrak Keluar Baru</h1>' +
          '  <form id="kk-form">' +
          '    <div class="grid grid-2 gap-3">' +
          '      <div class="form-group"><label class="form-label">Jenis Kontrak</label><select id="kk-jenis" class="form-control"><option value="PO">PO — Purchase Order</option><option value="SPK">SPK — Surat Perintah Kerja</option><option value="KTR">KTR — Kontrak / Perjanjian</option><option value="ADD">ADD — Addendum Kontrak</option></select></div>' +
          '      <div class="form-group"><label class="form-label">Pilih Mitra (CRM)</label><select id="kk-kontak" class="form-control">' + kOpts + '</select></div>' +
          '    </div>' +
          '    <div class="grid grid-2 gap-3">' +
          '      <div class="form-group"><label class="form-label">Nama Mitra / Vendor</label><input id="kk-mitra" class="form-control" required /></div>' +
          '      <div class="form-group"><label class="form-label">Nilai Kontrak (Rp)</label><input type="number" id="kk-nilai" class="form-control" required min="0" /></div>' +
          '    </div>' +
          '    <div class="grid grid-2 gap-3">' +
          '      <div class="form-group"><label class="form-label">Tanggal Mulai</label><input type="date" id="kk-mulai" class="form-control" required value="' + new Date().toISOString().slice(0, 10) + '" /></div>' +
          '      <div class="form-group"><label class="form-label">Tanggal Berakhir</label><input type="date" id="kk-akhir" class="form-control" required /></div>' +
          '    </div>' +
          '    <div class="form-group"><label class="form-label">Upload Scan Kontrak (PDF maks. 10MB)</label>' + window.renderDropzoneHtml('kk', 10) + '<input type="hidden" id="kk-scan" /></div>' +
          '    <button type="submit" class="btn btn-primary">Terbitkan Nomor &amp; Simpan Kontrak</button>' +
          '  </form>' +
          '</div>';
      });
    },
    afterRender: function () {
      var sel = document.getElementById('kk-kontak');
      if (sel) sel.onchange = function () {
        var o = sel.options[sel.selectedIndex];
        if (o && o.dataset.nama) document.getElementById('kk-mitra').value = o.dataset.nama;
      };
      window.bindDropzone('kk', 10, function (url) { document.getElementById('kk-scan').value = url; });
      document.getElementById('kk-form').onsubmit = function (e) {
        e.preventDefault();
        window.T('addKontrakKeluar', {
          kodeJenis: document.getElementById('kk-jenis').value,
          kontakId: document.getElementById('kk-kontak').value,
          mitra: document.getElementById('kk-mitra').value.trim(),
          nilaiKontrak: Number(document.getElementById('kk-nilai').value),
          tanggalMulai: document.getElementById('kk-mulai').value,
          tanggalBerakhir: document.getElementById('kk-akhir').value,
          scanUrl: document.getElementById('kk-scan').value
        }, { sesudah: [['getKontrakKeluarList', {}], ['dash.data', {}]] }).then(function (r) {
          window.Toast.show('Kontrak terbit: ' + r.nomorKontrak, 'success');
          window.Router.go('kontrak-keluar');
        }).catch(function (err) { window.Toast.show(err.message, 'error'); });
      };
    }
  });

  // 3. KONTRAK MASUK LIST
  window.Router.daftar('kontrak-masuk', {
    muat: function () { return [['getKontrakMasukList', {}]]; },
    render: function (ctx) {
      return window.Q('getKontrakMasukList', {}).then(function (rows) {
        if (ctx.basi()) return;
        var canEdit = window.Sesi.me && window.Sesi.me.role !== 'STAFF';
        var trs = rows.map(function (r) {
          var isExp = isKontrakExp(r);
          var trStyle = isExp ? ' style="background:#B22222;color:#ffffff"' : '';
          var codeStyle = isExp ? ' style="color:#ffffff"' : '';
          var actStyle = isExp ? ' style="color:#ffffff"' : '';
          return '<tr' + trStyle + '>' +
            '<td class="font-mono table-code"' + codeStyle + '>' + window.esc(r.idInternal) + '</td>' +
            '<td class="font-mono nowrap">' + window.esc(r.nomorKontrak) + '</td>' +
            '<td><b>' + window.esc(r.pihakPemberiKerja) + '</b></td>' +
            '<td style="max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="' + window.esc(r.perihal || '') + '">' + window.esc(r.perihal || '-') + '</td>' +
            '<td class="font-mono nowrap">' + window.rupiah(r.nilaiKontrak) + '</td>' +
            '<td class="nowrap">' + window.esc(window.fmtTgl(r.tanggalMulai)) + ' s/d ' + window.esc(window.fmtTgl(r.tanggalBerakhir)) + '</td>' +
            '<td class="nowrap">' + badgeStatus(r.status, isExp) + '</td>' +
            '<td class="nowrap"><div class="flex items-center gap-1">' +
            '<button type="button" class="btn-act btn-act-view btn-view-km"' + actStyle + ' title="Lihat Detail" data-id="' + window.esc(r.id) + '">' + window.ikon('eye', 16) + '</button>' +
            (canEdit ? '<button type="button" class="btn-act btn-edit-km"' + actStyle + ' title="Edit" data-id="' + window.esc(r.id) + '">' + window.ikon('edit', 16) + '</button>' : '') +
            (canEdit ? '<button type="button" class="btn-act btn-act-del btn-del-km"' + actStyle + ' title="Hapus" data-id="' + window.esc(r.id) + '">' + window.ikon('trash', 16) + '</button>' : '') +
            '</div></td></tr>';
        }).join('') || '<tr><td colspan="8" class="text-center text-muted p-6">Belum ada kontrak masuk.</td></tr>';

        ctx.el.innerHTML =
          '<div class="flex flex-wrap items-center justify-between gap-3 mb-4">' +
          '  <div><h1 class="h1">Kontrak Masuk</h1><p class="text-sm text-muted">ID internal otomatis KM-YYYY-NNNN &amp; validasi unik nomor kontrak per tahun</p></div>' +
          (canEdit ? '<a href="#/kontrak-masuk-form" class="btn btn-primary">' + window.ikon('plus', 16) + ' Catat Kontrak Masuk</a>' : '') +
          '</div>' +
          '<div class="table-wrap"><table class="table"><thead><tr><th>ID Internal</th><th>Nomor Eksternal</th><th>Pemberi Kerja</th><th>Perihal</th><th>Nilai</th><th>Masa Berlaku</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' + trs + '</tbody></table></div>';
      });
    },
    afterRender: function () {
      document.querySelectorAll('.btn-view-km').forEach(function (b) {
        b.onclick = function () {
          window.Q('getKontrakMasukById', { id: b.dataset.id }).then(function (r) {
            window.bukaModalDetail('Detail Kontrak Masuk', [
              ['ID Internal', r.idInternal], ['Nomor Eksternal', r.nomorKontrak],
              ['Pemberi Kerja', r.pihakPemberiKerja], ['Perihal', r.perihal], ['Nilai Kontrak', window.rupiah(r.nilaiKontrak)],
              ['Tanggal Mulai', window.fmtTgl(r.tanggalMulai)], ['Tanggal Berakhir', window.fmtTgl(r.tanggalBerakhir)], ['Status', r.status]
            ], r.scanUrl);
          });
        };
      });
      document.querySelectorAll('.btn-edit-km').forEach(function (b) {
        b.onclick = function () {
          window.Q('getKontrakMasukById', { id: b.dataset.id }).then(function (r) {
            window.Modal.open('Edit & Upload Berkas Kontrak Masuk',
              '<form id="km-ed-form">' +
              '  <div class="grid grid-2 gap-3">' +
              '    <div class="form-group"><label class="form-label">ID Internal</label><input class="form-control font-mono" value="' + window.esc(r.idInternal) + '" readonly disabled /></div>' +
              '    <div class="form-group"><label class="form-label">Nomor Eksternal</label><input id="km-ed-nomor" class="form-control font-mono" value="' + window.esc(r.nomorKontrak) + '" required /></div>' +
              '  </div>' +
              '  <div class="grid grid-2 gap-3">' +
              '    <div class="form-group"><label class="form-label">Pihak Pemberi Kerja</label><input id="km-ed-pemberi" class="form-control" value="' + window.esc(r.pihakPemberiKerja) + '" required /></div>' +
              '    <div class="form-group"><label class="form-label">Nilai Kontrak (Rp)</label><input type="number" id="km-ed-nilai" class="form-control" value="' + window.esc(r.nilaiKontrak) + '" required /></div>' +
              '  </div>' +
              '  <div class="form-group"><label class="form-label">Perihal</label><input id="km-ed-perihal" class="form-control" value="' + window.esc(r.perihal || '') + '" /></div>' +
              '  <div class="grid grid-2 gap-3">' +
              '    <div class="form-group"><label class="form-label">Tanggal Mulai</label><input type="date" id="km-ed-mulai" class="form-control" value="' + window.esc(r.tanggalMulai) + '" required /></div>' +
              '    <div class="form-group"><label class="form-label">Tanggal Berakhir</label><input type="date" id="km-ed-akhir" class="form-control" value="' + window.esc(r.tanggalBerakhir) + '" required /></div>' +
              '  </div>' +
              '  <div class="form-group"><label class="form-label">Upload Berkas Scan Kontrak (PDF/JPG/PNG, maks. 10MB)</label>' + window.renderDropzoneHtml('km-ed', 10, r.scanUrl) + '<input type="hidden" id="km-ed-scan" value="' + window.esc(r.scanUrl || '') + '" /></div>' +
              '  <button type="submit" class="btn btn-primary">Simpan Perubahan</button>' +
              '</form>',
              function () {
                window.bindDropzone('km-ed', 10, function (url) { document.getElementById('km-ed-scan').value = url; });
                document.getElementById('km-ed-form').onsubmit = function (e) {
                  e.preventDefault();
                  window.T('updateKontrakMasuk', {
                    id: r.id,
                    nomorKontrak: document.getElementById('km-ed-nomor').value.trim(),
                    pihakPemberiKerja: document.getElementById('km-ed-pemberi').value.trim(),
                    perihal: document.getElementById('km-ed-perihal').value.trim(),
                    nilaiKontrak: Number(document.getElementById('km-ed-nilai').value || 0),
                    tanggalMulai: document.getElementById('km-ed-mulai').value,
                    tanggalBerakhir: document.getElementById('km-ed-akhir').value,
                    scanUrl: document.getElementById('km-ed-scan').value
                  }, { sesudah: [['getKontrakMasukList', {}]] }).then(function () {
                    window.Modal.close();
                    window.Toast.show('Kontrak masuk & berkas diperbarui.', 'success');
                    window.Router.muatUlang();
                  }).catch(function (err) { window.Toast.show(err.message, 'error'); });
                };
              }
            );
          });
        };
      });
      document.querySelectorAll('.btn-del-km').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('Apakah Anda yakin ingin menghapus data kontrak masuk ini?')) return;
          window.T('deleteKontrakMasuk', { id: b.dataset.id }, { sesudah: [['getKontrakMasukList', {}]] })
            .then(function () { window.Toast.show('Kontrak masuk dihapus.', 'success'); window.Router.muatUlang(); });
        };
      });
    }
  });

  // 4. FORM KONTRAK MASUK
  window.Router.daftar('kontrak-masuk-form', {
    render: function (ctx) {
      ctx.el.innerHTML =
        '<div class="mb-4"><a href="#/kontrak-masuk" class="btn btn-secondary btn-sm">' + window.ikon('arrowLeft', 16) + ' Kembali</a></div>' +
        '<div class="glass-card p-6" style="max-width:720px">' +
        '  <h1 class="h2 mb-4">Catat Kontrak Masuk Baru</h1>' +
        '  <form id="km-form">' +
        '    <div class="grid grid-2 gap-3">' +
        '      <div class="form-group"><label class="form-label">Nomor Kontrak (Dari Pemberi Kerja — Unik/Tahun)</label><input id="km-nomor" class="form-control font-mono" required placeholder="045/SPK-MSA/XII/2026" /></div>' +
        '      <div class="form-group"><label class="form-label">Pihak Pemberi Kerja</label><input id="km-pemberi" class="form-control" required /></div>' +
        '    </div>' +
        '    <div class="form-group"><label class="form-label">Perihal</label><input id="km-perihal" class="form-control" required placeholder="Contoh: Pengadaan Barang / Jasa..." /></div>' +
        '    <div class="grid grid-3 gap-3">' +
        '      <div class="form-group"><label class="form-label">Nilai Kontrak (Rp)</label><input type="number" id="km-nilai" class="form-control" required min="0" /></div>' +
        '      <div class="form-group"><label class="form-label">Tanggal Mulai</label><input type="date" id="km-mulai" class="form-control" required value="' + new Date().toISOString().slice(0, 10) + '" /></div>' +
        '      <div class="form-group"><label class="form-label">Tanggal Berakhir</label><input type="date" id="km-akhir" class="form-control" required /></div>' +
        '    </div>' +
        '    <div class="form-group"><label class="form-label">Upload Scan Kontrak (PDF maks. 10MB)</label>' + window.renderDropzoneHtml('km', 10) + '<input type="hidden" id="km-scan" /></div>' +
        '    <button type="submit" class="btn btn-primary">Simpan Kontrak Masuk</button>' +
        '  </form>' +
        '</div>';
    },
    afterRender: function () {
      window.bindDropzone('km', 10, function (url) { document.getElementById('km-scan').value = url; });
      document.getElementById('km-form').onsubmit = function (e) {
        e.preventDefault();
        window.T('addKontrakMasuk', {
          nomorKontrak: document.getElementById('km-nomor').value.trim(),
          pihakPemberiKerja: document.getElementById('km-pemberi').value.trim(),
          perihal: document.getElementById('km-perihal').value.trim(),
          nilaiKontrak: Number(document.getElementById('km-nilai').value),
          tanggalMulai: document.getElementById('km-mulai').value,
          tanggalBerakhir: document.getElementById('km-akhir').value,
          scanUrl: document.getElementById('km-scan').value
        }, { sesudah: [['getKontrakMasukList', {}], ['dash.data', {}]] }).then(function (r) {
          window.Toast.show('Tercatat: ' + r.idInternal, 'success');
          window.Router.go('kontrak-masuk');
        }).catch(function (err) { window.Toast.show(err.message, 'error'); });
      };
    }
  });
})();
