// ============================================================================
// KONFIGURASI FRONTEND — e-SURAT UMKM v3.2.1
// Aturan Keamanan (gas-rahasia-script-properties R11):
// File ini HANYA boleh memuat URL endpoint publik GAS_API_URL dan mode demo.
// DILARANG menyimpan API key, token, atau credential di file ini.
// ============================================================================
window.CONFIG = {
  GAS_API_URL: '', // Isi dengan URL Web App GAS (/exec) setelah deploy backend
  USE_MOCK: true,  // Ubah ke false setelah GAS_API_URL diisi untuk mode produksi
  APP_VERSION: '3.2.1'
};
