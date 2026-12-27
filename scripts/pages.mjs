// The more specific multiplayer routes go directly to their own Workers.
const pages = new URL('https://leanlauri.github.io/web-experiments/')

export default {
  async fetch(request) {
    const { method } = request
    if (method !== 'GET' && method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } })
    }

    const url = new URL(request.url)
    const upstream = new URL(pages)
    upstream.pathname += url.pathname.slice(1)
    upstream.search = url.search
    // Forward only static asset validators and range headers, never cookies or credentials.
    const headers = new Headers()
    for (const name of ['Range', 'If-Range', 'If-Modified-Since', 'If-None-Match']) {
      if (request.headers.has(name)) headers.set(name, request.headers.get(name))
    }
    const response = await fetch(upstream, { method, headers, redirect: 'manual' })
    if (!response.headers.has('Location')) return response

    // Keep directory redirects on the custom origin so relative assets and saves work.
    const target = new URL(response.headers.get('Location'), upstream)
    if (target.origin !== pages.origin || !target.pathname.startsWith(pages.pathname)) {
      return new Response('Unexpected redirect', { status: 502 })
    }
    url.pathname = target.pathname.slice(pages.pathname.length - 1)
    return Response.redirect(url, response.status)
  },
}
