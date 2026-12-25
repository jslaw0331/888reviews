/**
 * The Cloudflare Worker in front of the static site (not used by Vercel).
 * Set up in wrangler.jsonc, so it runs before every page and file.
 *
 * 1. Keeps every address except the real domain, such as the test copy on
 *    *.workers.dev, out of search engines. Anyone with the link can open it.
 * 2. Handles the redirects from vercel.json that a `_redirects` file can't:
 *    the ones that depend on the host name or on `?slug=`.
 */
const LIVE_HOST = '888reviews.com';
const HOSTS_TO_LIVE = new Set([`www.${LIVE_HOST}`, `cms.${LIVE_HOST}`]);

const SLUG_PAGES = {
    '/bonus.html': (slug) => `/bonus/${slug}`,
    '/post.html': (slug) => `/guide/${slug}`,
    '/slot.html': (slug) => `/slot/${slug}`,
    '/provider.html': () => '/slots',
};

function slugRedirect(url) {
    const target = SLUG_PAGES[url.pathname];
    const slug = url.searchParams.get('slug');
    if (!target || !slug) return null;
    return new Response(null, {
        status: 308,
        headers: { Location: target(encodeURIComponent(slug)) },
    });
}

async function handle(request, env) {
    const url = new URL(request.url);

    if (HOSTS_TO_LIVE.has(url.hostname)) {
        return Response.redirect(`https://${LIVE_HOST}${url.pathname}${url.search}`, 308);
    }
    if (url.hostname === LIVE_HOST) {
        return slugRedirect(url) || env.ASSETS.fetch(request);
    }

    const page = slugRedirect(url) || (await env.ASSETS.fetch(request));
    const response = new Response(page.body, page);
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    // Always recheck, so a new version shows at once.
    response.headers.set('Cache-Control', 'no-cache');
    return response;
}

export default { fetch: handle };
