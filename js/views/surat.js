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
      '<div class="text-xs text-muted mt-1">PDF, JPG, PNG (Maks. ' + maxMB + ' MB &bull; Chunking 2MB + SHA-256)</div>' +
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
            '<td class="font-mono"><b>' + window.esc(r.nomorAgenda) + '</b></td>' +
            '<td>' + window.esc(r.tanggalTerima) + '</td>' +
            '<td>' + window.esc(r.asalSurat) + '</td>' +
            '<td>' + window.esc(r.perihal) + '</td>' +
            '<td>' + window.esc(r.disposisi) + '</td>' +
            '<td><span class="badge ' + stClass + '">' + window.esc(r.status) + '</span></td>' +
            '<td>' + (r.scanUrl ? '<button type="button" class="btn btn-secondary btn-sm btn-view-scan-sm" title="Lihat Scan" data-id="' + window.esc(r.id) + '">' + window.ikon('picture_as_pdf', 14) + ' Lihat Scan</button>' : '<span class="text-xs text-muted">-</span>') + '</td>' +
            '<td><div class="flex gap-2">' +
            '<button type="button" class="btn btn-secondary btn-sm btn-view-sm" title="Lihat Detail" data-id="' + window.esc(r.id) + '">' + window.ikon('eye', 14) + '</button>' +
            (canEdit ? '<a href="#/surat-masuk-form?id=' + encodeURIComponent(r.id) + '" class="btn btn-secondary btn-sm" title="Edit">' + window.ikon('edit', 14) + '</a>' : '') +
            (canEdit ? '<button type="button" class="btn btn-danger btn-sm btn-del-sm" title="Hapus" data-id="' + window.esc(r.id) + '">' + window.ikon('trash', 14) + '</button>' : '') +
            '</div></td></tr>';
        }).join('') || '<tr><td colspan="8" class="text-center text-muted p-6">Belum ada data surat masuk.</td></tr>';

        ctx.el.innerHTML =
          '<div class="mb-6">' +
          '  <h1 class="h1 mb-2">Daftar Surat Masuk</h1>' +
          '  <p class="text-sm text-muted mb-4">Kelola, pantau disposisi, dan arsipkan seluruh korespondensi masuk UMKM secara terpusat.</p>' +
          '  <div class="glass-card p-4 mb-4"><input id="sm-search" class="form-control" placeholder="Cari nomor agenda, asal surat, atau perihal..." value="' + window.esc(window.HST.smSearch || '') + '" /></div>' +
          '</div>' +
          '<div class="glass-card p-4 mb-4">' +
          '  <div class="grid grid-2 gap-6">' +
          '    <div>' +
          '      <div class="text-xs text-muted uppercase tracking-wide mb-3" style="font-weight:600">SCAN</div>' +
          '      <div class="flex items-center gap-2">' +
          '        <span style="color:var(--primary-container)">' + window.ikon('upload', 20) + '</span>' +
          '        <span class="text-sm font-medium">Lihat Scan</span>' +
          '      </div>' +
          '    </div>' +
          '    <div>' +
          '      <div class="text-xs text-muted uppercase tracking-wide mb-3" style="font-weight:600">ACTIONS</div>' +
          '      <div class="flex items-center gap-3">' +
          '        <button type="button" class="btn btn-secondary btn-sm" id="btn-sm-view-all" title="Lihat Semua">' + window.ikon('eye', 16) + '</button>' +
          '        <a href="#/surat-masuk-form" class="btn btn-secondary btn-sm" title="Tambah Baru">' + window.ikon('plus', 16) + '</a>' +
          '        <button type="button" class="btn btn-secondary btn-sm" id="btn-sm-download" title="Download">' + window.ikon('download', 16) + '</button>' +
          '        <button type="button" class="btn btn-danger btn-sm" id="btn-sm-delete-all" title="Hapus Terpilih">' + window.ikon('trash', 16) + '</button>' +
          '      </div>' +
          '    </div>' +
          '  </div>' +
          '</div>' +
          '<div class="table-wrap"><table class="table"><thead><tr><th>No. Agenda</th><th>Tgl Terima</th><th>Asal Surat</th><th>Perihal</th><th>Disposisi</th><th>Status</th><th>Scan</th><th>Aksi</th></tr></thead><tbody>' + trs + '</tbody></table></div>';
      });
    },
    afterRender: function () {
      var s = document.getElementById('sm-search');
      if (s) s.oninput = window.debounce(function () { window.HST.smSearch = s.value; window.Router.muatUlang(); }, 250);

      // Tombol View All
      var btnViewAll = document.getElementById('btn-sm-view-all');
      if (btnViewAll) {
        btnViewAll.onclick = function () {
          window.Q('getSuratMasukList', {}).then(function (rows) {
            if (!rows || rows.length === 0) {
              window.Toast.show('Belum ada data surat masuk.', 'info');
              return;
            }
            var details = rows.map(function (r) {
              return ['[' + window.esc(r.nomorAgenda) + '] ' + window.esc(r.asalSurat), window.esc(r.perihal)];
            });
            window.bukaModalDetail('Daftar Surat Masuk (Semua)', details);
          });
        };
      }

      // Tombol Download
      var btnDownload = document.getElementById('btn-sm-download');
      if (btnDownload) {
        btnDownload.onclick = function () {
          window.Q('getSuratMasukList', {}).then(function (rows) {
            if (!rows || rows.length === 0) {
              window.Toast.show('Belum ada data untuk diunduh.', 'info');
              return;
            }
            var csv = 'No. Agenda,Tanggal Terima,Asal Surat,Perihal,Disposisi,Status\n' +
              rows.map(function (r) {
                return '"' + (r.nomorAgenda || '').replace(/"/g, '""') + '",' +
                  '"' + (r.tanggalTerima || '').replace(/"/g, '""') + '",' +
                  '"' + (r.asalSurat || '').replace(/"/g, '""') + '",' +
                  '"' + (r.perihal || '').replace(/"/g, '""') + '",' +
                  '"' + (r.disposisi || '').replace(/"/g, '""') + '",' +
                  '"' + (r.status || '').replace(/"/g, '""') + '"';
              }).join('\n');
            var blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
            var link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = 'Daftar_Surat_Masuk_' + new Date().toISOString().slice(0, 10) + '.csv';
            link.click();
            window.Toast.show('File CSV berhasil diunduh.', 'success');
          });
        };
      }

      // Tombol Delete All (Hapus Terpilih)
      var btnDeleteAll = document.getElementById('btn-sm-delete-all');
      if (btnDeleteAll) {
        btnDeleteAll.onclick = function () {
          window.Toast.show('Fungsi hapus massal akan dikembangkan.', 'info');
        };
      }

      // Tombol View Scan
      document.querySelectorAll('.btn-view-scan-sm').forEach(function (b) {
        b.onclick = function (e) {
          e.preventDefault();
          window.Q('getSuratMasukById', { id: b.dataset.id }).then(function (r) {
            if (r.scanUrl) {
              window.Modal.open('Lihat Scan: ' + window.esc(r.nomorAgenda),
                '<div style="text-align:center"><iframe src="' + window.esc(r.scanUrl) + '" style="width:100%;height:600px;border:none;border-radius:8px;"></iframe></div><div style="margin-top:12px"><a href="' + window.esc(r.scanUrl) + '" target="_blank" class="btn btn-primary btn-sm">Buka di Tab Baru</a></div>'
              );
            } else {
              window.Toast.show('Belum ada scan untuk surat ini.', 'info');
            }
          });
        };
      });

      document.querySelectorAll('.btn-view-sm').forEach(function (b) {
        b.onclick = function () {
          window.Q('getSuratMasukById', { id: b.dataset.id }).then(function (r) {
            window.bukaModalDetail('Detail Surat Masuk', [
              ['No. Agenda', r.nomorAgenda], ['Tanggal Terima', r.tanggalTerima],
              ['Asal Surat', r.asalSurat], ['Perihal', r.perihal],
              ['Disposisi', r.disposisi], ['Status', r.status], ['Dicatat Oleh', r.createdBy]
            ], r.scanUrl);
          });
        };
      });
      document.querySelectorAll('.btn-del-sm').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('Hapus surat masuk ini? (Soft-delete)')) return;
          window.T('deleteSuratMasuk', { id: b.dataset.id }, { sesudah: [['getSuratMasukList', {}], ['dash.data', {}]] })
            .then(function () { window.Toast.show('Surat masuk dihapus.', 'success'); window.Router.muatUlang(); })
            .catch(function (e) { window.Toast.show(e.message, 'error'); });
        };
      });
    }
  });

  // 2. FORM TAMBAH / EDIT SURAT MASUK
  window.Router.daftar('surat-masuk-form', {
    muat: function () { return [['getKontakList', {}]]; },
    render: function (ctx) {
      var editId = ctx.q && ctx.q.id;
      var tasks = [window.Q('getKontakList', {}).catch(function () { return []; })];
      if (editId) tasks.push(window.Q('getSuratMasukById', { id: editId }));
      return Promise.all(tasks).then(function (res) {
        if (ctx.basi()) return;
        var kontak = res[0] || [], d = res[1] || {};
        var opts = '<option value="">-- Input Manual / Pilih Kontak --</option>' + kontak.map(function (k) {
          return '<option value="' + window.esc(k.id) + '" data-nama="' + window.esc(k.namaKontak) + '"' + (d.kontakId === k.id ? ' selected' : '') + '>' + window.esc(k.namaKontak) + '</option>';
        }).join('');

        ctx.el.innerHTML =
          '<div class="mb-4"><a href="#/surat-masuk" class="btn btn-secondary btn-sm">' + window.ikon('arrowLeft', 16) + ' Kembali</a></div>' +
          '<div class="glass-card p-6" style="max-width:760px">' +
          '  <h1 class="h2 mb-4">' + (editId ? 'Edit Surat Masuk' : 'Tambah Surat Masuk Baru') + '</h1>' +
          '  <form id="sm-form">' +
          '    <div class="grid grid-2 gap-3">' +
          '      <div class="form-group"><label class="form-label">Tanggal Terima</label><input type="date" id="sm-tgl" class="form-control" value="' + window.esc(d.tanggalTerima || new Date().toISOString().slice(0, 10)) + '" required /></div>' +
          '      <div class="form-group"><label class="form-label">Pilih Mitra (CRM)</label><select id="sm-kontak" class="form-control">' + opts + '</select></div>' +
          '    </div>' +
          '    <div class="form-group"><label class="form-label">Asal Surat / Instansi</label><input id="sm-asal" class="form-control" required value="' + window.esc(d.asalSurat || '') + '" placeholder="Nama instansi atau pengirim" /></div>' +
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
      var selK = document.getElementById('sm-kontak');
      if (selK) selK.onchange = function () {
        var opt = selK.options[selK.selectedIndex];
        if (opt && opt.dataset.nama) document.getElementById('sm-asal').value = opt.dataset.nama;
      };
      window.bindDropzone('sm', 5, function (url) { document.getElementById('sm-scan').value = url; });
      document.getElementById('sm-form').onsubmit = function (e) {
        e.preventDefault();
        var btn = document.getElementById('btn-sm-save');
        btn.disabled = true;
        var payload = {
          id: editId,
          tanggalTerima: document.getElementById('sm-tgl').value,
          kontakId: document.getElementById('sm-kontak').value,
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
        var canEdit = me.role === 'SUPER_ADMIN' || me.role === 'ADMIN';
        var trs = rows.map(function (r) {
          var stClass = r.status === 'TERBIT' ? 'badge-emerald' : r.status === 'DITARIK' ? 'badge-red' : 'badge-amber';
          return '<tr>' +
            '<td class="font-mono">' + (r.nomorSurat ? '<b>' + window.esc(r.nomorSurat) + '</b>' : '<span class="text-muted">(Draf)</span>') + '</td>' +
            '<td><span class="badge badge-cyan">' + window.esc(r.kodeJenis) + '</span></td>' +
            '<td>' + window.esc(r.tanggalSurat) + '</td>' +
            '<td>' + window.esc(r.kepada) + '</td>' +
            '<td>' + window.esc(r.perihal) + '</td>' +
            '<td><span class="badge ' + stClass + '">' + window.esc(r.status) + '</span></td>' +
            '<td><div class="flex flex-wrap gap-2">' +
            '<button type="button" class="btn btn-secondary btn-sm btn-view-sk" title="Lihat Detail" data-id="' + window.esc(r.id) + '">' + window.ikon('eye', 14) + '</button>' +
            (canEdit ? '<button type="button" class="btn btn-secondary btn-sm btn-edit-sk" title="Edit" data-id="' + window.esc(r.id) + '">' + window.ikon('edit', 14) + '</button>' : '') +
            (r.status === 'DRAF' && canEdit ? '<button type="button" class="btn btn-success btn-sm btn-terbit-sk" data-id="' + window.esc(r.id) + '">Terbitkan</button>' : '') +
            (r.status === 'DRAF' && canEdit ? '<button type="button" class="btn btn-danger btn-sm btn-del-sk" title="Hapus Draf" data-id="' + window.esc(r.id) + '">' + window.ikon('trash', 14) + '</button>' : '') +
            (r.status === 'TERBIT' ? '<button type="button" class="btn btn-secondary btn-sm btn-qr-sk" data-code="' + window.esc(r.verificationCode) + '" data-no="' + window.esc(r.nomorSurat) + '">' + window.ikon('qr', 14) + ' QR</button>' : '') +
            (r.status === 'TERBIT' && canEdit ? '<button type="button" class="btn btn-danger btn-sm btn-tarik-sk" data-id="' + window.esc(r.id) + '">Tarik</button>' : '') +
            '</div></td></tr>';
        }).join('') || '<tr><td colspan="7" class="text-center text-muted p-6">Belum ada surat keluar.</td></tr>';

        ctx.el.innerHTML =
          '<div class="flex flex-wrap items-center justify-between gap-3 mb-4">' +
          '  <div><h1 class="h1">Daftar Surat Keluar</h1><p class="text-sm text-muted">19 jenis dokumen keluar dengan penomoran atomik global &amp; QR Code</p></div>' +
          (canEdit ? '<a href="#/surat-keluar-form" class="btn btn-primary">' + window.ikon('plus', 16) + ' Buat / Terbitkan Surat</a>' : '') +
          '</div>' +
          '<div class="table-wrap"><table class="table"><thead><tr><th>Nomor Surat</th><th>Jenis</th><th>Tanggal</th><th>Kepada</th><th>Perihal</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' + trs + '</tbody></table></div>';
      });
    },
    afterRender: function () {
      document.querySelectorAll('.btn-view-sk').forEach(function (b) {
        b.onclick = function () {
          window.Q('getSuratKeluarById', { id: b.dataset.id }).then(function (r) {
            window.bukaModalDetail('Detail Surat Keluar', [
              ['Nomor Surat', r.nomorSurat || '(Draf)'], ['Jenis', r.kodeJenis],
              ['Tanggal', r.tanggalSurat], ['Kepada', r.kepada],
              ['Perihal', r.perihal], ['Status', r.status], ['Kode QR', r.verificationCode]
            ], r.scanUrl);
          });
        };
      });
      document.querySelectorAll('.btn-edit-sk').forEach(function (b) {
        b.onclick = function () {
          window.Q('getSuratKeluarById', { id: b.dataset.id }).then(function (r) {
            window.Modal.open(r.status === 'DRAF' ? 'Edit Draf Surat Keluar' : 'Edit Metadata Surat Keluar',
              '<form id="sk-ed-form">' +
              (r.nomorSurat ? '<div class="form-group"><label class="form-label">Nomor Surat (Terkunci)</label><input class="form-control font-mono" value="' + window.esc(r.nomorSurat) + '" readonly disabled /></div>' : '') +
              '  <div class="form-group"><label class="form-label">Kepada / Tujuan</label><input id="sk-ed-kepada" class="form-control" value="' + window.esc(r.kepada) + '" required /></div>' +
              '  <div class="form-group"><label class="form-label">Perihal</label><textarea id="sk-ed-perihal" class="form-control" required>' + window.esc(r.perihal) + '</textarea></div>' +
              '  <button type="submit" class="btn btn-primary">Simpan Perubahan</button>' +
              '</form>',
              function () {
                document.getElementById('sk-ed-form').onsubmit = function (e) {
                  e.preventDefault();
                  window.T('updateSuratKeluarDraf', {
                    id: r.id,
                    kepada: document.getElementById('sk-ed-kepada').value.trim(),
                    perihal: document.getElementById('sk-ed-perihal').value.trim()
                  }, { sesudah: [['getSuratKeluarList', {}]] }).then(function () {
                    window.Modal.close();
                    window.Toast.show('Surat keluar diperbarui.', 'success');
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
          if (!confirm('Terbitkan surat ini? Nomor global & QR Code akan dialokasikan secara permanen.')) return;
          window.T('terbitkanSuratKeluar', { id: b.dataset.id }, { sesudah: [['getSuratKeluarList', {}], ['dash.data', {}], ['getPublicDashboard', {}]] })
            .then(function (r) { window.Toast.show('Terbit: ' + r.nomorSurat, 'success'); window.Router.muatUlang(); })
            .catch(function (e) { window.Toast.show(e.message, 'error'); });
        };
      });
      document.querySelectorAll('.btn-del-sk').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('Hapus draf surat ini?')) return;
          window.T('deleteSuratKeluarDraf', { id: b.dataset.id }, { sesudah: [['getSuratKeluarList', {}]] })
            .then(function () { window.Toast.show('Draf dihapus.', 'success'); window.Router.muatUlang(); })
            .catch(function (e) { window.Toast.show(e.message, 'error'); });
        };
      });
      document.querySelectorAll('.btn-tarik-sk').forEach(function (b) {
        b.onclick = function () {
          var alasan = prompt('Masukkan alasan penarikan (tampil di verifikasi QR publik):', 'Revisi data surat');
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
    muat: function () { return [['getJenisSuratList', {}], ['getMasterPejabat', {}], ['getKontakList', {}]]; },
    render: function (ctx) {
      return Promise.all([
        window.Q('getJenisSuratList', {}),
        window.Q('getMasterPejabat', {}),
        window.Q('getKontakList', {}).catch(function () { return []; })
      ]).then(function (res) {
        if (ctx.basi()) return;
        var jenis = res[0] || [], pejabat = res[1] || [], kontak = res[2] || [];
        var jOpts = jenis.map(function (j) { return '<option value="' + window.esc(j.kodeJenis) + '">' + window.esc(j.kodeJenis) + ' — ' + window.esc(j.namaJenis) + '</option>'; }).join('');
        var pOpts = pejabat.map(function (p) { return '<option value="' + window.esc(p.id) + '">' + window.esc(p.namaPejabat) + ' (' + window.esc(p.jabatan) + ')</option>'; }).join('');
        var kOpts = '<option value="">-- Input Manual / Pilih Mitra --</option>' + kontak.map(function (k) { return '<option value="' + window.esc(k.id) + '" data-nama="' + window.esc(k.namaKontak) + '">' + window.esc(k.namaKontak) + '</option>'; }).join('');

        ctx.el.innerHTML =
          '<div class="mb-4"><a href="#/surat-keluar" class="btn btn-secondary btn-sm">' + window.ikon('arrowLeft', 16) + ' Kembali</a></div>' +
          '<div class="glass-card p-6" style="max-width:760px">' +
          '  <h1 class="h2 mb-4">Buat &amp; Terbitkan Surat Keluar</h1>' +
          '  <form id="sk-form">' +
          '    <div class="grid grid-2 gap-3">' +
          '      <div class="form-group"><label class="form-label">Jenis Surat (19 Kode)</label><select id="sk-jenis" class="form-control">' + jOpts + '</select></div>' +
          '      <div class="form-group"><label class="form-label">Pejabat Penandatangan</label><select id="sk-pejabat" class="form-control">' + pOpts + '</select></div>' +
          '    </div>' +
          '    <div class="grid grid-2 gap-3">' +
          '      <div class="form-group"><label class="form-label">Pilih Mitra (CRM)</label><select id="sk-kontak" class="form-control">' + kOpts + '</select></div>' +
          '      <div class="form-group"><label class="form-label">Kepada / Tujuan</label><input id="sk-kepada" class="form-control" required placeholder="Nama perusahaan / instansi tujuan" /></div>' +
          '    </div>' +
          '    <div class="form-group"><label class="form-label">Perihal Surat</label><textarea id="sk-perihal" class="form-control" required placeholder="Ringkasan perihal surat..."></textarea></div>' +
          '    <div class="flex flex-wrap gap-3">' +
          '      <button type="submit" class="btn btn-secondary" data-mode="DRAF" id="btn-sk-draf">Simpan sebagai Draf</button>' +
          '      <button type="submit" class="btn btn-primary" data-mode="TERBIT" id="btn-sk-terbit">' + window.ikon('check', 16) + ' Simpan &amp; Langsung Terbitkan</button>' +
          '    </div>' +
          '  </form>' +
          '</div>';
      });
    },
    afterRender: function () {
      var mode = 'DRAF';
      document.getElementById('btn-sk-draf').onclick = function () { mode = 'DRAF'; };
      document.getElementById('btn-sk-terbit').onclick = function () { mode = 'TERBIT'; };
      var selK = document.getElementById('sk-kontak');
      if (selK) selK.onchange = function () {
        var opt = selK.options[selK.selectedIndex];
        if (opt && opt.dataset.nama) document.getElementById('sk-kepada').value = opt.dataset.nama;
      };
      document.getElementById('sk-form').onsubmit = function (e) {
        e.preventDefault();
        var payload = {
          kodeJenis: document.getElementById('sk-jenis').value,
          pejabatTtdId: document.getElementById('sk-pejabat').value,
          kontakId: document.getElementById('sk-kontak').value,
          kepada: document.getElementById('sk-kepada').value.trim(),
          perihal: document.getElementById('sk-perihal').value.trim()
        };
        window.T('addSuratKeluar', payload, { sesudah: [['getSuratKeluarList', {}]] }).then(function (draf) {
          if (mode === 'TERBIT') {
            return window.T('terbitkanSuratKeluar', { id: draf.id }, { sesudah: [['getSuratKeluarList', {}], ['dash.data', {}], ['getPublicDashboard', {}]] })
              .then(function (terbit) { window.Toast.show('Terbit: ' + terbit.nomorSurat, 'success'); window.Router.go('surat-keluar'); });
          }
          window.Toast.show('Draf surat keluar disimpan.', 'success');
          window.Router.go('surat-keluar');
        }).catch(function (err) { window.Toast.show(err.message, 'error'); });
      };
    }
  });
})();
