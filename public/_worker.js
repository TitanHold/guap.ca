// Cloudflare Pages Advanced Mode Edge Router
// Handles transparent subdomain routing and clean redirects

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      const hostname = url.hostname.toLowerCase();
      const pathname = url.pathname;

      // Clean redirects
      if (pathname === '/chrome' || pathname === '/forensics') {
        return Response.redirect(new URL('/chrome2rust', request.url).toString(), 302);
      }
      if (pathname === '/rust') {
        return Response.redirect(new URL('/mail2rust', request.url).toString(), 302);
      }
      if (pathname === '/python') {
        return Response.redirect(new URL('/mail2mail', request.url).toString(), 302);
      }

      // Subdomain transparent routing:
      if (hostname.startsWith('chrome2rust.')) {
        if (pathname === '/' || pathname === '' || pathname === '/index.html') {
          const targetUrl = new URL('/chrome2rust', request.url);
          return await env.ASSETS.fetch(new Request(targetUrl, request));
        }
      }

      if (hostname.startsWith('mail2rust.')) {
        if (pathname === '/' || pathname === '' || pathname === '/index.html') {
          const targetUrl = new URL('/mail2rust', request.url);
          return await env.ASSETS.fetch(new Request(targetUrl, request));
        }
      }

      if (hostname.startsWith('mail2mail.')) {
        if (pathname === '/' || pathname === '' || pathname === '/index.html') {
          const targetUrl = new URL('/mail2mail', request.url);
          return await env.ASSETS.fetch(new Request(targetUrl, request));
        }
      }

      // Default asset resolution
      return await env.ASSETS.fetch(request);
    } catch (err) {
      return new Response(`Edge Router Error: ${err.message}`, {
        status: 500,
        headers: { 'Content-Type': 'text/plain' }
      });
    }
  }
};
