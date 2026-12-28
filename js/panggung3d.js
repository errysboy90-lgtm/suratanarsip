/* ============================================================================
 * e-SURAT UMKM v3.2.1 — Panggung 3D Interaktif (/landing-panggung-3d)
 *  - Pure CSS 3D + Pointer Drag + Scroll-driven Exploded View + SVG Leader Lines
 *  - Zero library eksternal (offline & Turbo2 safe)
 * ========================================================================== */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;

  var MODUL_3D = [
    {
      id: 'surat',
      nama: 'Surat Keluar & QR',
      badge: '20 Jenis Dokumen',
      judul: 'Penomoran Global & QR',
      sub: 'Penomoran terpusat anti-duplikasi',
      lapis1: 'Kop Perusahaan + Logo Resmi',
      lapis2: 'Nomor Atomik + Perihal + Tujuan',
      lapis3: 'QR Verifikasi 5-Field + TTD'
    },
    {
      id: 'sj',
      nama: 'Surat Jalan Massal',
      badge: 'Studio Dokumen',
      judul: 'Cetak Massal PNG & PDF',
      sub: 'Generate per rentang + Lanjutkan',
      lapis1: 'Desain Canva/Corel PNG',
      lapis2: 'Tabel Material, Qty & Satuan',
      lapis3: 'Penerima, Mengetahui & Hormat Kami'
    },
    {
      id: 'kontrak',
      nama: 'Kontrak & Radar H-7',
      badge: 'Radar Tenggat',
      judul: 'Kontrak & Peringatan Dini',
      sub: 'Notifikasi H-90 s/d H-7 otomatis',
      lapis1: 'Identitas Pemberi Kerja & Nilai',
      lapis2: 'Masa Berlaku & Status Berkas',
      lapis3: 'Indikator Otomatis Dokumen Kadaluarsa'
    },
    {
      id: 'efaktur',
      nama: 'E-Faktur Coretax',
      badge: 'Pajak 12%',
      judul: 'DPP Lainnya 11/12 & PPN',
      sub: 'Rumus otomatis + NPWP Lawan',
      lapis1: 'Nomor Seri E-Faktur Coretax',
      lapis2: 'DPP -> 11/12 DPP -> PPN 12%',
      lapis3: 'Arsip PDF Faktur Terverifikasi'
    }
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderHTML(pub) {
    var latest = pub && pub.latestLetter;
    var tabs = '';
    for (var i = 0; i < MODUL_3D.length; i++) {
      var m = MODUL_3D[i];
      tabs += '<button type="button" class="p3d-tab' + (i === 0 ? ' aktif' : '') + '" data-p3d-idx="' + i + '">' + esc(m.nama) + '</button>';
    }
    var m0 = MODUL_3D[0];
    return ''
      + '<div class="p3d-wrap" id="p3dWrap">'
      + '  <div class="p3d-toolbar">'
      + '    <div class="p3d-tabs">' + tabs + '</div>'
      + '    <button type="button" class="p3d-tab" id="p3dBtnUrai">Uraikan 3D</button>'
      + '  </div>'
      + '  <div class="p3d-stage" id="p3dStage" aria-label="Panggung 3D Interaktif e-SURAT UMKM">'
      + '    <div class="p3d-meja"></div>'
      + '    <svg class="p3d-svg" viewBox="0 0 500 360" preserveAspectRatio="none">'
      + '      <line id="p3dLine1" x1="250" y1="115" x2="78" y2="62" stroke="rgba(56,189,248,0.55)" stroke-width="1.4" stroke-dasharray="4 3" opacity="0" />'
      + '      <line id="p3dLine2" x1="250" y1="180" x2="410" y2="165" stroke="rgba(129,140,248,0.55)" stroke-width="1.4" stroke-dasharray="4 3" opacity="0" />'
      + '      <line id="p3dLine3" x1="250" y1="245" x2="88" y2="295" stroke="rgba(52,211,153,0.55)" stroke-width="1.4" stroke-dasharray="4 3" opacity="0" />'
      + '    </svg>'
      + '    <div class="p3d-callout" style="left:12px;top:40px" id="p3dCall1"><b>Lapisan Kop</b><br><span id="p3dTxt1">' + esc(m0.lapis1) + '</span></div>'
      + '    <div class="p3d-callout" style="right:12px;top:145px" id="p3dCall2"><b>Lapisan Data</b><br><span id="p3dTxt2">' + esc(m0.lapis2) + '</span></div>'
      + '    <div class="p3d-callout" style="left:12px;bottom:34px" id="p3dCall3"><b>Keamanan &amp; TTD</b><br><span id="p3dTxt3">' + esc(m0.lapis3) + '</span></div>'
      + '    <div class="p3d-cube" id="p3dCube">'
      + '      <div class="p3d-layer p3d-layer-base" data-z="0">'
      + '        <div style="font-size:10px;letter-spacing:.08em;color:#38bdf8;font-weight:700;text-transform:uppercase" id="p3dBadge">' + esc(m0.badge) + '</div>'
      + '        <div style="font-size:15px;font-weight:700;margin-top:6px" id="p3dJudul">' + esc(m0.judul) + '</div>'
      + '        <div style="font-size:11px;color:#94a3b8;margin-top:4px" id="p3dSub">' + esc(m0.sub) + '</div>'
      + '        <div style="margin-top:18px;padding:8px;border-radius:8px;background:rgba(2,6,23,.55);border:1px solid rgba(56,189,248,.22);font-size:11px">'
      + '          <div style="color:#64748b">Live Terakhir:</div>'
      + '          <div style="font-family:monospace;color:#38bdf8;font-weight:700;margin-top:2px">' + esc(latest ? latest.nomorSurat : '001/SK/TSE/XII/2026') + '</div>'
      + '        </div>'
      + '      </div>'
      + '      <div class="p3d-layer p3d-layer-kop" data-z="24">'
      + '        <div style="display:flex;justify-content:space-between;align-items:center">'
      + '          <span style="font-size:11px;font-weight:700;color:#7dd3fc">KOP RESMI</span>'
      + '          <span style="width:22px;height:22px;border-radius:6px;background:rgba(56,189,248,.35);display:inline-block"></span>'
      + '        </div>'
      + '      </div>'
      + '      <div class="p3d-layer p3d-layer-isi" data-z="46">'
      + '        <div style="margin-top:125px;height:52px;border-radius:8px;border:1px dashed rgba(129,140,248,.5);display:flex;align-items:center;justify-content:center;font-size:11px;color:#c7d2fe">Data Tabel &amp; Nominal</div>'
      + '      </div>'
      + '      <div class="p3d-layer p3d-layer-qr" data-z="70">'
      + '        <div style="position:absolute;right:14px;bottom:14px;padding:6px 9px;border-radius:8px;background:rgba(16,185,129,.22);border:1px solid rgba(52,211,153,.55);font-size:10px;font-weight:700;color:#6ee7b7">QR + TTD SAH</div>'
      + '      </div>'
      + '    </div>'
      + '  </div>'
      + '  <div class="p3d-footer">'
      + '    <span>Geser untuk memutar 3D &bull; Gulir untuk mengurai lapisan</span>'
      + '    <span id="p3dSudut">Rotasi: -18&deg; / 22&deg;</span>'
      + '  </div>'
      + '</div>';
  }

  function pasang(pub) {
    var wrap = document.getElementById('p3dWrap');
    var stage = document.getElementById('p3dStage');
    var cube = document.getElementById('p3dCube');
    if (!wrap || !stage || !cube) return;

    var rotX = -14;
    var rotY = 22;
    var urai = 0; // 0 .. 1
    var uraiManual = false;
    var dragging = false;
    var lastX = 0, lastY = 0;
    var rafId = null;

    var layers = cube.querySelectorAll('.p3d-layer');
    var l1 = document.getElementById('p3dLine1');
    var l2 = document.getElementById('p3dLine2');
    var l3 = document.getElementById('p3dLine3');
    var sudutEl = document.getElementById('p3dSudut');

    function terapkanTransform() {
      cube.style.transform = 'rotateX(' + rotX.toFixed(1) + 'deg) rotateY(' + rotY.toFixed(1) + 'deg)';
      for (var i = 0; i < layers.length; i++) {
        var baseZ = Number(layers[i].getAttribute('data-z') || 0);
        var z = baseZ * (0.25 + urai * 1.45);
        var y = (i - 1.5) * urai * 14;
        layers[i].style.transform = 'translateZ(' + z.toFixed(1) + 'px) translateY(' + y.toFixed(1) + 'px)';
      }
      var showLine = urai > 0.35 ? '1' : '0';
      if (l1) l1.setAttribute('opacity', showLine);
      if (l2) l2.setAttribute('opacity', showLine);
      if (l3) l3.setAttribute('opacity', showLine);
      if (urai > 0.35) wrap.classList.add('terurai'); else wrap.classList.remove('terurai');
      if (sudutEl) sudutEl.textContent = 'Rotasi: ' + Math.round(rotX) + '° / ' + Math.round(rotY % 360) + '°';
    }

    function loop() {
      if (!document.body.contains(wrap)) return;
      if (!dragging) rotY += 0.22;
      terapkanTransform();
      rafId = window.requestAnimationFrame(loop);
    }

    stage.addEventListener('pointerdown', function (e) {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX;
      var dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      rotY += dx * 0.45;
      rotX = Math.max(-45, Math.min(35, rotX - dy * 0.35));
      terapkanTransform();
    });
    window.addEventListener('pointerup', function () {
      dragging = false;
    });

    function onScroll() {
      if (uraiManual || !document.body.contains(wrap)) return;
      var sy = window.scrollY || window.pageYOffset || 0;
      urai = Math.max(0, Math.min(1, sy / 220));
    }
    window.addEventListener('scroll', onScroll, { passive: true });

    var btnUrai = document.getElementById('p3dBtnUrai');
    if (btnUrai) {
      btnUrai.addEventListener('click', function () {
        uraiManual = !uraiManual;
        urai = uraiManual ? 1 : 0;
        btnUrai.textContent = uraiManual ? 'Satukan 3D' : 'Uraikan 3D';
        btnUrai.classList.toggle('aktif', uraiManual);
        terapkanTransform();
      });
    }

    var tabs = wrap.querySelectorAll('[data-p3d-idx]');
    for (var t = 0; t < tabs.length; t++) {
      tabs[t].addEventListener('click', function () {
        var idx = parseInt(this.getAttribute('data-p3d-idx'), 10) || 0;
        var m = MODUL_3D[idx] || MODUL_3D[0];
        for (var j = 0; j < tabs.length; j++) tabs[j].classList.remove('aktif');
        this.classList.add('aktif');
        var el;
        if ((el = document.getElementById('p3dBadge'))) el.textContent = m.badge;
        if ((el = document.getElementById('p3dJudul'))) el.textContent = m.judul;
        if ((el = document.getElementById('p3dSub'))) el.textContent = m.sub;
        if ((el = document.getElementById('p3dTxt1'))) el.textContent = m.lapis1;
        if ((el = document.getElementById('p3dTxt2'))) el.textContent = m.lapis2;
        if ((el = document.getElementById('p3dTxt3'))) el.textContent = m.lapis3;
        rotY += 32;
        terapkanTransform();
      });
    }

    terapkanTransform();
    if (window.requestAnimationFrame) rafId = window.requestAnimationFrame(loop);
    void rafId;
    void pub;
  }

  window.Panggung3D = {
    renderHTML: renderHTML,
    pasang: pasang
  };
})();
