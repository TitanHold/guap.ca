// Cloudflare Pages Edge Routing Middleware
// Transparently routes requests based on hostname (subdomain)

export async function onRequest(context) {
  try {
    const url = new URL(context.request.url);
    const hostname = url.hostname.toLowerCase();
    const pathname = url.pathname;

    // Subdomain routing: fetch the pretty asset path
    if (hostname.startsWith('mail2mail.')) {
      if (pathname === '/' || pathname === '') {
        const targetUrl = new URL('/mail2mail', context.request.url);
        return await context.env.ASSETS.fetch(new Request(targetUrl, context.request));
      }
    }

    if (hostname.startsWith('mail2rust.')) {
      if (pathname === '/' || pathname === '') {
        const targetUrl = new URL('/mail2rust', context.request.url);
        return await context.env.ASSETS.fetch(new Request(targetUrl, context.request));
      }
    }

    if (hostname.startsWith('chrome2rust.')) {
      if (pathname === '/' || pathname === '') {
        const targetUrl = new URL('/chrome2rust', context.request.url);
        return await context.env.ASSETS.fetch(new Request(targetUrl, context.request));
      }
    }

    return await context.next();
  } catch (err) {
    return new Response(`Edge Middleware Error: ${err.message}`, {
      status: 500,
      headers: { 'Content-Type': 'text/plain' }
    });
  }
}
