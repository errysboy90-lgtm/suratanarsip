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

  // 1. LAPORAN & EKSPOR (8 Jenis Laporan)
  window.Router.daftar('laporan', {
    render: function (ctx) {
      var role = (window.Sesi.me && window.Sesi.me.role) || 'STAFF';
      var jenis = [
        { id: 'getSuratMasukList', nama: 'Laporan Surat Masuk', roles: ['SUPER_ADMIN', 'ADMIN', 'STAFF'] },
        { id: 'getSuratKeluarList', nama: 'Laporan Surat Keluar', roles: ['SUPER_ADMIN', 'ADMIN', 'STAFF'] },
        { id: 'getKontrakKeluarList', nama: 'Laporan Kontrak Keluar', roles: ['SUPER_ADMIN', 'ADMIN'] },
        { id: 'getKontrakMasukList', nama: 'Laporan Kontrak Masuk', roles: ['SUPER_ADMIN', 'ADMIN'] },
        { id: 'getEFakturList', nama: 'Laporan E-Faktur (DJP)', roles: ['SUPER_ADMIN', 'ADMIN'] },
        { id: 'getBeritaAcaraList', nama: 'Laporan Berita Acara', roles: ['SUPER_ADMIN', 'ADMIN'] },
        { id: 'getArsipPentingList', nama: 'Laporan Arsip Penting', roles: ['SUPER_ADMIN', 'ADMIN'] },
        { id: 'getLogAktivitas', nama: 'Laporan Audit Trail', roles: ['SUPER_ADMIN'] }
      ].filter(function (j) { return j.roles.indexOf(role) !== -1; });

      var cards = jenis.map(function (j) {
        return '<div class="glass-card p-5 flex flex-col justify-between gap-3">' +
          '<div><h3 class="h3 mb-1">' + j.nama + '</h3><p class="text-xs text-muted">Siap ekspor format Excel/CSV &amp; Cetak PDF Kop Resmi</p></div>' +
          '<div class="flex gap-2">' +
          '  <button type="button" class="btn btn-primary btn-sm btn-exp-csv" data-act="' + j.id + '" data-nm="' + j.nama + '">' + window.ikon('download', 14) + ' Excel/CSV</button>' +
          '  <button type="button" class="btn btn-secondary btn-sm btn-exp-pdf" data-act="' + j.id + '" data-nm="' + j.nama + '">Cetak PDF</button>' +
          '</div></div>';
      }).join('');

      ctx.el.innerHTML =
        window.renderNavbarModule({ showSearch: false }) +
        '<div class="mb-4"><h1 class="h1">Laporan &amp; Ekspor Data</h1><p class="text-sm text-muted">8 jenis laporan operasional &amp; audit trail sesuai hak akses peran Anda</p></div>' +
        '<div class="grid grid-2 gap-4 mb-6">' + cards + '</div>' +
        '<div id="print-preview-area" class="glass-card p-5 hidden"></div>';
    },
    afterRender: function () {
      document.querySelectorAll('.btn-exp-csv').forEach(function (b) {
        b.onclick = function () {
          window.Q(b.dataset.act, {}).then(function (rows) {
            downloadCsv(b.dataset.nm.replace(/\s+/g, '_') + '.csv', rows);
            window.Toast.show('File CSV/Excel berhasil diunduh.', 'success');
          });
        };
      });
      document.querySelectorAll('.btn-exp-pdf').forEach(function (b) {
        b.onclick = function () {
          window.Q(b.dataset.act, {}).then(function (rows) {
            var area = document.getElementById('print-preview-area');
            var keys = rows.length ? Object.keys(rows[0]).slice(0, 6) : [];
            var tbl = rows.length
              ? '<table class="table"><thead><tr>' + keys.map(function (k) { return '<th>' + window.esc(k) + '</th>'; }).join('') + '</tr></thead><tbody>' +
                rows.map(function (r) { return '<tr>' + keys.map(function (k) { return '<td>' + window.esc(r[k]) + '</td>'; }).join('') + '</tr>'; }).join('') +
                '</tbody></table>'
              : '<p class="text-muted">Data kosong.</p>';
            area.classList.remove('hidden');
            area.innerHTML = '<div class="flex items-center justify-between mb-4"><div><h2 class="h2">' + window.esc(b.dataset.nm) + '</h2><div class="text-xs text-muted">Dicetak: ' + new Date().toLocaleString('id-ID') + '</div></div><button class="btn btn-primary btn-sm no-print" onclick="window.print()">Cetak / Simpan PDF</button></div><div class="table-wrap">' + tbl + '</div>';
          });
        };
      });
    }
  });

  // 2. LOG AKTIVITAS
  window.Router.daftar('log-aktivitas', {
    roles: ['SUPER_ADMIN', 'ADMIN'],
    muat: function () { return [['getLogAktivitas', {}]]; },
    render: function (ctx) {
      return window.Q('getLogAktivitas', {}).then(function (rows) {
        if (ctx.basi()) return;
        var trs = rows.map(function (l) {
          return '<tr><td class="text-xs font-mono">' + window.esc(String(l.timestamp).replace('T', ' ').slice(0, 19)) + '</td><td><b>' + window.esc(l.username) + '</b></td><td><span class="badge badge-cyan">' + window.esc(l.action) + '</span></td><td>' + window.esc(l.modul) + '</td><td class="text-xs">' + window.esc(l.details) + '</td></tr>';
        }).join('') || '<tr><td colspan="5" class="text-center text-muted p-6">Belum ada log aktivitas.</td></tr>';

        ctx.el.innerHTML =
          window.renderNavbarModule({ showSearch: false }) +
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
          window.renderNavbarModule({ showSearch: false }) +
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
          '      <div class="form-group"><label class="form-label">Alamat Lengkap</label><textarea id="mp-alamat" class="form-control">' + window.esc(pr.alamat || '') + '</textarea></div>' +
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
      document.getElementById('mp-form').onsubmit = function (e) {
        e.preventDefault();
        window.T('saveMasterPerusahaan', {
          kodePerusahaan: document.getElementById('mp-kode').value.trim(),
          namaPerusahaan: document.getElementById('mp-nama').value.trim(),
          telepon: document.getElementById('mp-tel').value.trim(),
          email: document.getElementById('mp-email').value.trim(),
          alamat: document.getElementById('mp-alamat').value.trim()
        }, { sesudah: [['getMasterPerusahaan', {}], ['auth.boot', {}]] }).then(function () {
          window.Toast.show('Master perusahaan diperbarui.', 'success');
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
            window.Modal.open('Edit Pejabat Penandatangan',
              '<form id="pej-ed-form">' +
              '  <div class="form-group"><label class="form-label">Nama Lengkap &amp; Gelar</label><input id="pe-nama" class="form-control" value="' + window.esc(p.namaPejabat) + '" required /></div>' +
              '  <div class="form-group"><label class="form-label">Jabatan</label><input id="pe-jab" class="form-control" value="' + window.esc(p.jabatan) + '" required /></div>' +
              '  <div class="form-group"><label class="form-label">NIP / Nomor Induk</label><input id="pe-nip" class="form-control font-mono" value="' + window.esc(p.nip || '') + '" /></div>' +
              '  <button type="submit" class="btn btn-primary">Simpan Perubahan</button>' +
              '</form>',
              function () {
                document.getElementById('pej-ed-form').onsubmit = function (e) {
                  e.preventDefault();
                  window.T('updateMasterPejabat', {
                    id: p.id,
                    namaPejabat: document.getElementById('pe-nama').value.trim(),
                    jabatan: document.getElementById('pe-jab').value.trim(),
                    nip: document.getElementById('pe-nip').value.trim()
                  }, { sesudah: [['getMasterPejabat', {}]] }).then(function () {
                    window.Modal.close();
                    window.Toast.show('Data pejabat diperbarui.', 'success');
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
          if (!confirm('Nonaktifkan (soft-delete) pejabat ini?')) return;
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
        window.renderNavbarModule({ showSearch: false }) +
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
          window.renderNavbarModule({ showSearch: false }) +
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
          if (!confirm('Nonaktifkan akun pengguna ini?')) return;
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
        window.renderNavbarModule({ showSearch: false }) +
        '<div class="mb-4"><a href="#/pengguna" class="btn btn-secondary btn-sm">' + window.ikon('arrowLeft', 16) + ' Kembali</a></div>' +
        '<div class="glass-card p-6" style="max-width:600px">' +
        '  <h1 class="h2 mb-4">Form Tambah Pengguna</h1>' +
        '  <form id="usr-add-form">' +
        '    <div class="grid grid-2 gap-3">' +
        '      <div class="form-group"><label class="form-label">Username</label><input id="ua-user" class="form-control" required /></div>' +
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
          window.renderNavbarModule({ showSearch: false }) +
          '<div class="mb-4"><a href="#/pengguna" class="btn btn-secondary btn-sm">' + window.ikon('arrowLeft', 16) + ' Kembali</a></div>' +
          '<div class="glass-card p-6" style="max-width:600px">' +
          '  <h1 class="h2 mb-4">Edit Pengguna &amp; RBAC: ' + window.esc(u.username) + '</h1>' +
          '  <form id="usr-edit-form">' +
          '    <div class="form-group"><label class="form-label">Nama Lengkap</label><input id="ue-nama" class="form-control" value="' + window.esc(u.nama) + '" required /></div>' +
          '    <div class="grid grid-2 gap-3">' +
          '      <div class="form-group"><label class="form-label">Email</label><input type="email" id="ue-email" class="form-control" value="' + window.esc(u.email) + '" /></div>' +
          '      <div class="form-group"><label class="form-label">Peran (RBAC)</label><select id="ue-role" class="form-control"><option value="STAFF"' + (u.role === 'STAFF' ? ' selected' : '') + '>STAFF</option><option value="ADMIN"' + (u.role === 'ADMIN' ? ' selected' : '') + '>ADMIN</option><option value="SUPER_ADMIN"' + (u.role === 'SUPER_ADMIN' ? ' selected' : '') + '>SUPER_ADMIN</option></select></div>' +
          '    </div>' +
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

  // 5. PENGATURAN SISTEM + DOC ENGINE + MIGRASI DATABASE + SCRIPT PROPERTIES
  window.Router.daftar('pengaturan', {
    roles: ['SUPER_ADMIN', 'ADMIN'],
    muat: function () { return [['de.templateList', {}]]; },
    render: function (ctx) {
      return window.Q('de.templateList', {}).catch(function () { return []; }).then(function (tpls) {
        if (ctx.basi()) return;
        var isSuper = window.Sesi.me && window.Sesi.me.role === 'SUPER_ADMIN';
        var rahasia = (window.Sesi.boot && window.Sesi.boot.rahasia) || {};
        var tplCards = tpls.map(function (t) {
          var fields = [];
          try { fields = JSON.parse(t.bidang || '[]'); } catch (e) { }
          return '<div class="glass-card p-3 mb-2 flex items-center justify-between"><div><b>' + window.esc(t.nama) + '</b> <span class="badge badge-cyan">' + window.esc(t.kode) + '</span><div class="text-xs text-muted">Field terdeteksi: ' + fields.map(function (f) { return f.kunci; }).join(', ') + '</div></div></div>';
        }).join('');

        ctx.el.innerHTML =
          window.renderNavbarModule({ showSearch: false }) +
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
            ? '<button type="button" class="btn btn-danger btn-sm" id="btn-reset-demo">Reset Data Demo Lokal</button>'
            : '') +
          '  </div>' +
          (isSuper
            ? '<div class="glass-card p-6">' +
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
      if (mr) mr.onclick = function () { if (confirm('Jalankan migrasi data nyata ke spreadsheet target?')) runMig(false); };
    }
  });
})();
