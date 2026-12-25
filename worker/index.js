/**
 * The Cloudflare Worker in front of the static site (not used by Vercel).
 * Set up in wrangler.jsonc, so it runs before every page and file.
 *
 * 1. Locks every address except the real domain behind a password, so test
 *    copies on *.workers.dev stay private and out of search engines. The password
 *    is the PREVIEW_PASSWORD secret in the Worker's settings. Without it, the
 *    test copy stays closed.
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

async function sha256(text) {
    return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

/** Compare digests, so the time taken says nothing about the password. */
async function samePassword(given, expected) {
    const [a, b] = await Promise.all([sha256(given), sha256(expected)]);
    let diff = 0;
    for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
    return diff === 0;
}

/** The password from a Basic Authorization header. Any user name is accepted. */
function passwordFrom(request) {
    const [scheme, encoded] = (request.headers.get('Authorization') || '').split(' ');
    if (!encoded || scheme.toLowerCase() !== 'basic') return null;
    try {
        const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
        const pair = new TextDecoder().decode(bytes);
        const colon = pair.indexOf(':');
        return colon < 0 ? null : pair.slice(colon + 1);
    } catch {
        return null;
    }
}

function closed(status, message, headers = {}) {
    return new Response(message, {
        status,
        headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Robots-Tag': 'noindex, nofollow',
            ...headers,
        },
    });
}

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

    if (!env.PREVIEW_PASSWORD) {
        return closed(503, 'This test site is closed: PREVIEW_PASSWORD has not been set.');
    }
    const given = passwordFrom(request);
    if (given === null || !(await samePassword(given, env.PREVIEW_PASSWORD))) {
        return closed(401, 'This test site needs a password.', {
            'WWW-Authenticate': 'Basic realm="888reviews preview", charset="UTF-8"',
        });
    }

    const page = slugRedirect(url) || (await env.ASSETS.fetch(request));
    const response = new Response(page.body, page);
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    // Always recheck, so a new version shows at once and no shared cache keeps a copy.
    response.headers.set('Cache-Control', 'private, no-cache');
    return response;
}

export default { fetch: handle };
