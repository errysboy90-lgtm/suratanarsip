// ============================================================================
// MODUL STITCH: Admin Dashboard (Sesuai Referensi Stitch v3.2.1)
// 4 Quick Actions + 5 KPI Cards + Dynamic SVG Area Chart + Penjadwalan + Radar
// ============================================================================
(function () {
  function svgTrendChart(tren) {
    var days = (tren && tren.labels && tren.labels.length) ? tren.labels : ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    var sm = (tren && tren.sm && tren.sm.length) ? tren.sm : [0, 0, 0, 0, 0, 0, 0];
    var sk = (tren && tren.sk && tren.sk.length) ? tren.sk : [0, 0, 0, 0, 0, 0, 0];
    var rawMax = Math.max.apply(null, sm.concat(sk));
    var maxVal = Math.max(3, Math.ceil(rawMax / 3) * 3);
    var step = maxVal / 3;

    var w = 800, h = 215, left = 48, right = 770, top = 20, bottom = 172;
    var spanX = (right - left) / Math.max(1, days.length - 1);

    function coords(arr) {
      return arr.map(function (v, i) {
        var x = left + i * spanX;
        var y = bottom - (v / maxVal) * (bottom - top);
        return { x: x, y: y, v: v };
      });
    }

    var cSm = coords(sm), cSk = coords(sk);
    function linePath(cs) {
      return cs.map(function (p, i) { return (i === 0 ? 'M ' : 'L ') + p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join(' ');
    }
    function areaPath(cs) {
      if (!cs.length) return '';
      return linePath(cs) + ' L ' + cs[cs.length - 1].x.toFixed(1) + ' ' + bottom + ' L ' + cs[0].x.toFixed(1) + ' ' + bottom + ' Z';
    }
    function dots(cs, stroke) {
      return cs.map(function (p) {
        return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="4.5" fill="var(--surface)" stroke="' + stroke + '" stroke-width="2.5"><title>' + p.v + '</title></circle>';
      }).join('');
    }

    var yTicks = [0, step, step * 2, maxVal].map(function (val, idx) {
      var y = bottom - (idx / 3) * (bottom - top);
      var dash = idx === 0 ? '' : ' stroke-dasharray="4 4"';
      return '<line x1="' + left + '" x2="' + right + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="var(--outline-variant)" stroke-opacity="0.7"' + dash + '/>' +
        '<text x="14" y="' + (y + 4).toFixed(1) + '" fill="var(--text-muted)" font-size="11">' + Math.round(val) + '</text>';
    }).join('');

    var xLabels = days.map(function (d, i) {
      var x = left + i * spanX;
      var isLast = i === days.length - 1;
      return '<text x="' + x.toFixed(1) + '" y="198" fill="' + (isLast ? 'var(--primary)' : 'var(--text-muted)') + '" font-weight="' + (isLast ? '600' : '400') + '" font-size="12" text-anchor="middle">' + d + '</text>';
    }).join('');

    return '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto;display:block">' +
      '<defs>' +
      '  <linearGradient id="cyanArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0284c7" stop-opacity="0.22"/><stop offset="100%" stop-color="#0284c7" stop-opacity="0"/></linearGradient>' +
      '  <linearGradient id="purpleArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7c3aed" stop-opacity="0.18"/><stop offset="100%" stop-color="#7c3aed" stop-opacity="0"/></linearGradient>' +
      '</defs>' +
      yTicks +
      '<path d="' + areaPath(cSm) + '" fill="url(#cyanArea)"/>' +
      '<path d="' + linePath(cSm) + '" fill="none" stroke="#0284c7" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + areaPath(cSk) + '" fill="url(#purpleArea)"/>' +
      '<path d="' + linePath(cSk) + '" fill="none" stroke="#7c3aed" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      dots(cSm, '#0284c7') +
      dots(cSk, '#7c3aed') +
      xLabels +
      '</svg>';
  }

  window.Router.daftar('dashboard', {
    muat: function () { return [['dash.data', {}]]; },
    render: function (ctx) {
      return window.Q('dash.data', {}).then(function (d) {
        if (ctx.basi()) return;
        var k = d.kpi || {};
        var me = window.Sesi.me || {};
        var boot = window.Sesi.boot || {};
        var perusahaan = (boot.perusahaan && (boot.perusahaan.kodePerusahaan || boot.perusahaan.namaPerusahaan)) || 'PT ABC';
        var isStaff = me.role === 'STAFF';

        var logRows = (d.recentLogs || []).slice(0, 7).map(function (l) {
          var init = String(l.username || 'SY').slice(0, 2).toUpperCase();
          var tgl = window.formatWib ? window.formatWib(l.timestamp) : String(l.timestamp || '').replace('T', ' ').slice(0, 16);
          return '<div class="flex items-center justify-between gap-3 p-3" style="border-bottom:1px solid rgba(148,163,184,0.12)">' +
            '<div class="flex items-center gap-3" style="min-width:0">' +
            '  <div class="flex items-center justify-center font-mono text-xs" style="width:38px;height:38px;border-radius:999px;background:rgba(0,212,255,0.16);border:1px solid rgba(0,212,255,0.35);color:var(--primary);flex-shrink:0"><b>' + window.esc(init) + '</b></div>' +
            '  <div style="min-width:0"><div class="text-sm" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><b>' + window.esc(l.details || l.modul) + '</b></div><div class="text-xs text-muted">' + window.esc(tgl) + '</div></div>' +
            '</div>' +
            '<span class="badge badge-cyan">' + window.esc(l.action) + '</span>' +
            '</div>';
        }).join('') || '<p class="text-sm text-muted">Belum ada aktivitas terjadwal terbaru.</p>';

        var radarRows = (d.radarWidget || []).slice(0, 7).map(function (r) {
          var isExpired = r.sisaHari < 0;
          var isUrgent = r.sisaHari <= 7;
          var badge = isUrgent ? 'badge-red' : 'badge-purple';
          var badgeText = isExpired ? 'EXPIRED' : ('H-' + r.sisaHari);
          var tempoText = isExpired ? ('Berakhir ' + Math.abs(r.sisaHari) + ' Hari Lalu') : (r.sisaHari === 0 ? 'Jatuh Tempo Hari Ini!' : ('Jatuh Tempo: ' + r.sisaHari + ' Hari Lagi'));
          var cardStyle = isExpired
            ? 'background:#B22222;border-color:#B22222;color:#ffffff'
            : ('border-color:' + (isUrgent ? 'rgba(255,180,171,0.4)' : 'rgba(208,188,255,0.35)'));
          var badgeInline = isExpired ? 'background:rgba(0,0,0,0.28);color:#ffffff;border-color:#ffffff' : '';
          var tempoColor = isExpired ? '#ffffff' : (isUrgent ? 'var(--error)' : 'var(--text-muted)');
          var titleStyle = isExpired ? 'color:#ffffff;' : '';
          var btnStyle = isExpired ? 'background:rgba(0,0,0,0.28);color:#ffffff;border-color:#ffffff' : '';
          var fallbackRoute = r.sumber === 'KONTRAK_KELUAR' ? '#/kontrak-keluar' : r.sumber === 'KONTRAK_MASUK' ? '#/kontrak-masuk' : '#/arsip-radar';
          var viewHref = r.scanUrl ? window.esc(r.scanUrl) : fallbackRoute;
          var viewTarget = r.scanUrl ? ' target="_blank" rel="noopener"' : '';
          return '<div class="p-3 glass-card mb-2 flex items-center justify-between gap-3" style="' + cardStyle + '">' +
            '<div style="min-width:0"><div class="flex items-center gap-2 mb-1"><span class="badge ' + badge + '" style="' + badgeInline + '">' + badgeText + '</span><span class="text-xs" style="color:' + tempoColor + ';font-weight:' + (isExpired ? '700' : '400') + '">' + tempoText + '</span></div>' +
            '<div class="text-sm" style="' + titleStyle + 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><b>' + window.esc(r.judul) + '</b></div></div>' +
            '<a href="' + viewHref + '"' + viewTarget + ' class="btn btn-secondary btn-sm" style="' + btnStyle + '">View</a>' +
            '</div>';
        }).join('') || '<p class="text-sm text-muted">Tidak ada tenggat mendesak dalam 90 hari.</p>';

        ctx.el.innerHTML =
          '<div class="grid grid-4 gap-3 mb-6">' +
          '  <a href="#/surat-masuk-form" class="btn btn-gradient">+ Tambah Surat Masuk</a>' +
          (!isStaff ? '<a href="#/surat-keluar-form" class="btn btn-secondary">' + window.ikon('send', 16) + ' Terbitkan Surat Keluar</a>' : '') +
          (!isStaff ? '<a href="#/efaktur-form" class="btn btn-secondary">' + window.ikon('upload', 16) + ' Upload E-Faktur</a>' : '') +
          (!isStaff ? '<a href="#/kontrak-keluar-form" class="btn btn-secondary">' + window.ikon('contract', 16) + ' Input Kontrak</a>' : '') +
          '</div>' +

          '<div class="grid grid-6 gap-3 mb-6">' +
          '  <div class="glass-card cyan-glow p-5"><div class="flex items-center justify-between mb-3"><span style="padding:8px;border-radius:8px;background:rgba(29,78,216,0.12);color:var(--primary);display:inline-flex">' + window.ikon('inbox', 20) + '</span><span class="badge badge-emerald">Aktif</span></div><div class="h1">' + (k.suratMasuk || 0) + '</div><div class="text-xs text-muted mt-1">Total Surat Masuk</div></div>' +
          '  <div class="glass-card purple-glow p-5"><div class="flex items-center justify-between mb-3"><span style="padding:8px;border-radius:8px;background:rgba(109,40,217,0.12);color:var(--secondary);display:inline-flex">' + window.ikon('send', 20) + '</span><span class="badge badge-emerald">Draf: ' + (k.suratKeluarDraf || 0) + '</span></div><div class="h1">' + (k.suratKeluarTerbit || 0) + '</div><div class="text-xs text-muted mt-1">Total Surat Keluar Terbit</div></div>' +
          '  <div class="glass-card cyan-glow p-5"><div class="flex items-center justify-between mb-3"><span style="padding:8px;border-radius:8px;background:rgba(29,78,216,0.12);color:var(--primary);display:inline-flex">' + window.ikon('contract', 20) + '</span><span class="badge badge-cyan">Keluar</span></div><div class="h1">' + (k.kontrakKeluarAktif || 0) + '</div><div class="text-xs text-muted mt-1">Kontrak Keluar Aktif</div></div>' +
          '  <div class="glass-card purple-glow p-5"><div class="flex items-center justify-between mb-3"><span style="padding:8px;border-radius:8px;background:rgba(109,40,217,0.12);color:var(--secondary);display:inline-flex">' + window.ikon('check', 20) + '</span><span class="badge badge-purple">Masuk</span></div><div class="h1">' + (k.kontrakMasukAktif || 0) + '</div><div class="text-xs text-muted mt-1">Kontrak Masuk Aktif</div></div>' +
          '  <div class="glass-card cyan-glow p-5"><div class="flex items-center justify-between mb-3"><span style="padding:8px;border-radius:8px;background:rgba(29,78,216,0.12);color:var(--primary);display:inline-flex">' + window.ikon('receipt', 20) + '</span><span class="badge badge-cyan">Coretax</span></div><div class="h1">' + (k.efaktur || 0) + '</div><div class="text-xs text-muted mt-1">Total E-Faktur Keluar</div></div>' +
          '  <div class="glass-card error-glow p-5"><div class="flex items-center justify-between mb-3"><span style="padding:8px;border-radius:8px;background:rgba(178,34,34,0.14);color:var(--error);display:inline-flex">' + window.ikon('radar', 20) + '</span><span class="badge badge-red">Darurat</span></div><div class="h1" style="color:var(--error)">' + (k.radarUrgent || 0) + ' H-7</div><div class="text-xs text-muted mt-1">Radar Tenggat Alert</div></div>' +
          '</div>' +

          '<div class="glass-card cyan-glow p-6 mb-6">' +
          '  <div class="flex flex-wrap items-center justify-between gap-3 mb-4">' +
          '    <div><h2 class="h2">Tren Surat Masuk vs Keluar (7 Hari)</h2><p class="text-xs text-muted">Perbandingan volume korespondensi harian ' + window.esc(perusahaan) + '</p></div>' +
          '    <div class="flex items-center gap-4 text-xs text-muted"><span><span style="color:#0284c7">&bull;</span> Surat Masuk</span><span><span style="color:#7c3aed">&bull;</span> Surat Keluar</span></div>' +
          '  </div>' +
          svgTrendChart(d.tren7Hari) +
          '</div>' +

          '<div class="grid grid-12 gap-4">' +
          '  <div class="glass-card p-5 col-span-7"><div class="flex items-center justify-between mb-3"><h3 class="h3">Penjadwalan &amp; Aktivitas Terbaru</h3>' + (me.role === 'SUPER_ADMIN' ? '<a href="#/log-aktivitas" class="text-xs" style="color:var(--primary)">Lihat Semua</a>' : '') + '</div>' + logRows + '</div>' +
          (!isStaff
            ? '<div class="glass-card error-glow p-5 col-span-5"><div class="flex items-center justify-between mb-3"><h3 class="h3">Radar Tenggat (H-7 Darurat)</h3><span class="badge badge-red">' + (k.radarUrgent || 0) + ' Mendesak</span></div>' + radarRows + '</div>'
            : '<div class="glass-card p-5 col-span-5"><h3 class="h3 mb-2">Akses Staff</h3><p class="text-sm text-muted">Anda dapat mencatat Surat Masuk baru beserta upload scan dan memantau daftar dokumen secara read-only.</p></div>') +
          '</div>';
      });
    }
  });
})();
