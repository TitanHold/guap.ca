// Cloudflare Pages Edge Routing Middleware
// Transparently routes requests based on hostname (subdomain) or clean URL paths

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const hostname = url.hostname.toLowerCase();
  const pathname = url.pathname;

  // 1. Check if accessed via mail2mail subdomain
  if (hostname.startsWith('mail2mail.')) {
    if (pathname === '/' || pathname === '') {
      url.pathname = '/mail2mail.html';
      return context.env.ASSETS.fetch(url);
    }
  }

  // 2. Check if accessed via mail2rust subdomain
  if (hostname.startsWith('mail2rust.')) {
    if (pathname === '/' || pathname === '') {
      url.pathname = '/mail2rust.html';
      return context.env.ASSETS.fetch(url);
    }
  }

  // 3. Clean path fallbacks on root domain (guap.ca/mail2mail or guap.ca/mail2rust)
  if (pathname === '/mail2mail' || pathname === '/mail2mail/') {
    url.pathname = '/mail2mail.html';
    return context.env.ASSETS.fetch(url);
  }
  if (pathname === '/mail2rust' || pathname === '/mail2rust/') {
    url.pathname = '/mail2rust.html';
    return context.env.ASSETS.fetch(url);
  }

  // 4. Fall through to standard asset handling
  return context.next();
}
