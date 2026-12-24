import { NextRequest, NextResponse } from 'next/server';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const STRIPPED_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'host',
  'content-length',
  'content-encoding',
]);

function copyFilteredHeaders(source: Headers): Headers {
  const headers = new Headers();
  source.forEach((value, key) => {
    if (!STRIPPED_HEADERS.has(key.toLowerCase())) {
      headers.append(key, value);
    }
  });
  return headers;
}

async function proxyAuthRequest(request: NextRequest) {
  const url = new URL(request.url);
  const forwardUrl = `${API_URL}${url.pathname}${url.search}`;
  const method = request.method.toUpperCase();
  const body = method === 'GET' || method === 'HEAD' ? undefined : await request.text();

  const upstream = await fetch(forwardUrl, {
    method,
    headers: copyFilteredHeaders(request.headers),
    ...(body !== undefined ? { body } : {}),
    // Pass Better Auth redirects (e.g. OAuth callback) and Set-Cookie headers back to the browser.
    redirect: 'manual',
  });

  const responseHeaders = copyFilteredHeaders(upstream.headers);
  // Preserve multi-value Set-Cookie headers intact across NextResponse construction.
  const setCookies = upstream.headers.getSetCookie?.() ?? [];
  if (setCookies.length > 0) {
    responseHeaders.delete('set-cookie');
    for (const cookie of setCookies) {
      responseHeaders.append('set-cookie', cookie);
    }
  }

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export async function GET(request: NextRequest) {
  return proxyAuthRequest(request);
}

export async function POST(request: NextRequest) {
  return proxyAuthRequest(request);
}

export async function PUT(request: NextRequest) {
  return proxyAuthRequest(request);
}

export async function PATCH(request: NextRequest) {
  return proxyAuthRequest(request);
}

export async function DELETE(request: NextRequest) {
  return proxyAuthRequest(request);
}
