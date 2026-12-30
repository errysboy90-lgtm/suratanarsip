// ============================================================================
// MODUL STITCH: E-Faktur (Immutable Nomor) & Berita Acara (Retroaktif 5 Thn)
// ============================================================================
(function () {
  function efStatusOf(r) {
    if (r.statusCoretax) return r.statusCoretax;
    return /^(011|041)/.test(String(r.nomorEFaktur || '')) ? 'Pengganti' : 'Normal';
  }
  function efBayarOf(r) {
    return String(r && r.statusBayar || '').toUpperCase() === 'TERBAYAR' ? 'TERBAYAR' : 'BELUM';
  }
  function efPpnOf(r) {
    if (r.ppn !== undefined && r.ppn !== '' && r.ppn !== null) return Number(r.ppn || 0);
    var base = Number(r.dppLainnya || r.dpp || 0);
    if (base > 0) return Math.round(base * 0.12);
    return Math.round((Number(r.nilaiFaktur || 0) / 1.11) * 0.11);
  }
  function efNum(n) { return Number(n || 0).toLocaleString('id-ID'); }
  function efTgl(s) {
    return window.fmtTgl ? window.fmtTgl(s) : (s || '-');
  }
  function efBadge(st) {
    if (st === 'Pengganti') return '<span class="badge badge-amber"><span class="pulse-dot pulse-dot-amber"></span>Pengganti</span>';
    if (st === 'Batal') return '<span class="badge badge-red"><span class="pulse-dot pulse-dot-red"></span>Batal</span>';
    if (st === 'Draf') return '<span class="badge badge-slate">Draf</span>';
    return '<span class="badge badge-cyan"><span class="pulse-dot pulse-dot-cyan"></span>Aktif / Normal</span>';
  }

  // 1. E-FAKTUR LIST
  window.Router.daftar('efaktur', {
    muat: function () { return [['getEFakturList', {}]]; },
    render: function (ctx) {
      return window.Q('getEFakturList', {}).then(function (rows) {
        if (ctx.basi()) return;
        var baseCanEdit = window.Sesi.me && window.Sesi.me.role !== 'STAFF';
        var canEdit = window.App ? window.App.boleh('efaktur', baseCanEdit, 'ubah') : baseCanEdit;
        var total = rows.length;
        var normalCount = rows.filter(function (r) { return efStatusOf(r) === 'Normal'; }).length;
        var penggantiCount = rows.filter(function (r) { return efStatusOf(r) === 'Pengganti'; }).length;
        var pctNormal = total ? ((normalCount / total) * 100).toFixed(1) : '0.0';

        function renderRows(list) {
          return list.map(function (r) {
            var st = efStatusOf(r);
            var bayar = efBayarOf(r);
            var isPaid = bayar === 'TERBAYAR';
            var payStyle = isPaid
              ? 'background:rgba(16,185,129,.22);color:#34d399;border:1px solid rgba(16,185,129,.5)'
              : 'background:rgba(245,158,11,.14);color:#fbbf24;border:1px solid rgba(245,158,11,.35)';
            var payTitle = isPaid
              ? 'TERBAYAR (Klik untuk ubah ke Belum Terbayar)'
              : 'BELUM TERBAYAR (Klik untuk validasi Terbayar)';
            var payIcon = isPaid
              ? window.ikon('check', 16)
              : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>';
            return '<tr>' +
              '<td class="font-mono table-code">' + window.esc(r.nomorEFaktur) + '</td>' +
              '<td><b>' + window.esc(r.tujuanCustomer) + '</b></td>' +
              '<td style="max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + window.esc(r.perihal || '-') + '</td>' +
              '<td class="font-mono nowrap">' + efNum(r.nilaiFaktur) + '</td>' +
              '<td class="font-mono nowrap">' + efNum(efPpnOf(r)) + '</td>' +
              '<td class="nowrap">' + window.esc(efTgl(r.tanggalEFaktur)) + '</td>' +
              '<td class="nowrap">' + efBadge(st) + '</td>' +
              '<td class="nowrap"><div class="flex items-center gap-1">' +
              '<button type="button" class="btn-act btn-pay-ef" style="' + payStyle + '" title="' + payTitle + '" data-id="' + window.esc(r.id) + '" data-paid="' + (isPaid ? '1' : '0') + '"' + (canEdit ? '' : ' disabled') + '>' + payIcon + '</button>' +
              '<button type="button" class="btn-act btn-act-view btn-view-ef" title="Lihat Detail" data-id="' + window.esc(r.id) + '">' + window.ikon('eye', 16) + '</button>' +
              (canEdit ? '<button type="button" class="btn-act btn-edit-ef" title="Edit" data-id="' + window.esc(r.id) + '">' + window.ikon('edit', 16) + '</button>' : '') +
              (canEdit ? '<button type="button" class="btn-act btn-act-del btn-del-ef" style="background:rgba(239,68,68,.18);color:#f87171;border:1px solid rgba(239,68,68,.45)" title="Hapus E-Faktur (Gagal / Batal Diterbitkan)" data-id="' + window.esc(r.id) + '">' + window.ikon('trash', 16) + '</button>' : '') +
              '</div></td></tr>';
          }).join('') || '<tr><td colspan="8" class="text-center text-muted p-6">Belum ada arsip E-Faktur.</td></tr>';
        }

        ctx.el.innerHTML =
          '<div class="flex flex-wrap items-center justify-between gap-3 mb-5">' +
          '  <div><h1 class="h1">E-Faktur</h1><p class="text-sm text-muted">Pencatatan dan pengelolaan faktur pajak dengan dukungan revisi nomor Coretax DJP</p></div>' +
          '  <div class="flex flex-wrap gap-2">' +
          '    <button type="button" class="btn btn-secondary" id="btn-ef-export">' + window.ikon('download', 16) + ' Export Excel/PDF</button>' +
          (canEdit ? '    <a href="#/efaktur-form" class="btn btn-primary">' + window.ikon('plus', 16) + ' + Catat E-Faktur</a>' : '') +
          '  </div>' +
          '</div>' +
          '<div class="grid grid-3 gap-4 mb-5">' +
          '  <div class="glass-card p-5">' +
          '    <div class="flex items-center justify-between mb-3"><span class="text-xs text-muted" style="letter-spacing:.06em;font-weight:600">TOTAL E-FAKTUR</span><span class="badge badge-cyan">' + window.ikon('file', 14) + '</span></div>' +
          '    <div class="flex items-baseline gap-3"><span style="font-size:1.75rem;font-weight:700">' + total + '</span><span class="badge badge-cyan">Bulan Ini</span></div>' +
          '  </div>' +
          '  <div class="glass-card p-5">' +
          '    <div class="flex items-center justify-between mb-3"><span class="text-xs text-muted" style="letter-spacing:.06em;font-weight:600">STATUS NORMAL (CORETAX)</span><span class="badge badge-cyan">' + window.ikon('check', 14) + '</span></div>' +
          '    <div class="flex items-baseline gap-3"><span style="font-size:1.75rem;font-weight:700">' + normalCount + '</span><span class="badge badge-cyan">' + pctNormal + '% Tervalidasi</span></div>' +
          '  </div>' +
          '  <div class="glass-card p-5">' +
          '    <div class="flex items-center justify-between mb-3"><span class="text-xs text-muted" style="letter-spacing:.06em;font-weight:600">FAKTUR PENGGANTI / REVISI</span><span class="badge badge-amber">' + window.ikon('edit', 14) + '</span></div>' +
          '    <div class="flex items-baseline gap-3"><span style="font-size:1.75rem;font-weight:700">' + penggantiCount + '</span><span class="badge badge-amber">Revisi Coretax</span></div>' +
          '  </div>' +
          '</div>' +
          '<div class="glass-card p-3 mb-4 flex flex-wrap items-center justify-between gap-3">' +
          '  <div style="flex:1;min-width:220px"><input id="ef-search" class="form-control" placeholder="Cari nomor faktur, vendor, atau status..." /></div>' +
          '  <div class="flex flex-wrap gap-2" id="ef-filters">' +
          '    <button type="button" class="btn btn-sm btn-primary ef-flt-btn" data-st="ALL">Semua</button>' +
          '    <button type="button" class="btn btn-sm btn-secondary ef-flt-btn" data-st="Normal">Normal</button>' +
          '    <button type="button" class="btn btn-sm btn-secondary ef-flt-btn" data-st="Pengganti">Pengganti</button>' +
          '    <button type="button" class="btn btn-sm btn-secondary ef-flt-btn" data-st="Draf">Draf</button>' +
          '  </div>' +
          '</div>' +
          '<div class="table-wrap"><table class="table"><thead><tr><th>NOMOR FAKTUR</th><th>VENDOR / MITRA</th><th>PERIHAL</th><th>NILAI KONTRAK (RP.)</th><th>PPN 12% (RP.)</th><th>TANGGAL FAKTUR</th><th>STATUS CORETAX</th><th>AKSI</th></tr></thead><tbody id="ef-tbody">' + renderRows(rows) + '</tbody></table></div>';

        window._efRowsCache = rows;
        window._efRenderRows = renderRows;
      });
    },
    afterRender: function () {
      function bindRowActions() {
        document.querySelectorAll('.btn-pay-ef').forEach(function (b) {
          b.onclick = function () {
            if (b.disabled) return;
            var isPaid = b.dataset.paid === '1';
            var nextStatus = isPaid ? 'BELUM' : 'TERBAYAR';
            var msg = isPaid
              ? 'Ubah status faktur ini menjadi BELUM TERBAYAR?'
              : 'Validasi faktur ini sebagai TERBAYAR?';
            if (!confirm(msg)) return;
            b.disabled = true;
            window.T('updateEFaktur', { id: b.dataset.id, statusBayar: nextStatus }, { sesudah: [['getEFakturList', {}]] })
              .then(function () {
                window.Toast.show(nextStatus === 'TERBAYAR' ? 'Faktur divalidasi: TERBAYAR.' : 'Status pembayaran diubah ke BELUM TERBAYAR.', 'success');
                window.Router.muatUlang();
              })
              .catch(function (err) {
                b.disabled = false;
                window.Toast.show((err && err.message) || 'Gagal memperbarui status pembayaran.', 'error');
              });
          };
        });
        document.querySelectorAll('.btn-view-ef').forEach(function (b) {
          b.onclick = function () {
            window.Q('getEFakturById', { id: b.dataset.id }).then(function (r) {
              window.bukaModalDetail('Detail E-Faktur', [
                ['Nomor E-Faktur', r.nomorEFaktur], ['Vendor / Mitra', r.tujuanCustomer],
                ['NPWP Lawan Transaksi', r.npwpLawanTransaksi || '-'], ['Perihal', r.perihal || '-'],
                ['Tanggal Faktur', window.fmtTgl(r.tanggalEFaktur)], ['Status Coretax', efStatusOf(r)],
                ['Status Pembayaran', efBayarOf(r) === 'TERBAYAR' ? 'TERBAYAR' : 'BELUM TERBAYAR'],
                ['DPP (Rp)', window.rupiah(r.dpp || 0)], ['DPP Lainnya (Rp)', window.rupiah(r.dppLainnya || 0)],
                ['PPN 12% (Rp)', window.rupiah(efPpnOf(r))], ['Nilai Kontrak (Rp)', window.rupiah(r.nilaiFaktur)],
                ['Catatan', r.catatan]
              ], r.scanUrl);
            });
          };
        });
        document.querySelectorAll('.btn-edit-ef').forEach(function (b) {
          b.onclick = function () {
            window.Q('getEFakturById', { id: b.dataset.id }).then(function (r) {
              var st = efStatusOf(r);
              window.Modal.open('Edit E-Faktur',
                '<form id="ef-edit-form">' +
                '  <div class="grid grid-2 gap-3">' +
                '    <div class="form-group"><label class="form-label">Nomor E-Faktur Coretax / DJP</label><input id="ef-ed-nomor" class="form-control font-mono" value="' + window.esc(r.nomorEFaktur) + '" required /></div>' +
                '    <div class="form-group"><label class="form-label">Status Coretax</label><select id="ef-ed-status" class="form-control"><option value="Normal"' + (st === 'Normal' ? ' selected' : '') + '>Aktif / Normal</option><option value="Pengganti"' + (st === 'Pengganti' ? ' selected' : '') + '>Pengganti</option><option value="Draf"' + (st === 'Draf' ? ' selected' : '') + '>Draf</option><option value="Batal"' + (st === 'Batal' ? ' selected' : '') + '>Batal</option></select></div>' +
                '  </div>' +
                '  <div class="grid grid-2 gap-3">' +
                '    <div class="form-group"><label class="form-label">Vendor / Mitra</label><input id="ef-ed-cust" class="form-control" value="' + window.esc(r.tujuanCustomer) + '" required /></div>' +
                '    <div class="form-group"><label class="form-label">NPWP Lawan Transaksi</label><input id="ef-ed-npwp" class="form-control font-mono" value="' + window.esc(r.npwpLawanTransaksi || '') + '" placeholder="00.000.000.0-000.000" /></div>' +
                '  </div>' +
                '  <div class="form-group"><label class="form-label">Perihal</label><input id="ef-ed-perihal" class="form-control" value="' + window.esc(r.perihal || '') + '" placeholder="Perihal / keterangan pekerjaan" /></div>' +
                '  <div class="grid grid-2 gap-3">' +
                '    <div class="form-group"><label class="form-label">Tanggal Faktur</label><input type="date" id="ef-ed-tgl" class="form-control" value="' + window.esc(r.tanggalEFaktur) + '" required /></div>' +
                '    <div class="form-group"><label class="form-label">Nilai Kontrak (Rp)</label><input type="number" id="ef-ed-nilai" class="form-control" value="' + window.esc(r.nilaiFaktur) + '" /></div>' +
                '  </div>' +
                '  <div class="grid grid-3 gap-3">' +
                '    <div class="form-group"><label class="form-label">DPP (Rp.)</label><input type="number" id="ef-ed-dpp" class="form-control" min="0" value="' + (Number(r.dpp || 0) > 0 ? window.esc(r.dpp) : '') + '" placeholder="0" /></div>' +
                '    <div class="form-group"><label class="form-label">DPP Lainnya (Rp.)</label><input type="number" id="ef-ed-dpplain" class="form-control" min="0" value="' + (Number(r.dppLainnya || 0) > 0 ? window.esc(r.dppLainnya) : '') + '" placeholder="Otomatis 11/12 DPP" /></div>' +
                '    <div class="form-group"><label class="form-label">PPN 12% (Rp.)</label><input type="number" id="ef-ed-ppn" class="form-control" min="0" value="' + (efPpnOf(r) > 0 ? window.esc(efPpnOf(r)) : '') + '" placeholder="Otomatis 12% x DPP Lainnya" /></div>' +
                '  </div>' +
                '  <div class="form-group"><label class="form-label">Catatan</label><input id="ef-ed-cat" class="form-control" value="' + window.esc(r.catatan || '') + '" /></div>' +
                '  <div class="form-group"><label class="form-label">Upload Berkas E-Faktur (PDF/JPG/PNG, Maks. 10MB)</label>' + window.renderDropzoneHtml('efed', 10, r.scanUrl) + '<input type="hidden" id="ef-ed-scan" value="' + window.esc(r.scanUrl || '') + '" /></div>' +
                '  <button type="submit" class="btn btn-primary">Simpan Perubahan</button>' +
                '</form>',
                function () {
                  var edDpp = document.getElementById('ef-ed-dpp');
                  var edDppLain = document.getElementById('ef-ed-dpplain');
                  var edPpn = document.getElementById('ef-ed-ppn');
                  function edHitungPpn() {
                    var dl = Number(edDppLain.value || 0);
                    edPpn.value = dl > 0 ? Math.round(dl * 0.12) : 0;
                  }
                  if (edDpp) edDpp.oninput = function () {
                    var v = Number(edDpp.value || 0);
                    edDppLain.value = v > 0 ? Math.round((v * 11) / 12) : 0;
                    edHitungPpn();
                  };
                  if (edDppLain) edDppLain.oninput = function () { edHitungPpn(); };
                  window.bindDropzone('efed', 10, function (url) { document.getElementById('ef-ed-scan').value = url; });
                  document.getElementById('ef-edit-form').onsubmit = function (e) {
                    e.preventDefault();
                    window.T('updateEFaktur', {
                      id: r.id,
                      nomorEFaktur: document.getElementById('ef-ed-nomor').value.trim(),
                      statusCoretax: document.getElementById('ef-ed-status').value,
                      tujuanCustomer: document.getElementById('ef-ed-cust').value.trim(),
                      npwpLawanTransaksi: document.getElementById('ef-ed-npwp').value.trim(),
                      perihal: document.getElementById('ef-ed-perihal').value.trim(),
                      tanggalEFaktur: document.getElementById('ef-ed-tgl').value,
                      nilaiFaktur: Number(document.getElementById('ef-ed-nilai').value || 0),
                      dpp: Number(document.getElementById('ef-ed-dpp').value || 0),
                      dppLainnya: Number(document.getElementById('ef-ed-dpplain').value || 0),
                      ppn: Number(document.getElementById('ef-ed-ppn').value || 0),
                      catatan: document.getElementById('ef-ed-cat').value.trim(),
                      scanUrl: document.getElementById('ef-ed-scan').value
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
            if (!confirm('Apakah Anda yakin ingin menghapus data E-Faktur ini?')) return;
            window.T('deleteEFaktur', { id: b.dataset.id }, { sesudah: [['getEFakturList', {}], ['dash.data', {}]] })
              .then(function () { window.Toast.show('E-Faktur berhasil dihapus.', 'success'); window.Router.muatUlang(); })
              .catch(function (err) { window.Toast.show((err && err.message) || 'Gagal menghapus E-Faktur.', 'error'); });
          };
        });
      }

      bindRowActions();
      var activeSt = 'ALL';
      function applyFilter() {
        var q = (document.getElementById('ef-search') ? document.getElementById('ef-search').value : '').toLowerCase().trim();
        var filtered = (window._efRowsCache || []).filter(function (r) {
          var st = efStatusOf(r);
          if (activeSt !== 'ALL' && st !== activeSt) return false;
          if (!q) return true;
          return String(r.nomorEFaktur || '').toLowerCase().indexOf(q) !== -1 ||
            String(r.tujuanCustomer || '').toLowerCase().indexOf(q) !== -1 ||
            String(r.perihal || '').toLowerCase().indexOf(q) !== -1 ||
            st.toLowerCase().indexOf(q) !== -1;
        });
        var tb = document.getElementById('ef-tbody');
        if (tb && window._efRenderRows) {
          tb.innerHTML = window._efRenderRows(filtered);
          bindRowActions();
        }
      }
      var sInp = document.getElementById('ef-search');
      if (sInp) sInp.oninput = applyFilter;
      document.querySelectorAll('.ef-flt-btn').forEach(function (btn) {
        btn.onclick = function () {
          activeSt = btn.dataset.st || 'ALL';
          document.querySelectorAll('.ef-flt-btn').forEach(function (b) {
            b.className = 'btn btn-sm ' + (b === btn ? 'btn-primary' : 'btn-secondary') + ' ef-flt-btn';
          });
          applyFilter();
        };
      });
      var btnExp = document.getElementById('btn-ef-export');
      if (btnExp) btnExp.onclick = function () {
        var rows = window._efRowsCache || [];
        var csv = ['Nomor Faktur,Vendor / Mitra,Perihal,Nilai Kontrak,DPP,DPP Lainnya,PPN 12%,Tanggal Faktur,Status Coretax,Catatan'].concat(
          rows.map(function (r) {
            return [r.nomorEFaktur, r.tujuanCustomer, r.perihal || '', r.nilaiFaktur || 0, r.dpp || 0, r.dppLainnya || 0, efPpnOf(r), r.tanggalEFaktur, efStatusOf(r), r.catatan || '']
              .map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(',');
          })
        ).join('\n');
        var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'e-faktur-' + new Date().toISOString().slice(0, 10) + '.csv';
        a.click();
      };
    }
  });

  // 2. FORM UPLOAD E-FAKTUR
  window.Router.daftar('efaktur-form', {
    render: function (ctx) {
      ctx.el.innerHTML =
        '<div class="mb-4"><a href="#/efaktur" class="btn btn-secondary btn-sm">' + window.ikon('arrowLeft', 16) + ' Kembali</a></div>' +
        '<div class="glass-card p-6" style="max-width:740px">' +
        '  <h1 class="h2 mb-4">Catat / Upload E-Faktur Baru</h1>' +
        '  <form id="ef-form">' +
        '    <div class="grid grid-3 gap-3">' +
        '      <div class="form-group"><label class="form-label">Nomor E-Faktur Coretax / DJP</label><input id="ef-nomor" class="form-control font-mono" required placeholder="010.004-26.12345678" /></div>' +
        '      <div class="form-group"><label class="form-label">Vendor / Mitra / Customer</label><input id="ef-cust" class="form-control" required placeholder="Nama perusahaan / mitra" /></div>' +
        '      <div class="form-group"><label class="form-label">NPWP Lawan Transaksi</label><input id="ef-npwp" class="form-control font-mono" placeholder="00.000.000.0-000.000" /></div>' +
        '    </div>' +
        '    <div class="form-group"><label class="form-label">Perihal</label><input id="ef-perihal" class="form-control" placeholder="Perihal / keterangan faktur atau pekerjaan" /></div>' +
        '    <div class="grid grid-3 gap-3">' +
        '      <div class="form-group"><label class="form-label">Tanggal Faktur</label><input type="date" id="ef-tgl" class="form-control" required value="' + new Date().toISOString().slice(0, 10) + '" /></div>' +
        '      <div class="form-group"><label class="form-label">Nilai Kontrak (Rp)</label><input type="number" id="ef-nilai" class="form-control" min="0" value="0" /></div>' +
        '      <div class="form-group"><label class="form-label">Status Coretax</label><select id="ef-status" class="form-control"><option value="Normal">Aktif / Normal</option><option value="Pengganti">Pengganti</option><option value="Draf">Draf</option><option value="Batal">Batal</option></select></div>' +
        '    </div>' +
        '    <div class="grid grid-3 gap-3">' +
        '      <div class="form-group"><label class="form-label">DPP (Rp.)</label><input type="number" id="ef-dpp" class="form-control" min="0" placeholder="0" /></div>' +
        '      <div class="form-group"><label class="form-label">DPP Lainnya (Rp.)</label><input type="number" id="ef-dpplain" class="form-control" min="0" placeholder="Otomatis 11/12 DPP" /></div>' +
        '      <div class="form-group"><label class="form-label">PPN 12% (Rp.)</label><input type="number" id="ef-ppn" class="form-control" min="0" placeholder="Otomatis 12% x DPP Lainnya" /></div>' +
        '    </div>' +
        '    <div class="form-group"><label class="form-label">Catatan</label><input id="ef-cat" class="form-control" placeholder="Opsional..." /></div>' +
        '    <div class="form-group"><label class="form-label">Upload PDF E-Faktur (Maks. 10MB)</label>' + window.renderDropzoneHtml('ef', 10) + '<input type="hidden" id="ef-scan" /></div>' +
        '    <button type="submit" class="btn btn-primary">Simpan E-Faktur</button>' +
        '  </form>' +
        '</div>';
    },
    afterRender: function () {
      var dppEl = document.getElementById('ef-dpp');
      var dppLainEl = document.getElementById('ef-dpplain');
      var ppnEl = document.getElementById('ef-ppn');
      function hitungPpn() {
        var dl = Number(dppLainEl.value || 0);
        ppnEl.value = dl > 0 ? Math.round(dl * 0.12) : 0;
      }
      if (dppEl) dppEl.oninput = function () {
        var v = Number(dppEl.value || 0);
        dppLainEl.value = v > 0 ? Math.round((v * 11) / 12) : 0;
        hitungPpn();
      };
      if (dppLainEl) dppLainEl.oninput = function () {
        hitungPpn();
      };
      window.bindDropzone('ef', 10, function (url) { document.getElementById('ef-scan').value = url; });
      document.getElementById('ef-form').onsubmit = function (e) {
        e.preventDefault();
        window.T('addEFaktur', {
          nomorEFaktur: document.getElementById('ef-nomor').value.trim(),
          tujuanCustomer: document.getElementById('ef-cust').value.trim(),
          npwpLawanTransaksi: document.getElementById('ef-npwp').value.trim(),
          perihal: document.getElementById('ef-perihal').value.trim(),
          tanggalEFaktur: document.getElementById('ef-tgl').value,
          nilaiFaktur: Number(document.getElementById('ef-nilai').value || 0),
          statusCoretax: document.getElementById('ef-status').value,
          dpp: Number(document.getElementById('ef-dpp').value || 0),
          dppLainnya: Number(document.getElementById('ef-dpplain').value || 0),
          ppn: Number(document.getElementById('ef-ppn').value || 0),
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
            '<td class="font-mono table-code">' + window.esc(r.nomorBA) + '</td>' +
            '<td class="nowrap"><span class="badge badge-cyan">' + window.esc(r.kodeJenis) + '</span></td>' +
            '<td class="nowrap">' + window.esc(window.fmtTgl(r.tanggalKegiatan)) + '</td>' +
            '<td><b>' + window.esc(r.mitra) + '</b></td>' +
            '<td style="max-width:240px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + window.esc(r.perihal) + '</td>' +
            '<td class="nowrap"><div class="flex items-center gap-1">' +
            '<button type="button" class="btn-act btn-act-view btn-view-ba" title="Lihat Detail" data-id="' + window.esc(r.id) + '">' + window.ikon('eye', 16) + '</button>' +
            (canEdit ? '<button type="button" class="btn-act btn-edit-ba" title="Edit" data-id="' + window.esc(r.id) + '">' + window.ikon('edit', 16) + '</button>' : '') +
            (canEdit ? '<button type="button" class="btn-act btn-act-del btn-del-ba" title="Hapus" data-id="' + window.esc(r.id) + '">' + window.ikon('trash', 16) + '</button>' : '') +
            '</div></td></tr>';
        }).join('') || '<tr><td colspan="6" class="text-center text-muted p-6">Belum ada Berita Acara.</td></tr>';

        ctx.el.innerHTML =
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
              ['Nomor BA', r.nomorBA], ['Jenis', r.kodeJenis], ['Tanggal Kegiatan', window.fmtTgl(r.tanggalKegiatan)],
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
              '  <div class="form-group"><label class="form-label">Upload Berkas Scan BA (PDF/JPG/PNG, Maks. 10MB)</label>' + window.renderDropzoneHtml('baed', 10, r.scanUrl) + '<input type="hidden" id="ba-ed-scan" value="' + window.esc(r.scanUrl || '') + '" /></div>' +
              '  <button type="submit" class="btn btn-primary">Simpan Perubahan</button>' +
              '</form>',
              function () {
                window.bindDropzone('baed', 10, function (url) { document.getElementById('ba-ed-scan').value = url; });
                document.getElementById('ba-ed-form').onsubmit = function (e) {
                  e.preventDefault();
                  window.T('updateBeritaAcara', {
                    id: r.id,
                    mitra: document.getElementById('ba-ed-mitra').value.trim(),
                    perihal: document.getElementById('ba-ed-perihal').value.trim(),
                    scanUrl: document.getElementById('ba-ed-scan').value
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
          if (!confirm('Apakah Anda yakin ingin menghapus data Berita Acara ini?')) return;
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
