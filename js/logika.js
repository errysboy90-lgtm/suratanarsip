// ============================================================================
// e-SURAT UMKM v3.2.1 — LOGIKA BISNIS MURNI (Shared: GAS + Demo + Simulator)
// ============================================================================

var CC = {
  env: null,
  A: {},
  verifikasiToken: function (token, sesiOut) {
    if (!this.env || !this.env.verifikasiToken) return null;
    return this.env.verifikasiToken(token, sesiOut);
  },
  handle: function (req) {
    var action = req.action || '';
    var spec = this.A[action];
    if (!spec) {
      return { ok: false, error: { code: 'UNKNOWN_ACTION', message: 'Aksi "' + action + '" tidak dikenal.' } };
    }
    var user = null, sesi = {};
    if (!spec.publik) {
      if (req.token === '__TRIGGER__' && spec.triggerAllowed) {
        user = { id: 'SYSTEM', username: 'SYSTEM_TRIGGER', role: 'SUPER_ADMIN', nama: 'System Trigger' };
      } else {
        user = this.verifikasiToken(req.token, sesi);
        if (!user) {
          return { ok: false, error: { code: 'AUTH_REQUIRED', message: 'Sesi berakhir atau tidak valid. Silakan login kembali.' } };
        }
        if (this._siapkanUser) user = this._siapkanUser(user);
        var gerbang = this._gerbangAkses ? this._gerbangAkses(action, user) : null;
        if (gerbang === false) {
          return { ok: false, error: { code: 'FORBIDDEN', reason: 'AKSES_DIVISI', message: 'Peran Anda tidak diberi akses untuk aksi ini.' } };
        }
        if (gerbang !== true && spec.roles && spec.roles.indexOf(user.role) === -1) {
          return { ok: false, error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki hak akses untuk fitur ini.' } };
        }
      }
    }
    try {
      var data = spec.tulis
        ? this.env.lock(function () { return spec.fn({ user: user }, req.payload || {}); })
        : spec.fn({ user: user }, req.payload || {});
      var res = { ok: true, data: data };
      if (sesi.tokenBaru) res.tokenBaru = sesi.tokenBaru;
      return res;
    } catch (err) {
      return { ok: false, error: { code: err.code || 'VALIDATION', message: err.message, fields: err.fields || null } };
    }
  }
};

(function () {
  function err(code, msg, fields) {
    var e = new Error(msg);
    e.code = code;
    if (fields) e.fields = fields;
    return e;
  }

  function romawi(bulan1to12) {
    var map = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    return map[Number(bulan1to12)] || 'I';
  }

  function pad(n, len) {
    var s = String(n);
    while (s.length < (len || 3)) s = '0' + s;
    return s;
  }

  function logAktivitas(user, action, modul, recordId, details) {
    CC.env.db.insert('Log_Aktivitas', [{
      id: CC.env.uuid(),
      timestamp: CC.env.now(),
      username: user ? user.username : 'PUBLIC',
      action: action,
      modul: modul,
      recordId: recordId || '',
      details: typeof details === 'string' ? details : JSON.stringify(CC.env.redaksi(details || {}))
    }]);
  }

  function catatInteraksi(kontakId, jenis, nomor, perihal, tanggal) {
    if (!kontakId) return;
    CC.env.db.insert('Interaksi_Kontak', [{
      id: CC.env.uuid(),
      kontakId: kontakId,
      jenisInteraksi: jenis,
      nomorDokumen: nomor || '-',
      perihal: perihal || '',
      tanggal: tanggal || CC.env.today()
    }]);
  }

  function alokasiNomorGlobal(kodeJenis, tanggalRefStr) {
    var d = tanggalRefStr ? new Date(tanggalRefStr) : new Date();
    if (isNaN(d.getTime())) d = new Date();
    var tahun = String(d.getFullYear());
    var bulan = d.getMonth() + 1;
    var counters = CC.env.db.all('Counter_Nomor');
    var row = counters.filter(function (c) { return String(c.tahun) === tahun && String(c.counterType || 'GLOBAL') === 'GLOBAL'; })[0];
    var nextNum = 1;
    if (!row) {
      CC.env.db.insert('Counter_Nomor', [{ id: 'CNT-' + tahun + '-GLOBAL', tahun: tahun, counterType: 'GLOBAL', nomorTerakhir: 1 }]);
    } else {
      nextNum = Number(row.nomorTerakhir || 0) + 1;
      CC.env.db.update('Counter_Nomor', row.id, { nomorTerakhir: nextNum });
    }
    var perusahaan = CC.env.db.all('Master_Perusahaan').filter(function (p) { return !p.deletedAt; })[0];
    var kodePerusahaan = (perusahaan && perusahaan.kodePerusahaan) ? perusahaan.kodePerusahaan : 'PT-ABC';
    return pad(nextNum, 3) + '/' + kodeJenis + '/' + kodePerusahaan + '/' + romawi(bulan) + '/' + tahun;
  }

  function hitungStatusKontrak(tanggalBerakhir) {
    if (!tanggalBerakhir) return 'AKTIF';
    var now = new Date(CC.env.today());
    var end = new Date(tanggalBerakhir);
    var diffDays = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return 'BERAKHIR';
    if (diffDays <= 30) return 'AKAN_BERAKHIR';
    return 'AKTIF';
  }

  function hitungSisaHari(tanggalBerakhir) {
    if (!tanggalBerakhir) return 9999;
    var now = new Date(CC.env.today());
    var end = new Date(tanggalBerakhir);
    return Math.ceil((end - now) / (1000 * 60 * 60 * 24));
  }

  function kumpulkanRadar(userRole) {
    var items = [];
    if (userRole === 'STAFF') return items;

    CC.env.db.all('Kontrak_Keluar').filter(function (r) { return !r.deletedAt; }).forEach(function (r) {
      var sisa = hitungSisaHari(r.tanggalBerakhir);
      if (sisa <= 90) {
        items.push({ id: r.id, sumber: 'KONTRAK_KELUAR', nomor: r.nomorKontrak, judul: r.mitra, tanggalBerakhir: r.tanggalBerakhir, sisaHari: sisa, klasifikasi: 'INTERNAL', lastNotifiedStage: r.lastNotifiedStage || '', scanUrl: r.scanUrl || '' });
      }
    });
    CC.env.db.all('Kontrak_Masuk').filter(function (r) { return !r.deletedAt; }).forEach(function (r) {
      var sisa = hitungSisaHari(r.tanggalBerakhir);
      if (sisa <= 90) {
        items.push({ id: r.id, sumber: 'KONTRAK_MASUK', nomor: r.idInternal + ' (' + r.nomorKontrak + ')', judul: r.perihal || r.pihakPemberiKerja, tanggalBerakhir: r.tanggalBerakhir, sisaHari: sisa, klasifikasi: 'INTERNAL', lastNotifiedStage: r.lastNotifiedStage || '', scanUrl: r.scanUrl || '' });
      }
    });
    CC.env.db.all('Arsip_Surat_Penting').filter(function (r) { return !r.deletedAt; }).forEach(function (r) {
      if (userRole !== 'SUPER_ADMIN' && r.klasifikasi === 'RAHASIA') return;
      var sisa = hitungSisaHari(r.tanggalBerakhir);
      if (sisa <= 90) {
        items.push({ id: r.id, sumber: 'ARSIP', nomor: r.nomorDokumen, judul: r.judulDokumen, tanggalBerakhir: r.tanggalBerakhir, sisaHari: sisa, klasifikasi: r.klasifikasi, lastNotifiedStage: r.lastNotifiedStage || '', scanUrl: r.scanUrl || '' });
      }
    });
    items.sort(function (a, b) { return a.sisaHari - b.sisaHari; });
    return items;
  }

  // ==========================================================================
  // A. AUTHENTICATION & SESSION
  // ==========================================================================
  CC.A['login'] = {
    publik: true, tulis: true,
    fn: function (ctx, p) {
      var username = String(p.username || '').trim();
      var password = String(p.password || '');
      if (!username || !password) throw err('VALIDATION', 'Username dan password wajib diisi.');
      var users = CC.env.db.all('Pengguna').filter(function (u) { return !u.deletedAt && u.username === username; });
      var user = users[0];
      if (!user) {
        // Constant-time dummy work untuk mencegah timing enumeration
        CC.env.pbkdf2(password, 'dummy_salt_32_chars_padding_0000', 1000);
        throw err('INVALID_CREDENTIALS', 'Username atau password salah.');
      }
      if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
        throw err('ACCOUNT_LOCKED', 'Akun terkunci sementara 15 menit karena 5x percobaan gagal.');
      }
      var computed = CC.env.pbkdf2(password, user.salt, 100000);
      if (!CC.env.samaAman(computed, user.passwordHash)) {
        var fails = Number(user.failedAttempts || 0) + 1;
        var patch = { failedAttempts: fails };
        if (fails >= 5) patch.lockedUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
        CC.env.db.update('Pengguna', user.id, patch);
        throw err('INVALID_CREDENTIALS', fails >= 5 ? 'Akun dikunci 15 menit karena 5x gagal login.' : 'Username atau password salah.');
      }
      CC.env.db.update('Pengguna', user.id, { failedAttempts: 0, lockedUntil: '' });
      var token = CC.env.buatToken(user);
      logAktivitas({ username: user.username }, 'LOGIN', 'AUTH', user.id, 'Login berhasil (' + user.role + ')');
      return {
        token: token,
        me: { id: user.id, username: user.username, role: user.role, nama: user.nama, email: user.email }
      };
    }
  };

  CC.A['logout'] = {
    tulis: true,
    fn: function (ctx) {
      CC.env.revokeAll(ctx.user.username);
      logAktivitas(ctx.user, 'LOGOUT', 'AUTH', ctx.user.id, 'Logout manual');
      return { success: true };
    }
  };

  CC.A['checkSession'] = {
    fn: function (ctx) {
      return { username: ctx.user.username, role: ctx.user.role, nama: ctx.user.nama, exp: ctx.user.exp };
    }
  };

  CC.A['changePassword'] = {
    tulis: true,
    fn: function (ctx, p) {
      var u = CC.env.db.get('Pengguna', ctx.user.id);
      if (!u) throw err('NOT_FOUND', 'Pengguna tidak ditemukan.');
      if (!CC.env.samaAman(CC.env.pbkdf2(p.oldPassword || '', u.salt, 100000), u.passwordHash)) {
        throw err('INVALID_PASSWORD', 'Password lama tidak sesuai.');
      }
      if (!p.newPassword || String(p.newPassword).length < 6) {
        throw err('VALIDATION', 'Password baru minimal 6 karakter.');
      }
      var newSalt = CC.env.acak(32);
      CC.env.db.update('Pengguna', u.id, {
        salt: newSalt,
        passwordHash: CC.env.pbkdf2(p.newPassword, newSalt, 100000)
      });
      logAktivitas(ctx.user, 'CHANGE_PASSWORD', 'AUTH', u.id, 'Ubah password');
      return { success: true };
    }
  };

  CC.A['auth.boot'] = {
    fn: function (ctx) {
      var u = ctx.user;
      var perusahaan = CC.env.db.all('Master_Perusahaan').filter(function (r) { return !r.deletedAt; })[0] || {};
      var pejabat = CC.env.db.all('Master_Pejabat').filter(function (r) { return !r.deletedAt; });
      var jenisSurat = CC.env.db.all('Master_Jenis_Surat').filter(function (r) { return String(r.isActive) !== 'false'; });
      var radar = kumpulkanRadar(u.role);
      var rahasiaMasked = {}, penyimpanan = {};
      if (u.role === 'SUPER_ADMIN') {
        (CC.env.rahasiakeys || []).forEach(function (k) {
          var v = CC.env.prop(k);
          rahasiaMasked[k] = { ada: !!v, masked: CC.env.samarkan(v) };
        });
        penyimpanan = {
          email: CC.env.prop('STORAGE_EMAIL', perusahaan.email || ''),
          rootFolderId: CC.env.prop('ROOT_FOLDER_ID', ''),
          uploadsFolderId: CC.env.prop('UPLOADS_FOLDER', ''),
          exportsFolderId: CC.env.prop('EXPORTS_FOLDER', ''),
          spreadsheetId: CC.env.prop('SPREADSHEET_ID', '')
        };
      }
      return {
        me: u,
        perusahaan: perusahaan,
        pejabat: pejabat,
        jenisSurat: jenisSurat,
        radarCount: radar.filter(function (x) { return x.sisaHari <= 30; }).length,
        rahasia: rahasiaMasked,
        penyimpanan: penyimpanan
      };
    }
  };

  // ==========================================================================
  // B. PUBLIC ENDPOINTS (4 Endpoints)
  // ==========================================================================
  CC.A['getPublicDashboard'] = {
    publik: true,
    fn: function () {
      var sm = CC.env.db.all('Surat_Masuk').filter(function (r) { return !r.deletedAt; });
      var sk = CC.env.db.all('Surat_Keluar').filter(function (r) { return !r.deletedAt && r.status === 'TERBIT'; });
      var kk = CC.env.db.all('Kontrak_Keluar').filter(function (r) { return !r.deletedAt && r.status !== 'BERAKHIR'; });
      var km = CC.env.db.all('Kontrak_Masuk').filter(function (r) { return !r.deletedAt && r.status !== 'BERAKHIR'; });
      var latest = sk.length ? sk[sk.length - 1] : null;
      var radar = kumpulkanRadar('ADMIN');
      return {
        latestLetter: latest ? { nomorSurat: latest.nomorSurat, kodeJenis: latest.kodeJenis, tanggalSurat: latest.tanggalSurat } : null,
        stats: {
          suratMasuk: sm.length,
          suratKeluar: sk.length,
          kontrakAktif: kk.length + km.length,
          radarCount: radar.filter(function (r) { return r.sisaHari <= 30; }).length
        },
        hotLeads: radar.slice(0, 3).map(function (r) {
          return { judul: r.sumber.replace('_', ' '), sisaHari: r.sisaHari };
        })
      };
    }
  };

  CC.A['getLatestLetter'] = {
    publik: true,
    fn: function () {
      var sk = CC.env.db.all('Surat_Keluar').filter(function (r) { return !r.deletedAt && r.status === 'TERBIT'; });
      var latest = sk.length ? sk[sk.length - 1] : null;
      return latest ? { nomorSurat: latest.nomorSurat, kodeJenis: latest.kodeJenis, tanggalSurat: latest.tanggalSurat } : null;
    }
  };

  CC.A['getDocumentStats'] = {
    publik: true,
    fn: function () {
      var sm = CC.env.db.all('Surat_Masuk').filter(function (r) { return !r.deletedAt; });
      var sk = CC.env.db.all('Surat_Keluar').filter(function (r) { return !r.deletedAt && r.status === 'TERBIT'; });
      var kk = CC.env.db.all('Kontrak_Keluar').filter(function (r) { return !r.deletedAt && r.status !== 'BERAKHIR'; });
      var km = CC.env.db.all('Kontrak_Masuk').filter(function (r) { return !r.deletedAt && r.status !== 'BERAKHIR'; });
      var radar = kumpulkanRadar('ADMIN');
      return { suratMasuk: sm.length, suratKeluar: sk.length, kontrakAktif: kk.length + km.length, radarCount: radar.length };
    }
  };

  CC.A['verifyQRCode'] = {
    publik: true, tulis: true,
    fn: function (ctx, p) {
      var code = String(p.code || '').trim().toUpperCase();
      if (!code) throw err('VALIDATION', 'Kode verifikasi wajib diisi.');
      var sk = CC.env.db.all('Surat_Keluar').filter(function (r) { return !r.deletedAt && String(r.verificationCode || '').toUpperCase() === code && (r.status === 'TERBIT' || r.status === 'DITARIK'); })[0];
      if (!sk) {
        CC.env.db.insert('QR_Verification', [{ id: CC.env.uuid(), verificationCode: code, nomorSurat: '-', scanDate: CC.env.now(), resultStatus: 'INVALID' }]);
        return { valid: false, status: 'INVALID' };
      }
      var pejabat = CC.env.db.get('Master_Pejabat', sk.pejabatTtdId);
      var penandatangan = pejabat ? (pejabat.namaPejabat + ', ' + pejabat.jabatan) : 'Pejabat Berwenang';
      CC.env.db.insert('QR_Verification', [{ id: CC.env.uuid(), verificationCode: code, nomorSurat: sk.nomorSurat, scanDate: CC.env.now(), resultStatus: sk.status }]);
      // PRD AC-QR-01 & AC-QR-02: ONLY 5 fields, never scanUrl or internal ID
      return {
        valid: sk.status === 'TERBIT',
        status: sk.status,
        alasanPublik: sk.status === 'DITARIK' ? (sk.alasanPublik || 'Dokumen telah ditarik oleh penerbit.') : '',
        fields: {
          nomorSurat: sk.nomorSurat,
          perihal: sk.perihal,
          kepada: sk.kepada,
          tanggalSurat: sk.tanggalSurat,
          penandatangan: penandatangan
        }
      };
    }
  };

  // ==========================================================================
  // C. DASHBOARD KPI
  // ==========================================================================
  CC.A['dash.data'] = {
    fn: function (ctx) {
      var sm = CC.env.db.all('Surat_Masuk').filter(function (r) { return !r.deletedAt; });
      var sk = CC.env.db.all('Surat_Keluar').filter(function (r) { return !r.deletedAt; });
      var kk = CC.env.db.all('Kontrak_Keluar').filter(function (r) { return !r.deletedAt; });
      var km = CC.env.db.all('Kontrak_Masuk').filter(function (r) { return !r.deletedAt; });
      var ef = CC.env.db.all('EFaktur').filter(function (r) { return !r.deletedAt; });
      var ba = CC.env.db.all('Berita_Acara').filter(function (r) { return !r.deletedAt; });
      var radar = kumpulkanRadar(ctx.user.role);
      var logs = ctx.user.role === 'STAFF' ? [] : CC.env.db.all('Log_Aktivitas').slice(-7).reverse();

      // Hitung tren 7 hari terakhir (hari ini - 6 s/d hari ini) dari data nyata
      var hariNama = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
      var labels = [], smArr = [], skArr = [];
      var todayStr = CC.env.today();
      var baseDate = new Date(todayStr + 'T00:00:00Z');
      for (var dOff = 6; dOff >= 0; dOff--) {
        var dt = new Date(baseDate.getTime() - dOff * 86400000);
        var ymd = dt.toISOString().slice(0, 10);
        labels.push(hariNama[dt.getUTCDay()]);
        smArr.push(sm.filter(function (r) { return String(r.tanggalTerima || '').slice(0, 10) === ymd; }).length);
        skArr.push(sk.filter(function (r) { return String(r.tanggalSurat || '').slice(0, 10) === ymd; }).length);
      }

      return {
        kpi: {
          suratMasuk: sm.length,
          suratKeluarTerbit: sk.filter(function (r) { return r.status === 'TERBIT'; }).length,
          suratKeluarDraf: sk.filter(function (r) { return r.status === 'DRAF'; }).length,
          kontrakKeluarAktif: kk.filter(function (r) { return hitungStatusKontrak(r.tanggalBerakhir) !== 'BERAKHIR'; }).length,
          kontrakMasukAktif: km.filter(function (r) { return hitungStatusKontrak(r.tanggalBerakhir) !== 'BERAKHIR'; }).length,
          efaktur: ef.length,
          beritaAcara: ba.length,
          radarUrgent: radar.filter(function (r) { return r.sisaHari <= 30; }).length
        },
        tren7Hari: { labels: labels, sm: smArr, sk: skArr },
        radarWidget: radar.slice(0, 7),
        recentLogs: logs
      };
    }
  };

  // ==========================================================================
  // D. SURAT MASUK (6 Endpoints)
  // ==========================================================================
  CC.A['getSuratMasukList'] = {
    fn: function (ctx) {
      var rows = CC.env.db.all('Surat_Masuk').filter(function (r) { return !r.deletedAt; });
      if (ctx.user.role === 'STAFF') {
        rows = rows.filter(function (r) { return r.createdBy === ctx.user.username; });
      }
      return rows.slice().reverse();
    }
  };

  CC.A['getSuratMasukById'] = {
    fn: function (ctx, p) {
      var r = CC.env.db.get('Surat_Masuk', p.id);
      if (!r || r.deletedAt) throw err('NOT_FOUND', 'Surat masuk tidak ditemukan.');
      return r;
    }
  };

  CC.A['addSuratMasuk'] = {
    tulis: true,
    fn: function (ctx, p) {
      var tahun = String((p.tanggalTerima || CC.env.today()).slice(0, 4));
      var existing = CC.env.db.all('Surat_Masuk').filter(function (r) { return String(r.tanggalTerima || '').indexOf(tahun) === 0; });
      var agenda = 'SM-' + tahun + '-' + pad(existing.length + 1, 4);
      var row = {
        id: CC.env.uuid(),
        nomorAgenda: agenda,
        tanggalTerima: p.tanggalTerima || CC.env.today(),
        kontakId: p.kontakId || '',
        asalSurat: p.asalSurat || '',
        perihal: p.perihal || '',
        disposisi: p.disposisi || 'Direktur',
        status: p.status || 'DICATAT',
        scanUrl: p.scanUrl || '',
        createdBy: ctx.user.username,
        deletedAt: ''
      };
      CC.env.db.insert('Surat_Masuk', [row]);
      catatInteraksi(row.kontakId, 'SM', row.nomorAgenda, row.perihal, row.tanggalTerima);
      logAktivitas(ctx.user, 'CREATE', 'SURAT_MASUK', row.id, 'Agenda: ' + row.nomorAgenda);
      return row;
    }
  };

  CC.A['updateSuratMasuk'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var r = CC.env.db.get('Surat_Masuk', p.id);
      if (!r || r.deletedAt) throw err('NOT_FOUND', 'Surat masuk tidak ditemukan.');
      var patch = {};
      ['tanggalTerima', 'kontakId', 'asalSurat', 'perihal', 'disposisi', 'status', 'scanUrl'].forEach(function (k) {
        if (p[k] !== undefined) patch[k] = p[k];
      });
      CC.env.db.update('Surat_Masuk', p.id, patch);
      logAktivitas(ctx.user, 'UPDATE', 'SURAT_MASUK', p.id, 'Update surat masuk ' + r.nomorAgenda);
      return CC.env.db.get('Surat_Masuk', p.id);
    }
  };

  CC.A['deleteSuratMasuk'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var r = CC.env.db.get('Surat_Masuk', p.id);
      if (!r || r.deletedAt) throw err('NOT_FOUND', 'Surat masuk tidak ditemukan.');
      CC.env.db.update('Surat_Masuk', p.id, { deletedAt: CC.env.today() });
      logAktivitas(ctx.user, 'SOFT_DELETE', 'SURAT_MASUK', p.id, 'Hapus surat masuk ' + r.nomorAgenda);
      return { success: true };
    }
  };

  CC.A['uploadScanSuratMasuk'] = {
    tulis: true,
    fn: function (ctx, p) {
      CC.env.db.update('Surat_Masuk', p.id, { scanUrl: p.scanUrl || '' });
      logAktivitas(ctx.user, 'UPLOAD_SCAN', 'SURAT_MASUK', p.id, 'Upload scan SM');
      return { success: true, scanUrl: p.scanUrl };
    }
  };

  // ==========================================================================
  // E. SURAT KELUAR (8 Endpoints)
  // ==========================================================================
  CC.A['getSuratKeluarList'] = {
    fn: function () {
      return CC.env.db.all('Surat_Keluar').filter(function (r) { return !r.deletedAt; }).slice().reverse();
    }
  };

  CC.A['getSuratKeluarById'] = {
    fn: function (ctx, p) {
      var r = CC.env.db.get('Surat_Keluar', p.id);
      if (!r || r.deletedAt) throw err('NOT_FOUND', 'Surat keluar tidak ditemukan.');
      return r;
    }
  };

  function buildNotaDetailFromSj(sjRow, sjNomor) {
    var sj = {};
    try { sj = JSON.parse(sjRow.detailSj || '{}') || {}; } catch (e) { sj = {}; }
    var items = (sj.items || []).filter(function (m) { return m && m.nama; }).map(function (m) {
      return {
        nama: String(m.nama || '').trim(),
        qty: Number(m.qty || 0),
        satuan: String(m.satuan || 'Pcs').trim(),
        harga: 0
      };
    });
    return JSON.stringify({
      jenisForm: 'NOTA',
      metodeBayar: 'Transfer Bank',
      statusBayar: 'Belum Lunas',
      alamat: String(sj.alamat || '').trim(),
      telepon: '',
      noPo: String(sjNomor || '').trim(),
      items: items,
      diskon: 0,
      dpp: 0,
      dppLainnya: 0,
      ppn: 0,
      dpUangMuka: 0,
      catatan: '',
      infoTransfer: '',
      penerima: String(sj.penerimaNama || '').trim(),
      mengetahuiNama: String(sj.mengetahuiNama || '').trim(),
      mengetahuiJabatan: String(sj.mengetahuiJabatan || '').trim(),
      penandatangan: String(sj.penandatangan || '').trim(),
      penandatanganJabatan: String(sj.penandatanganJabatan || '').trim(),
      sumberSjId: sjRow.id || '',
      sumberSjNomor: sjNomor || ''
    });
  }

  function buatNotaOtomatisDariSj(ctx, sjRow, langsungTerbit) {
    var tgl = sjRow.tanggalSurat || CC.env.today();
    var nomorNt = '';
    var verNt = '';
    if (langsungTerbit) {
      nomorNt = alokasiNomorGlobal('NT', tgl);
      verNt = CC.env.acak(10, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789');
    }
    var perihalNt = /^nota\b/i.test(String(sjRow.perihal || ''))
      ? sjRow.perihal
      : ('Nota ' + (sjRow.perihal || sjRow.kepada || 'Pengiriman'));
    var notaRow = {
      id: CC.env.uuid(),
      nomorSurat: nomorNt,
      kodeJenis: 'NT',
      tanggalSurat: tgl,
      kontakId: sjRow.kontakId || '',
      kepada: sjRow.kepada || '',
      perihal: perihalNt,
      pejabatTtdId: sjRow.pejabatTtdId || '',
      status: langsungTerbit ? 'TERBIT' : 'DRAF',
      qrCodeUrl: verNt ? ('?v=' + verNt) : '',
      verificationCode: verNt,
      alasanPublik: '',
      scanUrl: '',
      detailSj: buildNotaDetailFromSj(sjRow, sjRow.nomorSurat || ''),
      createdBy: ctx.user.username,
      deletedAt: ''
    };
    CC.env.db.insert('Surat_Keluar', [notaRow]);
    if (langsungTerbit) {
      catatInteraksi(notaRow.kontakId, 'SK', nomorNt, notaRow.perihal, tgl);
      logAktivitas(ctx.user, 'TERBIT', 'SURAT_KELUAR', notaRow.id, 'Terbit Nota otomatis dari SJ ' + (sjRow.nomorSurat || '') + ': ' + nomorNt);
    } else {
      logAktivitas(ctx.user, 'CREATE_DRAF', 'SURAT_KELUAR', notaRow.id, 'Draf Nota otomatis dari SJ: ' + notaRow.perihal);
    }
    return notaRow;
  }

  CC.A['addSuratKeluar'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      if (!p.kodeJenis || !p.perihal) throw err('VALIDATION', 'Jenis surat dan perihal wajib diisi.');
      var tgl = p.tanggalSurat || CC.env.today();
      var langsungTerbit = !!p.langsungTerbit;
      var nomor = langsungTerbit ? alokasiNomorGlobal(p.kodeJenis, tgl) : '';
      var verCode = langsungTerbit ? CC.env.acak(10, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789') : '';
      var row = {
        id: CC.env.uuid(),
        nomorSurat: nomor, // BR-NOM-07: DRAF belum punya nomor
        kodeJenis: p.kodeJenis,
        tanggalSurat: tgl,
        kontakId: p.kontakId || '',
        kepada: p.kepada || '',
        perihal: p.perihal,
        pejabatTtdId: p.pejabatTtdId || '',
        status: langsungTerbit ? 'TERBIT' : 'DRAF',
        qrCodeUrl: verCode ? ('?v=' + verCode) : '',
        verificationCode: verCode,
        alasanPublik: '',
        scanUrl: '',
        detailSj: p.detailSj || '',
        createdBy: ctx.user.username,
        deletedAt: ''
      };
      CC.env.db.insert('Surat_Keluar', [row]);
      if (langsungTerbit) {
        catatInteraksi(row.kontakId, 'SK', nomor, row.perihal, tgl);
        logAktivitas(ctx.user, 'TERBIT', 'SURAT_KELUAR', row.id, 'Terbit nomor: ' + nomor);
      } else {
        logAktivitas(ctx.user, 'CREATE_DRAF', 'SURAT_KELUAR', row.id, 'Draf SK: ' + row.perihal);
      }
      var hasil = Object.assign({}, row);
      if (p.kodeJenis === 'SJ' && p.buatNotaOtomatis) {
        hasil.notaTerkait = buatNotaOtomatisDariSj(ctx, row, langsungTerbit);
      }
      return hasil;
    }
  };

  CC.A['simpanSuratJalanBatch'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var list = (p && Array.isArray(p.items)) ? p.items : [];
      if (!list.length) throw err('VALIDATION', 'Daftar tujuan Surat Jalan batch tidak boleh kosong.');
      var langsungTerbit = !!(p && p.langsungTerbit);
      var buatNota = !!(p && p.buatNotaOtomatis);
      var createdSj = [];
      var createdNota = [];
      list.forEach(function (it) {
        if (!it || !it.kepada) return;
        var tgl = it.tanggalSurat || (p && p.tanggalSurat) || CC.env.today();
        var perihal = it.perihal || (p && p.perihal) || 'Pengiriman Barang';
        var nomor = langsungTerbit ? alokasiNomorGlobal('SJ', tgl) : '';
        var verCode = langsungTerbit ? CC.env.acak(10, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789') : '';
        var row = {
          id: CC.env.uuid(),
          nomorSurat: nomor,
          kodeJenis: 'SJ',
          tanggalSurat: tgl,
          kontakId: it.kontakId || '',
          kepada: String(it.kepada || '').trim(),
          perihal: perihal,
          pejabatTtdId: it.pejabatTtdId || (p && p.pejabatTtdId) || '',
          status: langsungTerbit ? 'TERBIT' : 'DRAF',
          qrCodeUrl: verCode ? ('?v=' + verCode) : '',
          verificationCode: verCode,
          alasanPublik: '',
          scanUrl: '',
          detailSj: it.detailSj || '',
          createdBy: ctx.user.username,
          deletedAt: ''
        };
        CC.env.db.insert('Surat_Keluar', [row]);
        if (langsungTerbit) {
          catatInteraksi(row.kontakId, 'SK', nomor, row.perihal, tgl);
          logAktivitas(ctx.user, 'TERBIT', 'SURAT_KELUAR', row.id, 'Terbit SJ batch: ' + nomor);
        } else {
          logAktivitas(ctx.user, 'CREATE_DRAF', 'SURAT_KELUAR', row.id, 'Draf SJ batch: ' + row.kepada);
        }
        createdSj.push(row);
        if (buatNota) {
          createdNota.push(buatNotaOtomatisDariSj(ctx, row, langsungTerbit));
        }
      });
      return {
        sjList: createdSj,
        notaList: createdNota,
        totalSj: createdSj.length,
        totalNota: createdNota.length
      };
    }
  };

  CC.A['updateSuratKeluarDraf'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var r = CC.env.db.get('Surat_Keluar', p.id);
      if (!r || r.deletedAt) throw err('NOT_FOUND', 'Surat keluar tidak ditemukan.');
      var patch = {};
      var allowed = r.status === 'DRAF'
        ? ['kodeJenis', 'tanggalSurat', 'kontakId', 'kepada', 'perihal', 'pejabatTtdId', 'scanUrl', 'detailSj']
        : ['tanggalSurat', 'kontakId', 'kepada', 'perihal', 'pejabatTtdId', 'scanUrl', 'detailSj'];
      allowed.forEach(function (k) {
        if (p[k] !== undefined) patch[k] = p[k];
      });
      CC.env.db.update('Surat_Keluar', p.id, patch);
      logAktivitas(ctx.user, 'UPDATE', 'SURAT_KELUAR', p.id, 'Update surat keluar ' + (r.nomorSurat || '(Draf)'));
      return CC.env.db.get('Surat_Keluar', p.id);
    }
  };

  CC.A['deleteSuratKeluarDraf'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var r = CC.env.db.get('Surat_Keluar', p.id);
      if (!r || r.deletedAt) throw err('NOT_FOUND', 'Surat keluar tidak ditemukan.');
      CC.env.db.update('Surat_Keluar', p.id, { deletedAt: CC.env.today() });
      logAktivitas(ctx.user, 'SOFT_DELETE', 'SURAT_KELUAR', p.id, 'Hapus surat keluar ' + (r.nomorSurat || '(Draf)'));
      return { success: true };
    }
  };

  CC.A['terbitkanSuratKeluar'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var r = CC.env.db.get('Surat_Keluar', p.id);
      if (!r || r.deletedAt) throw err('NOT_FOUND', 'Surat keluar tidak ditemukan.');
      if (r.status !== 'DRAF') throw err('VALIDATION', 'Surat sudah diterbitkan.');
      var tglServer = r.tanggalSurat || CC.env.today(); // Gunakan tanggal surat yang diinput atau tanggal server
      var nomor = alokasiNomorGlobal(r.kodeJenis, tglServer);
      var verCode = CC.env.acak(10, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789');
      CC.env.db.update('Surat_Keluar', p.id, {
        nomorSurat: nomor,
        tanggalSurat: tglServer,
        status: 'TERBIT',
        verificationCode: verCode,
        qrCodeUrl: '?v=' + verCode
      });
      catatInteraksi(r.kontakId, 'SK', nomor, r.perihal, tglServer);
      logAktivitas(ctx.user, 'TERBIT', 'SURAT_KELUAR', p.id, 'Terbit nomor: ' + nomor);
      return CC.env.db.get('Surat_Keluar', p.id);
    }
  };

  CC.A['tarikSuratKeluar'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var r = CC.env.db.get('Surat_Keluar', p.id);
      if (!r || r.deletedAt) throw err('NOT_FOUND', 'Surat keluar tidak ditemukan.');
      if (r.status !== 'TERBIT') throw err('VALIDATION', 'Hanya surat TERBIT yang dapat ditarik.');
      CC.env.db.update('Surat_Keluar', p.id, {
        status: 'DITARIK',
        alasanPublik: p.alasanPublik || 'Ditarik oleh penerbit.'
      });
      logAktivitas(ctx.user, 'TARIK', 'SURAT_KELUAR', p.id, 'Tarik surat ' + r.nomorSurat);
      return CC.env.db.get('Surat_Keluar', p.id);
    }
  };

  CC.A['uploadScanSuratKeluar'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      CC.env.db.update('Surat_Keluar', p.id, { scanUrl: p.scanUrl || '' });
      logAktivitas(ctx.user, 'UPLOAD_SCAN', 'SURAT_KELUAR', p.id, 'Upload scan SK');
      return { success: true };
    }
  };

  // ==========================================================================
  // F. KONTRAK KELUAR & KONTRAK MASUK (10 Endpoints)
  // ==========================================================================
  CC.A['getKontrakKeluarList'] = {
    fn: function () {
      return CC.env.db.all('Kontrak_Keluar').filter(function (r) { return !r.deletedAt; }).map(function (r) {
        r.status = hitungStatusKontrak(r.tanggalBerakhir);
        return r;
      }).reverse();
    }
  };

  CC.A['getKontrakKeluarById'] = {
    fn: function (ctx, p) {
      var r = CC.env.db.get('Kontrak_Keluar', p.id);
      if (!r || r.deletedAt) throw err('NOT_FOUND', 'Kontrak keluar tidak ditemukan.');
      return r;
    }
  };

  CC.A['addKontrakKeluar'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var kode = p.kodeJenis || 'KTR';
      var nomor = alokasiNomorGlobal(kode, p.tanggalMulai || CC.env.today());
      var row = {
        id: CC.env.uuid(),
        nomorKontrak: nomor,
        kodeJenis: kode,
        kontakId: p.kontakId || '',
        mitra: p.mitra || '',
        nilaiKontrak: Number(p.nilaiKontrak || 0),
        tanggalMulai: p.tanggalMulai || CC.env.today(),
        tanggalBerakhir: p.tanggalBerakhir || '',
        status: hitungStatusKontrak(p.tanggalBerakhir),
        lastNotifiedStage: '',
        scanUrl: p.scanUrl || '',
        deletedAt: ''
      };
      CC.env.db.insert('Kontrak_Keluar', [row]);
      catatInteraksi(row.kontakId, 'KTR_OUT', row.nomorKontrak, 'Kontrak Keluar: ' + row.mitra, row.tanggalMulai);
      logAktivitas(ctx.user, 'CREATE', 'KONTRAK_KELUAR', row.id, 'Kontrak Keluar: ' + row.nomorKontrak);
      return row;
    }
  };

  CC.A['updateKontrakKeluar'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var r = CC.env.db.get('Kontrak_Keluar', p.id);
      if (!r || r.deletedAt) throw err('NOT_FOUND', 'Kontrak tidak ditemukan.');
      var patch = {};
      ['mitra', 'kontakId', 'nilaiKontrak', 'tanggalMulai', 'tanggalBerakhir', 'scanUrl'].forEach(function (k) {
        if (p[k] !== undefined) patch[k] = p[k];
      });
      patch.status = hitungStatusKontrak(patch.tanggalBerakhir || r.tanggalBerakhir);
      CC.env.db.update('Kontrak_Keluar', p.id, patch);
      return CC.env.db.get('Kontrak_Keluar', p.id);
    }
  };

  CC.A['deleteKontrakKeluar'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      CC.env.db.update('Kontrak_Keluar', p.id, { deletedAt: CC.env.today() });
      logAktivitas(ctx.user, 'SOFT_DELETE', 'KONTRAK_KELUAR', p.id, 'Hapus kontrak keluar');
      return { success: true };
    }
  };

  CC.A['getKontrakMasukList'] = {
    fn: function () {
      return CC.env.db.all('Kontrak_Masuk').filter(function (r) { return !r.deletedAt; }).map(function (r) {
        r.status = hitungStatusKontrak(r.tanggalBerakhir);
        return r;
      }).reverse();
    }
  };

  CC.A['getKontrakMasukById'] = {
    fn: function (ctx, p) {
      var r = CC.env.db.get('Kontrak_Masuk', p.id);
      if (!r || r.deletedAt) throw err('NOT_FOUND', 'Kontrak masuk tidak ditemukan.');
      return r;
    }
  };

  CC.A['addKontrakMasuk'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var nomor = String(p.nomorKontrak || '').trim();
      var tglMulai = p.tanggalMulai || CC.env.today();
      var tahun = String(tglMulai).slice(0, 4);
      if (!nomor) throw err('VALIDATION', 'Nomor kontrak dari pemberi kerja wajib diisi.');
      // PRD v3.2.1: Unique per tahun (nomorKontrak, YEAR(tanggalMulai))
      var dup = CC.env.db.all('Kontrak_Masuk').filter(function (r) {
        return !r.deletedAt && String(r.nomorKontrak).trim().toLowerCase() === nomor.toLowerCase() && String(r.tanggalMulai).slice(0, 4) === tahun;
      })[0];
      if (dup) {
        throw err('KONTRAK_MASUK_DUPLICATE_NOMOR', 'Nomor kontrak "' + nomor + '" sudah terdaftar di tahun ' + tahun + ' (' + dup.idInternal + ').', { existing: dup });
      }
      var existingYear = CC.env.db.all('Kontrak_Masuk').filter(function (r) { return String(r.idInternal || '').indexOf('KM-' + tahun + '-') === 0; });
      var idInternal = 'KM-' + tahun + '-' + pad(existingYear.length + 1, 4);
      var row = {
        id: CC.env.uuid(),
        idInternal: idInternal,
        nomorKontrak: nomor,
        pihakPemberiKerja: p.pihakPemberiKerja || '',
        perihal: p.perihal || '',
        nilaiKontrak: Number(p.nilaiKontrak || 0),
        tanggalMulai: tglMulai,
        tanggalBerakhir: p.tanggalBerakhir || '',
        status: hitungStatusKontrak(p.tanggalBerakhir),
        lastNotifiedStage: '',
        scanUrl: p.scanUrl || '',
        deletedAt: ''
      };
      CC.env.db.insert('Kontrak_Masuk', [row]);
      catatInteraksi(p.kontakId || '', 'KTR_IN', row.idInternal, row.pihakPemberiKerja, row.tanggalMulai);
      logAktivitas(ctx.user, 'CREATE', 'KONTRAK_MASUK', row.id, 'Kontrak Masuk: ' + idInternal);
      return row;
    }
  };

  CC.A['updateKontrakMasuk'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var r = CC.env.db.get('Kontrak_Masuk', p.id);
      if (!r || r.deletedAt) throw err('NOT_FOUND', 'Kontrak masuk tidak ditemukan.');
      var patch = {};
      ['nomorKontrak', 'pihakPemberiKerja', 'perihal', 'nilaiKontrak', 'tanggalMulai', 'tanggalBerakhir', 'scanUrl'].forEach(function (k) {
        if (p[k] !== undefined) patch[k] = p[k];
      });
      if (patch.nomorKontrak !== undefined) {
        var nomor = String(patch.nomorKontrak || '').trim();
        var tahun = String(patch.tanggalMulai || r.tanggalMulai || '').slice(0, 4);
        if (!nomor) throw err('VALIDATION', 'Nomor kontrak eksternal wajib diisi.');
        var dup = CC.env.db.all('Kontrak_Masuk').filter(function (x) {
          return !x.deletedAt && x.id !== p.id && String(x.nomorKontrak).trim().toLowerCase() === nomor.toLowerCase() && String(x.tanggalMulai).slice(0, 4) === tahun;
        })[0];
        if (dup) throw err('KONTRAK_MASUK_DUPLICATE_NOMOR', 'Nomor kontrak "' + nomor + '" sudah terdaftar di tahun ' + tahun + ' (' + dup.idInternal + ').');
        patch.nomorKontrak = nomor;
      }
      patch.status = hitungStatusKontrak(patch.tanggalBerakhir || r.tanggalBerakhir);
      CC.env.db.update('Kontrak_Masuk', p.id, patch);
      logAktivitas(ctx.user, 'UPDATE', 'KONTRAK_MASUK', p.id, 'Update kontrak masuk ' + r.idInternal);
      return CC.env.db.get('Kontrak_Masuk', p.id);
    }
  };

  CC.A['deleteKontrakMasuk'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      CC.env.db.update('Kontrak_Masuk', p.id, { deletedAt: CC.env.today() });
      logAktivitas(ctx.user, 'SOFT_DELETE', 'KONTRAK_MASUK', p.id, 'Hapus kontrak masuk');
      return { success: true };
    }
  };

  // ==========================================================================
  // G. E-FAKTUR (5 Endpoints — IMMUTABLE nomorEFaktur v3.2.1)
  // ==========================================================================
  function normalisasiEFaktur(no) {
    return String(no || '').replace(/[.\-\s]/g, '').trim();
  }

  CC.A['getEFakturList'] = {
    fn: function () {
      return CC.env.db.all('EFaktur').filter(function (r) { return !r.deletedAt; }).slice().reverse();
    }
  };

  CC.A['getEFakturById'] = {
    fn: function (ctx, p) {
      var r = CC.env.db.get('EFaktur', p.id);
      if (!r || r.deletedAt) throw err('NOT_FOUND', 'E-Faktur tidak ditemukan.');
      return r;
    }
  };

  CC.A['addEFaktur'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var norm = normalisasiEFaktur(p.nomorEFaktur);
      if (!norm) throw err('VALIDATION', 'Nomor E-Faktur DJP wajib diisi.');
      var dup = CC.env.db.all('EFaktur').filter(function (r) { return !r.deletedAt && normalisasiEFaktur(r.nomorEFaktur) === norm; })[0];
      if (dup) throw err('DUPLICATE_EFAKTUR', 'Nomor E-Faktur "' + norm + '" sudah terdaftar.');
      var dppVal = Number(p.dpp || 0);
      var dppLainVal = p.dppLainnya !== undefined ? Number(p.dppLainnya || 0) : Math.round((dppVal * 11) / 12);
      var ppnVal = p.ppn !== undefined ? Number(p.ppn) : Math.round(dppLainVal * 0.12);
      var row = {
        id: CC.env.uuid(),
        nomorEFaktur: norm,
        tujuanCustomer: p.tujuanCustomer || '',
        npwpLawanTransaksi: p.npwpLawanTransaksi || '',
        perihal: p.perihal || '',
        tanggalEFaktur: p.tanggalEFaktur || CC.env.today(),
        nilaiFaktur: Number(p.nilaiFaktur || 0),
        dpp: dppVal,
        dppLainnya: dppLainVal,
        ppn: ppnVal,
        statusCoretax: p.statusCoretax || (/^(011|041)/.test(norm) ? 'Pengganti' : 'Normal'),
        statusBayar: p.statusBayar === 'TERBAYAR' ? 'TERBAYAR' : 'BELUM',
        catatan: p.catatan || '',
        scanUrl: p.scanUrl || '',
        createdBy: ctx.user.username,
        deletedAt: ''
      };
      CC.env.db.insert('EFaktur', [row]);
      catatInteraksi(p.kontakId || '', 'EFAK', row.nomorEFaktur, row.tujuanCustomer, row.tanggalEFaktur);
      logAktivitas(ctx.user, 'CREATE', 'EFAKTUR', row.id, 'Upload E-Faktur ' + row.nomorEFaktur);
      return row;
    }
  };

  CC.A['updateEFaktur'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var r = CC.env.db.get('EFaktur', p.id);
      if (!r || r.deletedAt) throw err('NOT_FOUND', 'E-Faktur tidak ditemukan.');
      var patch = {};
      if (p.nomorEFaktur !== undefined) {
        var norm = normalisasiEFaktur(p.nomorEFaktur);
        if (!norm) throw err('VALIDATION', 'Nomor E-Faktur Coretax/DJP wajib diisi.');
        var dup = CC.env.db.all('EFaktur').filter(function (x) {
          return !x.deletedAt && x.id !== p.id && normalisasiEFaktur(x.nomorEFaktur) === norm;
        })[0];
        if (dup) throw err('DUPLICATE_EFAKTUR', 'Nomor E-Faktur "' + norm + '" sudah digunakan oleh faktur lain.');
        patch.nomorEFaktur = norm;
      }
      ['tujuanCustomer', 'npwpLawanTransaksi', 'perihal', 'tanggalEFaktur', 'nilaiFaktur', 'dpp', 'dppLainnya', 'ppn', 'statusCoretax', 'statusBayar', 'catatan', 'scanUrl'].forEach(function (k) {
        if (p[k] !== undefined) patch[k] = p[k];
      });
      CC.env.db.update('EFaktur', p.id, patch);
      logAktivitas(ctx.user, 'UPDATE', 'EFAKTUR', p.id, 'Update E-Faktur ' + (patch.nomorEFaktur || r.nomorEFaktur) + (patch.statusBayar ? (' [Bayar: ' + patch.statusBayar + ']') : ''));
      return CC.env.db.get('EFaktur', p.id);
    }
  };

  CC.A['deleteEFaktur'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      CC.env.db.update('EFaktur', p.id, { deletedAt: CC.env.today() });
      logAktivitas(ctx.user, 'SOFT_DELETE', 'EFAKTUR', p.id, 'Soft-delete E-Faktur');
      return { success: true };
    }
  };

  // ==========================================================================
  // H. BERITA ACARA (4 Endpoints — Retroaktif per TAHUN_KEGIATAN)
  // ==========================================================================
  CC.A['getBeritaAcaraList'] = {
    fn: function () {
      return CC.env.db.all('Berita_Acara').filter(function (r) { return !r.deletedAt; }).slice().reverse();
    }
  };

  CC.A['addBeritaAcara'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var tglKeg = p.tanggalKegiatan || CC.env.today();
      var tahunKeg = Number(String(tglKeg).slice(0, 4));
      var tahunNow = new Date().getFullYear();
      if (tahunKeg < tahunNow - 5 || tahunKeg > tahunNow + 1) {
        throw err('VALIDATION', 'Tanggal kegiatan retroaktif maksimal 5 tahun ke belakang.');
      }
      var kode = p.kodeJenis || 'BAST';
      var nomor = alokasiNomorGlobal(kode, tglKeg);
      var row = {
        id: CC.env.uuid(),
        nomorBA: nomor,
        kodeJenis: kode,
        tanggalKegiatan: tglKeg,
        kontakId: p.kontakId || '',
        mitra: p.mitra || '',
        perihal: p.perihal || '',
        lastNotifiedStage: '',
        scanUrl: p.scanUrl || '',
        deletedAt: ''
      };
      CC.env.db.insert('Berita_Acara', [row]);
      catatInteraksi(row.kontakId, 'BA', row.nomorBA, row.perihal, row.tanggalKegiatan);
      logAktivitas(ctx.user, 'CREATE', 'BERITA_ACARA', row.id, 'Terbit BA: ' + row.nomorBA);
      return row;
    }
  };

  CC.A['updateBeritaAcara'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var r = CC.env.db.get('Berita_Acara', p.id);
      if (!r || r.deletedAt) throw err('NOT_FOUND', 'Berita Acara tidak ditemukan.');
      var patch = {};
      ['mitra', 'perihal', 'scanUrl'].forEach(function (k) { if (p[k] !== undefined) patch[k] = p[k]; });
      CC.env.db.update('Berita_Acara', p.id, patch);
      return CC.env.db.get('Berita_Acara', p.id);
    }
  };

  CC.A['deleteBeritaAcara'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      CC.env.db.update('Berita_Acara', p.id, { deletedAt: CC.env.today() });
      logAktivitas(ctx.user, 'SOFT_DELETE', 'BERITA_ACARA', p.id, 'Soft-delete Berita Acara');
      return { success: true };
    }
  };

  // ==========================================================================
  // I. ARSIP PENTING & RADAR TENGGAT (Server-Side RAHASIA Filter)
  // ==========================================================================
  CC.A['getArsipPentingList'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'],
    fn: function (ctx) {
      var rows = CC.env.db.all('Arsip_Surat_Penting').filter(function (r) { return !r.deletedAt; });
      // PRD HIGH-03 & AC-CORE-13: Admin tidak pernah menerima dokumen RAHASIA
      if (ctx.user.role !== 'SUPER_ADMIN') {
        rows = rows.filter(function (r) { return r.klasifikasi !== 'RAHASIA'; });
      }
      return rows.slice().reverse();
    }
  };

  CC.A['addArsipPenting'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var klas = p.klasifikasi || 'INTERNAL';
      if (klas === 'RAHASIA' && ctx.user.role !== 'SUPER_ADMIN') {
        throw err('FORBIDDEN', 'Hanya Super Admin yang dapat membuat arsip RAHASIA.');
      }
      var row = {
        id: CC.env.uuid(),
        judulDokumen: p.judulDokumen || '',
        jenisDokumen: p.jenisDokumen || 'Izin Usaha',
        nomorDokumen: p.nomorDokumen || '',
        tanggalTerbit: p.tanggalTerbit || CC.env.today(),
        tanggalBerakhir: p.tanggalBerakhir || '',
        klasifikasi: klas,
        lastNotifiedStage: '',
        scanUrl: p.scanUrl || '',
        deletedAt: ''
      };
      CC.env.db.insert('Arsip_Surat_Penting', [row]);
      logAktivitas(ctx.user, 'CREATE', 'ARSIP_PENTING', row.id, 'Arsip: ' + row.judulDokumen);
      return row;
    }
  };

  CC.A['updateArsipPenting'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var r = CC.env.db.get('Arsip_Surat_Penting', p.id);
      if (!r || r.deletedAt) throw err('NOT_FOUND', 'Arsip tidak ditemukan.');
      if (r.klasifikasi === 'RAHASIA' && ctx.user.role !== 'SUPER_ADMIN') {
        throw err('FORBIDDEN', 'Akses ditolak untuk arsip RAHASIA.');
      }
      var patch = {};
      ['judulDokumen', 'jenisDokumen', 'nomorDokumen', 'tanggalTerbit', 'tanggalBerakhir', 'klasifikasi', 'scanUrl'].forEach(function (k) {
        if (p[k] !== undefined) patch[k] = p[k];
      });
      if (patch.klasifikasi === 'RAHASIA' && ctx.user.role !== 'SUPER_ADMIN') {
        throw err('FORBIDDEN', 'Hanya Super Admin yang dapat menetapkan klasifikasi RAHASIA.');
      }
      CC.env.db.update('Arsip_Surat_Penting', p.id, patch);
      logAktivitas(ctx.user, 'UPDATE', 'ARSIP_PENTING', p.id, 'Update arsip ' + (patch.judulDokumen || r.judulDokumen));
      return CC.env.db.get('Arsip_Surat_Penting', p.id);
    }
  };

  CC.A['deleteArsipPenting'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var r = CC.env.db.get('Arsip_Surat_Penting', p.id);
      if (!r || r.deletedAt) throw err('NOT_FOUND', 'Arsip tidak ditemukan.');
      if (r.klasifikasi === 'RAHASIA' && ctx.user.role !== 'SUPER_ADMIN') {
        throw err('FORBIDDEN', 'Akses ditolak untuk arsip RAHASIA.');
      }
      CC.env.db.update('Arsip_Surat_Penting', p.id, { deletedAt: CC.env.today() });
      return { success: true };
    }
  };

  CC.A['getRadarTenggat'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'],
    fn: function (ctx) {
      return kumpulkanRadar(ctx.user.role);
    }
  };

  CC.A['jalankanRadarManual'] = {
    roles: ['SUPER_ADMIN'], triggerAllowed: true, tulis: true,
    fn: function (ctx) {
      var radar = kumpulkanRadar('SUPER_ADMIN');
      var users = CC.env.db.all('Pengguna').filter(function (u) { return !u.deletedAt && u.email; });
      var superEmails = users.filter(function (u) { return u.role === 'SUPER_ADMIN'; }).map(function (u) { return u.email; });
      var adminEmails = users.filter(function (u) { return u.role === 'ADMIN' || u.role === 'SUPER_ADMIN'; }).map(function (u) { return u.email; });
      var sentCount = 0;

      radar.forEach(function (item) {
        var stage = item.sisaHari <= 7 ? 'H-7' : item.sisaHari <= 30 ? 'H-30' : item.sisaHari <= 60 ? 'H-60' : 'H-90';
        var already = CC.env.db.all('Notification_History').some(function (n) {
          return n.recordId === item.id && n.stage === stage;
        });
        if (already) return;
        var recipients = stage === 'H-90' ? superEmails : adminEmails;
        if (recipients.length) {
          CC.env.antreEmail(recipients.join(','), '[Radar Tenggat ' + stage + '] ' + item.judul, '<p>Dokumen <b>' + item.nomor + '</b> (' + item.judul + ') akan berakhir dalam <b>' + item.sisaHari + ' hari</b> (' + item.tanggalBerakhir + ').</p>');
          CC.env.db.insert('Notification_History', [{ id: CC.env.uuid(), recordId: item.id, recordType: item.sumber, stage: stage, sentDate: CC.env.today(), recipients: recipients.join(',') }]);
          var tbl = item.sumber === 'KONTRAK_KELUAR' ? 'Kontrak_Keluar' : item.sumber === 'KONTRAK_MASUK' ? 'Kontrak_Masuk' : 'Arsip_Surat_Penting';
          CC.env.db.update(tbl, item.id, { lastNotifiedStage: stage });
          sentCount++;
        }
      });
      logAktivitas(ctx.user, 'RADAR_CHECK', 'RADAR', 'BATCH', 'Diproses: ' + radar.length + ', Antre Email: ' + sentCount);
      return { totalRadar: radar.length, notifikasiBaru: sentCount };
    }
  };

  // ==========================================================================
  // J. CRM KONTAK (Soft-Delete + Interaksi)
  // ==========================================================================
  CC.A['getKontakList'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'],
    fn: function () {
      var kontak = CC.env.db.all('Kontak_CRM').filter(function (r) { return !r.deletedAt; });
      var inter = CC.env.db.all('Interaksi_Kontak');
      var countMap = {};
      inter.forEach(function (x) { countMap[x.kontakId] = (countMap[x.kontakId] || 0) + 1; });
      return kontak.map(function (k) {
        return Object.assign({}, k, { jumlahInteraksi: countMap[k.id] || 0 });
      }).reverse();
    }
  };

  CC.A['getKontakDetail'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'],
    fn: function (ctx, p) {
      var k = CC.env.db.get('Kontak_CRM', p.id);
      if (!k || k.deletedAt) throw err('NOT_FOUND', 'Kontak tidak ditemukan.');
      var riwayat = CC.env.db.all('Interaksi_Kontak').filter(function (x) { return x.kontakId === k.id; }).reverse();
      return { kontak: k, riwayat: riwayat };
    }
  };

  CC.A['addKontak'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      if (!p.namaKontak) throw err('VALIDATION', 'Nama kontak wajib diisi.');
      var row = {
        id: CC.env.uuid(),
        namaKontak: p.namaKontak,
        kategori: p.kategori || 'Mitra Bisnis',
        telepon: p.telepon || '',
        email: p.email || '',
        pic: p.pic || '',
        alamat: p.alamat || '',
        deletedAt: ''
      };
      CC.env.db.insert('Kontak_CRM', [row]);
      logAktivitas(ctx.user, 'CREATE', 'CRM_KONTAK', row.id, 'Tambah kontak: ' + row.namaKontak);
      return row;
    }
  };

  CC.A['updateKontak'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var k = CC.env.db.get('Kontak_CRM', p.id);
      if (!k || k.deletedAt) throw err('NOT_FOUND', 'Kontak tidak ditemukan.');
      var patch = {};
      ['namaKontak', 'kategori', 'telepon', 'email', 'pic', 'alamat', 'scanUrl'].forEach(function (f) {
        if (p[f] !== undefined) patch[f] = p[f];
      });
      CC.env.db.update('Kontak_CRM', p.id, patch);
      return CC.env.db.get('Kontak_CRM', p.id);
    }
  };

  CC.A['deleteKontak'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      CC.env.db.update('Kontak_CRM', p.id, { deletedAt: CC.env.today() });
      logAktivitas(ctx.user, 'SOFT_DELETE', 'CRM_KONTAK', p.id, 'Soft-delete kontak');
      return { success: true };
    }
  };

  // ==========================================================================
  // K. MASTER DATA, PENGGUNA & LOG AKTIVITAS
  // ==========================================================================
  CC.A['getMasterPerusahaan'] = {
    fn: function () {
      return CC.env.db.all('Master_Perusahaan').filter(function (r) { return !r.deletedAt; });
    }
  };

  CC.A['saveMasterPerusahaan'] = {
    roles: ['SUPER_ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var existing = CC.env.db.all('Master_Perusahaan').filter(function (r) { return !r.deletedAt; })[0];
      if (existing) {
        CC.env.db.update('Master_Perusahaan', existing.id, {
          kodePerusahaan: p.kodePerusahaan || existing.kodePerusahaan,
          namaPerusahaan: p.namaPerusahaan || existing.namaPerusahaan,
          alamat: p.alamat || existing.alamat,
          telepon: p.telepon || existing.telepon,
          email: p.email || existing.email,
          logoUrl: p.logoUrl !== undefined ? p.logoUrl : existing.logoUrl
        });
        return CC.env.db.get('Master_Perusahaan', existing.id);
      }
      var row = { id: 'PR-001', kodePerusahaan: p.kodePerusahaan || 'PT-ABC', namaPerusahaan: p.namaPerusahaan || '', alamat: p.alamat || '', telepon: p.telepon || '', email: p.email || '', logoUrl: p.logoUrl || '', deletedAt: '' };
      CC.env.db.insert('Master_Perusahaan', [row]);
      return row;
    }
  };

  CC.A['getMasterPejabat'] = {
    fn: function () {
      return CC.env.db.all('Master_Pejabat').filter(function (r) { return !r.deletedAt; });
    }
  };

  CC.A['addMasterPejabat'] = {
    roles: ['SUPER_ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var row = { id: CC.env.uuid(), namaPejabat: p.namaPejabat || '', jabatan: p.jabatan || '', nip: p.nip || '', spesimenTtdUrl: p.spesimenTtdUrl || '', deletedAt: '' };
      CC.env.db.insert('Master_Pejabat', [row]);
      logAktivitas(ctx.user, 'CREATE', 'MASTER_PEJABAT', row.id, 'Tambah pejabat: ' + row.namaPejabat);
      return row;
    }
  };

  CC.A['updateMasterPejabat'] = {
    roles: ['SUPER_ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var r = CC.env.db.get('Master_Pejabat', p.id);
      if (!r || r.deletedAt) throw err('NOT_FOUND', 'Pejabat tidak ditemukan.');
      var patch = {};
      ['namaPejabat', 'jabatan', 'nip', 'spesimenTtdUrl'].forEach(function (k) {
        if (p[k] !== undefined) patch[k] = p[k];
      });
      CC.env.db.update('Master_Pejabat', p.id, patch);
      logAktivitas(ctx.user, 'UPDATE', 'MASTER_PEJABAT', p.id, 'Update pejabat: ' + (patch.namaPejabat || r.namaPejabat));
      return CC.env.db.get('Master_Pejabat', p.id);
    }
  };

  CC.A['deleteMasterPejabat'] = {
    roles: ['SUPER_ADMIN'], tulis: true,
    fn: function (ctx, p) {
      CC.env.db.update('Master_Pejabat', p.id, { deletedAt: CC.env.today() });
      logAktivitas(ctx.user, 'SOFT_DELETE', 'MASTER_PEJABAT', p.id, 'Soft-delete pejabat');
      return { success: true };
    }
  };

  CC.A['getJenisSuratList'] = {
    fn: function () {
      var list = CC.env.db.all('Master_Jenis_Surat').filter(function (r) { return String(r.isActive) !== 'false'; });
      var hasNota = list.some(function (r) { return String(r.kodeJenis) === 'NT'; });
      if (!hasNota) {
        list = list.concat([{ kodeJenis: 'NT', namaJenis: 'Nota', modul: 'SK', counterType: 'GLOBAL', isActive: 'true' }]);
      }
      return list;
    }
  };

  CC.A['getPenggunaList'] = {
    roles: ['SUPER_ADMIN'],
    fn: function () {
      return CC.env.db.all('Pengguna').filter(function (r) { return !r.deletedAt; }).map(function (u) {
        return { id: u.id, username: u.username, role: u.role, nama: u.nama, email: u.email, lockedUntil: u.lockedUntil };
      });
    }
  };

  CC.A['addPengguna'] = {
    roles: ['SUPER_ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var uname = String(p.username || '').trim();
      if (!uname || !p.password) throw err('VALIDATION', 'Username dan password wajib diisi.');
      var dup = CC.env.db.all('Pengguna').some(function (u) { return !u.deletedAt && u.username === uname; });
      if (dup) throw err('DUPLICATE', 'Username sudah digunakan.');
      var salt = CC.env.acak(32);
      var row = {
        id: CC.env.uuid(),
        username: uname,
        passwordHash: CC.env.pbkdf2(p.password, salt, 100000),
        salt: salt,
        role: p.role || 'STAFF',
        nama: p.nama || uname,
        email: p.email || '',
        failedAttempts: 0,
        lockedUntil: '',
        deletedAt: ''
      };
      CC.env.db.insert('Pengguna', [row]);
      logAktivitas(ctx.user, 'CREATE', 'PENGGUNA', row.id, 'Tambah user ' + uname + ' (' + row.role + ')');
      return { id: row.id, username: row.username, role: row.role, nama: row.nama, email: row.email };
    }
  };

  CC.A['updatePengguna'] = {
    roles: ['SUPER_ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var u = CC.env.db.get('Pengguna', p.id);
      if (!u || u.deletedAt) throw err('NOT_FOUND', 'Pengguna tidak ditemukan.');
      var patch = {};
      if (p.username !== undefined) {
        var newUname = String(p.username || '').trim();
        if (!newUname) throw err('VALIDATION', 'Username wajib diisi.');
        if (newUname !== u.username) {
          var dupU = CC.env.db.all('Pengguna').some(function (x) { return !x.deletedAt && x.id !== p.id && x.username === newUname; });
          if (dupU) throw err('DUPLICATE', 'Username sudah digunakan.');
          patch.username = newUname;
        }
      }
      if (p.role) patch.role = p.role;
      if (p.nama) patch.nama = p.nama;
      if (p.email !== undefined) patch.email = p.email;
      if (p.unlock) { patch.failedAttempts = 0; patch.lockedUntil = ''; }
      if (p.password) {
        var salt = CC.env.acak(32);
        patch.salt = salt;
        patch.passwordHash = CC.env.pbkdf2(p.password, salt, 100000);
      }
      CC.env.db.update('Pengguna', p.id, patch);
      logAktivitas(ctx.user, 'UPDATE', 'PENGGUNA', p.id, 'Update RBAC user ' + u.username);
      return { success: true };
    }
  };

  CC.A['deletePengguna'] = {
    roles: ['SUPER_ADMIN'], tulis: true,
    fn: function (ctx, p) {
      if (p.id === ctx.user.id) throw err('VALIDATION', 'Tidak dapat menghapus akun sendiri.');
      CC.env.db.update('Pengguna', p.id, { deletedAt: CC.env.today() });
      logAktivitas(ctx.user, 'SOFT_DELETE', 'PENGGUNA', p.id, 'Nonaktifkan user');
      return { success: true };
    }
  };

  CC.A['getLogAktivitas'] = {
    roles: ['SUPER_ADMIN'],
    fn: function () {
      return CC.env.db.all('Log_Aktivitas').slice(-200).reverse();
    }
  };

  // ==========================================================================
  // L. FILE UPLOAD CHUNKING (v3.2.1 — 2MB chunks + SHA-256)
  // ==========================================================================
  CC.A['uploadFileChunk'] = {
    fn: function (ctx, p) {
      var sid = String(p.uploadSessionId || '');
      var idx = Number(p.chunkIndex || 0);
      var total = Number(p.totalChunks || 1);
      if (!sid || !p.fileChunkBase64) throw err('VALIDATION', 'Data chunk tidak lengkap.');
      if (p.chunkHash && CC.env.sha256Base64) {
        var calc = CC.env.sha256Base64(p.fileChunkBase64);
        if (calc !== p.chunkHash) throw err('HASH_MISMATCH', 'Integritas chunk gagal diverifikasi.');
      }
      CC.env.cachePut('up_' + sid + '_' + idx, p.fileChunkBase64, 1800);
      return { chunkIndex: idx, progressPercent: Math.round(((idx + 1) / total) * 100) };
    }
  };

  CC.A['finalizeUpload'] = {
    tulis: true,
    fn: function (ctx, p) {
      var sid = String(p.uploadSessionId || '');
      var total = Number(p.totalChunks || 1);
      var b64 = '';
      for (var i = 0; i < total; i++) {
        var part = CC.env.cacheGet('up_' + sid + '_' + i);
        if (!part) throw err('CHUNK_MISSING', 'Potongan file ke-' + (i + 1) + ' kedaluwarsa. Ulangi upload.');
        b64 += part;
        CC.env.cacheDel('up_' + sid + '_' + i);
      }
      var res = CC.env.uploadDrive(b64, p.fileName || 'dokumen.pdf', p.fileType || 'application/pdf', p.subFolder || 'uploads');
      logAktivitas(ctx.user, 'UPLOAD', 'FILE', res.fileId, 'Upload ' + (p.fileName || 'file'));
      return res;
    }
  };

  CC.A['cancelUpload'] = {
    fn: function (ctx, p) {
      var sid = String(p.uploadSessionId || '');
      var total = Number(p.totalChunks || 10);
      for (var i = 0; i < total; i++) CC.env.cacheDel('up_' + sid + '_' + i);
      return { success: true };
    }
  };

  // ==========================================================================
  // M. PENGATURAN & RAHASIA SCRIPT PROPERTIES (Allowlist & Masking)
  // ==========================================================================
  CC.A['simpanRahasia'] = {
    roles: ['SUPER_ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var allow = CC.env.rahasiakeys || [];
      var out = {};
      allow.forEach(function (k) {
        if (p[k] === '__HAPUS__') {
          CC.env.delProp(k);
        } else if (p[k] && String(p[k]).indexOf('••••') === -1) {
          CC.env.setProp(k, String(p[k]).trim());
        }
        var v = CC.env.prop(k);
        out[k] = { ada: !!v, masked: CC.env.samarkan(v) };
      });
      CC.env.flushProp();
      logAktivitas(ctx.user, 'UPDATE_SECRETS', 'PENGATURAN', 'SCRIPT_PROPERTIES', 'Perbarui kunci rahasia (disamarkan)');
      return out;
    }
  };

  function ekstrakDriveId(v) {
    var s = String(v || '').trim();
    var m = s.match(/\/folders\/([A-Za-z0-9_-]{10,})/) || s.match(/\/d\/([A-Za-z0-9_-]{10,})/) || s.match(/[?&]id=([A-Za-z0-9_-]{10,})/);
    return m ? m[1] : s;
  }

  CC.A['simpanPenyimpanan'] = {
    roles: ['SUPER_ADMIN'], tulis: true,
    fn: function (ctx, p) {
      if (p.email !== undefined) CC.env.setProp('STORAGE_EMAIL', String(p.email).trim());
      if (p.rootFolderId !== undefined) CC.env.setProp('ROOT_FOLDER_ID', ekstrakDriveId(p.rootFolderId));
      if (p.uploadsFolderId !== undefined) CC.env.setProp('UPLOADS_FOLDER', ekstrakDriveId(p.uploadsFolderId));
      if (p.exportsFolderId !== undefined) CC.env.setProp('EXPORTS_FOLDER', ekstrakDriveId(p.exportsFolderId));
      CC.env.flushProp();
      logAktivitas(ctx.user, 'UPDATE_STORAGE', 'PENGATURAN', 'DRIVE_EMAIL', 'Perbarui email & folder Google Drive penyimpanan');
      return {
        email: CC.env.prop('STORAGE_EMAIL', ''),
        rootFolderId: CC.env.prop('ROOT_FOLDER_ID', ''),
        uploadsFolderId: CC.env.prop('UPLOADS_FOLDER', ''),
        exportsFolderId: CC.env.prop('EXPORTS_FOLDER', ''),
        spreadsheetId: CC.env.prop('SPREADSHEET_ID', '')
      };
    }
  };

  CC.A['getCounterSuratKeluar'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'],
    fn: function (ctx, p) {
      var tahun = String((p && p.tahun) || CC.env.today().slice(0, 4)).trim();
      var counters = CC.env.db.all('Counter_Nomor');
      var row = counters.filter(function (c) {
        return String(c.tahun) === tahun && String(c.counterType || 'GLOBAL') === 'GLOBAL';
      })[0];
      var lastNum = row ? Number(row.nomorTerakhir || 0) : 0;
      return {
        tahun: tahun,
        nomorTerakhir: lastNum,
        nomorBerikutnya: pad(lastNum + 1, 3)
      };
    }
  };

  CC.A['resetCounterSuratKeluar'] = {
    roles: ['SUPER_ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var tahun = String((p && p.tahun) || CC.env.today().slice(0, 4)).trim();
      if (!/^\d{4}$/.test(tahun)) throw err('VALIDATION', 'Tahun tidak valid (gunakan 4 digit, contoh: 2026).');
      var mulaiDari = parseInt(p && p.mulaiDari != null ? p.mulaiDari : 1, 10);
      if (isNaN(mulaiDari) || mulaiDari < 1) throw err('VALIDATION', 'Nomor urut berikutnya minimal 1.');
      var targetLast = mulaiDari - 1;
      var counters = CC.env.db.all('Counter_Nomor');
      var row = counters.filter(function (c) {
        return String(c.tahun) === tahun && String(c.counterType || 'GLOBAL') === 'GLOBAL';
      })[0];
      if (!row) {
        CC.env.db.insert('Counter_Nomor', [{
          id: 'CNT-' + tahun + '-GLOBAL',
          tahun: tahun,
          counterType: 'GLOBAL',
          nomorTerakhir: targetLast
        }]);
      } else {
        CC.env.db.update('Counter_Nomor', row.id, { nomorTerakhir: targetLast });
      }
      logAktivitas(
        ctx.user,
        'RESET_COUNTER',
        'SURAT_KELUAR',
        tahun,
        'Reset nomor surat keluar tahun ' + tahun + ' (nomor berikutnya: ' + pad(mulaiDari, 3) + ')'
      );
      return {
        success: true,
        tahun: tahun,
        nomorTerakhir: targetLast,
        nomorBerikutnya: pad(mulaiDari, 3)
      };
    }
  };

  CC.A['hapusDataModul'] = {
    roles: ['SUPER_ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var modulMap = {
        'surat-masuk': ['Surat_Masuk'],
        'surat-keluar': ['Surat_Keluar', 'QR_Verification'],
        'kontrak-keluar': ['Kontrak_Keluar'],
        'kontrak-masuk': ['Kontrak_Masuk'],
        'efaktur': ['EFaktur'],
        'berita-acara': ['Berita_Acara'],
        'arsip-radar': ['Arsip_Surat_Penting'],
        'crm-kontak': ['Kontak_CRM', 'Interaksi_Kontak'],
        'log-aktivitas': ['Log_Aktivitas'],
        'master-data': ['Master_Perusahaan', 'Master_Pejabat']
      };
      var targets = modulMap[p.modul];
      if (!targets) throw err('VALIDATION', 'Pilih modul data yang valid untuk dihapus.');
      if (CC.env.resetSheets) {
        CC.env.resetSheets(targets);
      }
      if (p.modul !== 'log-aktivitas') {
        logAktivitas(ctx.user, 'DELETE_MODUL', String(p.modul).toUpperCase(), 'ALL', 'Hapus seluruh data modul ' + p.modul);
      }
      return { success: true, modul: p.modul, clearedSheets: targets };
    }
  };

  CC.A['resetSemuaData'] = {
    roles: ['SUPER_ADMIN'], tulis: true,
    fn: function (ctx, p) {
      if (String(p.konfirmasi || '').toUpperCase() !== 'RESET') {
        throw err('VALIDATION', 'Ketik RESET untuk mengonfirmasi reset aplikasi.');
      }
      var targets = [
        'Surat_Masuk', 'Surat_Keluar', 'Kontrak_Keluar', 'Kontrak_Masuk',
        'EFaktur', 'Berita_Acara', 'Arsip_Surat_Penting', 'Kontak_CRM',
        'Interaksi_Kontak', 'QR_Verification', 'Log_Aktivitas',
        'Email_Queue', 'Notification_History', 'Counter_Nomor',
        'Master_Perusahaan', 'Master_Pejabat',
        'DE_Dokumen', 'DE_Persetujuan', 'DE_Antrean', 'DE_Nomor'
      ];
      if (CC.env.resetSheets) {
        CC.env.resetSheets(targets);
      }
      logAktivitas(ctx.user, 'RESET_ALL', 'SISTEM', 'ALL', 'Reset aplikasi (kecuali Pengaturan & Manajemen Pengguna)');
      return { success: true, clearedSheets: targets.length };
    }
  };

  // ============================================================================
  // P. HAK AKSES PER ROLE (/gas-hak-akses-role) & STUDIO DOKUMEN (/gas-studio-dokumen)
  // ============================================================================
  var PERAN_KEBAL = ['SUPER_ADMIN'];
  var PERAN_ATUR = ['ADMIN', 'STAFF'];
  var FITUR_KATALOG = [
    { id: 'dashboard', label: 'Dashboard Ringkasan', icon: 'dashboard', menu: ['dashboard'], ubah: false, bawaan: { ADMIN: 'baca', STAFF: 'baca' }, baca: ['dash.data'], tulis: [] },
    { id: 'surat-masuk', label: 'Surat Masuk', icon: 'inbox', menu: ['surat-masuk', 'surat-masuk-form'], ubah: true, bawaan: { ADMIN: 'crud', STAFF: 'crud' }, baca: ['getSuratMasukList', 'getSuratMasukById'], tulis: ['addSuratMasuk', 'updateSuratMasuk', 'deleteSuratMasuk'] },
    { id: 'surat-keluar', label: 'Surat Keluar & Surat Jalan', icon: 'send', menu: ['surat-keluar', 'surat-keluar-form'], ubah: true, bawaan: { ADMIN: 'crud', STAFF: 'baca' }, baca: ['getSuratKeluarList', 'getSuratKeluarById', 'getJenisSuratList', 'getMasterPejabat'], tulis: ['addSuratKeluar', 'simpanSuratJalanBatch', 'updateSuratKeluarDraf', 'deleteSuratKeluarDraf', 'terbitkanSuratKeluar', 'tarikSuratKeluar'] },
    { id: 'kontrak-keluar', label: 'Kontrak Keluar', icon: 'contract', menu: ['kontrak-keluar', 'kontrak-keluar-form'], ubah: true, bawaan: { ADMIN: 'crud', STAFF: 'baca' }, baca: ['getKontrakKeluarList', 'getKontrakKeluarById'], tulis: ['addKontrakKeluar', 'updateKontrakKeluar', 'deleteKontrakKeluar'] },
    { id: 'kontrak-masuk', label: 'Kontrak Masuk', icon: 'contract', menu: ['kontrak-masuk', 'kontrak-masuk-form'], ubah: true, bawaan: { ADMIN: 'crud', STAFF: 'baca' }, baca: ['getKontrakMasukList', 'getKontrakMasukById'], tulis: ['addKontrakMasuk', 'updateKontrakMasuk', 'deleteKontrakMasuk'] },
    { id: 'efaktur', label: 'E-Faktur Coretax', icon: 'receipt', menu: ['efaktur', 'efaktur-form'], ubah: true, bawaan: { ADMIN: 'crud', STAFF: 'baca' }, baca: ['getEFakturList', 'getEFakturById'], tulis: ['addEFaktur', 'updateEFaktur', 'deleteEFaktur'] },
    { id: 'berita-acara', label: 'Berita Acara (BAP/BAST)', icon: 'gavel', menu: ['berita-acara', 'berita-acara-form'], ubah: true, bawaan: { ADMIN: 'crud', STAFF: 'baca' }, baca: ['getBeritaAcaraList'], tulis: ['addBeritaAcara', 'updateBeritaAcara', 'deleteBeritaAcara'] },
    { id: 'arsip-radar', label: 'Arsip & Radar Tenggat', icon: 'radar', menu: ['arsip-radar', 'arsip-form'], ubah: true, bawaan: { ADMIN: 'crud', STAFF: 'tidak' }, baca: ['getArsipPentingList', 'getRadarTenggat'], tulis: ['addArsipPenting', 'updateArsipPenting', 'deleteArsipPenting'] },
    { id: 'crm-kontak', label: 'CRM Kontak', icon: 'contacts', menu: ['crm-kontak', 'crm-form'], ubah: true, bawaan: { ADMIN: 'crud', STAFF: 'tidak' }, baca: ['getKontakList', 'getKontakDetail'], tulis: ['addKontak', 'updateKontak', 'deleteKontak'] },
    { id: 'studio-dokumen', label: 'Studio Dokumen (Cetak Massal)', icon: 'file', menu: ['studio-dokumen'], ubah: true, bawaan: { ADMIN: 'crud', STAFF: 'tidak' }, baca: ['tpl.list', 'doc.data'], tulis: ['tpl.save', 'tpl.setAktif', 'tpl.delete'] },
    { id: 'laporan', label: 'Laporan & Ekspor', icon: 'chart', menu: ['laporan'], ubah: false, bawaan: { ADMIN: 'baca', STAFF: 'baca' }, baca: [], tulis: [] }
  ];
  var FITUR_AKSI = {};
  FITUR_KATALOG.forEach(function (f) {
    f.baca.forEach(function (a) { FITUR_AKSI[a] = { fitur: f.id, mode: 'baca' }; });
    f.tulis.forEach(function (a) { FITUR_AKSI[a] = { fitur: f.id, mode: 'tulis' }; });
  });

  function bacaPetaAkses_() {
    var row = CC.env.db.all('Config_Aplikasi').filter(function (c) { return c.key === 'AKSES_PERAN_CUSTOM'; })[0];
    if (!row || !row.value) return {};
    try { return JSON.parse(row.value) || {}; } catch (e) { return {}; }
  }
  function aksesSaya_(user) {
    if (!user || PERAN_KEBAL.indexOf(user.role) !== -1) return null;
    var all = bacaPetaAkses_();
    var p = all[user.role];
    return (p && typeof p === 'object') ? p : null;
  }
  function aksesMenu_(akses) {
    if (!akses) return null;
    var m = {};
    FITUR_KATALOG.forEach(function (f) {
      var lv = akses[f.id] || 'tidak';
      (f.menu || []).forEach(function (mid) { m[mid] = lv; });
    });
    return m;
  }
  CC._siapkanUser = function (u) {
    var copy = Object.assign({}, u);
    copy.akses = aksesSaya_(u);
    copy.aksesMenu = aksesMenu_(copy.akses);
    return copy;
  };
  CC._gerbangAkses = function (action, u) {
    if (!u || PERAN_KEBAL.indexOf(u.role) !== -1) return null;
    if (!u.akses) return null;
    var info = FITUR_AKSI[action];
    if (!info) return null;
    var lv = u.akses[info.fitur] || 'tidak';
    if (info.mode === 'baca') return lv !== 'tidak';
    return lv === 'crud';
  };

  CC.A['akses.get'] = {
    roles: ['SUPER_ADMIN'],
    fn: function () {
      var atur = bacaPetaAkses_();
      var users = CC.env.db.all('Pengguna').filter(function (u) { return !u.deletedAt; });
      var subjek = PERAN_ATUR.map(function (r) {
        var baw = {};
        FITUR_KATALOG.forEach(function (f) { baw[f.id] = (f.bawaan && f.bawaan[r]) || 'tidak'; });
        return {
          id: r,
          nama: r === 'ADMIN' ? 'Admin Operasional' : 'Staff',
          anggota: users.filter(function (u) { return u.role === r; }).length,
          peran: r,
          bawaan: baw
        };
      });
      return {
        mode: 'peran',
        kebal: PERAN_KEBAL,
        fitur: FITUR_KATALOG.map(function (f) {
          return { id: f.id, label: f.label, icon: f.icon, menu: f.menu, ubah: f.ubah, bawaan: f.bawaan };
        }),
        subjek: subjek,
        atur: atur
      };
    }
  };

  CC.A['akses.simpan'] = {
    roles: ['SUPER_ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var input = (p && p.atur) || {};
      var bersih = {};
      PERAN_ATUR.forEach(function (r) {
        var v = input[r];
        if (!v || typeof v !== 'object') return;
        var out = {};
        FITUR_KATALOG.forEach(function (f) {
          var lv = v[f.id];
          if (lv !== 'crud' && lv !== 'baca' && lv !== 'tidak') lv = 'tidak';
          if (!f.ubah && lv === 'crud') lv = 'baca';
          out[f.id] = lv;
        });
        bersih[r] = out;
      });
      var valStr = JSON.stringify(bersih);
      var existing = CC.env.db.all('Config_Aplikasi').filter(function (c) { return c.key === 'AKSES_PERAN_CUSTOM'; })[0];
      if (existing) CC.env.db.update('Config_Aplikasi', existing.id, { value: valStr });
      else CC.env.db.insert('Config_Aplikasi', [{ id: 'AKSES_PERAN_CUSTOM', key: 'AKSES_PERAN_CUSTOM', value: valStr, description: 'Hak akses khusus per peran' }]);
      logAktivitas(ctx.user, 'UPDATE', 'HAK_AKSES', 'PERAN', 'Perbarui matriks hak akses role: ' + Object.keys(bersih).join(', '));
      return { success: true, atur: bersih };
    }
  };

  var UKURAN_STUDIO = {
    SURAT_JALAN: [210, 297],
    SURAT_KELUAR: [210, 297],
    LABEL_ARSIP: [70, 35],
    KARTU_KONTRAK: [86, 54]
  };

  CC.A['tpl.list'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'],
    fn: function (ctx, p) {
      var jenis = String((p && p.jenis) || 'SURAT_JALAN');
      var rows = CC.env.db.all('TemplateDesain').filter(function (r) {
        return !r.deletedAt && String(r.jenis) === jenis;
      });
      return { jenis: jenis, ukuran: UKURAN_STUDIO[jenis] || [210, 297], templates: rows };
    }
  };

  CC.A['tpl.save'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var jenis = String(p.jenis || 'SURAT_JALAN');
      var nama = String(p.nama || 'Template Baru').trim();
      var uk = UKURAN_STUDIO[jenis] || [210, 297];
      var existing = p.id ? CC.env.db.get('TemplateDesain', p.id) : null;
      var sameJenis = CC.env.db.all('TemplateDesain').filter(function (r) { return !r.deletedAt && r.jenis === jenis; });
      var dataObj = {
        jenis: jenis,
        nama: nama,
        lebarMM: Number(p.lebarMM || uk[0]),
        tinggiMM: Number(p.tinggiMM || uk[1]),
        filePNG: p.filePNG !== undefined ? p.filePNG : (existing ? existing.filePNG : ''),
        layoutJSON: typeof p.layoutJSON === 'string' ? p.layoutJSON : JSON.stringify(p.layoutJSON || { fields: [] }),
        diperbaruiPada: CC.env.now()
      };
      if (existing && !existing.deletedAt) {
        CC.env.db.update('TemplateDesain', existing.id, dataObj);
        logAktivitas(ctx.user, 'UPDATE', 'STUDIO_DOKUMEN', existing.id, 'Update template ' + nama);
        return CC.env.db.get('TemplateDesain', existing.id);
      }
      var row = Object.assign({
        id: 'TPL-' + CC.env.uuid().slice(0, 8),
        aktif: sameJenis.length === 0 ? 'YA' : 'TIDAK',
        dibuatOleh: ctx.user.username,
        deletedAt: ''
      }, dataObj);
      CC.env.db.insert('TemplateDesain', [row]);
      logAktivitas(ctx.user, 'CREATE', 'STUDIO_DOKUMEN', row.id, 'Buat template ' + nama + ' (' + jenis + ')');
      return row;
    }
  };

  CC.A['tpl.setAktif'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var target = CC.env.db.get('TemplateDesain', p.id);
      if (!target || target.deletedAt) throw err('NOT_FOUND', 'Template tidak ditemukan.');
      CC.env.db.all('TemplateDesain').filter(function (r) { return !r.deletedAt && r.jenis === target.jenis; }).forEach(function (r) {
        CC.env.db.update('TemplateDesain', r.id, { aktif: r.id === target.id ? 'YA' : 'TIDAK' });
      });
      return { success: true, id: target.id };
    }
  };

  CC.A['tpl.delete'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'], tulis: true,
    fn: function (ctx, p) {
      var target = CC.env.db.get('TemplateDesain', p.id);
      if (!target || target.deletedAt) throw err('NOT_FOUND', 'Template tidak ditemukan.');
      CC.env.db.update('TemplateDesain', target.id, { deletedAt: CC.env.today(), aktif: 'TIDAK' });
      return { success: true };
    }
  };

  CC.A['doc.data'] = {
    roles: ['SUPER_ADMIN', 'ADMIN'],
    fn: function (ctx, p) {
      var jenis = String((p && p.jenis) || 'SURAT_JALAN');
      var tpls = CC.env.db.all('TemplateDesain').filter(function (r) { return !r.deletedAt && r.jenis === jenis; });
      var tpl = (p && p.templateId)
        ? tpls.filter(function (x) { return x.id === p.templateId; })[0]
        : (tpls.filter(function (x) { return x.aktif === 'YA'; })[0] || tpls[0] || null);
      var perusahaan = CC.env.db.all('Master_Perusahaan').filter(function (r) { return !r.deletedAt; })[0] || {};
      var pejabat = CC.env.db.all('Master_Pejabat').filter(function (r) { return !r.deletedAt; });
      var pejMap = {};
      pejabat.forEach(function (pj) { pejMap[pj.id] = pj; });

      var rows = [];
      if (jenis === 'SURAT_JALAN' || jenis === 'SURAT_KELUAR') {
        var sks = CC.env.db.all('Surat_Keluar').filter(function (r) {
          if (r.deletedAt) return false;
          return jenis === 'SURAT_JALAN' ? r.kodeJenis === 'SJ' : true;
        });
        rows = sks.map(function (r) {
          var det = {};
          try { det = JSON.parse(r.detailSj || '{}') || {}; } catch (e) { }
          var mats = (det.items || []).map(function (m, i) { return (i + 1) + '. ' + m.nama + ' (' + m.qty + ' ' + m.satuan + ')'; }).join('\n');
          var pj = pejMap[r.pejabatTtdId] || {};
          return {
            id: r.id,
            nomor: r.nomorSurat || '(Draf)',
            jenis: r.kodeJenis || '',
            tanggal: r.tanggalSurat || '',
            kepada: r.kepada || '',
            perihal: r.perihal || '',
            alamat: det.alamat || '',
            kendaraan: det.kendaraan || '',
            driver: det.driver || '',
            material: mats || r.perihal || '',
            status: r.status || '',
            penandatangan: det.penandatangan || pj.namaPejabat || '',
            jabatan: det.penandatanganJabatan || pj.jabatan || '',
            qr: r.verificationCode || ''
          };
        });
      } else if (jenis === 'LABEL_ARSIP') {
        rows = CC.env.db.all('Arsip_Surat_Penting').filter(function (r) { return !r.deletedAt; }).map(function (r) {
          return {
            id: r.id,
            nama: r.judulDokumen || '',
            sub: (r.jenisDokumen || '') + ' • Exp: ' + (r.tanggalBerakhir || '-'),
            kode: r.nomorDokumen || '',
            kategori: r.klasifikasi || '',
            qr: r.nomorDokumen || r.id
          };
        });
      } else if (jenis === 'KARTU_KONTRAK') {
        var kk = CC.env.db.all('Kontrak_Keluar').filter(function (r) { return !r.deletedAt; }).map(function (r) {
          return { id: r.id, nomor: r.nomorKontrak, nama: r.mitra, perihal: r.kodeJenis, berakhir: r.tanggalBerakhir, status: r.status, nilai: 'Rp ' + Number(r.nilaiKontrak || 0).toLocaleString('id-ID') };
        });
        var km = CC.env.db.all('Kontrak_Masuk').filter(function (r) { return !r.deletedAt; }).map(function (r) {
          return { id: r.id, nomor: r.idInternal, nama: r.pihakPemberiKerja, perihal: r.perihal || r.nomorKontrak, berakhir: r.tanggalBerakhir, status: r.status, nilai: 'Rp ' + Number(r.nilaiKontrak || 0).toLocaleString('id-ID') };
        });
        rows = kk.concat(km);
      }
      return {
        jenis: jenis,
        ukuran: UKURAN_STUDIO[jenis] || [210, 297],
        template: tpl,
        templates: tpls,
        vars: {
          perusahaan: perusahaan.namaPerusahaan || 'PT ABC',
          alamatPerusahaan: perusahaan.alamat || '',
          telepon: perusahaan.telepon || '',
          email: perusahaan.email || ''
        },
        rows: rows
      };
    }
  };

  CC.A['notif.kuras'] = {
    tulis: true,
    fn: function () {
      var sent = CC.env.kurasAntrean ? CC.env.kurasAntrean() : 0;
      return { sent: sent };
    }
  };
})();
