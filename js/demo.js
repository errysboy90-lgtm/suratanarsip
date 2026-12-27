// ============================================================================
// ADAPTOR DEMO PERAMBAN (CC.env) — e-SURAT UMKM v3.2.1
// Menjalankan Logika Bisnis Murni (logika.js) di Browser dengan localStorage
// ============================================================================
(function () {
  var LS_KEY = 'esurat_umkm_demo_db_v321';
  var CACHE_MEM = {};
  var PROPS_MEM = {
    FONNTE_TOKEN: '',
    WEBHOOK_SECRET: '',
    SMTP_RELAY_KEY: ''
  };

  function todayPlus(days) {
    var d = new Date(Date.now() + days * 86400000);
    return d.toISOString().slice(0, 10);
  }

  function simpleHash(str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return 'H_' + Math.abs(h).toString(16);
  }

  function seedDatabase() {
    var salt = 'DEMO_SALT_32_CHARS_1234567890ABC';
    var passHash = simpleHash('password123' + salt);
    return {
      Pengguna: [
        { id: 'U-01', username: 'superadmin', passwordHash: passHash, salt: salt, role: 'SUPER_ADMIN', nama: 'Budi Santoso (Owner)', email: 'owner@nusantara-umkm.id', failedAttempts: 0, lockedUntil: '', deletedAt: '' },
        { id: 'U-02', username: 'admin', passwordHash: passHash, salt: salt, role: 'ADMIN', nama: 'Siti Aminah (Admin)', email: 'admin@nusantara-umkm.id', failedAttempts: 0, lockedUntil: '', deletedAt: '' },
        { id: 'U-03', username: 'staff', passwordHash: passHash, salt: salt, role: 'STAFF', nama: 'Andi Wijaya (Resepsionis)', email: 'staff@nusantara-umkm.id', failedAttempts: 0, lockedUntil: '', deletedAt: '' }
      ],
      Master_Perusahaan: [
        { id: 'PR-001', kodePerusahaan: 'PT-ABC', namaPerusahaan: 'PT. Nusantara Pengadaan Sejahtera', alamat: 'Jl. Jend. Sudirman Kav. 52-53, Jakarta Selatan', telepon: '021-5550199', email: 'kontak@nusantara-umkm.id', logoUrl: '', deletedAt: '' }
      ],
      Master_Pejabat: [
        { id: 'PEJ-01', namaPejabat: 'Budi Santoso, S.T.', jabatan: 'Direktur Utama', nip: 'DIR-2021-001', spesimenTtdUrl: '', deletedAt: '' },
        { id: 'PEJ-02', namaPejabat: 'Ratna Dewi, S.E.', jabatan: 'Manajer Keuangan & Pengadaan', nip: 'MGR-2022-004', spesimenTtdUrl: '', deletedAt: '' }
      ],
      Master_Jenis_Surat: [
        { kodeJenis: 'SPN', namaJenis: 'Surat Penawaran', modul: 'SK', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'SPP', namaJenis: 'Surat Permintaan Penawaran', modul: 'SK', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'PO', namaJenis: 'Purchase Order', modul: 'KTR', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'SPK', namaJenis: 'Surat Perintah Kerja', modul: 'KTR', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'KTR', namaJenis: 'Kontrak / Perjanjian', modul: 'KTR', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'ADD', namaJenis: 'Addendum Kontrak', modul: 'KTR', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'BAP', namaJenis: 'Berita Acara Pemeriksaan', modul: 'BA', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'BAST', namaJenis: 'Berita Acara Serah Terima', modul: 'BA', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'SJ', namaJenis: 'Surat Jalan / Delivery Order', modul: 'SK', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'INV', namaJenis: 'Surat Permohonan Pembayaran', modul: 'SK', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'KWT', namaJenis: 'Kwitansi', modul: 'SK', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'SKS', namaJenis: 'Surat Kuasa', modul: 'SK', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'SPY', namaJenis: 'Surat Pernyataan', modul: 'SK', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'SPW', namaJenis: 'Surat Permohonan Perpanjangan Waktu', modul: 'SK', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'STG', namaJenis: 'Surat Teguran / Peringatan', modul: 'SK', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'SU', namaJenis: 'Surat Undangan', modul: 'SK', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'ST', namaJenis: 'Surat Tugas / SK Internal', modul: 'SK', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'SK', namaJenis: 'Surat Keluar Umum', modul: 'SK', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'SBANK', namaJenis: 'Surat Bank', modul: 'SK', counterType: 'GLOBAL', isActive: 'true' },
        { kodeJenis: 'NT', namaJenis: 'Nota', modul: 'SK', counterType: 'GLOBAL', isActive: 'true' }
      ],
      Counter_Nomor: [
        { id: 'CNT-2026-GLOBAL', tahun: '2026', counterType: 'GLOBAL', nomorTerakhir: 19 }
      ],
      Kontak_CRM: [
        { id: 'K-01', namaKontak: 'PT. Mitra Sejahtera Abadi', kategori: 'Klien / Pemberi Kerja', telepon: '081234567890', email: 'procurement@mitrasejahtera.co.id', pic: 'Hendra Wijaya', alamat: 'Jl. Gatot Subroto No. 18, Jakarta', deletedAt: '' },
        { id: 'K-02', namaKontak: 'CV. Karya Mandiri Teknik', kategori: 'Vendor / Subkontraktor', telepon: '081987654321', email: 'sales@karyamandiri.id', pic: 'Dian Pratama', alamat: 'Kawasan Industri Jababeka Blok C-4', deletedAt: '' },
        { id: 'K-03', namaKontak: 'Dinas Pekerjaan Umum Kota', kategori: 'Instansi Pemerintah', telepon: '021-3849201', email: 'pengadaan@pu-kota.go.id', pic: 'Ir. Bambang S.', alamat: 'Jl. Merdeka Timur No. 5', deletedAt: '' }
      ],
      Interaksi_Kontak: [
        { id: 'INT-01', kontakId: 'K-01', jenisInteraksi: 'SK', nomorDokumen: '019/SBANK/PT-ABC/XII/2026', perihal: 'Permohonan Garansi Bank Proyek Pengadaan', tanggal: todayPlus(-2) },
        { id: 'INT-02', kontakId: 'K-01', jenisInteraksi: 'KTR_IN', nomorDokumen: 'KM-2026-0001', perihal: 'Pengadaan Perangkat Jaringan Tahap II', tanggal: todayPlus(-30) }
      ],
      Surat_Masuk: [
        { id: 'SM-01', nomorAgenda: 'SM-2026-0001', tanggalTerima: todayPlus(-4), kontakId: 'K-03', asalSurat: 'Dinas Pekerjaan Umum Kota', perihal: 'Undangan Aanwijzing Paket Pengadaan Material Q4', disposisi: 'Direktur Utama', status: 'SELESAI', scanUrl: '#demo-scan-sm01', createdBy: 'staff', deletedAt: '' },
        { id: 'SM-02', nomorAgenda: 'SM-2026-0002', tanggalTerima: todayPlus(-1), kontakId: 'K-01', asalSurat: 'PT. Mitra Sejahtera Abadi', perihal: 'Permintaan Penawaran Harga Pengadaan Server & UPS', disposisi: 'Manajer Pengadaan', status: 'DIDISPOSISI', scanUrl: '', createdBy: 'admin', deletedAt: '' }
      ],
      Surat_Keluar: [
        { id: 'SK-01', nomorSurat: '019/SBANK/PT-ABC/XII/2026', kodeJenis: 'SBANK', tanggalSurat: todayPlus(-2), kontakId: 'K-01', kepada: 'PT. Mitra Sejahtera Abadi', perihal: 'Permohonan Penerbitan Garansi Bank Jaminan Pelaksanaan', pejabatTtdId: 'PEJ-01', status: 'TERBIT', qrCodeUrl: '?v=A1B2C3D4E5', verificationCode: 'A1B2C3D4E5', alasanPublik: '', scanUrl: '#demo-scan-sk01', createdBy: 'admin', deletedAt: '' },
        { id: 'SK-02', nomorSurat: '018/INV/PT-ABC/XII/2026', kodeJenis: 'INV', tanggalSurat: todayPlus(-5), kontakId: 'K-03', kepada: 'Dinas Pekerjaan Umum Kota', perihal: 'Permohonan Pembayaran Termin 2 Pekerjaan Sipil', pejabatTtdId: 'PEJ-02', status: 'TERBIT', qrCodeUrl: '?v=Z9Y8X7W6V5', verificationCode: 'Z9Y8X7W6V5', alasanPublik: '', scanUrl: '', createdBy: 'admin', deletedAt: '' },
        { id: 'SK-03', nomorSurat: '', kodeJenis: 'SPN', tanggalSurat: todayPlus(0), kontakId: 'K-01', kepada: 'PT. Mitra Sejahtera Abadi', perihal: 'Penawaran Harga Paket Server Enterprise', pejabatTtdId: 'PEJ-01', status: 'DRAF', qrCodeUrl: '', verificationCode: '', alasanPublik: '', scanUrl: '', createdBy: 'admin', deletedAt: '' }
      ],
      Kontrak_Keluar: [
        { id: 'KK-01', nomorKontrak: '015/SPK/PT-ABC/XI/2026', kodeJenis: 'SPK', kontakId: 'K-02', mitra: 'CV. Karya Mandiri Teknik', nilaiKontrak: 185000000, tanggalMulai: todayPlus(-60), tanggalBerakhir: todayPlus(5), status: 'AKAN_BERAKHIR', lastNotifiedStage: 'H-30', scanUrl: '', deletedAt: '' },
        { id: 'KK-02', nomorKontrak: '012/PO/PT-ABC/X/2026', kodeJenis: 'PO', kontakId: 'K-02', mitra: 'CV. Karya Mandiri Teknik', nilaiKontrak: 92500000, tanggalMulai: todayPlus(-90), tanggalBerakhir: todayPlus(45), status: 'AKTIF', lastNotifiedStage: '', scanUrl: '', deletedAt: '' }
      ],
      Kontrak_Masuk: [
        { id: 'KM-01', idInternal: 'KM-2026-0001', nomorKontrak: '045/SPK-MSA/XI/2026', pihakPemberiKerja: 'PT. Mitra Sejahtera Abadi', nilaiKontrak: 420000000, tanggalMulai: todayPlus(-30), tanggalBerakhir: todayPlus(22), status: 'AKAN_BERAKHIR', lastNotifiedStage: '', scanUrl: '#demo-km01', deletedAt: '' }
      ],
      EFaktur: [
        { id: 'EF-01', nomorEFaktur: '0100042612345678', tujuanCustomer: 'PT. Mitra Sejahtera Abadi', tanggalEFaktur: todayPlus(-3), nilaiFaktur: 115500000, catatan: 'PPN 11% Termin 1', scanUrl: '#demo-ef01', createdBy: 'admin', deletedAt: '' }
      ],
      Berita_Acara: [
        { id: 'BA-01', nomorBA: '016/BAST/PT-ABC/XI/2026', kodeJenis: 'BAST', tanggalKegiatan: todayPlus(-15), kontakId: 'K-01', mitra: 'PT. Mitra Sejahtera Abadi', perihal: 'Serah Terima Barang Tahap 1 Pengadaan UPS', lastNotifiedStage: '', scanUrl: '', deletedAt: '' }
      ],
      Arsip_Surat_Penting: [
        { id: 'AR-01', judulDokumen: 'Sertifikat Badan Usaha (SBU) Jasa Konstruksi', jenisDokumen: 'Sertifikat', nomorDokumen: 'SBU-091283-JK', tanggalTerbit: todayPlus(-330), tanggalBerakhir: todayPlus(6), klasifikasi: 'INTERNAL', lastNotifiedStage: 'H-30', scanUrl: '', deletedAt: '' },
        { id: 'AR-02', judulDokumen: 'Akta Perubahan Direksi & Perjanjian Pemegang Saham', jenisDokumen: 'Akta Notaris', nomorDokumen: 'AKTA-NO-12/2025', tanggalTerbit: todayPlus(-200), tanggalBerakhir: todayPlus(55), klasifikasi: 'RAHASIA', lastNotifiedStage: '', scanUrl: '', deletedAt: '' }
      ],
      QR_Verification: [],
      Log_Aktivitas: [
        { id: 'LOG-01', timestamp: new Date(Date.now() - 3600000).toISOString(), username: 'admin', action: 'TERBIT', modul: 'SURAT_KELUAR', recordId: 'SK-01', details: 'Terbit nomor: 019/SBANK/PT-ABC/XII/2026' }
      ],
      Email_Queue: [],
      Notification_History: [],
      DE_Template: [
        {
          id: 'TPL-01', kode: 'SPN', nama: 'Template Surat Penawaran Resmi', modul: 'SK', engine: 'docs', fileId: 'DEMO_DOC_01',
          bidang: JSON.stringify([
            { kunci: 'NAMA_PROYEK', label: 'NAMA PROYEK', tipe: 'text', pengubah: ['kapital'] },
            { kunci: 'NILAI_PENAWARAN', label: 'NILAI PENAWARAN', tipe: 'number', pengubah: ['rupiah'] },
            { kunci: 'MASA_BERLAKU', label: 'MASA BERLAKU', tipe: 'text', pengubah: ['bawaan:30 Hari Kalender'] }
          ]),
          slotTtd: JSON.stringify([{ slot: 1, label: 'Direktur Utama' }]),
          keluaran: 'PDF', qrPerPenandatangan: 'false', versi: 1, aktif: 'true', diperbarui: todayPlus(-10)
        }
      ],
      DE_Dokumen: []
    };
  }

  function loadStore() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { }
    var fresh = seedDatabase();
    saveStore(fresh);
    return fresh;
  }

  function saveStore(db) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(db)); } catch (e) { }
  }

  var STORE = loadStore();

  var DemoDB = {
    all: function (t) { return (STORE[t] || []).map(function (r) { return Object.assign({}, r); }); },
    get: function (t, id) {
      var arr = STORE[t] || [];
      for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return Object.assign({}, arr[i]);
      return null;
    },
    insert: function (t, rows) {
      STORE[t] = STORE[t] || [];
      rows.forEach(function (r) { STORE[t].push(Object.assign({}, r)); });
      saveStore(STORE);
    },
    update: function (t, id, patch) {
      var arr = STORE[t] || [];
      for (var i = 0; i < arr.length; i++) {
        if (arr[i].id === id) { Object.assign(arr[i], patch); saveStore(STORE); return; }
      }
      throw new Error('Baris ' + id + ' tidak ditemukan di ' + t);
    }
  };

  function installDemoEnv() {
    if (typeof window.CC === 'undefined') return;
    window.CC.env = {
      db: DemoDB,
      lock: function (fn) { return fn(); },
      now: function () { return new Date().toISOString(); },
      today: function () { return new Date().toISOString().slice(0, 10); },
      uuid: function () { return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); },
      pbkdf2: function (pass, salt) { return simpleHash(String(pass) + String(salt)); },
      samaAman: function (a, b) { return String(a) === String(b); },
      acak: function (n, huruf) {
        huruf = huruf || 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
        var s = '';
        for (var i = 0; i < n; i++) s += huruf[Math.floor(Math.random() * huruf.length)];
        return s;
      },
      samarkan: function (v) { v = String(v || ''); return !v ? '' : v.slice(0, 4) + '••••••' + v.slice(-3); },
      redaksi: function (o) { return o; },
      buatToken: function (user) {
        return btoa(JSON.stringify({ id: user.id, username: user.username, role: user.role, nama: user.nama, exp: Date.now() + 15 * 60000 }));
      },
      verifikasiToken: function (t) {
        try {
          var p = JSON.parse(atob(String(t || '')));
          if (!p.exp || p.exp < Date.now()) return null;
          return p;
        } catch (e) { return null; }
      },
      revokeAll: function () { },
      prop: function (k) { return PROPS_MEM[k] || ''; },
      setProp: function (k, v) { PROPS_MEM[k] = v; },
      delProp: function (k) { delete PROPS_MEM[k]; },
      flushProp: function () { },
      cacheGet: function (k) { return CACHE_MEM[k] || null; },
      cachePut: function (k, v) { CACHE_MEM[k] = v; },
      cacheDel: function (k) { delete CACHE_MEM[k]; },
      sha256Base64: function () { return null; },
      uploadDrive: function (b64, name) {
        return { fileId: 'DEMO-' + Date.now(), url: '#demo-file/' + encodeURIComponent(name), downloadUrl: '#demo-file/' + encodeURIComponent(name) };
      },
      antreEmail: function (to, subject, body) {
        DemoDB.insert('Email_Queue', [{ id: 'EM-' + Date.now(), to: to, subject: subject, body: body, status: 'SENT', retryCount: 0, createdAt: new Date().toISOString() }]);
      },
      kurasAntrean: function () { return 0; },
      rahasiakeys: ['FONNTE_TOKEN', 'WEBHOOK_SECRET', 'SMTP_RELAY_KEY']
    };
  }

  window.DemoServer = {
    reset: function () {
      STORE = seedDatabase();
      saveStore(STORE);
    },
    post: function (req) {
      installDemoEnv();
      var t0 = Date.now();
      var lat = 84 + Math.floor(Math.random() * 55); // Simulasi 84-140ms per Turbo2
      return new Promise(function (resolve) {
        setTimeout(function () {
          var res;
          if (req.action === 'batch') {
            var calls = (req.payload && req.payload.calls) || [];
            res = {
              ok: true,
              data: calls.slice(0, 10).map(function (c) {
                var a = window.CC.A[c.action];
                if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: 'Batch hanya untuk aksi baca.' } };
                return window.CC.handle({ action: c.action, token: req.token, payload: c.payload || {} });
              })
            };
          } else {
            var sesudah = req.payload && req.payload._sesudah;
            if (sesudah) delete req.payload._sesudah;
            res = window.CC.handle(req);
            if (res.ok && sesudah) {
              var tok = res.tokenBaru || (res.data && res.data.token) || req.token;
              res.sesudah = sesudah.slice(0, 6).map(function (c) {
                return window.CC.handle({ action: c[0], token: tok, payload: c[1] || {} });
              });
            }
          }
          res.ms = Date.now() - t0;
          res.v = '3.2.1-demo';
          resolve(res);
        }, lat);
      });
    }
  };
})();
