export default async (_request, context) => {
  const response = await context.next();
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('text/html')) return response;

  const nonceBytes = crypto.getRandomValues(new Uint8Array(18));
  const nonce = btoa(String.fromCharCode(...nonceBytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
  const html = await response.text();
  const securedHtml = html.replace(/<script\b([^>]*)>/gi, (tag, attributes) => {
    const source = attributes.match(/\bsrc\s*=\s*(["'])(.*?)\1/i)?.[2] || '';
    const isAppModule = source.startsWith('/assets/') && /\btype\s*=\s*(["'])module\1/i.test(attributes);
    if (!isAppModule || /\bnonce\s*=/i.test(attributes)) return tag;
    return `<script nonce="${nonce}"${attributes}>`;
  });

  const headers = new Headers(response.headers);
  for (const header of ['content-length', 'content-encoding', 'content-md5', 'etag']) {
    headers.delete(header);
  }
  headers.set('Content-Security-Policy', [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    'frame-src https://www.youtube-nocookie.com https://youtube-nocookie.com https://www.youtube.com',
    "media-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; '));
  headers.set('Cache-Control', 'no-store');

  return new Response(securedHtml, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};

export const config = { path: ['/', '/index.html'] };
