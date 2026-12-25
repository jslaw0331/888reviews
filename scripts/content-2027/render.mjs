/**
 * HTML rendering for the 2027 content build. Two layouts share one block
 * renderer: the article layout (about-page chrome) and the hub layout
 * (casinos-hero + section bands). Casino reviews reuse the block renderer for
 * the body that server-seo.js injects into public/casino.html.
 */
import { SITE, REVIEW_DATE, OPERATORS, escapeHtml, slugify, inlineHtml, inlineText, formatDate } from './lib.mjs';

/**
 * Trust badges are shown only when each one links to written criteria on
 * /how-we-rate. The document's how-we-rate page has no such criteria yet, so
 * every anchor is empty and no badge is rendered. Fill an anchor (for example
 * '#badge-secure') once the criteria exist on that page.
 */
export const TRUST_BADGE_CRITERIA = [
    { label: 'Secure', icon: 'lock', anchor: '' },
    { label: 'Trusted', icon: 'thumbs-up', anchor: '' },
    { label: 'Verified', icon: 'circle-check', anchor: '' },
];

/**
 * The site's heading style capitalises every word in CSS. Words that start
 * lower-case and carry a capital inside (iOS, eWallet) are wrapped so they
 * keep the spelling the copy gives them.
 */
function keepCase(html) {
    return html
        .split(/(<[^>]+>)/)
        .map((part) => (part.startsWith('<') ? part : part.replace(/(?<![A-Za-z0-9])[a-z]+[A-Z][A-Za-z]*/g, (w) => `<span class="c27-asis">${w}</span>`)))
        .join('');
}
const headingHtml = (md) => keepCase(inlineHtml(md));

export function idFactory() {
    const used = new Set();
    return (text, fallback = 'section') => {
        const base = slugify(inlineText(text)) || fallback;
        let id = base;
        let n = 2;
        while (used.has(id)) id = `${base}-${n++}`;
        used.add(id);
        return id;
    };
}

export function trustBadges() {
    const ready = TRUST_BADGE_CRITERIA.filter((b) => b.anchor);
    if (ready.length !== TRUST_BADGE_CRITERIA.length) return '';
    const items = ready
        .map((b) => `<li class="malaysia-listing-meta__badge"><a href="/how-we-rate${b.anchor}"><span class="malaysia-listing-meta__badge-icon" aria-hidden="true"><i data-lucide="${b.icon}"></i></span><span>${b.label}</span></a></li>`)
        .join('');
    return `<ul class="malaysia-listing-meta__trust c27-badges" aria-label="Trust indicators, each linked to its criteria">${items}</ul>`;
}

/** UI-component notes from the document, turned into markup (or nothing). */
function renderUi(block) {
    if (/^Trust badges/.test(block.name)) return trustBadges();
    if (/^Editor's pick box/.test(block.name)) {
        return '<div class="c27-notice" role="note"><p><strong>Not yet awarded.</strong></p></div>';
    }
    // Bonus callouts and 'Play Here!' buttons stay off the page until an offer is sourced.
    if (/^Bonus callout/.test(block.name)) return '';
    throw new Error(`render: no handling for UI component "${block.name}"`);
}

export function renderTable(table, caption, opts = {}) {
    const heads = table.headers.map((h) => inlineText(h));
    const th = table.headers.map((h) => `<th scope="col">${inlineHtml(h)}</th>`).join('');
    const rows = table.rows
        .map((r) => `<tr>${r.map((c, i) => `<td data-label="${escapeHtml(heads[i])}">${inlineHtml(c)}</td>`).join('')}</tr>`)
        .join('\n');
    const html = `<div class="live-casino-table-wrap"><table class="live-casino-data-table c27-table"><caption class="sr-only">${escapeHtml(caption)}</caption><thead><tr>${th}</tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
    // The table styles are scoped to .page-live-casino; the homepage body does not carry that class.
    return opts.tableScope ? `<div class="page-live-casino">${html}</div>` : html;
}

/**
 * Render a section's blocks. `inserts` are extra components for this section:
 * { after: RegExp|null, html }. With `after`, the component follows the first
 * paragraph whose text matches; without it, the component goes at the end.
 */
export function renderBlocks(blocks, ctx) {
    const inserts = [...(ctx.inserts || [])];
    const out = [];
    for (const b of blocks) {
        if (b.type === 'p') out.push(`<p>${inlineHtml(b.md)}</p>`);
        else if (b.type === 'h3') out.push(`<h3 id="${ctx.id(b.md)}">${headingHtml(b.md)}</h3>`);
        else if (b.type === 'ul') out.push(`<ul class="c27-list">${b.items.map((x) => `<li>${inlineHtml(x)}</li>`).join('')}</ul>`);
        else if (b.type === 'ol') out.push(`<ol class="c27-list c27-list--steps">${b.items.map((x) => `<li>${inlineHtml(x)}</li>`).join('')}</ol>`);
        else if (b.type === 'table') out.push(renderTable(b, ctx.caption, ctx));
        else if (b.type === 'ui') {
            const ui = renderUi(b);
            if (ui) out.push(ui);
        } else throw new Error(`render: unknown block type ${b.type}`);
        if (b.type === 'p') {
            const text = inlineText(b.md);
            for (const ins of inserts.filter((x) => x.after && !x.done && x.after.test(text))) {
                out.push(ins.html);
                ins.done = true;
            }
        }
    }
    for (const ins of inserts.filter((x) => !x.done)) {
        if (ins.after) throw new Error(`render: no paragraph matched ${ins.after} in "${ctx.caption}"`);
        out.push(ins.html);
        ins.done = true;
    }
    return out.join('\n');
}

/** Alphabetical, unranked operator table. No rank, no score, no off-site link. */
export function operatorCards(slugs) {
    const list = slugs ? OPERATORS.filter((o) => slugs.includes(o.slug)) : OPERATORS;
    if (slugs && list.length !== slugs.length) throw new Error('render: unknown operator slug in card list');
    const rows = list
        .map((o) => {
            const name = escapeHtml(o.name);
            const logo = o.logo
                ? `<img class="review-list-logo" src="${escapeHtml(o.logo)}" alt="" width="150" height="60" loading="lazy">`
                : '';
            return `<tr><td data-label="Casino"><a class="review-list-casino" href="${o.path}">${logo}<span class="review-list-name">${name}</span></a></td><td data-label="Score"><span class="review-list-score">Not yet scored</span></td><td data-label="Review"><a class="review-list-cta" href="${o.path}">Read review<span class="sr-only"> for ${name}</span></a></td></tr>`;
        })
        .join('\n');
    return `<div class="page-live-casino">
<div class="live-casino-table-wrap">
<table class="live-casino-data-table review-list-table">
<caption class="sr-only">Casino reviews, in alphabetical order</caption>
<thead><tr><th scope="col">Casino</th><th scope="col">Score</th><th scope="col">Review</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
</div>
</div>`;
}

/** One-row placeholder for a ranking that has not been tested yet. */
export function rankingPlaceholder(firstHeader, caption, opts = {}) {
    return renderTable(
        { headers: [firstHeader, 'Score', 'Status'], rows: [['No casino ranked yet', 'Not yet scored', 'Not yet tested']] },
        caption,
        opts,
    );
}

function faqItem(f, ctx) {
    return `<div class="accordion-item">
<button type="button" class="accordion-header" aria-expanded="false">
<span class="accordion-title">${inlineHtml(f.q)}</span>
<div class="accordion-icon-wrap"><i data-lucide="chevron-down" class="accordion-icon"></i></div>
</button>
<div class="accordion-content">
<div class="accordion-inner">
${renderBlocks(f.blocks, { ...ctx, inserts: [], caption: inlineText(f.q) })}
</div>
</div>
</div>`;
}

export function faqSection(faq, ctx, variant) {
    const id = ctx.id('Frequently asked questions', 'faq');
    const cls = variant === 'hub' ? 'seo-accordion malaysia-faq reveal' : 'seo-accordion about-faq reveal';
    const accCls = variant === 'hub' ? 'accordion malaysia-faq__accordion' : 'accordion';
    return `<section class="${cls}" id="${id}" aria-labelledby="${id}-h2">
<div class="container">
<div class="section-header center">
<h2 id="${id}-h2">Frequently asked questions</h2>
</div>
<div class="${accCls}">
${faq.map((f) => faqItem(f, ctx)).join('\n')}
</div>
</div>
</section>`;
}

export function reviewedLine(cls = 'terms-last-updated') {
    if (!REVIEW_DATE) return '';
    return `<p class="${cls}">Last reviewed: <time datetime="${REVIEW_DATE}">${formatDate(REVIEW_DATE)}</time></p>`;
}

function breadcrumb(trail) {
    const items = trail
        .map((t, i) => (i === trail.length - 1 ? `<li aria-current="page">${escapeHtml(t.name)}</li>` : `<li><a href="${t.path}">${escapeHtml(t.name)}</a></li>`))
        .join('\n');
    return `<nav class="bonuses-breadcrumb container" aria-label="Breadcrumb">
<ol class="bonuses-breadcrumb__list">
${items}
</ol>
</nav>`;
}

/**
 * Body of one section. Returns '' when the document left the heading empty and
 * the build has nothing to put under it.
 */
function sectionBody(sec, ctx) {
    const inserts = ctx.insertsFor(sec);
    const body = renderBlocks(sec.blocks, { ...ctx, inserts, caption: inlineText(sec.heading) });
    return body.trim();
}

function listSection(sec, ctx) {
    // Related pages and Sources: a plain list of "link: why it is here", sometimes a sentence.
    return sec.blocks
        .map((b) => {
            if (b.type === 'ul') return `<ul class="c27-links">${b.items.map((x) => `<li>${inlineHtml(x)}</li>`).join('\n')}</ul>`;
            if (b.type === 'p') return `<p>${inlineHtml(b.md)}</p>`;
            throw new Error(`render: "${inlineText(sec.heading)}" holds a ${b.type}; only lists and paragraphs are expected`);
        })
        .join('\n');
}

// ---------------------------------------------------------------- article layout
export function renderArticleMain(page, ctx) {
    const id = idFactory();
    const c = { ...ctx, id };
    const h1Id = id(`${slugify(page.path) || 'page'}-h1`);
    const parts = [];
    parts.push(breadcrumb(ctx.trail));
    parts.push(`<section class="guides-hero about-hero container reveal" aria-labelledby="${h1Id}">
<h1 class="gh-title" id="${h1Id}">${keepCase(escapeHtml(page.seo.h1))}</h1>
${page.intro.map((md) => `<p class="gh-desc">${inlineHtml(md)}</p>`).join('\n')}
${reviewedLine()}
<figure class="ref-hero-photo"><img src="/assets/img/ref/photo-guides.webp" alt="Open guidebook and a cup of tea" width="960" height="720" loading="eager" decoding="async"></figure>
</section>`);

    let open = [];
    const flush = () => {
        if (!open.length) return;
        parts.push(`<div class="static-page-layout container reveal">
<article class="about-article c27-article">
${open.join('\n')}
</article>
</div>`);
        open = [];
    };
    let si = 0;
    for (const kind of page.order) {
        if (kind === 'faq') {
            flush();
            parts.push(faqSection(page.faq, c, 'article'));
            continue;
        }
        const sec = page.sections[si++];
        const secId = id(sec.heading);
        const heading = `<h2 id="${secId}-h2">${headingHtml(sec.heading)}</h2>`;
        if (sec.kind === 'takeaways') {
            open.push(`<section class="about-section c27-takeaways" id="${secId}" aria-labelledby="${secId}-h2">
${heading}
${sectionBody(sec, c)}
</section>`);
        } else if (sec.kind === 'related' || sec.kind === 'sources') {
            open.push(`<section class="about-section c27-flow" id="${secId}" aria-labelledby="${secId}-h2">
${heading}
${listSection(sec, c)}
</section>`);
        } else {
            const body = sectionBody(sec, c);
            open.push(`<section class="about-section c27-flow" id="${secId}" aria-labelledby="${secId}-h2">
${heading}
${body}
</section>`);
        }
    }
    flush();
    return `<main class="about-page c27-page" id="main-content" data-cms="off">
${parts.filter(Boolean).join('\n')}
</main>`;
}

// ---------------------------------------------------------------- hub layout
export function renderHubMain(page, ctx) {
    const id = idFactory();
    const c = { ...ctx, id, tableScope: ctx.isHome };
    const h1Id = id('page-h1');
    const parts = [];
    if (!ctx.isHome) parts.push(breadcrumb(ctx.trail));
    if (ctx.isHome) {
        parts.push(`<section class="casinos-hero casinos-hero--home reveal" aria-labelledby="${h1Id}">
<div class="casinos-hero__inner home-hero">
<div class="casinos-hero__content home-hero__copy">
<p class="home-hero__kicker">Independent reviews for Malaysia</p>
<h1 class="casinos-hero__title" id="${h1Id}">${keepCase(escapeHtml(page.seo.h1))}</h1>
<p class="casinos-hero__desc">Looking for an online casino in Malaysia in 2027? Start with the awkward part: an <a href="/online-casino-malaysia-legal">offshore licence</a> isn't a Malaysian licence, and a flashy bonus tells you nothing about how fast a withdrawal clears.</p>
<div class="home-hero__actions">
<a class="btn home-hero__cta" href="/reviews">Browse casino reviews</a>
<a class="btn btn-outline home-hero__cta home-hero__cta--ghost" href="/online-casino-malaysia-legal">Check legal status</a>
</div>
<p class="home-hero__note">18+ only. Not legal advice.</p>
${reviewedLine('casinos-hero__desc c27-reviewed')}
</div>
<figure class="home-hero__photo"><img src="/assets/img/ref/hero-home.webp" alt="Editor reviewing notes at a desk" width="960" height="1280" loading="eager" decoding="async"></figure>
</div>
<aside class="home-hero__panel" aria-labelledby="home-hero-panel-title">
<p class="home-hero__panel-label" id="home-hero-panel-title">What we check</p>
<ul class="home-hero__checks">
<li>Licence records</li>
<li>Bonus terms</li>
<li>MYR payment options</li>
<li>Withdrawal rules</li>
</ul>
<a class="home-hero__panel-link" href="/how-we-rate">How we rate</a>
</aside>
</div>
</section>`);
    } else {
        parts.push(`<section class="casinos-hero container reveal" aria-labelledby="${h1Id}">
<div class="casinos-hero__inner">
<div class="casinos-hero__content">
<h1 class="casinos-hero__title" id="${h1Id}">${keepCase(escapeHtml(page.seo.h1))}</h1>
${page.intro.map((md) => `<p class="casinos-hero__desc">${inlineHtml(md)}</p>`).join('\n')}
${reviewedLine('casinos-hero__desc c27-reviewed')}
</div>
<figure class="ref-hero-photo"><img src="/assets/img/ref/photo-reviews.webp" alt="Documents and notes on a desk" width="960" height="720" loading="eager" decoding="async"></figure>
</div>
</section>`);
    }

    let si = 0;
    for (const kind of page.order) {
        if (kind === 'faq') {
            parts.push(faqSection(page.faq, c, 'hub'));
            continue;
        }
        const sec = page.sections[si++];
        const secId = id(sec.heading);
        const heading = `<h2 id="${secId}-h2">${headingHtml(sec.heading)}</h2>`;
        if (sec.kind === 'takeaways') {
            parts.push(`<section class="malaysia-section container reveal" id="${secId}" aria-labelledby="${secId}-h2">
<div class="c27-takeaways">
${heading}
${sectionBody(sec, c)}
</div>
</section>`);
        } else if (sec.kind === 'related' || sec.kind === 'sources') {
            parts.push(`<section class="casinos-seo container reveal c27-flow" id="${secId}" aria-labelledby="${secId}-h2">
${heading}
${listSection(sec, c)}
</section>`);
        } else {
            const body = sectionBody(sec, c);
            parts.push(`<section class="casinos-seo container reveal c27-flow" id="${secId}" aria-labelledby="${secId}-h2">
${heading}
${body}
</section>`);
        }
    }
    return `<main id="main-content" class="c27-page c27-page--hub" data-cms="off">
${parts.filter(Boolean).join('\n')}
</main>`;
}

// ---------------------------------------------------------------- casino review body
/** Body HTML for one casino review, injected server-side into #cr-review-body. */
export function renderReviewBody(page) {
    const id = idFactory();
    const ctx = { id, insertsFor: () => [], omitted: [], tableScope: true };
    const parts = [];
    parts.push(page.intro.map((md, i) => `<p${i === 0 ? ' class="c27-lede"' : ''}>${inlineHtml(md)}</p>`).join('\n'));
    const line = reviewedLine('c27-reviewed');
    if (line) parts.push(line);
    let si = 0;
    for (const kind of page.order) {
        if (kind === 'faq') {
            const fid = id('Frequently asked questions', 'faq');
            parts.push(`<section id="${fid}" class="c27-review-section" aria-labelledby="${fid}-h2">
<h2 id="${fid}-h2">Frequently asked questions</h2>
${page.faq.map((f) => `<h3 id="${id(f.q)}">${headingHtml(f.q)}</h3>\n${renderBlocks(f.blocks, { ...ctx, caption: inlineText(f.q) })}`).join('\n')}
</section>`);
            continue;
        }
        const sec = page.sections[si++];
        const secId = id(sec.heading);
        const heading = `<h2 id="${secId}-h2">${headingHtml(sec.heading)}</h2>`;
        const body = sec.kind === 'related' || sec.kind === 'sources' ? listSection(sec, ctx) : sectionBody(sec, ctx);
        const cls = sec.kind === 'takeaways' ? 'c27-review-section c27-takeaways' : 'c27-review-section';
        parts.push(`<section id="${secId}" class="${cls}" aria-labelledby="${secId}-h2">
${heading}
${body}
</section>`);
    }
    return `<div class="c27-review c27-flow">\n${parts.join('\n')}\n</div>`;
}

// ---------------------------------------------------------------- JSON-LD
const ORG = { '@type': 'Organization', name: '888reviews', url: `${SITE}/` };

export function breadcrumbLd(trail) {
    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: `${SITE}${t.path === '/' ? '/' : t.path}` })),
    };
}

/**
 * Schema per the document: WebPage + BreadcrumbList by default; WebSite +
 * Organization on the homepage; CollectionPage (+ ItemList, since the review
 * cards render) on the reviews hub; AboutPage + Organization on /about.
 * No FAQPage, Review or AggregateRating anywhere. dateModified appears only
 * once REVIEW_DATE is set.
 */
export function jsonLdFor(page, trail) {
    const url = `${SITE}${page.path === '/' ? '/' : page.path}`;
    const dated = REVIEW_DATE ? { dateModified: REVIEW_DATE } : {};
    const webPage = (type) => ({
        '@context': 'https://schema.org',
        '@type': type,
        name: page.seo.h1,
        description: page.seo.description,
        url,
        inLanguage: 'en-MY',
        isPartOf: { '@type': 'WebSite', name: '888reviews', url: `${SITE}/` },
        publisher: ORG,
        ...dated,
    });
    if (page.path === '/') {
        return [
            { '@context': 'https://schema.org', '@type': 'WebSite', name: '888reviews', url: `${SITE}/`, inLanguage: 'en-MY', publisher: ORG, ...dated },
            { '@context': 'https://schema.org', ...ORG, logo: `${SITE}/assets/img/888review-siteicon.webp` },
        ];
    }
    if (page.path === '/reviews') {
        return [
            webPage('CollectionPage'),
            breadcrumbLd(trail),
            {
                '@context': 'https://schema.org',
                '@type': 'ItemList',
                name: 'Casino reviews, in alphabetical order',
                itemListElement: OPERATORS.map((o, i) => ({ '@type': 'ListItem', position: i + 1, name: `${o.name} review`, url: `${SITE}${o.path}` })),
            },
        ];
    }
    if (page.path === '/about') {
        return [{ ...webPage('AboutPage'), mainEntity: ORG }, { '@context': 'https://schema.org', ...ORG, logo: `${SITE}/assets/img/888review-siteicon.webp` }, breadcrumbLd(trail)];
    }
    return [webPage('WebPage'), breadcrumbLd(trail)];
}
