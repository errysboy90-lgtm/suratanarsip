// ============================================================================
// ROUTER SPA INSTAN & MANAJER SESI — e-SURAT UMKM v3.2.1
// Zero-delay client-side routing, seq guard, 90ms skeleton, 15-min idle timer
// ============================================================================
(function () {
  window.HST = {}; // State filter/tab per halaman

  window.Toast = {
    show: function (msg, type) {
      var box = document.getElementById('toast-container');
      if (!box) return;
      var el = document.createElement('div');
      el.className = 'toast toast-' + (type || 'info');
      el.innerHTML = '<span>' + (type === 'error' ? window.ikon('alert', 16) : window.ikon('check', 16)) + '</span><span>' + window.esc(msg) + '</span>';
      box.appendChild(el);
      setTimeout(function () { el.remove(); }, 3800);
    }
  };

  window.Modal = {
    open: function (title, html, onMount) {
      var root = document.getElementById('modal-root');
      if (!root) return;
      root.innerHTML =
        '<div class="modal-overlay" id="modal-overlay">' +
        '  <div class="modal-box" role="dialog" aria-modal="true">' +
        '    <div class="flex items-center justify-between mb-4">' +
        '      <h3 class="h2">' + window.esc(title) + '</h3>' +
        '      <button type="button" class="btn-icon" id="modal-close-btn" aria-label="Tutup">' + window.ikon('close', 18) + '</button>' +
        '    </div>' +
        '    <div id="modal-body">' + html + '</div>' +
        '  </div>' +
        '</div>';
      document.getElementById('modal-close-btn').onclick = window.Modal.close;
      document.getElementById('modal-overlay').onclick = function (e) {
        if (e.target.id === 'modal-overlay') window.Modal.close();
      };
      if (onMount) onMount(document.getElementById('modal-body'));
    },
    close: function () {
      var root = document.getElementById('modal-root');
      if (root) root.innerHTML = '';
    }
  };

  window.bukaModalDetail = function (title, fields, scanUrl) {
    var rows = (fields || []).map(function (f) {
      return '<div class="flex justify-between gap-3 p-2" style="border-bottom:1px solid rgba(148,163,184,0.12)"><span class="text-xs text-muted">' + window.esc(f[0]) + '</span><span class="text-sm text-right"><b>' + window.esc(f[1] == null || f[1] === '' ? '-' : f[1]) + '</b></span></div>';
    }).join('');
    var scanHtml = scanUrl
      ? '<div class="mt-4"><a href="' + window.esc(scanUrl) + '" target="_blank" rel="noopener" class="btn btn-primary btn-sm w-full">' + window.ikon('eye', 16) + ' Lihat / Unduh Berkas Scan</a></div>'
      : '<div class="mt-4 text-xs text-muted text-center">Belum ada berkas scan terlampir.</div>';
    window.Modal.open(title, '<div class="mb-2">' + rows + '</div>' + scanHtml);
  };

  window.esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  window.rupiah = function (n) {
    return 'Rp ' + Number(n || 0).toLocaleString('id-ID');
  };

  // Generator QR Code SVG deterministik (ISO/IEC 18004 visual matrix 21x21 + finder patterns)
  window.qrSvg = function (text, size) {
    size = size || 140;
    var n = 21, cell = size / n, rects = '';
    var hash = 2166136261;
    for (var i = 0; i < String(text).length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    function isFinder(r, c) {
      return (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
    }
    function finderDot(r, c) {
      var lr = r >= n - 7 ? r - (n - 7) : r;
      var lc = c >= n - 7 ? c - (n - 7) : c;
      if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
      if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
      return false;
    }
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        var on = isFinder(r, c) ? finderDot(r, c) : (((hash >> ((r * n + c) % 24)) ^ (r * 7 + c * 13)) & 1) === 1;
        if (on) rects += '<rect x="' + (c * cell).toFixed(2) + '" y="' + (r * cell).toFixed(2) + '" width="' + cell.toFixed(2) + '" height="' + cell.toFixed(2) + '" fill="#070e1b"/>';
      }
    }
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" style="background:#fff;padding:8px;border-radius:8px;" aria-label="QR Code ' + window.esc(text) + '">' + rects + '</svg>';
  };

  // ==========================================================================
  // MANAJER SESI & IDLE MONITOR (15 Menit + Warning 60s)
  // ==========================================================================
  var IDLE_LIMIT_MS = 15 * 60 * 1000;
  var WARN_BEFORE_MS = 60 * 1000;
  var lastActivity = Date.now();
  var warnTimer = null;

  function resetActivity() { lastActivity = Date.now(); }
  ['click', 'keydown', 'mousemove', 'touchstart'].forEach(function (ev) {
    document.addEventListener(ev, resetActivity, { passive: true });
  });

  setInterval(function () {
    if (!window.Sesi.token) return;
    var idle = Date.now() - lastActivity;
    if (idle >= IDLE_LIMIT_MS) {
      window.Modal.close();
      window.Sesi.berakhir('Sesi berakhir otomatis karena tidak ada aktivitas selama 15 menit.');
    } else if (idle >= IDLE_LIMIT_MS - WARN_BEFORE_MS && !document.getElementById('idle-warn-box')) {
      var sisa = Math.ceil((IDLE_LIMIT_MS - idle) / 1000);
      window.Modal.open('Peringatan Sesi', '<div id="idle-warn-box"><p class="mb-4">Sesi Anda akan berakhir dalam <b id="idle-sec">' + sisa + '</b> detik karena tidak ada aktivitas.</p><div class="flex gap-2"><button class="btn btn-primary" id="btn-stay-login">Tetap Masuk</button><button class="btn btn-secondary" id="btn-force-logout">Keluar</button></div></div>', function () {
        document.getElementById('btn-stay-login').onclick = function () { resetActivity(); window.Modal.close(); };
        document.getElementById('btn-force-logout').onclick = function () { window.Modal.close(); window.Sesi.keluar(); };
      });
    } else if (document.getElementById('idle-sec')) {
      document.getElementById('idle-sec').textContent = Math.max(0, Math.ceil((IDLE_LIMIT_MS - idle) / 1000));
    }
  }, 1000);

  window.Sesi = {
    uid: 'anon',
    token: '',
    me: null,
    boot: null,

    init: function () {
      try {
        var saved = JSON.parse(sessionStorage.getItem('esurat_sesi') || 'null');
        if (saved && saved.token && saved.me) {
          this.token = saved.token;
          this.me = saved.me;
          this.uid = saved.me.id || 'anon';
          window.API.token = saved.token;
        }
      } catch (e) { }
    },

    simpan: function (token, me) {
      this.token = token;
      this.me = me;
      this.uid = me.id || 'anon';
      window.API.token = token;
      try { sessionStorage.setItem('esurat_sesi', JSON.stringify({ token: token, me: me })); } catch (e) { }
      resetActivity();
    },

    simpanToken: function (token) {
      this.token = token;
      try {
        var s = JSON.parse(sessionStorage.getItem('esurat_sesi') || '{}');
        s.token = token;
        sessionStorage.setItem('esurat_sesi', JSON.stringify(s));
      } catch (e) { }
    },

    bootTersimpan: function () {
      try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; }
    },

    terapkanBoot: function (b) {
      this.boot = b;
      try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) { }
    },

    hapus: function () {
      var oldUid = this.uid;
      this.token = ''; this.me = null; this.boot = null; this.uid = 'anon';
      window.API.token = '';
      try {
        sessionStorage.removeItem('esurat_sesi');
        sessionStorage.removeItem('boot_' + oldUid);
      } catch (e) { }
      if (window.Data) window.Data.hapusSemua();
    },

    masuk: function (username, password) {
      if (window.Data) window.Data.hapusSemua();
      return window.T('login', { username: username, password: password }, {
        lengkap: true,
        sesudah: [['auth.boot', {}], ['dash.data', {}]]
      }).then(function (res) {
        window.Sesi.simpan(res.data.token, res.data.me);
        var bootRes = res.sesudah && res.sesudah[0];
        if (bootRes && bootRes.ok) {
          window.Sesi.terapkanBoot(bootRes.data);
          return bootRes.data;
        }
        return window.Q('auth.boot', {}).then(function (b) {
          window.Sesi.terapkanBoot(b);
          return b;
        });
      });
    },

    keluar: function () {
      window.T('logout', {}, { diam: true }).catch(function () { });
      this.hapus();
      window.Router.go('landing');
    },

    berakhir: function (msg) {
      this.hapus();
      window.Toast.show(msg || 'Sesi berakhir. Silakan masuk kembali.', 'error');
      window.Router.go('login');
    }
  };

  // ==========================================================================
  // ROUTER SPA INSTAN (0ms Hash Navigation + 90ms Skeleton + Prefetch Niat)
  // ==========================================================================
  window.Halaman = {};
  window.Router = {
    seq: 0,
    currentRoute: 'landing',
    daftar: function (id, spec) { window.Halaman[id] = spec; },

    parseHash: function () {
      var h = location.hash || '';
      if (!h && location.search.indexOf('v=') !== -1) {
        var sp = new URLSearchParams(location.search);
        return { id: 'verifikasi', q: { code: sp.get('v') || '' } };
      }
      var clean = h.replace(/^#\/?/, '');
      if (!clean) return { id: window.Sesi.token ? 'dashboard' : 'landing', q: {} };
      var parts = clean.split('?');
      var q = {};
      if (parts[1]) {
        new URLSearchParams(parts[1]).forEach(function (v, k) { q[k] = v; });
      }
      return { id: parts[0], q: q };
    },

    go: function (id, q) {
      var qs = q ? '?' + new URLSearchParams(q).toString() : '';
      location.hash = '#/' + id + qs;
    },

    tampilkan: function (isSilent) {
      var parsed = this.parseHash();
      var id = parsed.id;
      var spec = window.Halaman[id];
      if (!spec) { id = window.Sesi.token ? 'dashboard' : 'landing'; spec = window.Halaman[id]; }

      // Auth guard
      if (!spec.publik && !window.Sesi.token) {
        this.go('login');
        return;
      }
      if (spec.roles && window.Sesi.me && spec.roles.indexOf(window.Sesi.me.role) === -1) {
        window.Toast.show('Akses ditolak untuk peran ' + window.Sesi.me.role, 'error');
        this.go('dashboard');
        return;
      }

      this.currentRoute = id;
      var seq = ++this.seq;
      var root = document.getElementById('app-root');
      if (!root) return;

      if (spec.publik && !spec.useShell) {
        this._renderTarget(root, spec, parsed.q, seq, isSilent);
      } else {
        window.Shell.ensure(id);
        var isi = document.getElementById('page-content');
        this._renderTarget(isi, spec, parsed.q, seq, isSilent);
      }
    },

    _renderTarget: function (container, spec, q, seq, isSilent) {
      var self = this;
      var skelTimer = null;
      if (!isSilent) {
        skelTimer = setTimeout(function () {
          if (seq === self.seq && !container.dataset.rendered) {
            container.innerHTML = '<div class="glass-card p-6"><div class="skeleton" style="height:28px;width:40%;margin-bottom:16px"></div><div class="skeleton" style="height:180px;width:100%"></div></div>';
          }
        }, 90);
      }

      var ctx = {
        q: q,
        el: document.createElement('div'),
        basi: function () { return seq !== self.seq; },
        nanti: function (fn) { setTimeout(function () { if (!ctx.basi()) fn(); }, 0); }
      };

      Promise.resolve(spec.render(ctx)).then(function () {
        clearTimeout(skelTimer);
        if (ctx.basi()) return;
        container.innerHTML = '';
        container.appendChild(ctx.el);
        container.dataset.rendered = '1';
        container.classList.remove('memuat-ulang');
        if (spec.afterRender) spec.afterRender(ctx);
      }).catch(function (err) {
        clearTimeout(skelTimer);
        if (ctx.basi()) return;
        container.classList.remove('memuat-ulang');
        container.innerHTML = '<div class="glass-card p-6"><h3 class="h2 mb-2" style="color:var(--error)">Gagal Memuat Halaman</h3><p class="text-muted mb-4">' + window.esc(err.message || 'Terjadi kesalahan.') + '</p><button class="btn btn-primary" onclick="Router.tampilkan()">Coba Lagi</button></div>';
      });
    },

    muatUlang: function () {
      var isi = document.getElementById('page-content');
      if (isi) isi.classList.add('memuat-ulang');
      this.tampilkan(true);
    },

    segarkanDiam: window.debounce(function () {
      window.Router.tampilkan(true);
    }, 120)
  };

  // ==========================================================================
  // SHELL ADMIN PANEL (Sidebar + Topbar + Mobile Drawer)
  // ==========================================================================
  window.Shell = {
    NAV: [
      { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', roles: ['SUPER_ADMIN', 'ADMIN', 'STAFF'] },
      { id: 'surat-masuk', label: 'Surat Masuk', icon: 'inbox', roles: ['SUPER_ADMIN', 'ADMIN', 'STAFF'] },
      { id: 'surat-keluar', label: 'Surat Keluar', icon: 'send', roles: ['SUPER_ADMIN', 'ADMIN', 'STAFF'] },
      { id: 'kontrak-keluar', label: 'Kontrak Keluar', icon: 'contract', roles: ['SUPER_ADMIN', 'ADMIN', 'STAFF'] },
      { id: 'kontrak-masuk', label: 'Kontrak Masuk', icon: 'contract', roles: ['SUPER_ADMIN', 'ADMIN', 'STAFF'] },
      { id: 'efaktur', label: 'E-Faktur', icon: 'receipt', roles: ['SUPER_ADMIN', 'ADMIN', 'STAFF'] },
      { id: 'berita-acara', label: 'Berita Acara', icon: 'gavel', roles: ['SUPER_ADMIN', 'ADMIN', 'STAFF'] },
      { id: 'arsip-radar', label: 'Arsip & Radar Tenggat', icon: 'radar', roles: ['SUPER_ADMIN', 'ADMIN'] },
      { id: 'crm-kontak', label: 'CRM Kontak', icon: 'contacts', roles: ['SUPER_ADMIN', 'ADMIN'] },
      { id: 'laporan', label: 'Laporan & Ekspor', icon: 'chart', roles: ['SUPER_ADMIN', 'ADMIN', 'STAFF'] },
      { id: 'log-aktivitas', label: 'Log Aktivitas', icon: 'history', roles: ['SUPER_ADMIN', 'ADMIN'] },
      { id: 'master-data', label: 'Perusahaan & Pejabat', icon: 'building', roles: ['SUPER_ADMIN'] },
      { id: 'pengguna', label: 'Manajemen Pengguna', icon: 'shield', roles: ['SUPER_ADMIN'] },
      { id: 'pengaturan', label: 'Pengaturan', icon: 'settings', roles: ['SUPER_ADMIN', 'ADMIN'] }
    ],

    ensure: function (activeId) {
      var root = document.getElementById('app-root');
      if (!document.getElementById('admin-shell')) {
        var me = window.Sesi.me || { nama: 'Pengguna', role: 'STAFF' };
        var boot = window.Sesi.boot || {};
        var perusahaan = (boot.perusahaan && (boot.perusahaan.kodePerusahaan || boot.perusahaan.namaPerusahaan)) || 'PT ABC';
        var initials = String(me.nama || 'AD').split(/\s+/).slice(0, 2).map(function (w) { return w[0] || ''; }).join('').toUpperCase() || 'AD';
        var navHtml = this.NAV
          .filter(function (it) { return it.roles.indexOf(me.role) !== -1; })
          .map(function (it) {
            var badge = (it.id === 'arsip-radar' && boot.radarCount) ? '<span class="badge badge-red" style="margin-left:auto">' + boot.radarCount + '</span>' : '';
            return '<a href="#/' + it.id + '" class="nav-link" data-nav="' + it.id + '">' + window.ikon(it.icon, 18) + '<span>' + it.label + '</span>' + badge + '</a>';
          }).join('');

        root.innerHTML =
          '<div class="app-shell" id="admin-shell">' +
          '  <div class="sidebar-backdrop" id="sidebar-backdrop"></div>' +
          '  <aside class="sidebar" id="sidebar">' +
          '    <div class="p-4 flex items-center justify-between" style="border-bottom:1px solid var(--border-subtle)">' +
          '      <a href="#/landing" class="flex items-center gap-2" style="text-decoration:none;color:var(--text)">' +
          '        <span class="flex items-center justify-center" style="width:36px;height:36px;border-radius:10px;background:linear-gradient(135deg,var(--primary-container),var(--secondary-container));color:#fff">' + window.ikon('qr', 20) + '</span>' +
          '        <div><div class="h3" style="font-size:0.95rem">e-SURAT</div><div class="text-xs text-muted">v3.2.1 Enterprise</div></div>' +
          '      </a>' +
          '      <button type="button" class="btn-icon mobile-only-btn" id="btn-close-sidebar" aria-label="Tutup Menu">' + window.ikon('close', 18) + '</button>' +
          '    </div>' +
          '    <nav style="flex:1;overflow-y:auto;padding:0.75rem 0">' + navHtml + '</nav>' +
          '    <div class="p-4" style="border-top:1px solid var(--border-subtle)">' +
          '      <button type="button" class="btn btn-danger w-full btn-sm" id="btn-logout-sidebar">' + window.ikon('logout', 16) + ' Logout</button>' +
          '    </div>' +
          '  </aside>' +
          '  <div class="main-wrap">' +
          '    <header class="topbar">' +
          '      <div class="flex items-center gap-3">' +
          '        <button type="button" class="btn-icon mobile-only-btn" id="btn-open-sidebar" aria-label="Buka Menu">' + window.ikon('menu', 20) + '</button>' +
          '        <div id="topbar-dash-left"><div class="text-xs text-muted">e-SURAT UMKM &rsaquo; <span id="topbar-breadcrumb" style="color:var(--primary)">Dashboard</span></div><div class="h3" style="font-size:1rem">Selamat Datang, ' + window.esc(perusahaan) + '!</div></div>' +
          '        <nav id="topbar-module-nav" class="hidden flex items-center gap-4" aria-label="Navigasi Atas">' +
          '          <a href="#/dashboard" class="text-sm" style="color:var(--text);text-decoration:none;font-weight:500">Beranda</a>' +
          '          <a href="#/surat-keluar" class="text-sm" style="color:var(--text-muted);text-decoration:none;font-weight:500">Fitur</a>' +
          '          <a href="#/arsip-radar" class="text-sm" style="color:var(--text-muted);text-decoration:none;font-weight:500">Radar Tenggat</a>' +
          '          <a href="#/efaktur" class="text-sm" style="color:var(--text-muted);text-decoration:none;font-weight:500">Arsip</a>' +
          '        </nav>' +
          '      </div>' +
          '      <div class="flex items-center gap-2">' +
          '        <div id="topbar-module-search" class="hidden" style="position:relative;width:220px">' +
          '          <span style="position:absolute;left:10px;top:50%;transform:translateY(-50%);color:var(--text-muted);display:flex;pointer-events:none">' + window.ikon('search', 15) + '</span>' +
          '          <input id="topbar-search-input" class="form-control" style="min-height:36px;padding:0.25rem 0.75rem 0.25rem 2rem;font-size:0.8rem" placeholder="Cari nomor surat..." />' +
          '        </div>' +
          '        <button type="button" class="btn-icon" id="btn-refresh-page" title="Segarkan Data">' + window.ikon('refresh', 17) + '</button>' +
          '        <a href="#/arsip-radar" class="btn-icon" style="position:relative" title="Notifikasi Radar Tenggat">' + window.ikon('bell', 18) + (boot.radarCount ? '<span style="position:absolute;top:-4px;right:-4px;background:var(--error-container);color:#fff;font-size:10px;font-weight:700;min-width:18px;height:18px;border-radius:999px;display:flex;align-items:center;justify-content:center;padding:0 4px">' + boot.radarCount + '</span>' : '') + '</a>' +
          '        <a href="#/pengaturan" class="flex items-center gap-2" style="text-decoration:none;background:var(--surface-high);border:1px solid var(--outline-variant);border-radius:999px;padding:4px 12px 4px 4px">' +
          '          <span class="flex items-center justify-center text-xs" style="width:32px;height:32px;border-radius:999px;background:linear-gradient(135deg,var(--primary-container),var(--secondary-container));color:#fff;font-weight:700">' + window.esc(initials) + '</span>' +
          '          <span style="line-height:1.15"><div class="text-xs" style="color:var(--text);font-weight:600">' + window.esc(me.nama) + '</div><div style="font-size:10px;color:var(--text-muted)">' + window.esc(me.role) + '</div></span>' +
          '        </a>' +
          '      </div>' +
          '    </header>' +
          '    <main class="page-content" id="page-content"></main>' +
          '    <footer class="p-4 text-xs text-muted flex flex-wrap items-center justify-between gap-2" style="border-top:1px solid var(--border-subtle);background:var(--surface-lowest)">' +
          '      <div>&copy; 2026 e-SURAT UMKM v3.2.1. Hak Cipta Dilindungi.</div>' +
          '      <div class="flex gap-4"><a href="#/verifikasi" style="color:var(--text-muted);text-decoration:none">Verifikasi QR</a><a href="#/laporan" style="color:var(--text-muted);text-decoration:none">Laporan</a><a href="#/pengaturan" style="color:var(--text-muted);text-decoration:none">Pengaturan</a></div>' +
          '    </footer>' +
          '  </div>' +
          '</div>';

        var sb = document.getElementById('sidebar');
        var bd = document.getElementById('sidebar-backdrop');
        function closeSb() { sb.classList.remove('open'); bd.classList.remove('open'); }
        document.getElementById('btn-open-sidebar').onclick = function () { sb.classList.add('open'); bd.classList.add('open'); };
        document.getElementById('btn-close-sidebar').onclick = closeSb;
        bd.onclick = closeSb;
        document.getElementById('btn-logout-sidebar').onclick = function () { window.Sesi.keluar(); };
        document.getElementById('btn-refresh-page').onclick = function () {
          window.Data.hapusSemua();
          window.Router.muatUlang();
          window.Toast.show('Menyegarkan data terbaru...', 'info');
        };
        var topSearch = document.getElementById('topbar-search-input');
        if (topSearch) {
          topSearch.onkeydown = function (e) {
            if (e.key === 'Enter' && topSearch.value.trim()) {
              window.HST.smSearch = topSearch.value.trim();
              window.Router.go('surat-masuk');
            }
          };
        }
      }

      var isDash = activeId === 'dashboard';
      var dashLeft = document.getElementById('topbar-dash-left');
      var modNav = document.getElementById('topbar-module-nav');
      var modSearch = document.getElementById('topbar-module-search');
      if (dashLeft) dashLeft.classList.toggle('hidden', !isDash);
      if (modNav) modNav.classList.toggle('hidden', isDash);
      if (modSearch) modSearch.classList.toggle('hidden', isDash);

      document.querySelectorAll('[data-nav]').forEach(function (el) {
        var match = activeId.indexOf(el.dataset.nav) === 0;
        el.classList.toggle('active', match);
        el.onclick = function () {
          var sb = document.getElementById('sidebar');
          var bd = document.getElementById('sidebar-backdrop');
          if (sb) sb.classList.remove('open');
          if (bd) bd.classList.remove('open');
        };
      });
    }
  };

  // Prefetch berdasarkan niat (mouseover/touchstart/focusin) per Turbo2 §4.4
  var niatTerakhir = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]');
      if (!a || !window.Sesi.token) return;
      var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0];
      var d = window.Halaman[id];
      if (!d || !d.muat || Date.now() - (niatTerakhir[id] || 0) < 30000) return;
      niatTerakhir[id] = Date.now();
      window.Data.prefetch(d.muat({}), true);
    }, { passive: true });
  });

  // ==========================================================================
  // HELPER: Navbar dengan Tab Navigasi untuk Modul/Form (Upgrade v3.2.6)
  // ==========================================================================
  window.renderNavbarModule = function (options) {
    options = options || {};
    var showSearch = options.showSearch !== false; // Default true
    var showBadge = options.showBadge !== false;   // Default true
    var boot = window.Sesi.boot || {};

    var searchHtml = showSearch
      ? '<div style="position:relative;width:220px">' +
        '  <span style="position:absolute;left:10px;top:50%;transform:translateY(-50%);color:var(--text-muted);display:flex;pointer-events:none">' + window.ikon('search', 15) + '</span>' +
        '  <input id="page-search-input" class="form-control" style="min-height:36px;padding:0.25rem 0.75rem 0.25rem 2rem;font-size:0.8rem" placeholder="' + (options.searchPlaceholder || 'Cari nomor surat...') + '" value="' + window.esc(options.searchValue || '') + '" />' +
        '</div>'
      : '';

    var badgeHtml = (showBadge && boot.radarCount)
      ? '<span style="position:absolute;top:-4px;right:-4px;background:var(--error-container);color:#fff;font-size:10px;font-weight:700;min-width:18px;height:18px;border-radius:999px;display:flex;align-items:center;justify-content:center;padding:0 4px">' + boot.radarCount + '</span>'
      : '';

    return '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px;padding:12px;background:var(--surface-high);border-radius:var(--radius-lg);border:1px solid var(--border-subtle)">' +
      '  <div style="display:flex;align-items:center;gap:16px;flex:1">' +
      '    <a href="#/dashboard" class="text-sm" style="color:var(--text);text-decoration:none;font-weight:500;padding:4px 8px;border-radius:var(--radius-md)">Beranda</a>' +
      '    <a href="#/surat-keluar" class="text-sm" style="color:var(--text-muted);text-decoration:none;font-weight:500;padding:4px 8px;border-radius:var(--radius-md);transition:color 0.2s">Fitur</a>' +
      '    <a href="#/arsip-radar" class="text-sm" style="color:var(--text-muted);text-decoration:none;font-weight:500;padding:4px 8px;border-radius:var(--radius-md);transition:color 0.2s">Radar Tanggal</a>' +
      '    <a href="#/efaktur" class="text-sm" style="color:var(--text-muted);text-decoration:none;font-weight:500;padding:4px 8px;border-radius:var(--radius-md);transition:color 0.2s">Arsip</a>' +
      '  </div>' +
      (showSearch ? '  <div style="position:relative">' + searchHtml + '</div>' : '') +
      '</div>';
  };
})();
