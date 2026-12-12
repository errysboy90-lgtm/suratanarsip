// ============================================================================
// MODUL STITCH: Admin Dashboard (5 KPI + SVG Tren Chart + Radar Widget + Quick Actions)
// ============================================================================
(function () {
  function svgTrendChart() {
    // Grafik SVG murni tanpa pustaka eksternal (Turbo2 §4.7)
    var days = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    var sm = [4, 7, 5, 9, 6, 3, 8];
    var sk = [3, 5, 8, 6, 10, 4, 7];
    var w = 520, h = 150, padX = 28, padY = 18;
    function pts(arr) {
      return arr.map(function (v, i) {
        var x = padX + (i * (w - padX * 2) / (arr.length - 1));
        var y = h - padY - (v / 12) * (h - padY * 2);
        return x.toFixed(1) + ',' + y.toFixed(1);
      }).join(' ');
    }
    var labels = days.map(function (d, i) {
      var x = padX + (i * (w - padX * 2) / (days.length - 1));
      return '<text x="' + x + '" y="' + (h - 2) + '" fill="#859398" font-size="11" text-anchor="middle">' + d + '</text>';
    }).join('');
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto;display:block">' +
      '<polyline fill="none" stroke="#00d4ff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="' + pts(sm) + '"/>' +
      '<polyline fill="none" stroke="#8b5cf6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="' + pts(sk) + '"/>' +
      labels + '</svg>';
  }

  window.Router.daftar('dashboard', {
    muat: function () { return [['dash.data', {}]]; },
    render: function (ctx) {
      return window.Q('dash.data', {}).then(function (d) {
        if (ctx.basi()) return;
        var k = d.kpi || {};
        var me = window.Sesi.me || {};
        var isStaff = me.role === 'STAFF';
        var radarRows = (d.radarWidget || []).map(function (r) {
          var badge = r.sisaHari <= 7 ? 'badge-red' : r.sisaHari <= 30 ? 'badge-amber' : 'badge-cyan';
          return '<div class="flex items-center justify-between p-3 glass-card mb-2">' +
            '<div><div class="text-sm"><b>' + window.esc(r.judul) + '</b></div><div class="text-xs text-muted font-mono">' + window.esc(r.nomor) + ' &bull; ' + window.esc(r.sumber.replace('_', ' ')) + '</div></div>' +
            '<span class="badge ' + badge + '">H-' + r.sisaHari + '</span></div>';
        }).join('') || '<p class="text-sm text-muted">Tidak ada tenggat mendesak dalam 90 hari.</p>';

        ctx.el.innerHTML =
          '<div class="flex flex-wrap items-center justify-between gap-3 mb-6">' +
          '  <div><h1 class="h1">Dashboard Operasional</h1><p class="text-sm text-muted">Ringkasan persuratan, kontrak &amp; radar tenggat real-time</p></div>' +
          '  <div class="flex flex-wrap gap-2">' +
          '    <a href="#/surat-masuk-form" class="btn btn-primary btn-sm">' + window.ikon('plus', 16) + ' Surat Masuk</a>' +
          (!isStaff ? '<a href="#/surat-keluar-form" class="btn btn-secondary btn-sm">' + window.ikon('send', 16) + ' Buat Surat Keluar</a>' : '') +
          (!isStaff ? '<a href="#/efaktur-form" class="btn btn-secondary btn-sm">' + window.ikon('upload', 16) + ' Upload E-Faktur</a>' : '') +
          '  </div>' +
          '</div>' +
          '<div class="grid grid-4 mb-6">' +
          '  <div class="glass-card glass-card-hover p-5"><div class="text-xs text-muted mb-1">SURAT MASUK</div><div class="h1" style="color:var(--primary)">' + (k.suratMasuk || 0) + '</div><div class="text-xs text-muted mt-2">Total tercatat</div></div>' +
          '  <div class="glass-card glass-card-hover p-5"><div class="text-xs text-muted mb-1">SURAT KELUAR TERBIT</div><div class="h1" style="color:var(--tertiary)">' + (k.suratKeluarTerbit || 0) + '</div><div class="text-xs text-muted mt-2">Draf: ' + (k.suratKeluarDraf || 0) + '</div></div>' +
          '  <div class="glass-card glass-card-hover p-5"><div class="text-xs text-muted mb-1">KONTRAK AKTIF (K/M)</div><div class="h1" style="color:var(--secondary)">' + ((k.kontrakKeluarAktif || 0) + (k.kontrakMasukAktif || 0)) + '</div><div class="text-xs text-muted mt-2">Keluar: ' + (k.kontrakKeluarAktif || 0) + ' &bull; Masuk: ' + (k.kontrakMasukAktif || 0) + '</div></div>' +
          '  <div class="glass-card glass-card-hover p-5"><div class="text-xs text-muted mb-1">E-FAKTUR &amp; BA</div><div class="h1" style="color:var(--amber)">' + ((k.efaktur || 0) + (k.beritaAcara || 0)) + '</div><div class="text-xs text-muted mt-2">E-Faktur: ' + (k.efaktur || 0) + ' &bull; BA: ' + (k.beritaAcara || 0) + '</div></div>' +
          '</div>' +
          '<div class="grid grid-2 gap-4 mb-6">' +
          '  <div class="glass-card p-5"><div class="flex items-center justify-between mb-3"><h3 class="h3">Tren Surat Masuk vs Keluar (7 Hari)</h3><div class="text-xs text-muted"><span style="color:var(--primary-container)">&bull; Masuk</span> &nbsp;<span style="color:var(--secondary-accent)">&bull; Keluar</span></div></div>' + svgTrendChart() + '</div>' +
          (!isStaff
            ? '<div class="glass-card p-5"><div class="flex items-center justify-between mb-3"><h3 class="h3">Radar Tenggat (H-7 s/d H-90)</h3><a href="#/arsip-radar" class="text-xs" style="color:var(--primary)">Lihat Semua &rarr;</a></div>' + radarRows + '</div>'
            : '<div class="glass-card p-5"><h3 class="h3 mb-2">Akses Staff</h3><p class="text-sm text-muted">Anda dapat mencatat Surat Masuk baru beserta upload scan dan memantau daftar dokumen secara read-only.</p></div>') +
          '</div>';
      });
    }
  });
})();
