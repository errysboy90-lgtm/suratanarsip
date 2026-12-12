// ============================================================================
// UPLOAD CHUNKING ENGINE v3.2.1 — 2MB Chunks + SHA-256 + 3x Exponential Retry
// ============================================================================
(function () {
  var CHUNK_SIZE = 2 * 1024 * 1024; // 2MB

  async function sha256Hex(str) {
    if (window.crypto && window.crypto.subtle) {
      var buf = new TextEncoder().encode(str);
      var digest = await window.crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(digest)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    }
    return '';
  }

  function readAsBase64(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var res = String(reader.result || '');
        var idx = res.indexOf('base64,');
        resolve(idx !== -1 ? res.slice(idx + 7) : res);
      };
      reader.onerror = function () { reject(new Error('Gagal membaca file.')); };
      reader.readAsDataURL(file);
    });
  }

  window.Uploader = {
    uploadFile: async function (file, opts) {
      opts = opts || {};
      var maxMB = opts.maxMB || 10;
      var allowed = opts.allowedTypes || ['application/pdf', 'image/jpeg', 'image/png'];
      if (!file) throw new Error('Tidak ada file dipilih.');
      if (allowed.indexOf(file.type) === -1 && !/\.(pdf|jpe?g|png)$/i.test(file.name)) {
        throw new Error('Format file tidak didukung. Gunakan PDF, JPG, atau PNG.');
      }
      if (file.size > maxMB * 1024 * 1024) {
        throw new Error('Ukuran file melebihi batas maksimal ' + maxMB + ' MB.');
      }

      var b64Full = await readAsBase64(file);
      var totalChunks = Math.max(1, Math.ceil(b64Full.length / CHUNK_SIZE));
      var sessionId = 'up_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
      var tStart = Date.now();
      var cancelled = false;

      if (opts.onInit) opts.onInit(function () { cancelled = true; });

      for (var i = 0; i < totalChunks; i++) {
        if (cancelled) {
          await window.T('cancelUpload', { uploadSessionId: sessionId, totalChunks: totalChunks }, { diam: true }).catch(function () { });
          throw new Error('Upload dibatalkan oleh pengguna.');
        }
        var chunkStr = b64Full.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
        var chunkHash = await sha256Hex(chunkStr);
        var attempt = 0, sent = false;

        while (!sent && attempt < 3) {
          try {
            await window.T('uploadFileChunk', {
              uploadSessionId: sessionId,
              chunkIndex: i,
              totalChunks: totalChunks,
              fileChunkBase64: chunkStr,
              chunkHash: chunkHash
            }, { diam: true });
            sent = true;
          } catch (err) {
            attempt++;
            if (attempt >= 3) throw err;
            var waitMs = Math.pow(2, attempt - 1) * 1000; // 1s, 2s, 4s
            await new Promise(function (r) { setTimeout(r, waitMs); });
          }
        }

        if (opts.onProgress) {
          var pct = Math.round(((i + 1) / totalChunks) * 95);
          var elapsed = (Date.now() - tStart) / 1000;
          var eta = Math.max(0, Math.round((elapsed / (i + 1)) * (totalChunks - i - 1)));
          opts.onProgress(pct, i + 1, totalChunks, eta);
        }
      }

      var result = await window.T('finalizeUpload', {
        uploadSessionId: sessionId,
        totalChunks: totalChunks,
        fileName: file.name,
        fileType: file.type || 'application/pdf',
        fileSize: file.size,
        subFolder: opts.subFolder || 'uploads'
      }, { diam: true });

      if (opts.onProgress) opts.onProgress(100, totalChunks, totalChunks, 0);
      return result;
    }
  };
})();
