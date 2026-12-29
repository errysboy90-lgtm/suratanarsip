// ============================================================================
// MODUL STITCH: Landing Page, Verifikasi QR (5 Field) & Login
// ============================================================================
(function () {
  // Helper buka modal verifikasi QR cepat dari Landing Page
  window.bukaModalVerifikasi = function (prefillCode) {
    window.Modal.open('Verifikasi Keaslian Surat',
      '<p class="text-sm text-muted mb-3">Masukkan kode verifikasi 10 digit dari QR Code surat untuk memeriksa keasliannya secara instan.</p>' +
      '<div class="form-group">' +
      '  <label class="form-label" for="qr-modal-input">Kode Verifikasi</label>' +
      '  <input id="qr-modal-input" class="form-control font-mono" placeholder="Contoh: A1B2C3D4E5" value="' + window.esc(prefillCode || '') + '" />' +
      '</div>' +
      '<div class="flex gap-2 mb-4">' +
      '  <button type="button" class="btn btn-primary" id="btn-cek-qr-modal">' + window.ikon('search', 16) + ' Periksa Keaslian</button>' +
      ((window.CONFIG && window.CONFIG.USE_MOCK) ? '  <button type="button" class="btn btn-secondary" id="btn-demo-qr-modal">Contoh Kode Demo</button>' : '') +
      '</div>' +
      '<div id="qr-modal-result"></div>',
      function () {
        var inp = document.getElementById('qr-modal-input');
        var resBox = document.getElementById('qr-modal-result');
        function cek() {
          var code = inp.value.trim();
          if (!code) return;
          resBox.innerHTML = '<div class="text-sm text-muted">Memeriksa keaslian dokumen...</div>';
          window.T('verifyQRCode', { code: code }).then(function (r) {
            if (r.status === 'INVALID' || !r.fields) {
              resBox.innerHTML = '<div class="glass-card p-4" style="border-color:var(--error)"><span class="badge badge-red mb-2">TIDAK VALID</span><p class="text-sm">Kode verifikasi tidak ditemukan dalam register resmi.</p></div>';
              return;
            }
            var badge = r.status === 'TERBIT'
              ? '<span class="badge badge-emerald mb-2">TERVERIFIKASI ASLI (TERBIT)</span>'
              : '<span class="badge badge-amber mb-2">DOKUMEN DITARIK (VOID)</span>';
            var warn = r.status === 'DITARIK' ? '<div class="text-sm mb-3" style="color:var(--amber)">Alasan: ' + window.esc(r.alasanPublik) + '</div>' : '';
            resBox.innerHTML =
              '<div class="glass-card p-4" style="border-color:' + (r.status === 'TERBIT' ? 'var(--emerald)' : 'var(--amber)') + '">' +
              badge + warn +
              '<div class="grid gap-2 text-sm">' +
              '  <div><span class="text-muted">Nomor Surat:</span> <b class="font-mono">' + window.esc(r.fields.nomorSurat) + '</b></div>' +
              '  <div><span class="text-muted">Perihal:</span> ' + window.esc(r.fields.perihal) + '</div>' +
              '  <div><span class="text-muted">Kepada:</span> ' + window.esc(r.fields.kepada) + '</div>' +
              '  <div><span class="text-muted">Tanggal Surat:</span> ' + window.esc(r.fields.tanggalSurat) + '</div>' +
              '  <div><span class="text-muted">Penandatangan:</span> ' + window.esc(r.fields.penandatangan) + '</div>' +
              '</div></div>';
          }).catch(function (e) {
            resBox.innerHTML = '<div class="text-sm" style="color:var(--error)">' + window.esc(e.message) + '</div>';
          });
        }
        document.getElementById('btn-cek-qr-modal').onclick = cek;
        var btnDemoModal = document.getElementById('btn-demo-qr-modal');
        if (btnDemoModal) btnDemoModal.onclick = function () { inp.value = 'A1B2C3D4E5'; cek(); };
      }
    );
  };

  // 1. LANDING PAGE (Render Instan 0ms — Statistik Live dimuat diam-diam di latar)
  function bacaCachePublik() {
    try {
      var raw = JSON.parse(localStorage.getItem('esurat_pub_cache') || 'null');
      if (raw && raw.stats) return raw;
    } catch (e) { }
    return { stats: { suratMasuk: 0, suratKeluar: 0, kontrakAktif: 0, radarCount: 0 }, latestLetter: null, hotLeads: [] };
  }

  function perbaruiStatistikPublik(pub) {
    if (!pub) return;
    var st = pub.stats || {};
    var latest = pub.latestLetter;
    var el;
    if ((el = document.getElementById('pub-latest-no'))) el.textContent = latest ? latest.nomorSurat : 'Belum ada surat terbit';
    if ((el = document.getElementById('pub-latest-meta'))) {
      el.innerHTML = latest
        ? ('Jenis: ' + window.esc(latest.kodeJenis) + ' &bull; Terbit: ' + window.esc(window.fmtTgl ? window.fmtTgl(latest.tanggalSurat) : latest.tanggalSurat))
        : 'Siap menerbitkan nomor global pertama';
    }
    if ((el = document.getElementById('pub-stat-sm'))) el.textContent = st.suratMasuk || 0;
    if ((el = document.getElementById('pub-stat-sk'))) el.textContent = st.suratKeluar || 0;
    if ((el = document.getElementById('pub-stat-kk'))) el.textContent = st.kontrakAktif || 0;
    if ((el = document.getElementById('pub-stat-rd'))) el.textContent = st.radarCount || 0;
  }

  window.Router.daftar('landing', {
    publik: true,
    render: function (ctx) {
      var pub = bacaCachePublik();
      var latest = pub.latestLetter;
      ctx.data = pub;
      ctx.el.innerHTML =
        '<header class="topbar">' +
        '  <div class="flex items-center gap-3">' +
        '    <span style="color:var(--primary-container)">' + window.ikon('qr', 26) + '</span>' +
        '    <div><div class="h3">e-SURAT UMKM</div><div class="text-xs text-muted">v3.2.1 Digital Persuratan Terintegrasi</div></div>' +
        '  </div>' +
        '  <div class="flex items-center gap-2">' +
        '    <button type="button" class="btn btn-secondary btn-sm" id="btn-land-qr">' + window.ikon('qr', 16) + ' Cek QR</button>' +
        '    <a href="#/' + (window.Sesi.token ? 'dashboard' : 'login') + '" class="btn btn-primary btn-sm">' + (window.Sesi.token ? 'Buka Dashboard' : 'Masuk Admin') + '</a>' +
        '  </div>' +
        '</header>' +
        '<main style="max-width:1280px;margin:0 auto;padding:2rem 1rem;position:relative;z-index:1">' +
        '  <section class="grid grid-2 items-center gap-4 mb-6">' +
        '    <div>' +
        '      <span class="badge badge-cyan mb-3">Sistem Manajemen Persuratan &amp; Arsip Digital</span>' +
        '      <h1 class="h1 mb-3">Kelola Persuratan, Kontrak &amp; Arsip Digital dengan Akurasi 100%</h1>' +
        '      <p class="text-muted mb-4">Penomoran otomatis bebas duplikasi untuk 20 jenis dokumen bisnis, pencatatan E-Faktur Coretax, Radar Tenggat bertingkat H-90 s/d H-7, dan verifikasi keaslian QR Code secara instan.</p>' +
        '      <div class="flex flex-wrap gap-3">' +
        '        <a href="#/' + (window.Sesi.token ? 'dashboard' : 'login') + '" class="btn btn-primary">Mulai Sekarang</a>' +
        '        <button type="button" class="btn btn-secondary" id="btn-hero-qr">' + window.ikon('search', 16) + ' Verifikasi QR Surat</button>' +
        '      </div>' +
        '    </div>' +
        '    <div>' +
        (window.Panggung3D ? window.Panggung3D.renderHTML(pub) : '') +
        '    </div>' +
        '  </section>' +
        '  <section class="glass-card cyan-glow p-5 mb-6">' +
        '    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">' +
        '      <div>' +
        '        <div class="text-xs text-muted">NOMOR SURAT TERAKHIR TERBIT (LIVE)</div>' +
        '        <div class="h2 font-mono" id="pub-latest-no" style="color:var(--primary)">' + window.esc(latest ? latest.nomorSurat : 'Memuat nomor terbaru...') + '</div>' +
        '      </div>' +
        '      <div class="text-sm text-muted" id="pub-latest-meta">' + (latest ? 'Jenis: ' + window.esc(latest.kodeJenis) + ' &bull; Terbit: ' + window.esc(window.fmtTgl ? window.fmtTgl(latest.tanggalSurat) : latest.tanggalSurat) : 'Siap menerbitkan nomor global') + '</div>' +
        '    </div>' +
        '    <div class="grid grid-4 gap-3">' +
        '      <div class="glass-card p-3"><div class="text-xs text-muted">Surat Masuk</div><div class="h2" id="pub-stat-sm">' + (pub.stats.suratMasuk || 0) + '</div></div>' +
        '      <div class="glass-card p-3"><div class="text-xs text-muted">Surat Keluar Terbit</div><div class="h2" id="pub-stat-sk" style="color:var(--primary)">' + (pub.stats.suratKeluar || 0) + '</div></div>' +
        '      <div class="glass-card p-3"><div class="text-xs text-muted">Kontrak Aktif</div><div class="h2" id="pub-stat-kk" style="color:var(--tertiary)">' + (pub.stats.kontrakAktif || 0) + '</div></div>' +
        '      <div class="glass-card p-3"><div class="text-xs text-muted">Radar Tenggat</div><div class="h2" id="pub-stat-rd" style="color:var(--amber)">' + (pub.stats.radarCount || 0) + '</div></div>' +
        '    </div>' +
        '  </section>' +
        '  <section class="grid grid-4 mb-6">' +
        '    <div class="glass-card glass-card-hover p-5"><div class="mb-2" style="color:var(--primary)">' + window.ikon('send', 22) + '</div><h3 class="h3 mb-2">20 Jenis Dokumen Terstandar</h3><p class="text-sm text-muted">Sistem penomoran otomatis terpusat untuk menjamin setiap nomor surat unik dan bebas duplikasi.</p></div>' +
        '    <div class="glass-card glass-card-hover p-5"><div class="mb-2" style="color:var(--tertiary)">' + window.ikon('qr', 22) + '</div><h3 class="h3 mb-2">Verifikasi QR Publik</h3><p class="text-sm text-muted">Verifikasi keaslian berbasis QR Code dengan perlindungan privasi penuh tanpa mengekspos dokumen internal.</p></div>' +
        '    <div class="glass-card glass-card-hover p-5"><div class="mb-2" style="color:var(--amber)">' + window.ikon('radar', 22) + '</div><h3 class="h3 mb-2">Radar Tenggat H-7</h3><p class="text-sm text-muted">Peringatan bertingkat H-90, H-60, H-30, dan H-7 untuk pemantauan jatuh tempo kontrak &amp; arsip penting.</p></div>' +
        '    <div class="glass-card glass-card-hover p-5"><div class="mb-2" style="color:var(--secondary)">' + window.ikon('receipt', 22) + '</div><h3 class="h3 mb-2">E-Faktur &amp; Kontrak</h3><p class="text-sm text-muted">Pencatatan E-Faktur Coretax otomatis (DPP &amp; PPN 12%), validasi kontrak tahunan, dan arsip digital terenkripsi.</p></div>' +
        '  </section>' +
        '  <footer class="text-center text-xs text-muted p-4" style="border-top:1px solid var(--border-subtle)">' +
        '    &copy; 2026 e-SURAT UMKM v3.2.1 &bull; Sistem Persuratan &amp; Arsip Digital Terverifikasi' +
        '  </footer>' +
        '</main>';
    },
    afterRender: function (ctx) {
      var b1 = document.getElementById('btn-land-qr');
      var b2 = document.getElementById('btn-hero-qr');
      if (b1) b1.onclick = function () { window.bukaModalVerifikasi(); };
      if (b2) b2.onclick = function () { window.bukaModalVerifikasi(); };
      if (window.Panggung3D) window.Panggung3D.pasang(ctx && ctx.data);
      window.API.panggil('getPublicDashboard', {}, { diam: true }).then(function (livePub) {
        if (!livePub || (ctx && ctx.basi())) return;
        try { localStorage.setItem('esurat_pub_cache', JSON.stringify(livePub)); } catch (e) { }
        perbaruiStatistikPublik(livePub);
      }).catch(function () { });
    }
  });

  // 2. HALAMAN VERIFIKASI QR KHUSUS (#/verifikasi atau ?v=KODE)
  window.Router.daftar('verifikasi', {
    publik: true,
    render: function (ctx) {
      var code = (ctx.q && ctx.q.code) || '';
      var backTarget = window.Sesi.token ? 'dashboard' : 'landing';
      var backLabel = window.Sesi.token ? 'Kembali ke Dashboard' : 'Kembali ke Beranda';
      ctx.el.innerHTML =
        '<div style="max-width:640px;margin:3rem auto;padding:0 1rem;position:relative;z-index:1">' +
        '  <div class="mb-4"><a href="#/' + backTarget + '" class="btn btn-secondary btn-sm">' + window.ikon('arrowLeft', 16) + ' ' + backLabel + '</a></div>' +
        '  <div class="glass-card cyan-glow p-6">' +
        '    <div class="flex items-center gap-3 mb-4"><span style="color:var(--primary-container)">' + window.ikon('qr', 28) + '</span><div><h1 class="h2">Verifikasi Keaslian Dokumen</h1><p class="text-xs text-muted">Privasi Terjaga — Hanya menampilkan 5 field identitas resmi</p></div></div>' +
        '    <div class="flex gap-2 mb-4">' +
        '      <input id="verif-code-input" class="form-control font-mono" placeholder="Masukkan kode 10 digit..." value="' + window.esc(code) + '" />' +
        '      <button type="button" class="btn btn-primary" id="btn-verif-go">Periksa</button>' +
        '    </div>' +
        '    <div id="verif-page-result">' + ((window.CONFIG && window.CONFIG.USE_MOCK) ? '<p class="text-sm text-muted">Contoh kode demo: <button type="button" class="btn btn-secondary btn-sm" id="btn-fill-demo-qr">A1B2C3D4E5</button></p>' : '<p class="text-sm text-muted">Masukkan 10 digit kode verifikasi yang tertera di bawah QR Code surat resmi.</p>') + '</div>' +
        '  </div>' +
        '</div>';
    },
    afterRender: function (ctx) {
      var inp = document.getElementById('verif-code-input');
      var resBox = document.getElementById('verif-page-result');
      function runVerify() {
        var c = inp.value.trim();
        if (!c) return;
        resBox.innerHTML = '<div class="text-sm text-muted">Memverifikasi kode...</div>';
        window.T('verifyQRCode', { code: c }).then(function (r) {
          if (r.status === 'INVALID' || !r.fields) {
            resBox.innerHTML = '<div class="glass-card p-4" style="border-color:var(--error)"><span class="badge badge-red mb-2">TIDAK VALID</span><p class="text-sm">Kode tidak terdaftar pada sistem e-SURAT UMKM.</p></div>';
            return;
          }
          var badge = r.status === 'TERBIT' ? '<span class="badge badge-emerald mb-2">VALID &amp; RESMI (TERBIT)</span>' : '<span class="badge badge-amber mb-2">DITARIK (VOID)</span>';
          resBox.innerHTML =
            '<div class="glass-card p-4" style="border-color:' + (r.status === 'TERBIT' ? 'var(--emerald)' : 'var(--amber)') + '">' +
            badge +
            (r.alasanPublik ? '<div class="text-sm mb-3" style="color:var(--amber)">Alasan Penarikan: ' + window.esc(r.alasanPublik) + '</div>' : '') +
            '<div class="grid gap-2 text-sm">' +
            '  <div><span class="text-muted">1. Nomor Surat:</span> <b class="font-mono">' + window.esc(r.fields.nomorSurat) + '</b></div>' +
            '  <div><span class="text-muted">2. Perihal:</span> ' + window.esc(r.fields.perihal) + '</div>' +
            '  <div><span class="text-muted">3. Kepada:</span> ' + window.esc(r.fields.kepada) + '</div>' +
            '  <div><span class="text-muted">4. Tanggal Surat:</span> ' + window.esc(r.fields.tanggalSurat) + '</div>' +
            '  <div><span class="text-muted">5. Penandatangan:</span> ' + window.esc(r.fields.penandatangan) + '</div>' +
            '</div></div>';
        }).catch(function (e) { resBox.innerHTML = '<div class="text-sm" style="color:var(--error)">' + window.esc(e.message) + '</div>'; });
      }
      document.getElementById('btn-verif-go').onclick = runVerify;
      var demoBtn = document.getElementById('btn-fill-demo-qr');
      if (demoBtn) demoBtn.onclick = function () { inp.value = 'A1B2C3D4E5'; runVerify(); };
      if (ctx.q && ctx.q.code) runVerify();
    }
  });

  // 3. HALAMAN LOGIN
  window.Router.daftar('login', {
    publik: true,
    render: function (ctx) {
      ctx.el.innerHTML =
        '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:1rem;position:relative;z-index:1">' +
        '  <div class="glass-card cyan-glow p-6" style="width:100%;max-width:440px">' +
        '    <div class="flex items-center justify-between mb-6">' +
        '      <div class="flex items-center gap-3">' +
        '        <span style="color:var(--primary-container)">' + window.ikon('lock', 26) + '</span>' +
        '        <div><h1 class="h2">Masuk ke Sistem</h1><p class="text-xs text-muted">e-SURAT UMKM v3.2.1 &bull; ' + ((window.CONFIG && !window.CONFIG.USE_MOCK && window.CONFIG.GAS_API_URL) ? '<span style="color:var(--tertiary)">Server Aktif</span>' : '<span style="color:var(--amber)">Mode Demo Lokal</span>') + '</p></div>' +
        '      </div>' +
        '      <a href="#/' + (window.Sesi.token ? 'dashboard' : 'landing') + '" class="btn btn-secondary btn-sm">' + (window.Sesi.token ? 'Dashboard' : 'Beranda') + '</a>' +
        '    </div>' +
        '    <form id="login-form">' +
        '      <div class="form-group"><label class="form-label" for="login-user">Username</label><input id="login-user" class="form-control" required autocomplete="username" placeholder="Masukkan username Anda" /></div>' +
        '      <div class="form-group"><label class="form-label" for="login-pass">Password</label>' +
        '        <div style="position:relative">' +
        '          <input id="login-pass" type="password" class="form-control" style="padding-right:46px" required autocomplete="current-password" placeholder="Masukkan kata sandi" />' +
        '          <button type="button" id="btn-toggle-pass" aria-label="Lihat atau sembunyikan password" style="position:absolute;right:4px;top:50%;transform:translateY(-50%);background:none;border:none;color:var(--text-muted);cursor:pointer;min-width:40px;min-height:40px;display:flex;align-items:center;justify-content:center">' + window.ikon('eye', 18) + '</button>' +
        '        </div>' +
        '      </div>' +
        '      <div id="login-err" class="text-sm mb-3" style="color:var(--error)"></div>' +
        '      <button type="submit" class="btn btn-primary w-full" id="btn-login-submit">Masuk Sekarang</button>' +
        '    </form>' +
        '  </div>' +
        '</div>';
    },
    afterRender: function () {
      window.API.hangatkan('admin');
      var toggleBtn = document.getElementById('btn-toggle-pass');
      var passInp = document.getElementById('login-pass');
      if (toggleBtn && passInp) {
        toggleBtn.onclick = function () {
          var isHidden = passInp.type === 'password';
          passInp.type = isHidden ? 'text' : 'password';
          toggleBtn.style.color = isHidden ? 'var(--primary)' : 'var(--text-muted)';
        };
      }
      document.getElementById('login-form').onsubmit = function (e) {
        e.preventDefault();
        var btn = document.getElementById('btn-login-submit');
        var errBox = document.getElementById('login-err');
        var u = document.getElementById('login-user').value.trim();
        var p = document.getElementById('login-pass').value;
        btn.disabled = true; btn.textContent = 'Memproses...'; errBox.textContent = '';
        window.Sesi.masuk(u, p).then(function () {
          window.Toast.show('Selamat datang kembali, ' + window.Sesi.me.nama + '.', 'success');
          window.Router.go('dashboard');
        }).catch(function (err) {
          btn.disabled = false; btn.textContent = 'Masuk Sekarang';
          errBox.textContent = err.message || 'Login gagal. Periksa kembali username dan kata sandi Anda.';
        });
      };
    }
  });
})();
