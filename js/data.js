// ============================================================================
// LAPISAN DATA TURBO2 — e-SURAT UMKM v3.2.1
// SWR 30s + Dedupe In-Flight + Epoch Tulis + Batcher per Tik + Prefetch + F5
// ============================================================================
(function () {
  window.hashData = function (d) {
    var s = JSON.stringify(d), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return h;
  };

  var BY_ID_INDUK = {
    getSuratMasukById: 'getSuratMasukList',
    getSuratKeluarById: 'getSuratKeluarList',
    getKontrakKeluarById: 'getKontrakKeluarList',
    getKontrakMasukById: 'getKontrakMasukList',
    getEFakturById: 'getEFakturList'
  };

  // Master data jarang berubah: jangan dipaksa blocking reload saat transaksi modul lain ditulis
  var MASTER_STABIL = {
    getMasterPerusahaan: 1,
    getMasterPejabat: 1,
    getJenisSuratList: 1,
    getKontakList: 1,
    'akses.get': 1,
    'tpl.list': 1
  };

  window.Data = {
    c: {},
    inflight: {},
    epoch: 0,
    dipakai: {},
    antre: null,
    SEGAR: 90000,

    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },

    ambil: function (a, p, o) {
      o = o || {};
      var k = this.kunci(a, p), e = this.c[k];
      var segar = o.ttl == null ? this.SEGAR : o.ttl;
      if (!o.diam) this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) {
        if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
        return Promise.resolve(e.d);
      }
      var listAct = BY_ID_INDUK[a];
      if (listAct && p && p.id && !o.paksa) {
        var le = this.c[this.kunci(listAct, {})];
        if (le && !le.tulis && Array.isArray(le.d)) {
          var found = le.d.filter(function (x) { return x && x.id === p.id; })[0];
          if (found) return Promise.resolve(found);
        }
      }
      return this._jaringan(a, p, k, !!o.diam);
    },

    _jaringan: function (a, p, k, latar) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var pr = this._antre(a, p, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = window.hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k] && window.Router) {
          window.Router.segarkanDiam();
        }
        return d;
      }, function (er) {
        delete self.inflight[k];
        if (latar) return null;
        throw er;
      });
      this.inflight[k] = pr;
      return pr;
    },

    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) {
          self.antre = [];
          setTimeout(function () { self._kirimAntre(); }, 12);
        }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },

    _kirimAntre: function () {
      var q = this.antre;
      this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) {
          var j = paket[0];
          window.API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal);
          continue;
        }
        (function (paket) {
          window.API.panggil('batch', {
            calls: paket.map(function (j) { return { action: j.a, payload: j.p }; })
          }, { diam: paket.every(function (j) { return j.diam; }) })
            .then(function (hasil) {
              paket.forEach(function (j, i) {
                var r = hasil[i] || {};
                if (r.tokenBaru) {
                  window.API.token = r.tokenBaru;
                  if (window.Sesi) window.Sesi.simpanToken(r.tokenBaru);
                }
                if (r.ok) j.ok(r.data);
                else {
                  if (r.error && r.error.code === 'AUTH_REQUIRED' && window.Sesi) window.Sesi.berakhir(r.error.message);
                  j.gagal(new window.ApiError((r.error || {}).code, (r.error || {}).message));
                }
              });
            }, function (er) {
              paket.forEach(function (j) { j.gagal(er); });
            });
        })(paket);
      }
    },

    setelahTulis: function (minta, hasil) {
      this.epoch++;
      var c = this.c, self = this;
      var segarDariSesudah = {};
      (hasil || []).forEach(function (r, i) {
        var q = minta && minta[i];
        if (r && r.ok && q) {
          var kk = self.kunci(q[0], q[1]);
          c[kk] = { d: r.data, t: Date.now(), h: window.hashData(r.data) };
          segarDariSesudah[kk] = 1;
        }
      });
      // SWR cerdas: data yang sudah dikembalikan _sesudah langsung segar (0ms);
      // tabel lain tetap tampil instan (basi=true, segarkan diam-diam) agar pindah menu tidak lag!
      Object.keys(c).forEach(function (k) {
        if (segarDariSesudah[k]) return;
        var act = k.split('|')[0];
        c[k].basi = true;
        if (!MASTER_STABIL[act] && !Object.keys(segarDariSesudah).length) {
          c[k].tulis = true;
        }
      });
      self.simpanSesi();
    },

    hapusSemua: function () {
      this.c = {};
      this.inflight = {};
      this.epoch++;
      try { sessionStorage.removeItem('swr_' + (window.Sesi ? window.Sesi.uid : 'anon')); } catch (e) { }
    },

    prefetch: function (daftar, segera) {
      var self = this;
      var f = function () {
        (daftar || []).forEach(function (x) {
          var k = self.kunci(x[0], x[1] || {});
          if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true);
        });
      };
      if (segera) f();
      else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 });
      else setTimeout(f, 900);
    },

    simpanSesi: window.debounce(function () {
      try {
        var uid = window.Sesi ? window.Sesi.uid : 'anon';
        var o = {};
        Object.keys(window.Data.c)
          .sort(function (a, b) { return window.Data.c[b].t - window.Data.c[a].t; })
          .slice(0, 30)
          .forEach(function (k) { o[k] = window.Data.c[k]; });
        sessionStorage.setItem('swr_' + uid, JSON.stringify(o));
      } catch (e) { }
    }, 400),

    pulihkanSesi: function () {
      try {
        var uid = window.Sesi ? window.Sesi.uid : 'anon';
        var o = JSON.parse(sessionStorage.getItem('swr_' + uid) || '{}');
        Object.keys(o).forEach(function (k) { o[k].basi = true; window.Data.c[k] = o[k]; });
      } catch (e) { }
    }
  };

  window.Q = function (a, p, o) { return window.Data.ambil(a, p, o); };
  window.T = function (a, p, o) { return window.API.panggil(a, p, o); };
})();
