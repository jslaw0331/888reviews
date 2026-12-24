import type { APIRoute } from 'astro';
import { SITE } from '../lib/site.mjs';

export const GET: APIRoute = () => {
    const body = ['User-agent: *', 'Allow: /', '', `Sitemap: ${SITE}/sitemap.xml`, ''].join('\n');
    return new Response(body, {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
};
