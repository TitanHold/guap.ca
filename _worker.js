// Cloudflare Pages / Workers Advanced Edge Router
export default {
  async fetch(request, env, ctx) {
    try {
      const url = new URL(request.url);
      const hostname = url.hostname.toLowerCase();
      const pathname = url.pathname;

      // Subdomain routing: fetch the pretty asset path
      if (hostname.startsWith('mail2mail.')) {
        if (pathname === '/' || pathname === '') {
          const targetUrl = new URL('/mail2mail', request.url);
          return await env.ASSETS.fetch(new Request(targetUrl, request));
        }
      }

      if (hostname.startsWith('mail2rust.')) {
        if (pathname === '/' || pathname === '') {
          const targetUrl = new URL('/mail2rust', request.url);
          return await env.ASSETS.fetch(new Request(targetUrl, request));
        }
      }

      if (hostname.startsWith('chrome2rust.')) {
        if (pathname === '/' || pathname === '') {
          const targetUrl = new URL('/chrome2rust', request.url);
          return await env.ASSETS.fetch(new Request(targetUrl, request));
        }
      }

      return await env.ASSETS.fetch(request);
    } catch (err) {
      return new Response(`Edge Worker Error: ${err.message}`, {
        status: 500,
        headers: { 'Content-Type': 'text/plain' }
      });
    }
  }
};
