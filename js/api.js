// ============================================================================
// KLIEN API TURBO2 — e-SURAT UMKM v3.2.1
// POST text/plain (bebas CORS preflight), batch, _sesudah, auto-retry baca
// ============================================================================
(function () {
  var CFG = window.CONFIG || {};
  var BACA = {};

  window.aksiBaca = function (daftar) {
    daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; });
  };

  window.aksiBaca(
    'auth.boot dash.data checkSession getPublicDashboard getLatestLetter getDocumentStats ' +
    'getSuratMasukList getSuratMasukById getSuratKeluarList getSuratKeluarById ' +
    'getKontrakKeluarList getKontrakKeluarById getKontrakMasukList getKontrakMasukById ' +
    'getEFakturList getEFakturById getBeritaAcaraList getArsipPentingList getRadarTenggat ' +
    'getKontakList getKontakDetail getMasterPerusahaan getMasterPejabat getJenisSuratList ' +
    'getPenggunaList getLogAktivitas de.templateList de.dokumenList akses.get tpl.list doc.data getCounterSuratKeluar'
  );

  window.isAksiBaca = function (a) { return !!BACA[a]; };

  window.ApiError = function (code, message, fields) {
    this.code = code || 'SERVER';
    this.message = message || 'Terjadi kesalahan.';
    this.fields = fields || null;
  };
  window.ApiError.prototype = Object.create(Error.prototype);

  window.debounce = function (fn, ms) {
    var t;
    return function () {
      var a = arguments, s = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(s, a); }, ms);
    };
  };

  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

  window.Muat = {
    n: 0,
    mulai: function () {
      this.n++;
      var el = document.getElementById('top-progress');
      if (el) { el.classList.remove('selesai'); el.classList.add('aktif'); }
    },
    selesai: function () {
      this.n = Math.max(0, this.n - 1);
      if (this.n === 0) {
        var el = document.getElementById('top-progress');
        if (el) {
          el.classList.remove('aktif');
          el.classList.add('selesai');
          setTimeout(function () { el.classList.remove('selesai'); }, 220);
        }
      }
    }
  };

  var kurasNotif = window.debounce(function () {
    window.API.panggil('notif.kuras', {}, { diam: true }).catch(function () { });
  }, 600);

  window.API = {
    token: '',
    putus: false,
    lastMs: 0,
    versiServer: '',
    panggil: function (action, payload, o) {
      o = o || {};
      var self = this;
      var req = { action: action, token: this.token, payload: Object.assign({}, payload || {}) };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) window.Muat.mulai();

      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) window.Muat.selesai();
        if (res.tokenBaru) {
          self.token = res.tokenBaru;
          if (window.Sesi) window.Sesi.simpanToken(res.tokenBaru);
        }
        if (res.ms != null) self.lastMs = res.ms;
        if (res.v) self.versiServer = res.v;
        if (res.nq > 0) kurasNotif();
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action !== 'login' && window.Sesi) {
            window.Sesi.berakhir(er.message);
          }
          if (er.reason === 'AKSES_DIVISI' && window.App && window.App.segarkanBoot) {
            window.App.segarkanBoot();
          }
          throw new window.ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action] && action !== 'batch' && window.Data) {
          window.Data.setelahTulis(o.sesudah, res.sesudah);
        }
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) window.Muat.selesai();
        throw err instanceof window.ApiError ? err : new window.ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },

    _kirim: function (req, o, coba) {
      var self = this;
      // Mode Demo / Fallback lokal jika USE_MOCK aktif atau GAS_API_URL kosong
      if (CFG.USE_MOCK || !CFG.GAS_API_URL) {
        if (window.DemoServer) {
          return window.DemoServer.post(req);
        }
        return Promise.reject(new window.ApiError('CONFIG', 'GAS_API_URL belum dikonfigurasi.'));
      }

      var ctrl = window.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = BACA[req.action] || req.action === 'batch';

      return fetch(CFG.GAS_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // Wajib text/plain agar bebas CORS preflight
        body: JSON.stringify(req),
        redirect: 'follow',
        signal: ctrl ? ctrl.signal : undefined
      })
        .then(function (r) {
          clearTimeout(batas);
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.text();
        })
        .then(function (t) {
          try { return JSON.parse(t); }
          catch (e) { throw new Error('Respons bukan JSON. Periksa URL /exec dan akses "Anyone".'); }
        })
        .then(function (res) {
          self.putus = false;
          if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) {
            return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          }
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (bolehUlang && coba < 2) {
            return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          }
          self.putus = true;
          throw new window.ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu).' : 'Tidak dapat terhubung ke server.');
        });
    },

    hangatkan: function (lingkup) {
      if (CFG.USE_MOCK || !CFG.GAS_API_URL) return;
      try {
        var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0;
        if (Date.now() - t < 240000) return;
        sessionStorage.setItem(k, Date.now());
        fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { });
      } catch (e) { }
    }
  };
})();
