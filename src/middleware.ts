import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE_NAME = 'yasmin_admin_session';

function getSecretKey(): string {
  return process.env.AUTH_SECRET || 'yasmin_super_secure_secret_key_2026_dev_only';
}

function base64UrlToUint8Array(base64Url: string): Uint8Array | null {
  try {
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (base64.length % 4)) % 4;
    const padded = base64 + '='.repeat(padLen);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function verifyEdgeSessionToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [encodedPayload, signature] = parts;
  const sigBytes = base64UrlToUint8Array(signature);
  const payloadBytes = base64UrlToUint8Array(encodedPayload);
  if (!sigBytes || !payloadBytes) return false;

  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(getSecretKey()),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const isValidSig = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes as BufferSource,
      encoder.encode(encodedPayload)
    );
    if (!isValidSig) return false;

    const payloadJson = new TextDecoder().decode(payloadBytes);
    const payload = JSON.parse(payloadJson);
    if (payload.exp && Date.now() > payload.exp) {
      return false;
    }
    return Boolean(payload.id && payload.role);
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/_next') || pathname.startsWith('/api/auth')) {
    return NextResponse.next();
  }

  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const hasValidSession = await verifyEdgeSessionToken(sessionCookie);

  // Jika mencoba mengakses halaman login admin
  if (pathname === '/admin/login') {
    if (hasValidSession) {
      const rawRedirect = request.nextUrl.searchParams.get('redirect') || '/admin/dashboard';
      // Cegah Open Redirect: hanya izinkan path internal yang diawali /admin
      const safeRedirect =
        rawRedirect.startsWith('/admin') && !rawRedirect.startsWith('//')
          ? rawRedirect
          : '/admin/dashboard';
      return NextResponse.redirect(new URL(safeRedirect, request.url));
    }
    const response = NextResponse.next();
    if (sessionCookie && !hasValidSession) {
      response.cookies.delete(SESSION_COOKIE_NAME);
    }
    return response;
  }

  // Jika mencoba mengakses rute admin (/admin/...) tanpa sesi terverifikasi
  if (pathname.startsWith('/admin')) {
    if (!hasValidSession) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      const response = NextResponse.redirect(loginUrl);
      if (sessionCookie) {
        response.cookies.delete(SESSION_COOKIE_NAME);
      }
      return response;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
