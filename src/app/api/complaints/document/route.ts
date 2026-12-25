import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import { getCurrentAdminSession } from '@/lib/auth';
import { validateUploadedFile } from '@/lib/fileValidation';

export const dynamic = 'force-dynamic';

// Hanya menerima format ref yang dibuat oleh /api/complaints/upload
const VALID_REF_REGEX =
  /^(sb|local):((?:ktp|kk|passport|contract|arc|doc)_\d{13}_[a-f0-9-]{12}\.(?:jpg|jpeg|png|webp|gif|pdf))$/;

function getMimeFromFilename(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.gif') return 'image/gif';
  if (ext === '.pdf') return 'application/pdf';
  return 'image/jpeg';
}

function buildSupabaseHeaders(serviceKey: string): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: serviceKey,
  };
  if (!serviceKey.startsWith('sb_')) {
    headers.Authorization = `Bearer ${serviceKey}`;
  }
  return headers;
}

export async function GET(request: Request) {
  try {
    // 1. Wajib memiliki sesi admin yang terverifikasi (UU PDP perlindungan data sensitif)
    const session = getCurrentAdminSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Akses ditolak. Dokumen pengaduan hanya dapat diakses oleh admin terautentikasi.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const ref = (searchParams.get('ref') || '').trim();
    const isDownload = searchParams.get('download') === '1';

    const match = ref.match(VALID_REF_REGEX);
    if (!match) {
      return NextResponse.json({ error: 'Referensi dokumen tidak valid.' }, { status: 400 });
    }

    const [, source, safeFilename] = match;
    let fileBuffer: Buffer | null = null;

    if (source === 'sb') {
      const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
      const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
      const privateBucket = process.env.SUPABASE_PRIVATE_STORAGE_BUCKET || 'complaints-private';

      if (!supabaseUrl || !supabaseServiceKey) {
        return NextResponse.json(
          { error: 'Konfigurasi Supabase Storage tidak ditemukan di server.' },
          { status: 500 }
        );
      }

      const encodedBucket = encodeURIComponent(privateBucket);
      const encodedFile = encodeURIComponent(safeFilename);
      const objectUrl = `${supabaseUrl}/storage/v1/object/authenticated/${encodedBucket}/complaints/${encodedFile}`;

      const res = await fetch(objectUrl, {
        method: 'GET',
        headers: buildSupabaseHeaders(supabaseServiceKey),
      });

      if (!res.ok) {
        return NextResponse.json({ error: 'Dokumen tidak ditemukan di penyimpanan.' }, { status: 404 });
      }

      const arrayBuf = await res.arrayBuffer();
      fileBuffer = Buffer.from(arrayBuf);
    } else if (source === 'local') {
      const privateDir = path.resolve(process.cwd(), 'storage', 'private_complaints');
      const resolvedPath = path.resolve(privateDir, safeFilename);

      // Pastikan tidak ada path traversal keluar dari privateDir
      if (!resolvedPath.startsWith(privateDir + path.sep)) {
        return NextResponse.json({ error: 'Akses path tidak diizinkan.' }, { status: 403 });
      }

      try {
        fileBuffer = await fs.readFile(resolvedPath);
      } catch {
        return NextResponse.json({ error: 'Dokumen tidak ditemukan.' }, { status: 404 });
      }
    }

    if (!fileBuffer) {
      return NextResponse.json({ error: 'Dokumen gagal dimuat.' }, { status: 404 });
    }

    // Validasi ulang isi biner sebelum disajikan
    const checked = validateUploadedFile(safeFilename, '', fileBuffer);
    const contentType = checked.ok ? checked.info.mimeType : getMimeFromFilename(safeFilename);

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `${isDownload ? 'attachment' : 'inline'}; filename="${safeFilename}"`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store, no-cache, must-revalidate',
        'Content-Security-Policy': "default-src 'none'; sandbox",
      },
    });
  } catch (error) {
    console.error('Error serving private complaint document:', error);
    return NextResponse.json({ error: 'Gagal memuat dokumen.' }, { status: 500 });
  }
}
