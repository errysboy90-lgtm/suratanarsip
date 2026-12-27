/* ============================================================================
 * e-SURAT UMKM v3.2.1 — Manajemen Hak Akses per Peran (Role)
 * Mengikuti pola gas-hak-akses-role & gas-scale-turbo2:
 *  - Prefetch `akses.get` saat hover menu (`muat`)
 *  - Render mengisi `ctx.el.innerHTML` dari Promise `window.Q('akses.get', {})`
 *  - Superadmin mencentang Lihat / Ubah per fitur untuk peran ADMIN & STAFF
 * ========================================================================== */
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.Router) return;

  var R = window.Router;
  var esc = window.esc;
  var ikon = window.ikon;
  var toast = function (m, t) {
    if (window.Toast && window.Toast.show) window.Toast.show(m, t);
  };

  function cloneObj(o) {
    try { return JSON.parse(JSON.stringify(o || {})); } catch (e) { return {}; }
  }

  function formatBawaan(b) {
    if (Array.isArray(b)) return b.join(', ') || '-';
    if (b && typeof b === 'object') {
      var parts = [];
      var keys = Object.keys(b);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        parts.push(k + ': ' + b[k]);
      }
      return parts.join(', ') || '-';
    }
    return '-';
  }

  R.daftar('hak-akses', {
    roles: ['SUPER_ADMIN'],
    muat: function () {
      return [['akses.get', {}]];
    },
    render: function (ctx) {
      return window.Q('akses.get', {}).then(function (d) {
        if (ctx.basi()) return;
        d = d || {};
        var fitur = d.fitur || [];
        var subjek = d.subjek || [];
        var atur = cloneObj(d.atur || {});
        var kebal = d.kebal || ['SUPER_ADMIN'];

        if (!subjek.length) {
          ctx.el.innerHTML = '<div class="glass-card p-6" style="text-align:center">'
            + '<h3 class="h3 mb-2">Belum ada peran yang dapat diatur</h3>'
            + '<p class="text-sm text-muted">Peran SUPER_ADMIN selalu memiliki akses penuh.</p>'
            + '</div>';
          return;
        }

        var subjekAktif = subjek[0].id;
        var barisFitur = '';
        for (var i = 0; i < fitur.length; i++) {
          var f = fitur[i];
          barisFitur += '<tr data-fitur="' + esc(f.id) + '">'
            + '<td>'
            + '  <div style="display:flex;align-items:center;gap:10px">'
            + '    <span style="width:28px;height:28px;border-radius:8px;background:rgba(56,189,248,.12);color:#38bdf8;display:inline-flex;align-items:center;justify-content:center">' + ikon(f.icon || 'shield', 15) + '</span>'
            + '    <div>'
            + '      <div style="font-weight:600">' + esc(f.label) + '</div>'
            + '      <div class="text-xs text-muted">ID: <code>' + esc(f.id) + '</code> &bull; Bawaan: ' + esc(formatBawaan(f.bawaan)) + '</div>'
            + '    </div>'
            + '  </div>'
            + '</td>'
            + '<td style="text-align:center;width:110px">'
            + '  <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer">'
            + '    <input type="checkbox" class="hak-lihat" data-fitur="' + esc(f.id) + '" />'
            + '    <span class="text-xs">Lihat</span>'
            + '  </label>'
            + '</td>'
            + '<td style="text-align:center;width:140px">'
            + (f.ubah
                ? '<label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" class="hak-ubah" data-fitur="' + esc(f.id) + '" /><span class="text-xs">Ubah</span></label>'
                : '<span class="text-xs text-muted">Hanya lihat</span>')
            + '</td>'
            + '</tr>';
        }

        var tabSubjek = '';
        for (var s = 0; s < subjek.length; s++) {
          var sb = subjek[s];
          var aktifCls = sb.id === subjekAktif ? 'btn-primary' : 'btn-secondary';
          tabSubjek += '<button type="button" class="btn btn-sm hak-subjek-btn ' + aktifCls + '" data-subjek="' + esc(sb.id) + '">'
            + esc(sb.nama)
            + ' <span class="badge" style="margin-left:6px">' + esc(String(sb.anggota || 0)) + '</span>'
            + '</button>';
        }

        ctx.el.innerHTML = ''
          + '<div class="flex flex-wrap items-center justify-between gap-3 mb-4">'
          + '  <div>'
          + '    <h1 class="h2">Hak Akses per Peran</h1>'
          + '    <p class="text-sm text-muted">Atur fitur yang boleh dilihat dan diubah untuk setiap peran. Peran <b>' + esc(kebal.join(', ')) + '</b> selalu kebal &amp; memiliki akses penuh.</p>'
          + '  </div>'
          + '  <div class="flex gap-2">'
          + '    <button type="button" class="btn btn-primary" id="hakBtnSimpan">' + ikon('check', 15) + ' Simpan Perubahan</button>'
          + '  </div>'
          + '</div>'
          + '<div class="glass-card p-5 mb-4">'
          + '  <div class="flex flex-wrap items-center justify-between gap-3 mb-4">'
          + '    <div class="flex flex-wrap gap-2 items-center">'
          + '      <span class="text-xs text-muted" style="font-weight:600;text-transform:uppercase;letter-spacing:.05em">Pilih Peran:</span>'
          +        tabSubjek
          + '    </div>'
          + '    <label style="display:inline-flex;align-items:center;gap:8px;padding:7px 12px;border-radius:10px;border:1px solid var(--border-subtle);background:rgba(15,23,42,.35);cursor:pointer">'
          + '      <input type="checkbox" id="hakToggleCustom" />'
          + '      <span class="text-sm" style="font-weight:600">Diatur khusus</span>'
          + '      <span id="hakStatusBadge" class="badge">Default bawaan</span>'
          + '    </label>'
          + '  </div>'
          + '  <div class="flex flex-wrap gap-2 items-center mb-4 pb-3" style="border-bottom:1px solid var(--border-subtle)">'
          + '    <span class="text-xs text-muted">Preset cepat:</span>'
          + '    <button type="button" class="btn btn-secondary btn-sm" id="hakPresetPenuh">Semua CRUD</button>'
          + '    <button type="button" class="btn btn-secondary btn-sm" id="hakPresetBaca">Hanya Lihat Semua</button>'
          + '    <button type="button" class="btn btn-secondary btn-sm" id="hakPresetDefault">Reset ke Bawaan Peran</button>'
          + '  </div>'
          + '  <div class="table-wrap">'
          + '    <table class="table">'
          + '      <thead><tr><th>Modul / Fitur</th><th style="text-align:center">Lihat</th><th style="text-align:center">Ubah / Simpan / Hapus</th></tr></thead>'
          + '      <tbody id="hakTbody">' + barisFitur + '</tbody>'
          + '    </table>'
          + '  </div>'
          + '</div>'
          + '<div class="glass-card p-5">'
          + '  <h3 class="h3 mb-3">Ringkasan Konfigurasi Peran</h3>'
          + '  <div id="hakRingkasan" class="table-wrap"></div>'
          + '</div>';

        ctx._hakSeed = { fitur: fitur, subjek: subjek, atur: atur, awal: subjekAktif };
      });
    },
    afterRender: function (ctx) {
      var seed = ctx && ctx._hakSeed;
      if (!seed) return;
      var fitur = seed.fitur || [];
      var subjek = seed.subjek || [];
      var atur = cloneObj(seed.atur || {});
      var aktif = seed.awal || (subjek[0] && subjek[0].id) || 'ADMIN';

      var toggleCustom = document.getElementById('hakToggleCustom');
      var badge = document.getElementById('hakStatusBadge');
      var ringkasanEl = document.getElementById('hakRingkasan');

      function defaultUntuk(roleId) {
        var out = {};
        for (var i = 0; i < fitur.length; i++) {
          var f = fitur[i];
          var b = f.bawaan;
          var lv = 'tidak';
          if (Array.isArray(b)) {
            lv = b.indexOf(roleId) >= 0 ? (f.ubah ? 'crud' : 'baca') : 'tidak';
          } else if (b && typeof b === 'object') {
            lv = b[roleId] || 'tidak';
          }
          if (!f.ubah && lv === 'crud') lv = 'baca';
          out[f.id] = lv;
        }
        return out;
      }

      function nilaiSaatIni(roleId) {
        if (atur[roleId] && typeof atur[roleId] === 'object') return atur[roleId];
        return defaultUntuk(roleId);
      }

      function sinkronTabel() {
        var custom = !!(atur[aktif] && typeof atur[aktif] === 'object');
        if (toggleCustom) toggleCustom.checked = custom;
        if (badge) {
          badge.textContent = custom ? 'Diatur khusus' : 'Default bawaan';
          badge.style.background = custom ? 'rgba(16,185,129,.18)' : 'rgba(148,163,184,.15)';
          badge.style.color = custom ? '#34d399' : '#94a3b8';
        }

        var map = nilaiSaatIni(aktif);
        var cLihat = document.querySelectorAll('.hak-lihat');
        for (var i = 0; i < cLihat.length; i++) {
          var fid = cLihat[i].getAttribute('data-fitur');
          var v = map[fid] || 'tidak';
          cLihat[i].checked = (v === 'baca' || v === 'crud');
          cLihat[i].disabled = !custom;
        }
        var cUbah = document.querySelectorAll('.hak-ubah');
        for (var j = 0; j < cUbah.length; j++) {
          var fid2 = cUbah[j].getAttribute('data-fitur');
          var v2 = map[fid2] || 'tidak';
          cUbah[j].checked = (v2 === 'crud');
          cUbah[j].disabled = !custom;
        }

        var btns = document.querySelectorAll('.hak-subjek-btn');
        for (var b = 0; b < btns.length; b++) {
          var sid = btns[b].getAttribute('data-subjek');
          btns[b].className = 'btn btn-sm hak-subjek-btn ' + (sid === aktif ? 'btn-primary' : 'btn-secondary');
        }
        renderRingkasan();
      }

      function renderRingkasan() {
        if (!ringkasanEl) return;
        var html = '<table class="table"><thead><tr><th>Peran</th><th>Anggota</th><th>Status</th><th>Fitur Aktif (Lihat / Ubah)</th></tr></thead><tbody>';
        for (var i = 0; i < subjek.length; i++) {
          var sb = subjek[i];
          var custom = !!(atur[sb.id] && typeof atur[sb.id] === 'object');
          var map = nilaiSaatIni(sb.id);
          var nLihat = 0, nUbah = 0;
          for (var k = 0; k < fitur.length; k++) {
            var v = map[fitur[k].id] || 'tidak';
            if (v === 'baca' || v === 'crud') nLihat++;
            if (v === 'crud') nUbah++;
          }
          html += '<tr>'
            + '<td><b>' + esc(sb.nama) + '</b></td>'
            + '<td>' + esc(String(sb.anggota || 0)) + ' akun</td>'
            + '<td><span class="badge">' + (custom ? 'Diatur khusus' : 'Default bawaan') + '</span></td>'
            + '<td>' + nLihat + ' lihat &bull; ' + nUbah + ' ubah</td>'
            + '</tr>';
        }
        html += '</tbody></table>';
        ringkasanEl.innerHTML = html;
      }

      var sBtns = document.querySelectorAll('.hak-subjek-btn');
      for (var i = 0; i < sBtns.length; i++) {
        sBtns[i].addEventListener('click', function () {
          aktif = this.getAttribute('data-subjek');
          sinkronTabel();
        });
      }

      if (toggleCustom) {
        toggleCustom.addEventListener('change', function () {
          if (this.checked) {
            atur[aktif] = defaultUntuk(aktif);
          } else {
            delete atur[aktif];
          }
          sinkronTabel();
        });
      }

      var tbody = document.getElementById('hakTbody');
      if (tbody) {
        tbody.addEventListener('change', function (e) {
          var t = e.target;
          if (!t || !t.getAttribute) return;
          var fid = t.getAttribute('data-fitur');
          if (!fid) return;
          if (!atur[aktif]) atur[aktif] = defaultUntuk(aktif);
          if (t.classList.contains('hak-ubah')) {
            if (t.checked) {
              atur[aktif][fid] = 'crud';
            } else {
              var cbLihat = tbody.querySelector('.hak-lihat[data-fitur="' + fid + '"]');
              atur[aktif][fid] = (cbLihat && cbLihat.checked) ? 'baca' : 'tidak';
            }
          } else if (t.classList.contains('hak-lihat')) {
            if (!t.checked) {
              atur[aktif][fid] = 'tidak';
            } else {
              var cbUbah = tbody.querySelector('.hak-ubah[data-fitur="' + fid + '"]');
              atur[aktif][fid] = (cbUbah && cbUbah.checked) ? 'crud' : 'baca';
            }
          }
          sinkronTabel();
        });
      }

      var btnPenuh = document.getElementById('hakPresetPenuh');
      if (btnPenuh) btnPenuh.addEventListener('click', function () {
        atur[aktif] = {};
        for (var i = 0; i < fitur.length; i++) {
          atur[aktif][fitur[i].id] = fitur[i].ubah ? 'crud' : 'baca';
        }
        sinkronTabel();
      });

      var btnBaca = document.getElementById('hakPresetBaca');
      if (btnBaca) btnBaca.addEventListener('click', function () {
        atur[aktif] = {};
        for (var i = 0; i < fitur.length; i++) {
          atur[aktif][fitur[i].id] = 'baca';
        }
        sinkronTabel();
      });

      var btnDef = document.getElementById('hakPresetDefault');
      if (btnDef) btnDef.addEventListener('click', function () {
        delete atur[aktif];
        sinkronTabel();
      });

      var btnSimpan = document.getElementById('hakBtnSimpan');
      if (btnSimpan) {
        btnSimpan.addEventListener('click', function () {
          btnSimpan.disabled = true;
          btnSimpan.textContent = 'Menyimpan...';
          window.T('akses.simpan', { atur: atur }, {
            sesudah: [['akses.get', {}], ['auth.boot', {}]]
          }).then(function () {
            toast('Hak akses peran berhasil disimpan.', 'success');
            if (window.App && window.App.segarkanBoot) window.App.segarkanBoot();
          }).catch(function (err) {
            toast((err && err.message) || 'Gagal menyimpan hak akses.', 'error');
          }).finally(function () {
            btnSimpan.disabled = false;
            btnSimpan.innerHTML = ikon('check', 15) + ' Simpan Perubahan';
          });
        });
      }

      sinkronTabel();
    }
  });
})();
