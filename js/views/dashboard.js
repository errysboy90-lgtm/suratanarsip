// ============================================================================
// MODUL STITCH: Admin Dashboard (Sesuai Referensi Stitch v3.2.1)
// Animated KPI Counter + Interactive Sparkline Tooltip + Activity Heatmap +
// Filter Chip Transition + Status Pulse Dot
// ============================================================================
(function () {
  var BULAN_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var HARI_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  function wibTodayDate() {
    return new Date(Date.now() + 7 * 3600000);
  }

  function isoDateFromOffset(daysBack) {
    var d = new Date(wibTodayDate().getTime() - daysBack * 86400000);
    return d.toISOString().slice(0, 10);
  }

  function formatLabelTgl(iso) {
    var parts = String(iso || '').split('-');
    if (parts.length !== 3) return iso;
    var dt = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
    return HARI_ID[dt.getUTCDay()] + ', ' + Number(parts[2]) + ' ' + BULAN_ID[Number(parts[1]) - 1] + ' ' + parts[0];
  }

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
    function dots(cs, stroke, cls) {
      return cs.map(function (p, idx) {
        return '<circle class="spark-dot ' + cls + '" data-idx="' + idx + '" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="4.5" fill="var(--surface)" stroke="' + stroke + '" stroke-width="2.5"></circle>';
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
      return '<text x="' + x.toFixed(1) + '" y="198" fill="' + (isLast ? 'var(--primary)' : 'var(--text-muted)') + '" font-weight="' + (isLast ? '600' : '400') + '" font-size="12" text-anchor="middle">' + window.esc(d) + '</text>';
    }).join('');

    var hitRects = days.map(function (d, i) {
      var cx = left + i * spanX;
      var rw = spanX;
      var rx = Math.max(left - rw / 2, cx - rw / 2);
      return '<rect class="spark-hit" data-idx="' + i + '" data-day="' + window.esc(d) + '" data-sm="' + (sm[i] || 0) + '" data-sk="' + (sk[i] || 0) + '" data-cx="' + cx.toFixed(1) + '" data-ysm="' + cSm[i].y.toFixed(1) + '" data-ysk="' + cSk[i].y.toFixed(1) + '" x="' + rx.toFixed(1) + '" y="' + top + '" width="' + rw.toFixed(1) + '" height="' + (bottom - top + 16) + '" />';
    }).join('');

    return '<div class="spark-wrap" id="dash-spark-wrap">' +
      '<div class="spark-tooltip" id="dash-spark-tip" role="status" aria-live="polite"></div>' +
      '<svg class="spark-svg" viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto;display:block">' +
      '<defs>' +
      '  <linearGradient id="cyanArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0284c7" stop-opacity="0.22"/><stop offset="100%" stop-color="#0284c7" stop-opacity="0"/></linearGradient>' +
      '  <linearGradient id="purpleArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7c3aed" stop-opacity="0.18"/><stop offset="100%" stop-color="#7c3aed" stop-opacity="0"/></linearGradient>' +
      '</defs>' +
      yTicks +
      '<line id="spark-guide" x1="0" x2="0" y1="' + top + '" y2="' + bottom + '" stroke="var(--primary)" stroke-width="1.5" stroke-dasharray="3 3" opacity="0" />' +
      '<g class="spark-series" id="spark-series-sm">' +
      '  <path d="' + areaPath(cSm) + '" fill="url(#cyanArea)"/>' +
      '  <path d="' + linePath(cSm) + '" fill="none" stroke="#0284c7" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      dots(cSm, '#0284c7', 'spark-dot-sm') +
      '</g>' +
      '<g class="spark-series" id="spark-series-sk">' +
      '  <path d="' + areaPath(cSk) + '" fill="url(#purpleArea)"/>' +
      '  <path d="' + linePath(cSk) + '" fill="none" stroke="#7c3aed" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      dots(cSk, '#7c3aed', 'spark-dot-sk') +
      '</g>' +
      '<circle id="spark-halo-sm" cx="0" cy="0" r="9" fill="#0284c7" opacity="0" style="pointer-events:none" />' +
      '<circle id="spark-halo-sk" cx="0" cy="0" r="9" fill="#7c3aed" opacity="0" style="pointer-events:none" />' +
      xLabels +
      hitRects +
      '</svg>' +
      '</div>';
  }

  function buildHeatmapSeed(d) {
    var counts = {};
    var tren = (d && d.tren7Hari) || {};
    var sm = tren.sm || [], sk = tren.sk || [];
    for (var i = 0; i < 7; i++) {
      var iso = isoDateFromOffset(6 - i);
      counts[iso] = (counts[iso] || 0) + Number(sm[i] || 0) + Number(sk[i] || 0);
    }
    (d && d.recentLogs || []).forEach(function (l) {
      var ts = String(l.timestamp || '');
      if (ts.length >= 10) {
        var isoLog = ts.slice(0, 10);
        if (!counts[isoLog]) counts[isoLog] = 1;
      }
    });
    return counts;
  }

  function heatmapLevel(val, maxVal) {
    if (!val || val <= 0) return 0;
    if (maxVal <= 1) return 2;
    var ratio = val / maxVal;
    if (ratio <= 0.25) return 1;
    if (ratio <= 0.55) return 2;
    if (ratio <= 0.80) return 3;
    return 4;
  }

  function renderHeatmapHTML(counts) {
    var cells = [];
    var total = 0;
    var maxVal = 0;
    for (var i = 34; i >= 0; i--) {
      var iso = isoDateFromOffset(i);
      var v = Number(counts[iso] || 0);
      total += v;
      if (v > maxVal) maxVal = v;
      cells.push({ iso: iso, val: v, label: formatLabelTgl(iso) });
    }
    var gridHtml = cells.map(function (c) {
      var lv = heatmapLevel(c.val, maxVal);
      return '<div class="hm-cell hm-l' + lv + '" data-iso="' + c.iso + '" data-val="' + c.val + '" data-label="' + window.esc(c.label) + '" tabindex="0" aria-label="' + window.esc(c.label + ': ' + c.val + ' aktivitas') + '"></div>';
    }).join('');
    return {
      total: total,
      maxVal: maxVal,
      html:
        '<div class="hm-wrap" id="dash-hm-wrap">' +
        '  <div class="hm-tooltip" id="dash-hm-tip" role="status" aria-live="polite"></div>' +
        '  <div class="hm-day-labels"><span>H-6</span><span>H-5</span><span>H-4</span><span>H-3</span><span>H-2</span><span>H-1</span><span>Hari Ini</span></div>' +
        '  <div class="hm-grid" id="dash-hm-grid">' + gridHtml + '</div>' +
        '  <div class="hm-legend">' +
        '    <span>Sepi</span>' +
        '    <span class="hm-swatch hm-l0"></span>' +
        '    <span class="hm-swatch hm-l1"></span>' +
        '    <span class="hm-swatch hm-l2"></span>' +
        '    <span class="hm-swatch hm-l3"></span>' +
        '    <span class="hm-swatch hm-l4"></span>' +
        '    <span>Ramai</span>' +
        '  </div>' +
        '</div>'
    };
  }

  function animateKpiCounters() {
    var els = document.querySelectorAll('.kpi-num[data-target]');
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    els.forEach(function (el) {
      var target = Number(el.dataset.target || 0);
      var suffix = el.dataset.suffix || '';
      if (reduced || !window.requestAnimationFrame || target <= 0) {
        el.textContent = target.toLocaleString('id-ID') + suffix;
        return;
      }
      var dur = 680;
      var start = null;
      function tick(ts) {
        if (!start) start = ts;
        var p = Math.min(1, (ts - start) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        var cur = Math.round(eased * target);
        el.textContent = cur.toLocaleString('id-ID') + suffix;
        if (p < 1) window.requestAnimationFrame(tick);
      }
      window.requestAnimationFrame(tick);
    });
  }

  function bindSparklineInteractions() {
    var wrap = document.getElementById('dash-spark-wrap');
    var tip = document.getElementById('dash-spark-tip');
    var guide = document.getElementById('spark-guide');
    var haloSm = document.getElementById('spark-halo-sm');
    var haloSk = document.getElementById('spark-halo-sk');
    if (!wrap || !tip) return;

    var mode = 'ALL';
    var serSm = document.getElementById('spark-series-sm');
    var serSk = document.getElementById('spark-series-sk');

    document.querySelectorAll('.dash-trend-chip').forEach(function (btn) {
      btn.onclick = function () {
        mode = btn.dataset.mode || 'ALL';
        document.querySelectorAll('.dash-trend-chip').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
        if (serSm) serSm.classList.toggle('dimmed', mode === 'SK');
        if (serSk) serSk.classList.toggle('dimmed', mode === 'SM');
      };
    });

    function showTip(rect) {
      var idx = rect.dataset.idx;
      var day = rect.dataset.day;
      var smVal = Number(rect.dataset.sm || 0);
      var skVal = Number(rect.dataset.sk || 0);
      var cx = Number(rect.dataset.cx || 0);
      var ysm = Number(rect.dataset.ysm || 0);
      var ysk = Number(rect.dataset.ysk || 0);

      if (guide) {
        guide.setAttribute('x1', cx);
        guide.setAttribute('x2', cx);
        guide.setAttribute('opacity', '0.85');
      }
      if (haloSm) {
        haloSm.setAttribute('cx', cx);
        haloSm.setAttribute('cy', ysm);
        haloSm.setAttribute('opacity', mode === 'SK' ? '0' : '0.24');
      }
      if (haloSk) {
        haloSk.setAttribute('cx', cx);
        haloSk.setAttribute('cy', ysk);
        haloSk.setAttribute('opacity', mode === 'SM' ? '0' : '0.24');
      }
      wrap.querySelectorAll('.spark-dot').forEach(function (dot) {
        dot.setAttribute('r', dot.dataset.idx === idx ? '6.5' : '4.5');
      });

      var total = (mode === 'SM' ? smVal : mode === 'SK' ? skVal : (smVal + skVal));
      tip.innerHTML =
        '<div style="font-weight:700;margin-bottom:4px;display:flex;justify-content:space-between;gap:12px"><span>Hari ' + window.esc(day) + '</span><span style="color:#7dd3fc">' + total + ' dok</span></div>' +
        (mode !== 'SK' ? '<div style="display:flex;justify-content:space-between;gap:12px"><span><span style="color:#38bdf8">&bull;</span> Surat Masuk</span><b>' + smVal + '</b></div>' : '') +
        (mode !== 'SM' ? '<div style="display:flex;justify-content:space-between;gap:12px"><span><span style="color:#c4b5fd">&bull;</span> Surat Keluar</span><b>' + skVal + '</b></div>' : '');

      var pct = Math.max(14, Math.min(86, (cx / 800) * 100));
      tip.style.left = pct + '%';
      tip.classList.add('show');
    }

    function hideTip() {
      tip.classList.remove('show');
      if (guide) guide.setAttribute('opacity', '0');
      if (haloSm) haloSm.setAttribute('opacity', '0');
      if (haloSk) haloSk.setAttribute('opacity', '0');
      wrap.querySelectorAll('.spark-dot').forEach(function (dot) {
        dot.setAttribute('r', '4.5');
      });
    }

    wrap.querySelectorAll('.spark-hit').forEach(function (rect) {
      rect.addEventListener('mouseenter', function () { showTip(rect); });
      rect.addEventListener('click', function () { showTip(rect); });
    });
    wrap.addEventListener('mouseleave', hideTip);
  }

  function bindHeatmapTooltips() {
    var wrap = document.getElementById('dash-hm-wrap');
    var tip = document.getElementById('dash-hm-tip');
    if (!wrap || !tip) return;

    function showCell(cell) {
      var wRect = wrap.getBoundingClientRect();
      var cRect = cell.getBoundingClientRect();
      var val = Number(cell.dataset.val || 0);
      var label = cell.dataset.label || cell.dataset.iso;
      tip.innerHTML = '<b>' + window.esc(label) + '</b> &bull; ' + val + ' aktivitas';
      var leftPx = Math.max(68, Math.min(wRect.width - 68, (cRect.left - wRect.left) + cRect.width / 2));
      var topPx = (cRect.top - wRect.top);
      tip.style.left = leftPx + 'px';
      tip.style.top = topPx + 'px';
      tip.classList.add('show');
    }

    wrap.querySelectorAll('.hm-cell').forEach(function (cell) {
      cell.addEventListener('mouseenter', function () { showCell(cell); });
      cell.addEventListener('focus', function () { showCell(cell); });
      cell.addEventListener('click', function () { showCell(cell); });
    });
    wrap.addEventListener('mouseleave', function () { tip.classList.remove('show'); });
  }

  function enrichHeatmapFromLists(ctx, seedCounts) {
    var actions = ['getSuratMasukList', 'getSuratKeluarList', 'getEFakturList', 'getKontrakKeluarList', 'getKontrakMasukList'];
    function paint(lists) {
      if (ctx && ctx.basi()) return;
      var counts = {};
      lists.forEach(function (rows, idx) {
        (rows || []).forEach(function (r) {
          var raw = idx === 0 ? (r.tanggalTerima || r.tanggalSurat || r.createdAt)
            : idx === 1 ? (r.tanggalSurat || r.createdAt)
            : idx === 2 ? (r.tanggalEFaktur || r.createdAt)
            : (r.tanggalMulai || r.createdAt);
          var iso = String(raw || '').slice(0, 10);
          if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
            counts[iso] = (counts[iso] || 0) + 1;
          }
        });
      });
      Object.keys(seedCounts || {}).forEach(function (k) {
        if (!counts[k] && seedCounts[k] > 0) counts[k] = seedCounts[k];
      });
      var slot = document.getElementById('dash-hm-slot');
      var badge = document.getElementById('dash-hm-total');
      if (!slot) return;
      var hm = renderHeatmapHTML(counts);
      slot.innerHTML = hm.html;
      if (badge) badge.textContent = hm.total + ' Aktivitas';
      bindHeatmapTooltips();
    }

    // 1. Pakai data yang sudah ada di memori (0ms, 0 jaringan)
    var cachedLists = actions.map(function (act) {
      var entry = window.Data && window.Data.c && window.Data.c[window.Data.kunci(act, {})];
      return entry && Array.isArray(entry.d) ? entry.d : null;
    });
    if (cachedLists.some(Boolean)) {
      paint(cachedLists.map(function (x) { return x || []; }));
    }
    // 2. Hanya ambil sisa yang belum ada secara diam-diam saat idle (tanpa blokir & tanpa bilah progres)
    var missing = actions.filter(function (act, i) { return !cachedLists[i]; });
    if (!missing.length) return;
    var runIdle = function () {
      if (ctx && ctx.basi()) return;
      Promise.all(actions.map(function (act, i) {
        return cachedLists[i]
          ? Promise.resolve(cachedLists[i])
          : window.Q(act, {}, { diam: true }).catch(function () { return []; });
      })).then(paint).catch(function () { });
    };
    if (window.requestIdleCallback) window.requestIdleCallback(runIdle, { timeout: 2200 });
    else setTimeout(runIdle, 900);
  }

  window.Router.daftar('dashboard', {
    muat: function () { return [['dash.data', {}]]; },
    render: function (ctx) {
      return window.Q('dash.data', {}).then(function (d) {
        if (ctx.basi()) return;
        ctx._dashData = d;
        var k = d.kpi || {};
        var me = window.Sesi.me || {};
        var boot = window.Sesi.boot || {};
        var perusahaan = (boot.perusahaan && (boot.perusahaan.kodePerusahaan || boot.perusahaan.namaPerusahaan)) || 'PT ABC';
        var isStaff = me.role === 'STAFF';
        var hmSeed = buildHeatmapSeed(d);
        ctx._hmSeed = hmSeed;
        var hmInit = renderHeatmapHTML(hmSeed);

        var logRows = (d.recentLogs || []).slice(0, 7).map(function (l) {
          var init = String(l.username || 'SY').slice(0, 2).toUpperCase();
          var tgl = window.formatWib ? window.formatWib(l.timestamp) : String(l.timestamp || '').replace('T', ' ').slice(0, 16);
          return '<div class="flex items-center justify-between gap-3 p-3" style="border-bottom:1px solid rgba(148,163,184,0.12)">' +
            '<div class="flex items-center gap-3" style="min-width:0">' +
            '  <div class="flex items-center justify-center font-mono text-xs" style="width:38px;height:38px;border-radius:999px;background:rgba(29,78,216,0.12);border:1px solid rgba(29,78,216,0.28);color:var(--primary);flex-shrink:0"><b>' + window.esc(init) + '</b></div>' +
            '  <div style="min-width:0"><div class="text-sm" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><b>' + window.esc(l.details || l.modul) + '</b></div><div class="text-xs text-muted">' + window.esc(tgl) + '</div></div>' +
            '</div>' +
            '<span class="badge badge-cyan">' + window.esc(l.action) + '</span>' +
            '</div>';
        }).join('') || '<p class="text-sm text-muted">Belum ada aktivitas terjadwal terbaru.</p>';

        var radarRows = (d.radarWidget || []).slice(0, 7).map(function (r) {
          var isExpired = r.sisaHari < 0;
          var isUrgent = r.sisaHari <= 7;
          var badge = isUrgent ? 'badge-red' : 'badge-purple';
          var pulseDot = isExpired
            ? '<span class="pulse-dot pulse-dot-white"></span>'
            : (isUrgent ? '<span class="pulse-dot pulse-dot-red"></span>' : '');
          var badgeText = isExpired ? 'EXPIRED' : ('H-' + r.sisaHari);
          var tempoText = isExpired ? ('Berakhir ' + Math.abs(r.sisaHari) + ' Hari Lalu') : (r.sisaHari === 0 ? 'Jatuh Tempo Hari Ini!' : ('Jatuh Tempo: ' + r.sisaHari + ' Hari Lagi'));
          var cardStyle = isExpired
            ? 'background:#B22222;border-color:#B22222;color:#ffffff'
            : ('border-color:' + (isUrgent ? 'rgba(178,34,34,0.35)' : 'rgba(109,40,217,0.25)'));
          var badgeInline = isExpired ? 'background:rgba(0,0,0,0.28);color:#ffffff;border-color:#ffffff' : '';
          var tempoColor = isExpired ? '#ffffff' : (isUrgent ? 'var(--error)' : 'var(--text-muted)');
          var titleStyle = isExpired ? 'color:#ffffff;' : '';
          var btnStyle = isExpired ? 'background:rgba(0,0,0,0.28);color:#ffffff;border-color:#ffffff' : '';
          var fallbackRoute = r.sumber === 'KONTRAK_KELUAR' ? '#/kontrak-keluar' : r.sumber === 'KONTRAK_MASUK' ? '#/kontrak-masuk' : '#/arsip-radar';
          var viewHref = r.scanUrl ? window.esc(r.scanUrl) : fallbackRoute;
          var viewTarget = r.scanUrl ? ' target="_blank" rel="noopener"' : '';
          return '<div class="p-3 glass-card mb-2 flex items-center justify-between gap-3" style="' + cardStyle + '">' +
            '<div style="min-width:0"><div class="flex items-center gap-2 mb-1"><span class="badge ' + badge + '" style="' + badgeInline + '">' + pulseDot + badgeText + '</span><span class="text-xs" style="color:' + tempoColor + ';font-weight:' + (isExpired ? '700' : '400') + '">' + tempoText + '</span></div>' +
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
          '  <div class="glass-card glass-card-hover cyan-glow p-5"><div class="flex items-center justify-between mb-3"><span style="padding:8px;border-radius:8px;background:rgba(29,78,216,0.12);color:var(--primary);display:inline-flex">' + window.ikon('inbox', 20) + '</span><span class="badge badge-emerald"><span class="pulse-dot pulse-dot-emerald"></span>Aktif</span></div><div class="h1 kpi-num" data-target="' + (k.suratMasuk || 0) + '">0</div><div class="text-xs text-muted mt-1">Total Surat Masuk</div></div>' +
          '  <div class="glass-card glass-card-hover purple-glow p-5"><div class="flex items-center justify-between mb-3"><span style="padding:8px;border-radius:8px;background:rgba(109,40,217,0.12);color:var(--secondary);display:inline-flex">' + window.ikon('send', 20) + '</span><span class="badge badge-emerald"><span class="pulse-dot pulse-dot-emerald"></span>Draf: ' + (k.suratKeluarDraf || 0) + '</span></div><div class="h1 kpi-num" data-target="' + (k.suratKeluarTerbit || 0) + '">0</div><div class="text-xs text-muted mt-1">Total Surat Keluar Terbit</div></div>' +
          '  <div class="glass-card glass-card-hover cyan-glow p-5"><div class="flex items-center justify-between mb-3"><span style="padding:8px;border-radius:8px;background:rgba(29,78,216,0.12);color:var(--primary);display:inline-flex">' + window.ikon('contract', 20) + '</span><span class="badge badge-cyan"><span class="pulse-dot pulse-dot-cyan"></span>Keluar</span></div><div class="h1 kpi-num" data-target="' + (k.kontrakKeluarAktif || 0) + '">0</div><div class="text-xs text-muted mt-1">Kontrak Keluar Aktif</div></div>' +
          '  <div class="glass-card glass-card-hover purple-glow p-5"><div class="flex items-center justify-between mb-3"><span style="padding:8px;border-radius:8px;background:rgba(109,40,217,0.12);color:var(--secondary);display:inline-flex">' + window.ikon('check', 20) + '</span><span class="badge badge-purple">Masuk</span></div><div class="h1 kpi-num" data-target="' + (k.kontrakMasukAktif || 0) + '">0</div><div class="text-xs text-muted mt-1">Kontrak Masuk Aktif</div></div>' +
          '  <div class="glass-card glass-card-hover cyan-glow p-5"><div class="flex items-center justify-between mb-3"><span style="padding:8px;border-radius:8px;background:rgba(29,78,216,0.12);color:var(--primary);display:inline-flex">' + window.ikon('receipt', 20) + '</span><span class="badge badge-cyan">Coretax</span></div><div class="h1 kpi-num" data-target="' + (k.efaktur || 0) + '">0</div><div class="text-xs text-muted mt-1">Total E-Faktur Keluar</div></div>' +
          '  <div class="glass-card glass-card-hover error-glow p-5"><div class="flex items-center justify-between mb-3"><span style="padding:8px;border-radius:8px;background:rgba(178,34,34,0.14);color:var(--error);display:inline-flex">' + window.ikon('radar', 20) + '</span><span class="badge badge-red"><span class="pulse-dot pulse-dot-red"></span>Darurat</span></div><div class="h1 kpi-num" data-target="' + (k.radarUrgent || 0) + '" data-suffix=" H-7" style="color:var(--error)">0 H-7</div><div class="text-xs text-muted mt-1">Radar Tenggat Alert</div></div>' +
          '</div>' +

          '<div class="grid grid-12 gap-4 mb-6">' +
          '  <div class="glass-card cyan-glow p-6 col-span-7">' +
          '    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">' +
          '      <div><h2 class="h2">Tren Surat Masuk vs Keluar (7 Hari)</h2><p class="text-xs text-muted">Arahkan kursor ke grafik untuk melihat detail harian ' + window.esc(perusahaan) + '</p></div>' +
          '      <div class="flex flex-wrap items-center gap-2">' +
          '        <button type="button" class="chip-filter dash-trend-chip active" data-mode="ALL">Semua</button>' +
          '        <button type="button" class="chip-filter dash-trend-chip" data-mode="SM"><span style="color:#0284c7">&bull;</span> Masuk</button>' +
          '        <button type="button" class="chip-filter dash-trend-chip" data-mode="SK"><span style="color:#7c3aed">&bull;</span> Keluar</button>' +
          '      </div>' +
          '    </div>' +
          svgTrendChart(d.tren7Hari) +
          '  </div>' +
          '  <div class="glass-card p-6 col-span-5 flex flex-col justify-between">' +
          '    <div class="flex items-center justify-between gap-2 mb-3">' +
          '      <div><h2 class="h2">Peta Aktivitas (35 Hari)</h2><p class="text-xs text-muted">Intensitas harian seluruh dokumen</p></div>' +
          '      <span class="badge badge-cyan" id="dash-hm-total">' + hmInit.total + ' Aktivitas</span>' +
          '    </div>' +
          '    <div id="dash-hm-slot">' + hmInit.html + '</div>' +
          '  </div>' +
          '</div>' +

          '<div class="grid grid-12 gap-4">' +
          '  <div class="glass-card p-5 col-span-7"><div class="flex items-center justify-between mb-3"><div class="flex items-center gap-2"><h3 class="h3">Penjadwalan &amp; Aktivitas Terbaru</h3><span class="badge badge-emerald"><span class="pulse-dot pulse-dot-emerald"></span>Live</span></div>' + (me.role === 'SUPER_ADMIN' ? '<a href="#/log-aktivitas" class="text-xs" style="color:var(--primary)">Lihat Semua</a>' : '') + '</div>' + logRows + '</div>' +
          (!isStaff
            ? '<div class="glass-card error-glow p-5 col-span-5"><div class="flex items-center justify-between mb-3"><h3 class="h3">Radar Tenggat (H-7 Darurat)</h3><span class="badge badge-red"><span class="pulse-dot pulse-dot-red"></span>' + (k.radarUrgent || 0) + ' Mendesak</span></div>' + radarRows + '</div>'
            : '<div class="glass-card p-5 col-span-5"><h3 class="h3 mb-2">Akses Staff</h3><p class="text-sm text-muted">Anda dapat mencatat Surat Masuk baru beserta upload scan dan memantau daftar dokumen secara read-only.</p></div>') +
          '</div>';
      });
    },
    afterRender: function (ctx) {
      animateKpiCounters();
      bindSparklineInteractions();
      bindHeatmapTooltips();
      enrichHeatmapFromLists(ctx, ctx._hmSeed);
    }
  });
})();
