/**
 * Write vercel.json for the static Astro output.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
    APP_REDIRECTS,
    DETAIL_SLUG_ALIASES,
    HTML_PRETTY,
    WP_LEGACY_EXACT,
    WP_LEGACY_PREFIXES,
    incompletePostRedirects,
} from '../src/lib/redirects.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function redirect(source, destination, permanent = true) {
    return { source, destination, permanent };
}

const redirects = [
    {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.888reviews.com' }],
        destination: 'https://888reviews.com/:path*',
        permanent: true,
    },
    {
        source: '/:path*',
        has: [{ type: 'host', value: 'cms.888reviews.com' }],
        destination: 'https://888reviews.com/:path*',
        permanent: true,
    },
    {
        source: '/bonus.html',
        has: [{ type: 'query', key: 'slug', value: '(?<slug>.*)' }],
        destination: '/bonus/:slug',
        permanent: true,
    },
    {
        source: '/post.html',
        has: [{ type: 'query', key: 'slug', value: '(?<slug>.*)' }],
        destination: '/guide/:slug',
        permanent: true,
    },
    {
        source: '/slot.html',
        has: [{ type: 'query', key: 'slug', value: '(?<slug>.*)' }],
        destination: '/slot/:slug',
        permanent: true,
    },
    {
        source: '/provider.html',
        has: [{ type: 'query', key: 'slug', value: '(?<slug>.*)' }],
        destination: '/slots',
        permanent: true,
    },
];

for (const [from, to] of [
    ...WP_LEGACY_EXACT,
    ...DETAIL_SLUG_ALIASES,
    ...APP_REDIRECTS,
    ...HTML_PRETTY.map((name) => [`/${name}.html`, `/${name}`]),
    ...incompletePostRedirects(),
]) {
    redirects.push(redirect(from, to, from === '/bonus.html' || from === '/post.html' ? false : true));
}

for (const [prefix, dest] of WP_LEGACY_PREFIXES) {
    redirects.push(redirect(prefix, dest));
    redirects.push(redirect(`${prefix}/:path*`, dest));
}

const config = {
    buildCommand: 'npm run build',
    outputDirectory: 'dist',
    trailingSlash: false,
    redirects,
    headers: [
        {
            source: '/ms/:path*',
            headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
        },
        // Only names with a hash in them may be kept for good. A picture that is made again keeps its name.
        {
            source: '/_astro/(.*)',
            headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
        },
        {
            source: '/assets/(.*)',
            headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }],
        },
        {
            source: '/media/(.*)',
            headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }],
        },
    ],
};

fs.writeFileSync(path.join(root, 'vercel.json'), `${JSON.stringify(config, null, 2)}\n`);
console.log(`Wrote vercel.json with ${redirects.length} redirects`);
