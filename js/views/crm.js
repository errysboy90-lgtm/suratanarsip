// ============================================================================
// MODUL STITCH: CRM Kontak (List, Detail, Form Tambah & Modal Tambah Cepat)
// ============================================================================
(function () {
  window.bukaModalKontakCepat = function () {
    window.Modal.open('Tambah Kontak Cepat CRM',
      '<form id="crm-quick-form">' +
      '  <div class="form-group"><label class="form-label">Nama Perusahaan / Instansi</label><input id="cq-nama" class="form-control" required /></div>' +
      '  <div class="grid grid-2 gap-3">' +
      '    <div class="form-group"><label class="form-label">Kategori</label><select id="cq-kat" class="form-control"><option>Klien / Pemberi Kerja</option><option>Vendor / Subkontraktor</option><option>Instansi Pemerintah</option></select></div>' +
      '    <div class="form-group"><label class="form-label">PIC</label><input id="cq-pic" class="form-control" /></div>' +
      '  </div>' +
      '  <div class="grid grid-2 gap-3">' +
      '    <div class="form-group"><label class="form-label">Telepon / WA</label><input id="cq-tel" class="form-control" /></div>' +
      '    <div class="form-group"><label class="form-label">Email</label><input type="email" id="cq-email" class="form-control" /></div>' +
      '  </div>' +
      '  <button type="submit" class="btn btn-primary w-full">Simpan Kontak Cepat</button>' +
      '</form>',
      function () {
        document.getElementById('crm-quick-form').onsubmit = function (e) {
          e.preventDefault();
          window.T('addKontak', {
            namaKontak: document.getElementById('cq-nama').value.trim(),
            kategori: document.getElementById('cq-kat').value,
            pic: document.getElementById('cq-pic').value.trim(),
            telepon: document.getElementById('cq-tel').value.trim(),
            email: document.getElementById('cq-email').value.trim()
          }, { sesudah: [['getKontakList', {}]] }).then(function () {
            window.Modal.close();
            window.Toast.show('Kontak CRM ditambahkan.', 'success');
            window.Router.muatUlang();
          }).catch(function (err) { window.Toast.show(err.message, 'error'); });
        };
      }
    );
  };

  window.Router.daftar('crm-kontak', {
    roles: ['SUPER_ADMIN', 'ADMIN'],
    muat: function () { return [['getKontakList', {}]]; },
    render: function (ctx) {
      return window.Q('getKontakList', {}).then(function (rows) {
        if (ctx.basi()) return;
        var trs = rows.map(function (k) {
          return '<tr>' +
            '<td><a href="#/crm-detail?id=' + encodeURIComponent(k.id) + '" style="color:var(--primary);text-decoration:none"><b>' + window.esc(k.namaKontak) + '</b></a></td>' +
            '<td><span class="badge badge-cyan">' + window.esc(k.kategori) + '</span></td>' +
            '<td class="font-mono">' + window.esc(k.telepon) + '</td>' +
            '<td>' + window.esc(k.email) + '</td>' +
            '<td>' + window.esc(k.pic) + '</td>' +
            '<td><span class="badge badge-purple">' + (k.jumlahInteraksi || 0) + ' Dok</span></td>' +
            '<td><div class="flex gap-2">' +
            '<a href="#/crm-detail?id=' + encodeURIComponent(k.id) + '" class="btn btn-secondary btn-sm" title="Lihat Detail">' + window.ikon('eye', 14) + '</a>' +
            '<button type="button" class="btn btn-secondary btn-sm btn-edit-crm" title="Edit" data-id="' + window.esc(k.id) + '">' + window.ikon('edit', 14) + '</button>' +
            '<button type="button" class="btn btn-danger btn-sm btn-del-crm" title="Hapus" data-id="' + window.esc(k.id) + '">' + window.ikon('trash', 14) + '</button>' +
            '</div></td></tr>';
        }).join('') || '<tr><td colspan="7" class="text-center text-muted p-6">Belum ada kontak CRM.</td></tr>';

        ctx.el.innerHTML =
          '<div class="flex flex-wrap items-center justify-between gap-3 mb-4">' +
          '  <div><h1 class="h1">CRM Kontak Mitra &amp; Instansi</h1><p class="text-sm text-muted">Direktori mitra bisnis, vendor, dan pelanggan beserta riwayat interaksi dokumen</p></div>' +
          '  <div class="flex gap-2"><button type="button" class="btn btn-secondary" id="btn-crm-quick">' + window.ikon('plus', 16) + ' Tambah Cepat</button><a href="#/crm-form" class="btn btn-primary">' + window.ikon('plus', 16) + ' Form Lengkap</a></div>' +
          '</div>' +
          '<div class="table-wrap"><table class="table"><thead><tr><th>Nama Mitra / Instansi</th><th>Kategori</th><th>Telepon</th><th>Email</th><th>PIC</th><th>Interaksi</th><th>Aksi</th></tr></thead><tbody>' + trs + '</tbody></table></div>';
      });
    },
    afterRender: function () {
      var qb = document.getElementById('btn-crm-quick');
      if (qb) qb.onclick = window.bukaModalKontakCepat;
      document.querySelectorAll('.btn-edit-crm').forEach(function (b) {
        b.onclick = function () {
          window.Q('getKontakList', {}).then(function (list) {
            var k = list.filter(function (x) { return x.id === b.dataset.id; })[0];
            if (!k) return;
            window.Modal.open('Edit Kontak CRM',
              '<form id="crm-ed-form">' +
              '  <div class="form-group"><label class="form-label">Nama Mitra / Instansi</label><input id="ce-nama" class="form-control" value="' + window.esc(k.namaKontak) + '" required /></div>' +
              '  <div class="grid grid-2 gap-3">' +
              '    <div class="form-group"><label class="form-label">Kategori</label><input id="ce-kat" class="form-control" value="' + window.esc(k.kategori) + '" required /></div>' +
              '    <div class="form-group"><label class="form-label">PIC</label><input id="ce-pic" class="form-control" value="' + window.esc(k.pic || '') + '" /></div>' +
              '  </div>' +
              '  <div class="grid grid-2 gap-3">' +
              '    <div class="form-group"><label class="form-label">Telepon / WA</label><input id="ce-tel" class="form-control" value="' + window.esc(k.telepon || '') + '" /></div>' +
              '    <div class="form-group"><label class="form-label">Email</label><input type="email" id="ce-email" class="form-control" value="' + window.esc(k.email || '') + '" /></div>' +
              '  </div>' +
              '  <div class="form-group"><label class="form-label">Alamat</label><textarea id="ce-alamat" class="form-control">' + window.esc(k.alamat || '') + '</textarea></div>' +
              '  <div class="form-group"><label class="form-label">Upload Berkas Mitra (NPWP/NIB/PDF/JPG, Maks. 10MB)</label>' + window.renderDropzoneHtml('crmed', 10, k.scanUrl) + '<input type="hidden" id="ce-scan" value="' + window.esc(k.scanUrl || '') + '" /></div>' +
              '  <button type="submit" class="btn btn-primary">Simpan Perubahan</button>' +
              '</form>',
              function () {
                window.bindDropzone('crmed', 10, function (url) { document.getElementById('ce-scan').value = url; });
                document.getElementById('crm-ed-form').onsubmit = function (e) {
                  e.preventDefault();
                  window.T('updateKontak', {
                    id: k.id,
                    namaKontak: document.getElementById('ce-nama').value.trim(),
                    kategori: document.getElementById('ce-kat').value.trim(),
                    pic: document.getElementById('ce-pic').value.trim(),
                    telepon: document.getElementById('ce-tel').value.trim(),
                    email: document.getElementById('ce-email').value.trim(),
                    alamat: document.getElementById('ce-alamat').value.trim(),
                    scanUrl: document.getElementById('ce-scan').value
                  }, { sesudah: [['getKontakList', {}]] }).then(function () {
                    window.Modal.close();
                    window.Toast.show('Kontak CRM diperbarui.', 'success');
                    window.Router.muatUlang();
                  }).catch(function (err) { window.Toast.show(err.message, 'error'); });
                };
              }
            );
          });
        };
      });
      document.querySelectorAll('.btn-del-crm').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('Apakah Anda yakin ingin menghapus kontak ini? Riwayat dokumen terkait tetap tersimpan dengan aman.')) return;
          window.T('deleteKontak', { id: b.dataset.id }, { sesudah: [['getKontakList', {}]] })
            .then(function () { window.Toast.show('Kontak dihapus.', 'success'); window.Router.muatUlang(); });
        };
      });
    }
  });

  window.Router.daftar('crm-detail', {
    roles: ['SUPER_ADMIN', 'ADMIN'],
    render: function (ctx) {
      var id = ctx.q && ctx.q.id;
      return window.Q('getKontakDetail', { id: id }).then(function (res) {
        if (ctx.basi()) return;
        var k = res.kontak, rw = res.riwayat || [];
        var trs = rw.map(function (r) {
          return '<tr><td><span class="badge badge-cyan">' + window.esc(r.jenisInteraksi) + '</span></td><td class="font-mono">' + window.esc(r.nomorDokumen) + '</td><td>' + window.esc(r.perihal) + '</td><td>' + window.esc(r.tanggal) + '</td></tr>';
        }).join('') || '<tr><td colspan="4" class="text-center text-muted p-4">Belum ada riwayat interaksi dokumen.</td></tr>';

        ctx.el.innerHTML =
          '<div class="mb-4"><a href="#/crm-kontak" class="btn btn-secondary btn-sm">' + window.ikon('arrowLeft', 16) + ' Kembali ke CRM</a></div>' +
          '<div class="glass-card p-6 mb-4">' +
          '  <span class="badge badge-cyan mb-2">' + window.esc(k.kategori) + '</span>' +
          '  <h1 class="h1 mb-2">' + window.esc(k.namaKontak) + '</h1>' +
          '  <div class="grid grid-3 gap-3 text-sm mt-4">' +
          '    <div><span class="text-muted">PIC:</span><br><b>' + window.esc(k.pic || '-') + '</b></div>' +
          '    <div><span class="text-muted">Telepon / WA:</span><br><b class="font-mono">' + window.esc(k.telepon || '-') + '</b></div>' +
          '    <div><span class="text-muted">Email:</span><br><b>' + window.esc(k.email || '-') + '</b></div>' +
          '  </div>' +
          '  <div class="text-sm mt-3"><span class="text-muted">Alamat:</span> ' + window.esc(k.alamat || '-') + '</div>' +
          '</div>' +
          '<h2 class="h2 mb-3">Riwayat Interaksi Dokumen</h2>' +
          '<div class="table-wrap"><table class="table"><thead><tr><th>Modul</th><th>Nomor Dokumen</th><th>Perihal</th><th>Tanggal</th></tr></thead><tbody>' + trs + '</tbody></table></div>';
      });
    }
  });

  window.Router.daftar('crm-form', {
    roles: ['SUPER_ADMIN', 'ADMIN'],
    render: function (ctx) {
      ctx.el.innerHTML =
        '<div class="mb-4"><a href="#/crm-kontak" class="btn btn-secondary btn-sm">' + window.ikon('arrowLeft', 16) + ' Kembali</a></div>' +
        '<div class="glass-card p-6" style="max-width:700px">' +
        '  <h1 class="h2 mb-4">Form Tambah Kontak CRM</h1>' +
        '  <form id="crm-full-form">' +
        '    <div class="form-group"><label class="form-label">Nama Mitra / Instansi</label><input id="cf-nama" class="form-control" required /></div>' +
        '    <div class="grid grid-2 gap-3">' +
        '      <div class="form-group"><label class="form-label">Kategori</label><select id="cf-kat" class="form-control"><option>Klien / Pemberi Kerja</option><option>Vendor / Subkontraktor</option><option>Instansi Pemerintah</option></select></div>' +
        '      <div class="form-group"><label class="form-label">Nama PIC</label><input id="cf-pic" class="form-control" /></div>' +
        '    </div>' +
        '    <div class="grid grid-2 gap-3">' +
        '      <div class="form-group"><label class="form-label">Telepon / WhatsApp</label><input id="cf-tel" class="form-control" /></div>' +
        '      <div class="form-group"><label class="form-label">Email</label><input type="email" id="cf-email" class="form-control" /></div>' +
        '    </div>' +
        '    <div class="form-group"><label class="form-label">Alamat Lengkap</label><textarea id="cf-alamat" class="form-control"></textarea></div>' +
        '    <button type="submit" class="btn btn-primary">Simpan Kontak CRM</button>' +
        '  </form>' +
        '</div>';
    },
    afterRender: function () {
      document.getElementById('crm-full-form').onsubmit = function (e) {
        e.preventDefault();
        window.T('addKontak', {
          namaKontak: document.getElementById('cf-nama').value.trim(),
          kategori: document.getElementById('cf-kat').value,
          pic: document.getElementById('cf-pic').value.trim(),
          telepon: document.getElementById('cf-tel').value.trim(),
          email: document.getElementById('cf-email').value.trim(),
          alamat: document.getElementById('cf-alamat').value.trim()
        }, { sesudah: [['getKontakList', {}]] }).then(function () {
          window.Toast.show('Kontak berhasil disimpan.', 'success');
          window.Router.go('crm-kontak');
        }).catch(function (err) { window.Toast.show(err.message, 'error'); });
      };
    }
  });
})();
