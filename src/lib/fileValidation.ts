import path from 'path';

export interface ValidatedFileInfo {
  ext: '.jpg' | '.png' | '.webp' | '.gif' | '.pdf';
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' | 'application/pdf';
}

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.pdf']);

function detectMagicType(buffer: Buffer): ValidatedFileInfo | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: '.jpg', mimeType: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: '.png', mimeType: 'image/png' };
  }

  // GIF: GIF87a atau GIF89a
  const header6 = buffer.subarray(0, 6).toString('ascii');
  if (header6 === 'GIF87a' || header6 === 'GIF89a') {
    return { ext: '.gif', mimeType: 'image/gif' };
  }

  // WEBP: RIFF....WEBP
  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return { ext: '.webp', mimeType: 'image/webp' };
  }

  // PDF: %PDF-
  const pdfHeader = buffer.subarray(0, 5).toString('ascii');
  if (pdfHeader === '%PDF-') {
    return { ext: '.pdf', mimeType: 'application/pdf' };
  }

  return null;
}

/**
 * Memvalidasi berkas unggahan menggunakan allowlist ekstensi, kesesuaian MIME type,
 * dan verifikasi tanda tangan biner (magic bytes) untuk mencegah file spoofing / XSS.
 */
export function validateUploadedFile(
  fileName: string,
  declaredMimeType: string,
  buffer: Buffer
): { ok: true; info: ValidatedFileInfo } | { ok: false; error: string } {
  if (!buffer || buffer.length === 0) {
    return { ok: false, error: 'Berkas kosong dan tidak dapat diproses.' };
  }

  const ext = path.extname(fileName || '').toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      error: 'Ekstensi berkas tidak diizinkan. Hanya mendukung JPG, PNG, WEBP, GIF, dan PDF.',
    };
  }

  const detected = detectMagicType(buffer);
  if (!detected) {
    return {
      ok: false,
      error: 'Isi berkas tidak valid atau bukan gambar/PDF asli.',
    };
  }

  const normalizedDeclared = (declaredMimeType || '').toLowerCase().trim();
  const normalizedExpected = detected.mimeType;

  // Cocokkan ekstensi dengan signature biner asli
  const extMatchesMagic =
    detected.ext === ext || (detected.ext === '.jpg' && ext === '.jpeg');
  if (!extMatchesMagic) {
    return {
      ok: false,
      error: 'Ekstensi berkas tidak sesuai dengan isi file sebenarnya.',
    };
  }

  // Jika client mengirim Content-Type, pastikan cocok dengan signature biner asli
  if (normalizedDeclared) {
    const mimeMatches =
      normalizedDeclared === normalizedExpected ||
      (normalizedExpected === 'image/jpeg' && normalizedDeclared === 'image/jpg');
    if (!mimeMatches) {
      return {
        ok: false,
        error: 'Tipe MIME berkas tidak sesuai dengan isi file sebenarnya.',
      };
    }
  }

  return { ok: true, info: detected };
}
