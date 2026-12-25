import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { getClientIp, checkRateLimit } from '@/lib/rateLimit';
import { validateUploadedFile } from '@/lib/fileValidation';

export const dynamic = 'force-dynamic';

// Batasi 4 MB per berkas agar tetap di bawah batas payload serverless Vercel (4.5 MB)
const MAX_FILE_SIZE = 4 * 1024 * 1024;
const ALLOWED_DOC_TYPES = new Set(['ktp', 'kk', 'passport', 'contract', 'arc']);

function isValidHttpUrl(url: string): boolean {
  return url.startsWith('https://') || url.startsWith('http://');
}

function buildSupabaseHeaders(
  serviceKey: string,
  extra: Record<string, string> = {}
): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: serviceKey,
    ...extra,
  };
  if (!serviceKey.startsWith('sb_')) {
    headers.Authorization = `Bearer ${serviceKey}`;
  }
  return headers;
}

async function ensurePrivateBucketExists(
  supabaseUrl: string,
  serviceKey: string,
  bucketName: string
): Promise<boolean> {
  try {
    const createRes = await fetch(`${supabaseUrl}/storage/v1/bucket`, {
      method: 'POST',
      headers: buildSupabaseHeaders(serviceKey, {
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify({
        id: bucketName,
        name: bucketName,
        public: false,
      }),
    });
    // 200/201 created atau 409 already exists
    return createRes.ok || createRes.status === 409;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  try {
    // 1. Rate limit per IP untuk mencegah spam upload publik
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit(`complaint_upload_${clientIp}`, 25, 15 * 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak unggahan berkas. Silakan coba kembali dalam ${Math.ceil(rateLimit.resetInSeconds / 60)} menit.`,
        },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const rawDocType = String(formData.get('docType') || 'doc').toLowerCase();
    const docType = ALLOWED_DOC_TYPES.has(rawDocType) ? rawDocType : 'doc';

    if (!file) {
      return NextResponse.json({ error: 'Tidak ada berkas yang dipilih.' }, { status: 400 });
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'Ukuran berkas harus antara 1 byte hingga maksimal 4 MB per file.' },
        { status: 400 }
      );
    }

    // 2. Baca biner dan verifikasi ekstensi, MIME type, serta magic bytes (anti file spoofing)
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const validation = validateUploadedFile(file.name, file.type, buffer);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const { ext: canonicalExt, mimeType: canonicalMime } = validation.info;
    const randomSuffix = crypto.randomUUID().slice(0, 12);
    const safeFilename = `${docType}_${Date.now()}_${randomSuffix}${canonicalExt}`;
    const storageObjectPath = `complaints/${safeFilename}`;

    const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    // Simpan dokumen KTP/KK/Paspor/Kontrak/ARC di bucket PRIVAT (bukan bucket publik)
    const privateBucket = process.env.SUPABASE_PRIVATE_STORAGE_BUCKET || 'complaints-private';

    if (supabaseUrl && isValidHttpUrl(supabaseUrl) && supabaseServiceKey) {
      const encodedBucket = encodeURIComponent(privateBucket);
      const encodedPath = storageObjectPath
        .split('/')
        .map((segment) => encodeURIComponent(segment))
        .join('/');
      const uploadEndpoint = `${supabaseUrl}/storage/v1/object/${encodedBucket}/${encodedPath}`;

      const uploadHeaders = buildSupabaseHeaders(supabaseServiceKey, {
        'Content-Type': canonicalMime,
        'x-upsert': 'false',
      });

      let uploadRes = await fetch(uploadEndpoint, {
        method: 'POST',
        headers: uploadHeaders,
        body: buffer,
      });

      // Jika bucket privat belum ada di Supabase, buat otomatis dengan public: false lalu coba ulang
      if (!uploadRes.ok && (uploadRes.status === 400 || uploadRes.status === 404)) {
        const errBody = await uploadRes.text().catch(() => '');
        if (errBody.toLowerCase().includes('bucket') || uploadRes.status === 404) {
          const created = await ensurePrivateBucketExists(
            supabaseUrl,
            supabaseServiceKey,
            privateBucket
          );
          if (created) {
            uploadRes = await fetch(uploadEndpoint, {
              method: 'POST',
              headers: uploadHeaders,
              body: buffer,
            });
          }
        } else {
          console.error('Supabase complaint upload error:', uploadRes.status, errBody);
        }
      }

      if (!uploadRes.ok) {
        const errDetail = await uploadRes.text().catch(() => '');
        console.error('Supabase complaint upload error:', uploadRes.status, errDetail);
        return NextResponse.json(
          { error: 'Gagal mengunggah dokumen ke penyimpanan privat cloud.' },
          { status: 500 }
        );
      }

      // Kembalikan URL proxy admin-only agar URL penyimpanan privat tidak pernah terekspos ke publik
      return NextResponse.json({
        success: true,
        url: `/api/complaints/document?ref=sb:${encodeURIComponent(safeFilename)}`,
      });
    }

    if (process.env.VERCEL) {
      return NextResponse.json(
        { error: 'Konfigurasi penyimpanan dokumen belum lengkap di server.' },
        { status: 500 }
      );
    }

    // Fallback lokal disimpan di luar folder public/ agar tidak dapat diakses tanpa login admin
    const uploadDir = path.join(process.cwd(), 'storage', 'private_complaints');
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, safeFilename), buffer);

    return NextResponse.json({
      success: true,
      url: `/api/complaints/document?ref=local:${encodeURIComponent(safeFilename)}`,
    });
  } catch (error) {
    console.error('Error uploading complaint document:', error);
    return NextResponse.json({ error: 'Gagal mengunggah dokumen pendukung.' }, { status: 500 });
  }
}
