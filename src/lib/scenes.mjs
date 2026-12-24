/**
 * Turns the stored page HTML into the Ah Ba design at build time.
 * Every word, link, table and FAQ is kept; only the wrapping markup changes.
 */
import { SHELVES, TOPICS, bookOf, storyOf } from './shelves.mjs';
import * as cheerio from 'cheerio';
import POSES from '../data/poses.json';
import { LICENCE_STATUS, licenceOf } from './licences.mjs';
import { listReviews } from './reviews.mjs';

const KEEP = new Set(['h2', 'h3', 'h4', 'p', 'ul', 'ol', 'li', 'strong', 'em', 'b', 'i', 'br', 'blockquote', 'time', 'code', 'hr']);
const DROP = new Set(['script', 'style', 'svg', 'input', 'label']);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function pose(name, cls = 'ab', eager = false) {
    const [w, h] = POSES[name];
    return `<img class="${cls}" src="/assets/img/aba/poses/${name}.webp" alt="" width="${w}" height="${h}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`;
}

/* ---------- clean markup ---------- */

function attrs(el, names) {
    return names
        .filter((n) => el.attribs[n] !== undefined)
        .map((n) => ` ${n}="${esc(el.attribs[n])}"`)
        .join('');
}

function cleaner($) {
    const has = (el, name) => (el.attribs?.class || '').split(/\s+/).includes(name);
    const kids = (el) => $(el).contents().toArray().map(conv).join('');

    function table(el) {
        const $t = $(el);
        const heads = $t.find('thead th').toArray().map((th) => $(th).text().trim());
        const caption = $t.find('caption').text().trim();
        const rows = $t
            .find('tbody tr')
            .toArray()
            .map((tr) => {
                const cells = $(tr)
                    .children('td,th')
                    .toArray()
                    .map((td, i) => `<${td.name}${td.name === 'th' ? ' scope="row"' : ''} data-l="${esc(heads[i] || '')}"><div>${kids(td)}</div></${td.name}>`);
                return `<tr>${cells.join('')}</tr>`;
            })
            .join('');
        const head = $t
            .find('thead th')
            .toArray()
            .map((th) => `<th scope="col">${kids(th)}</th>`)
            .join('');
        return `<div class="tw"><table class="reg">${caption ? `<caption class="sr">${esc(caption)}</caption>` : ''}${head ? `<thead><tr>${head}</tr></thead>` : ''}<tbody>${rows}</tbody></table></div>`;
    }

    function conv(el) {
        if (el.type === 'text') return esc(el.data).replace(/&quot;/g, '"');
        if (el.type !== 'tag') return '';
        const id = attrs(el, ['id']);
        if (has(el, 'accordion')) {
            const items = $(el)
                .find('.accordion-item')
                .toArray()
                .map((item) => {
                    const body = kids($(item).find('.accordion-content').get(0));
                    const inner = /<(p|ul|ol)\b/.test(body) ? body : `<p>${body}</p>`;
                    return `<details><summary>${esc($(item).find('.accordion-title').text().trim())}</summary><div class="ans">${inner}</div></details>`;
                });
            return `<div class="faq">${items.join('')}</div>`;
        }
        if (has(el, 'legal-toc')) return '';
        if (DROP.has(el.name) || el.name === 'button' || (el.name === 'i' && el.attribs['data-lucide'])) return '';
        if (el.attribs['aria-hidden'] === 'true' || el.attribs.hidden !== undefined) return '';
        if (el.name === 'table') return table(el);
        if (has(el, 'guide-card')) {
            const c = $(el);
            return `<article class="story"><a href="${esc(c.find('a').attr('href'))}">
<span class="story__pic"><img src="${esc(c.find('img').attr('src'))}" alt="${esc(c.find('img').attr('alt') || '')}" width="600" height="360" loading="lazy" decoding="async"></span>
<span class="story__meta"><span>${esc(c.find('.gc-category').text())}</span> <span>${esc(c.find('.gc-read-time').text())}</span></span>
<h3>${esc(c.find('.gc-title').text())}</h3><p>${esc(c.find('.gc-excerpt').text())}</p>
<span class="story__more">${esc(c.find('.gc-read-more').text().trim())}</span></a></article>`;
        }
        if (has(el, 'guides-grid')) return `<div class="stories">${kids(el)}</div>`;
        if (has(el, 'hwr-factor-bars')) {
            const bars = $(el)
                .find('.hwr-factor-bar')
                .toArray()
                .map((bar) => {
                    const pct = $(bar).find('.hwr-factor-bar__pct').text().trim();
                    return `<li><span>${esc($(bar).find('.hwr-factor-bar__name').text().trim())}</span><span class="bars__track" aria-hidden="true"><i style="--w:${parseFloat(pct) / 18}"></i></span><strong>${esc(pct)}</strong></li>`;
                });
            return `<ul class="bars">${bars.join('')}</ul>`;
        }
        if (['hwr-factor-grid', 'hwr-criteria-grid', 'hwr-bonus-factors', 'privacy-article__highlights', 'guides-seo__topics'].some((c) => has(el, c))) {
            const num = has(el, 'hwr-bonus-factors') ? ' num' : '';
            return `<div class="cells${num}">${$(el)
                .children()
                .toArray()
                .map((c) => `<div class="cell">${kids(c)}</div>`)
                .join('')}</div>`;
        }
        if (has(el, 'hwr-weight') || has(el, 'hwr-factor-card__weight') || has(el, 'hwr-factor-card__label')) return `<p class="note">${kids(el)}</p>`;
        if (has(el, 'gi-links')) return `<p class="chips">${kids(el)}</p>`;
        if (el.name === 'img') {
            const logo = has(el, 'review-list-logo') ? ' class="logo"' : '';
            return `<img${logo}${attrs(el, ['src', 'alt', 'width', 'height'])} loading="lazy" decoding="async">`;
        }
        if (el.name === 'a') {
            const cls = has(el, 'btn') ? ' class="btn"' : has(el, 'review-list-casino') ? ' class="op"' : '';
            return `<a${cls}${attrs(el, ['href', 'rel', 'target'])}>${kids(el)}</a>`;
        }
        if (el.name === 'span' && has(el, 'sr-only')) return `<span class="sr">${kids(el)}</span>`;
        if (el.name === 'span' && has(el, 'review-list-letter')) return `<span class="letter" aria-hidden="true">${kids(el)}</span>`;
        if (['ul', 'ol'].includes(el.name) && has(el, 'c27-links')) return `<ul class="links">${kids(el)}</ul>`;
        if (KEEP.has(el.name)) {
            const cls = has(el, 'c27-lede') ? ' class="lede"' : '';
            const extra = el.name === 'time' ? attrs(el, ['datetime']) : '';
            return `<${el.name}${id}${cls}${extra}>${kids(el)}</${el.name}>`;
        }
        return kids(el);
    }
    return { conv, kids, has };
}

/* ---------- page into sections ---------- */

const BLOCK = 'section, .contact-email-card, .gi-card, .terms-article__intro, .privacy-article__intro';

function sectionsOf($, roots) {
    const { conv, has } = cleaner($);
    const out = [];
    let loose = [];
    const flush = () => {
        const html = loose.join('').trim();
        if (html) out.push({ id: '', html });
        loose = [];
    };
    const walk = (nodes) => {
        for (const el of nodes) {
            if (el.type === 'text') {
                if (el.data.trim()) loose.push(conv(el));
                continue;
            }
            if (el.type !== 'tag') continue;
            if (has(el, 'legal-toc')) continue;
            const nested = $(el).find(BLOCK).length > 0;
            const block = $(el).is(BLOCK);
            if (nested) {
                walk($(el).contents().toArray());
                continue;
            }
            if (block || has(el, 'malaysia-listing-meta')) {
                const html = has(el, 'malaysia-listing-meta')
                    ? `<p class="stamp">${conv($(el).find('.malaysia-listing-meta__updated').get(0))}</p><p class="chips flat">${$(el)
                          .find('li')
                          .toArray()
                          .map((li) => `<span>${esc($(li).text().trim())}</span>`)
                          .join('')}</p>`
                    : $(el).contents().toArray().map(conv).join('');
                flush();
                if (html.trim()) out.push({ id: el.attribs.id || '', html });
                continue;
            }
            if (el.name === 'h2') flush();
            loose.push(conv(el));
        }
    };
    walk(roots);
    flush();
    return out.flatMap(splitHeads);
}

/** One scene per h2, so nothing hides under somebody else's heading. */
function splitHeads(section) {
    const parts = section.html.split(/(?=<h2\b)/).filter((p) => p.trim());
    if (parts.length < 2) return [section];
    const lead = /^\s*<h2\b/.test(parts[0]) ? '' : parts.shift();
    return parts.map((html, i) => ({ id: i ? '' : section.id, html: i ? html : lead + html }));
}

/* ---------- which mascot goes where ---------- */

const POSE_RULES = [
    [/key takeaways|checklist|steps|how to claim|before you deposit/i, ['clipboard', 'calendar']],
    [/faq|frequently|question/i, ['question']],
    [/related|keep reading|next step|explore|need explainers/i, ['sign']],
    [/sources|further reading|references/i, ['stack', 'book']],
    [/\blaw|legal|licensed in malaysia|terms|eligib|liab|jurisdiction|regulat|act\b/i, ['gavel', 'book']],
    [/licen[cs]e|certif|trust|audit|safe|secur|privacy|rights/i, ['shield', 'lock', 'inspect']],
    [/withdraw|payout|speed|fast|how long|pending|expiry|dormancy|time/i, ['watch', 'phone']],
    [/pay|wallet|duitnow|fpx|touch|cashier|deposit|ringgit|myr|crypto|bank/i, ['phone', 'coins']],
    [/bonus|offer|free spin|promotion|wager|reward/i, ['gift', 'coins']],
    [/jackpot|best|top|pick|choice|winner|score|rat(e|ing)/i, ['trophy', 'clipboard']],
    [/slot|rtp|reel|spin|mahjong|volatil|payline|studio/i, ['slots', 'blocks', 'dice']],
    [/blackjack|baccarat|poker|card|dragon tiger|hand/i, ['cards', 'dice']],
    [/roulette|dice|sic bo|game|odds|play|bet/i, ['dice', 'cards', 'slots']],
    [/live|stream|dealer|video|demo/i, ['monitor', 'cards']],
    [/app|mobile|browser|device|phone/i, ['phone', 'monitor']],
    [/provider|software|features|feature|build/i, ['blocks', 'slots']],
    [/compare|versus|\bvs\b|difference|between|alternativ/i, ['match', 'files']],
    [/risk|warning|avoid|limit|fake|scam|problem|cannot|will not|not do|complain|harm/i, ['warning', 'sign']],
    [/market|country|region|global|malaysia|geo/i, ['globe', 'scope']],
    [/what public|glossary|guide|rules|read|mean|understand|explain/i, ['book', 'scope']],
    [/who|team|about|contact|email|help/i, ['hello', 'photo']],
    [/verify|check|find|look|test|confirm/i, ['inspect', 'scope', 'photo']],
];
const SPARE = ['inspect', 'files', 'scope', 'book', 'photo', 'match', 'hello', 'clipboard', 'globe', 'monitor', 'blocks', 'calendar', 'stack', 'coins', 'shield', 'sign'];

export function poseFor(text, used = []) {
    const options = POSE_RULES.filter(([re]) => re.test(text)).flatMap(([, list]) => list);
    const fresh = [...options, ...SPARE].find((p) => !used.includes(p));
    const pick = fresh || options.find((p) => !used.slice(-4).includes(p)) || SPARE.find((p) => !used.slice(-6).includes(p));
    used.push(pick);
    return pick;
}

/* ---------- which layout each section gets ---------- */

const textOf = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

function measure(section) {
    const $ = cheerio.load(section.html, null, false);
    const top = $.root().children().toArray();
    const head = $('h2').first().length ? $('h2').first() : $('h3').first();
    const lists = top.filter((el) => ['ul', 'ol'].includes(el.name) && !$(el).hasClass('links') && !$(el).hasClass('bars') && !$(el).hasClass('steps'));
    const items = lists.length === 1 ? $(lists[0]).children('li').toArray().map((li) => $(li).text().trim().length) : [];
    const text = textOf(section.html);
    return {
        $,
        top,
        title: head.text().trim(),
        headed: $('h2').length > 0,
        length: text.length,
        table: $('table').length > 0,
        stories: $('.stories').length > 0,
        faq: $('.faq').length > 0 || (/frequently asked/i.test(head.text()) && $('h3').length > 1),
        links: $('ul.links').length > 0,
        cells: $('.cells').length > 0,
        h3s: top.filter((el) => el.name === 'h3').length,
        list: lists[0],
        listLen: items.length,
        listMax: Math.max(0, ...items),
    };
}

function choose(sections) {
    const m = sections.map(measure);
    const plan = [];
    const tones = ['mint', 'gold', 'deep'];
    let tone = 0;
    let turn = 0;
    const small = (x) => x && x.headed && !x.table && !x.faq && !x.cells && !x.stories && x.h3s === 0 && !x.listLen && x.length > 40 && x.length < 330;
    for (let i = 0; i < m.length; i += 1) {
        const x = m[i];
        const next = m[i + 1];
        const flip = () => {
            turn += 1;
            return turn % 2 ? '' : 'flip';
        };
        if (!x.title) plan.push(['raw']);
        else if (!x.headed && x.cells) plan.push(['raw', 'full']);
        else if (!x.headed) plan.push(['band']);
        else if (x.stories) plan.push(['stories']);
        else if (x.faq) plan.push(['faq']);
        else if (x.links && next?.links) {
            plan.push(['card', 'line'], ['card', 'line']);
            i += 1;
        } else if (x.table) plan.push(['tiles', 'tab']);
        else if (x.cells) plan.push(['tiles', tones[tone++ % 2]]);
        else if (/key takeaways/i.test(x.title)) plan.push(['panel', 'deep flip']);
        else if (x.listLen >= 3 && x.listLen <= 9 && x.listMax < 230 && x.h3s <= 1) plan.push(['tiles', plan.at(-1)?.[1] === 'mint' ? '' : turn % 2 ? 'mint' : '']);
        else if (x.h3s >= 3 && x.length < 5200) plan.push(['tiles', plan.at(-1)?.[1] === 'gold' ? 'mint' : 'gold']);
        else if (small(x) && small(next)) {
            plan.push(['card', 'foam'], ['card', 'gold']);
            i += 1;
        } else if (x.length > 1500) plan.push(['split', `long ${flip()}`]);
        else if (plan.at(-1)?.[0] === 'split' || (x.length < 420 && plan.at(-1)?.[0] !== 'panel')) {
            const t = tones[tone++ % 3];
            plan.push(['panel', `${t} ${flip()}`]);
        } else plan.push(['split', flip()]);
    }
    return { m, plan };
}

/* ---------- scene markup ---------- */

function cellsFrom(top, $) {
    const groups = [];
    for (const el of top) {
        if (el.name === 'h3') groups.push([$.html(el)]);
        else groups.at(-1).push($.html(el));
    }
    return `<div class="cells">${groups.map((g) => `<div class="cell">${g.join('')}</div>`).join('')}</div>`;
}

/** A made-up advert with Ah Ba's glass over it. What the glass shows only repeats what the section already says; home.js moves it. */
const CLAIMS = [
    ['licence', 'Fully licensed!', 'Offshore licence. Not a Malaysian one.'],
    ['bonus', 'Huge bonus!', 'Tells you nothing about withdrawals.'],
    ['withdraw', 'Fast payouts!', "Not verified? Then we say so."],
];
const LENS = `<div class="lens"><div class="lens__ab" aria-hidden="true">${pose('photo')}</div><div class="ad" data-lens>
<div class="ad__face">${CLAIMS.map(([art, claim], i) => `<button type="button" aria-describedby="truth-${i}"><img src="/assets/img/aba/things/${art}.webp" alt="" width="264" height="318" loading="lazy" decoding="async"><span>${claim}</span></button>`).join('')}</div>
<div class="ad__truth">${CLAIMS.map(([, , truth], i) => `<p id="truth-${i}"><span>${truth}</span></p>`).join('')}</div>
<i class="glassy" aria-hidden="true"></i></div><p class="lens__note">A made-up casino advert. Move the glass over it.</p></div>`;

/** The award table as a trophy cabinet: one niche per row, in table order. The trophies are rendered by awards.js in the 3D kit. */
const CUPS = ['pick', 'bonus', 'slots', 'live', 'withdraw', 'software', 'jackpot', 'licence', 'mobile'];
function cabinet(id, { $, top }, art) {
    const rows = $('tbody tr').toArray().map((tr) => $(tr).children().toArray().map((td) => $(td).children('div').html()));
    if (rows.length !== CUPS.length) throw new Error('The trophy cabinet needs one trophy per row');
    const intro = top.filter((el) => !$(el).is('.tw') && !$(el).find('.tw').length).map((el) => $.html(el)).join('');
    const niches = rows.map(([category, pick, why], i) => `<li class="cup"><div class="cup__nook"><i><img src="/assets/img/aba/things/cup-${CUPS[i]}.webp" alt="" width="152" height="179" loading="lazy" decoding="async"></i></div>
<div class="cup__txt"><h3>${category}</h3><p class="cup__pick">${pick}</p><p>${why}</p></div></li>`);
    return `<section${id} class="sc awards"><div class="perch"><div class="txt">${intro}</div>${pose(art)}</div><ul class="cabinet">${niches.join('')}</ul></section>`;
}

/** A five-step checklist that unlocks a vault. Every tick turns the wheel; home.js plays the frames of vault-move.webp. */
function vault(id, { $, top, list }, art) {
    // The list may have its own heading; without one the section's heading stands for both.
    const own = top.findIndex((el) => el.name === 'h3');
    const at = own < 0 ? top.indexOf(list) : own;
    const steps = $(list).children('li').toArray();
    if (steps.length !== 5) throw new Error('The vault needs five steps');
    const html = (els) => els.map((el) => $.html(el)).join('');
    const rows = steps.map((li, i) => `<li><label><input type="checkbox"><span class="vault__n" aria-hidden="true"><b>${i + 1}</b><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>${$(li).html()}</span></label></li>`);
    return `<section${id} class="sc vault"><div class="txt vault__top">${html(top.slice(0, at))}</div>
<div class="vault__in"><div class="vault__list">${own < 0 ? '' : $.html(top[own])}<ol>${rows.join('')}</ol></div>
<div class="vault__show"><div class="vault__box" aria-hidden="true"><div class="vault__room"></div><div class="vault__ab">${pose(art)}</div><i class="vault__door"><img src="/assets/img/aba/things/vault.webp" alt="" width="560" height="455" loading="lazy" decoding="async"></i></div>
<p class="vault__say" role="status">Tick all five steps to let Ah Ba out.</p></div></div>${html(top.slice(top.indexOf(list) + 1))}</section>`;
}

/** The worked wagering example as a wheel: one lap bets the bonus once. The figures are read out of the text, so the two can't drift apart. */
function laps(id, { $, top }) {
    const text = top.map((el) => $(el).text()).join(' ');
    const [, bonus, times] = text.match(/RM(\d+) bonus with (\d+)x/) ?? [];
    const edge = Number(text.match(/edge were (\d+)%/)?.[1]);
    const bets = `RM${(bonus * times).toLocaleString('en')}`;
    const loss = `RM${(bonus * times * edge) / 100}`;
    if (top.length !== 4 || Number(times) !== 35 || !text.includes(bets) || !text.includes(loss)) throw new Error('The wagering wheel no longer matches its text');
    // The two totals light up when the wheel gets to them.
    for (const [el, sum] of [[top[2], bets], [top[3], loss]]) $(el).html($(el).html().replace(sum, `<mark>${sum}</mark>`));
    const lamps = Array.from({ length: 35 }, (_, i) => {
        const turn = ((i + 0.5) / 35) * 2 * Math.PI - Math.PI / 2;
        return `<circle cx="${(320 + Math.cos(turn) * 294).toFixed(1)}" cy="${(320 + Math.sin(turn) * 294).toFixed(1)}" r="9.5"/>`;
    });
    const spent = 100 / edge; // the lap on which the expected loss has used up the bonus
    const html = (els) => els.map((el) => $.html(el)).join('');
    return `<section${id} class="sc laps deep" data-bonus="${bonus}" data-edge="${edge}"><div class="laps__top"><div class="laps__wheel" aria-hidden="true">${actor('wheel', 640, 666)}<svg viewBox="0 0 640 666">${lamps.join('')}</svg></div><div class="txt">${html(top.slice(0, 3))}</div></div>
<div class="laps__board"><dl><div><dt>Laps</dt><dd><span data-laps>0</span> of 35</dd></div><div><dt>Bets placed</dt><dd data-bets>RM0</dd></div><div><dt>Expected loss at a ${edge}% edge</dt><dd data-loss>RM0</dd></div></dl>
<div class="laps__track" style="--spent:${spent / 35}"><input type="range" min="0" max="35" value="0" aria-label="Laps run"><p aria-hidden="true"><span>Bonus used up, lap ${spent}</span></p></div>
<div class="laps__foot"><p class="laps__say" role="status">Each lap bets the RM${bonus} bonus once.</p><button class="btn" type="button" data-run>Run the 35 laps</button></div></div>
<div class="laps__end">${html(top.slice(3))}</div></section>`;
}

/** Splits an alphabetical list into drawers of about eight, never through the middle of a letter. Past 80 names the drawers get fuller, so there are never many more than ten. */
export function drawersOf(names) {
    const letters = [];
    names.forEach((name) => {
        const first = name[0].toUpperCase();
        const key = /\d/.test(first) ? '0–9' : first;
        if (letters.at(-1)?.key === key) letters.at(-1).n += 1;
        else letters.push({ key, n: 1 });
    });
    const ideal = Math.max(8, names.length / 10);
    // best[i] is the most even way to put the first i letters into drawers
    const best = [{ cost: 0, cut: 0 }];
    for (let end = 1; end <= letters.length; end += 1) {
        let n = 0;
        best[end] = { cost: Infinity, cut: 0 };
        for (let cut = end - 1; cut >= 0; cut -= 1) {
            n += letters[cut].n;
            const cost = best[cut].cost + (n - ideal) ** 2;
            if (cost < best[end].cost) best[end] = { cost, cut };
        }
    }
    const drawers = [];
    for (let end = letters.length; end > 0; end = best[end].cut) {
        const group = letters.slice(best[end].cut, end);
        const [from, to] = [group[0].key, group.at(-1).key];
        drawers.unshift({ label: from === to ? from : `${from} to ${to}`, n: group.reduce((sum, letter) => sum + letter.n, 0) });
    }
    return drawers;
}

/** The rows of a casino table (Casino, Score, Review), and one of them as a folder. */
function reviewRows($) {
    const table = $('table.reg').first();
    const heads = table.find('th').toArray().map((th) => $(th).text());
    if (heads.join() !== 'Casino,Score,Review') throw new Error('The review drawer expects the columns Casino, Score and Review');
    return table.find('tbody tr').toArray().map((tr) => {
        const [name, score, link] = $(tr).children().toArray();
        const href = $(link).find('a').attr('href');
        const slug = href.split('/').pop();
        return { name: $(name).text().trim(), score: $(score).text().trim(), logo: $.html($(name).find('img').addClass('logo')), link: $(link).find('a').parent().html(), slug, status: licenceOf(slug).status };
    });
}

function fileOf(r, attrs = '') {
    return `<li class="file"${attrs}><button type="button" class="file__look" data-casino="${esc(r.slug)}" aria-label="Quick look at ${esc(r.name)}"></button><span class="file__sheet">${r.logo}</span><div class="file__front"><h3>${esc(r.name)}</h3><p><span class="sr">Score: </span>${esc(r.score)}</p><p class="file__go">${r.link}<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L21 21" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></p></div></li>`;
}

/** The review directory as a filing cabinet: small drawers by letter, tabs by licence status, and the open drawer with one folder per review. Every folder is in the page, so the links work without scripts. */
function cabinetOf(id, { $, top }, art) {
    const table = $('table.reg').first();
    const at = top.findIndex((el) => $(el).is('.tw'));
    const html = (els) => els.map((el) => $.html(el)).join('');
    const rows = reviewRows($);
    const drawers = drawersOf(rows.map((r) => r.name));
    const own = drawers.flatMap((d, i) => Array(d.n).fill(i));
    const files = rows.map((r, i) => fileOf(r, ` data-in="${own[i]}" data-status="${r.status}"${own[i] ? ' data-off' : ''}`));
    const fronts = drawers.map((d, i) => `<button type="button" data-drawer="${i}" data-label="${d.label}" aria-pressed="${i === 0}"><i aria-hidden="true"></i><b>${d.label}</b><span>${d.n} ${d.n === 1 ? 'review' : 'reviews'}</span></button>`);
    const tabs = [['all', 'All casinos', '', rows.length], ...Object.entries(LICENCE_STATUS).map(([key, { label, tone }]) => [key, label, tone, rows.filter((r) => r.status === key).length])]
        .map(([key, label, tone, n]) => `<button type="button" data-tab="${key}" data-label="${label}" aria-pressed="false"><b class="${tone}">${n}</b><span>${label}</span></button>`);
    return `<section${id} class="sc drawer deep"><noscript><style>.file[data-off]{display:flex}.chest,.drawer .dock,.drawer__say{display:none}</style></noscript><div class="drawer__top"><div class="txt">${html(top.slice(0, at))}<p>${table.find('caption').html()}</p></div></div>
<div class="chest" role="group" aria-label="Open a drawer by letter">${fronts.join('')}</div>
<div class="dock" role="group" aria-label="Or show casinos by licence status"><div class="dock__row"><i class="dock__glide" aria-hidden="true"></i>${tabs.join('')}</div></div>
<p class="drawer__say" role="status">Showing ${drawers[0].n} of ${rows.length}: ${drawers[0].label}</p>
<ul class="drawer__files">${files.join('')}<li class="drawer__ab" aria-hidden="true">${pose(art)}</li></ul>
<button type="button" class="btn drawer__more" hidden>Show more</button>
<div class="drawer__front" aria-hidden="true"><p>${drawers[0].label}</p></div>${html(top.slice(at + 1))}</section>`;
}

/** A short casino table as one open drawer, with Ah Ba leaning on the end of it. */
function shelf(id, { $, top }, art) {
    const rows = reviewRows($);
    const at = top.findIndex((el) => $(el).is('.tw'));
    const html = (els) => els.map((el) => $.html(el)).join('');
    return `<section${id} class="sc drawer shelf deep"><div class="drawer__top"><div class="txt">${html(top.slice(0, at))}</div></div>
<div class="shelf__in"><ul class="drawer__files">${rows.map((row) => fileOf(row)).join('')}</ul><div class="shelf__ab" aria-hidden="true">${pose(art)}</div></div>
<div class="drawer__front" aria-hidden="true"><p>${rows.length} reviews</p></div>${html(top.slice(at + 1))}</section>`;
}

/** The slot games as an arcade: one small machine per row, with a 3D symbol on its reel. The column names stay with their values. */
function arcade(id, { $, top }, art, icons) {
    const table = $('table.reg').first();
    const heads = table.find('th').toArray().map((th) => $(th).html());
    const rows = table.find('tbody tr').toArray().map((tr) => $(tr).children().toArray().map((td) => $(td).children('div').html() ?? $(td).html()));
    if (rows.length !== icons.length || heads[0] !== 'Game' || heads.at(-1) !== 'RTP') throw new Error('Every machine needs a symbol, a Game and an RTP');
    const at = top.findIndex((el) => $(el).is('.tw'));
    const html = (els) => els.map((el) => $.html(el)).join('');
    const symbol = (n) => `<img src="/assets/img/aba/things/slot-${icons[n % icons.length]}.webp" alt="" loading="lazy" decoding="async">`;
    const cabs = rows.map((row, n) => `<li class="cab"><h3>${row[0]}</h3><div class="cab__reel" aria-hidden="true"><span>${[n, n + 3, n + 5, n].map(symbol).join('')}</span></div><dl>${row.slice(1).map((value, i) => `<div><dt>${heads[i + 1]}</dt><dd>${value}</dd></div>`).join('')}</dl></li>`);
    return `<section${id} class="sc arcade"><div class="perch"><div class="txt">${html(top.slice(0, at))}</div>${pose(art)}</div><ul class="arcade__row">${cabs.join('')}</ul>${html(top.slice(at + 1))}</section>`;
}

/** Small moving pictures for the three slot terms. They show the idea only: no figures, and nobody wins. */
const DEMOS = {
    'return-to-player-rtp': `<svg viewBox="0 0 300 150"><path class="mean" d="M10 72H290"/><path class="walk" pathLength="1" d="M10 72L22 18 34 122 47 34 60 112 74 40 88 104 103 50 118 96 134 56 150 88 167 62 184 82 202 66 220 78 240 69 262 75 290 72"/></svg><p><span>First spins</span><span>Very many spins</span></p>`,
    'volatility-variance': `<svg viewBox="0 0 300 150"><path class="mean" d="M10 66H290M10 136H290"/>${[84, 236].map((x, i) => `<circle class="pay big" style="--i:${i * 5 + 3}" cx="${x}" cy="36" r="28"/>`).join('')}${Array.from({ length: 10 }, (_, i) => `<circle class="pay" style="--i:${i}" cx="${24 + i * 28}" cy="125" r="9"/>`).join('')}</svg><p><span>Top: high volatility</span><span>Bottom: low</span></p>`,
    'paylines-and-megaways': `<svg viewBox="0 0 300 150">${[0, 1, 2].flatMap((x) => [0, 1, 2].map((y) => `<rect x="${12 + x * 42}" y="${16 + y * 42}" width="36" height="36" rx="9"/>`)).join('')}<path class="walk" pathLength="1" d="M18 34L72 76 126 118"/>${[3, 5, 2].map((n, x) => `<g class="ways" style="--i:${x}">${Array.from({ length: n }, (_, y) => `<rect x="${164 + x * 42}" y="${16 + (y * 126) / n}" width="36" height="${120 / n - 1}" rx="${n > 3 ? 6 : 9}"/>`).join('')}</g>`).join('')}</svg><p><span>One payline</span><span>Megaways</span></p>`,
};
function withDemos(body) {
    const $ = cheerio.load(body, null, false);
    $('.cell').each((_, el) => {
        const demo = DEMOS[$(el).children('h3').attr('id')];
        if (!demo) throw new Error('A slot term has no picture');
        $(el).prepend(`<div class="demo" aria-hidden="true">${demo}</div>`);
    });
    return $.html();
}

/** The featured review: the crowned Ah Ba from the homepage, with the casino's logo on his plinth. */
const STARS = { 'bc-game': 'star-crown', '1xbet': 'star-cap', m88: 'star-hat' };
function featured(id, { $, top }, opt) {
    const [slug, tone = 'deep'] = opt.split(' ');
    const review = listReviews().find((r) => r.slug === slug);
    const text = top.map((el) => $.html(el)).join('');
    if (!$(top[0]).text().endsWith(`eview: ${review.name}`)) throw new Error(`The featured review is no longer ${review.name}`);
    return `<section${id} class="sc king ${tone}"><div class="king__show" aria-hidden="true"><i class="play__act"><img src="/assets/img/aba/poses/${STARS[slug]}.webp" alt="" width="760" height="715" loading="lazy" decoding="async"></i><div class="king__plinth"><img class="logo" src="${review.logo}" alt="" loading="lazy" decoding="async"></div></div><div class="txt">${text}<p><a class="btn" href="/casino/${slug}">Open the ${esc(review.name)} review</a></p></div></section>`;
}

/** A stamp card. Each step is a tick box that Ah Ba's stamp comes down on. The steps are a list, or headings with a picture each. */
function stamps(id, { $, top, list }, art, icons, opt) {
    const mark = '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor"><circle cx="50" cy="50" r="45" stroke-width="6"/><circle cx="50" cy="50" r="35" stroke-width="2.5"/><path d="M33 52l12 12 23-26" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg><img src="/assets/img/aba/things/bon-stamp.webp" alt="" width="192" height="240" loading="lazy" decoding="async">';
    const html = (els) => els.map((el) => $.html(el)).join('');
    const spot = (face) => `<span class="stamps__spot" aria-hidden="true"><b>${face}</b>${mark}</span>`;
    let at;
    let rows;
    let rest = [];
    let above = '';
    if (opt === 'tiles') {
        // The checks before the steps stand above the card as tiles; the last heading belongs to the steps.
        at = top.findIndex((el) => el.name === 'h3');
        const last = top.indexOf(list) - 1;
        above = withIcons(cellsFrom(top.slice(at, last), $), icons);
        rest = [];
        rows = $(list).children('li').toArray().map((li, i) => `<li><label><input type="checkbox">${spot(i + 1)}<span>${$(li).html()}</span></label></li>`);
        above += `<div class="stamps__head">${$.html(top[last])}</div>`;
    } else if (icons) {
        at = top.findIndex((el) => el.name === 'h3');
        const cells = cheerio.load(cellsFrom(top.slice(at), $), null, false);
        rows = cells('.cell').toArray().map((el, i) => `<li><label><input type="checkbox" aria-labelledby="${cells(el).children('h3').attr('id')}">${spot(`<i style="background-image:url(/assets/img/aba/things/${icons[i]}.webp)"></i>`)}</label><div>${cells(el).html()}</div></li>`);
        if (rows.length !== icons.length) throw new Error('Every step needs its own picture');
    } else {
        at = top.indexOf(list);
        rest = top.slice(at + 1);
        rows = $(list).children('li').toArray().map((li, i) => `<li><label><input type="checkbox">${spot(i + 1)}<span>${$(li).html()}</span></label></li>`);
    }
    if (rows.length < 5 || rows.length > 6) throw new Error('The stamp card holds five or six steps');
    return `<section${id} class="sc stamps${above ? ' stamps--tiles' : icons ? ' stamps--long' : ''}"><div class="perch"><div class="txt">${html(top.slice(0, at))}</div>${pose(art)}</div>${above}<div class="stamps__card"><ol>${rows.join('')}</ol><p class="stamps__say" role="status">Tap a step to stamp it.</p></div>${html(rest)}</section>`;
}

/** A table as a sheet of tear-off tickets: the first column is the stub, the others keep their column names. */
function tickets(id, { $, top }, art, icons) {
    const at = top.findIndex((el) => $(el).is('.tw') || $(el).find('.tw').length);
    const $table = $(top[at]).find('table').addBack('table').first();
    const heads = $table.find('th').toArray().map((th) => $(th).html());
    const rows = $table.find('tbody tr').toArray().map((tr) => $(tr).children().toArray().map((td) => $(td).children('div').html() ?? $(td).html()));
    if (rows.length !== icons.length || rows.some((row) => row.length !== heads.length)) throw new Error('Every ticket needs an icon and a value per column');
    const html = (els) => els.map((el) => $.html(el)).join('');
    const field = (row, i) => `<div><dt>${heads[i]}</dt><dd>${row[i]}</dd></div>`;
    const items = rows.map((row, n) => `<li class="ticket"><div class="ticket__in"><div class="ticket__stub"><i><img src="/assets/img/aba/things/${[icons[n]].flat()[0]}.webp" alt="" loading="lazy" decoding="async">${Array.isArray(icons[n]) ? studioLogo(icons[n][1]) : ''}</i><dl>${field(row, 0)}</dl></div><dl class="ticket__main">${row.slice(1).map((_, i) => field(row, i + 1)).join('')}</dl></div></li>`);
    return `<section${id} class="sc booth"><div class="perch"><div class="txt">${html(top.slice(0, at))}</div>${pose(art)}</div><ul class="tickets${rows.length === 1 ? ' one' : ''}">${items.join('')}</ul>${html(top.slice(at + 1))}</section>`;
}

/** Two cards to play with. home.js runs the frames; the reels can only ever land on what the text says about RTP. */
const GAMES = ['slots', 'blackjack', 'roulette', 'poker', 'jackpots', 'Sic Bo', 'baccarat', 'bingo', 'lotto', 'live dealer', 'sports betting', 'scratch cards'];
export const actor = (name, w, h) => `<i class="play__act"><img src="/assets/img/aba/poses/play-${name}.webp" alt="" width="${w}" height="${h}" loading="lazy" decoding="async"></i>`;
const TERMS = ['wagering requirement', 'eligible games', 'game contribution', 'maximum bet', 'withdrawal cap', 'expiry', 'excluded payment methods'];
const PLAY = {
    gift(id, html) {
        if (TERMS.some((term) => !html.includes(term))) throw new Error('A bonus term on the card is not in the text');
        return `<section${id} class="card play play--gift"><div class="stage"><ul class="terms" aria-hidden="true">${TERMS.map((term, i) => `<li style="--i:${i}"><b>${term}</b></li>`).join('')}</ul><div class="ab" aria-hidden="true">${actor('gift', 560, 482)}</div></div><button class="btn play__go" type="button" aria-pressed="false">Open the bonus</button><div class="txt">${html}</div></section>`;
    },
    watch(id, html) {
        return `<section${id} class="card play play--watch"><div class="stage"><div class="parts"><p role="status">Withdrawal time has two parts</p><ol aria-hidden="true"><li><i></i><span>Operator's processing time</span></li><li><i></i><span>Payment provider's time</span></li></ol></div><div class="ab" aria-hidden="true">${actor('timer', 560, 514)}</div></div><button class="btn play__go" type="button">Start the clock</button><div class="txt">${html}</div></section>`;
    },
    dice(id, html) {
        const text = html.replace(/<p>We cover .*?<\/p>/s, (line) => line.replace(new RegExp(GAMES.join('|'), 'g'), '<span data-game>$&</span>'));
        if (text.split('data-game').length !== GAMES.length + 1) throw new Error('A game is missing from the dice card');
        return `<section${id} class="card play play--dice"><div class="stage"><p class="play__word" role="status">Roll for a game</p><div class="ab" aria-hidden="true">${actor('dice', 560, 633)}</div></div><button class="btn play__go" type="button">Roll the dice</button><div class="txt">${text}</div></section>`;
    },
    slots(id, html) {
        return `<section${id} class="card play play--slot"><div class="stage"><div class="play__bulbs" aria-hidden="true"></div><div class="ab" aria-hidden="true">${actor('slot', 620, 568)}<b class="play__sign">RTP</b>${['♦', '7', '●'].map((s) => `<span class="reel"><span><b>${s}</b></span></span>`).join('')}</div></div><button class="btn play__go" type="button">Pull the lever</button><p class="sr" role="status"></p><div class="txt">${html}</div></section>`;
    },
};

/** The five things the text says a review compares, dealt face down. home.js turns them. */
const DEAL = [['providers', 'Live providers'], ['variants', 'Game variants'], ['limits', 'Table limits'], ['mobile', 'Mobile access'], ['region', 'Regional restrictions']];
function dealt(id, html) {
    const cards = DEAL.map(([art, name], i) => `<li><button type="button" class="deal" style="--i:${i}" aria-pressed="false"><span class="deal__in"><span class="deal__back" aria-hidden="true"><b>888</b></span><span class="deal__face"><img src="/assets/img/aba/things/deal-${art}.webp" alt="" width="240" height="240" loading="lazy" decoding="async"><span>${name}</span></span></span></button></li>`);
    return `<section${id} class="sc dealer"><div class="txt">${html}</div>
<div class="dealer__room"><div class="dealer__ab" aria-hidden="true">${actor('dealer', 600, 533)}</div><div class="dealer__felt"><ul>${cards.join('')}</ul><p class="dealer__say"><span role="status">Turn over what our reviews compare.</span><button type="button" class="btn dealer__again" hidden>Deal again</button></p></div></div></section>`;
}

/** The four studios the text names, as cartridges for Ah Ba's console. The screen only repeats what the text says. */
const STUDIOS = [['a', 'Pragmatic Play', '043-pragmatic_play_009a829a14', 140, 50], ['b', 'Evolution', '045-evolution_fd481f0a68', 150, 60], ['c', 'NetEnt', '046-netent_7e95e6d5f9', 150, 60], ['d', "Play'n GO", '044-playngo_3be762f566', 150, 60]];
const studioLogo = (studio) => {
    const [, , file, w, h] = [...STUDIOS, ['', 'Playtech', '048-playtech_9a7d78dcc1', 150, 60]].find(([, name]) => name === studio);
    return `<span><img src="/media/${file}.webp" alt="" width="${w}" height="${h}" loading="lazy" decoding="async"></span>`;
};
function studios(id, html) {
    if (STUDIOS.some(([, name]) => !html.includes(name))) throw new Error('A studio on the console is not in the text');
    const carts = STUDIOS.map(([art, name, logo, w, h]) => `<li><button type="button" class="cart" aria-pressed="false" data-studio="${esc(name)}"><img src="/assets/img/aba/things/cart-${art}.webp" alt="" width="272" height="237" loading="lazy" decoding="async"><span><img src="/media/${logo}.webp" alt="${esc(name)}" width="${w}" height="${h}" loading="lazy" decoding="async"></span></button></li>`);
    return `<section${id} class="sc studios"><div class="txt">${html}</div><div class="console">${actor('console', 640, 625)}<div class="console__screen" role="status"><p class="console__hint">Plug in a studio</p></div></div><ul class="carts">${carts.join('')}</ul></section>`;
}

/** The four things the text says to check in the cashier. Each key prints one as a question on Ah Ba's receipt. */
const TILL = [['methods', 'Methods', 260, 260, 'DuitNow, FPX or an e-wallet?'], ['limits', 'Limits', 260, 179, 'Lowest and highest?'], ['fees', 'Fees', 256, 260, 'Any charge, in or out?'], ['route', 'Same route', 260, 217, 'Both in and out?']];
function till(id, html) {
    const [intro, ...topics] = html.split(/(?=<h3)/);
    const keys = TILL.map(([art, name, w, h, ask]) => `<li><button type="button" class="till__key" aria-pressed="false" data-check="${esc(ask)}"><i><img src="/assets/img/aba/things/pay-${art}.webp" alt="" width="${w}" height="${h}" loading="lazy" decoding="async"></i><b>${name}</b></button></li>`);
    return `<section${id} class="sc till"><div class="txt">${intro}</div><div class="till__art">${actor('till', 640, 504)}<p class="till__screen" aria-hidden="true">Open the cashier</p><div class="till__feed"><div class="till__paper" role="status"><p>Ask the cashier</p></div></div></div><div class="till__pad"><ul>${keys.join('')}</ul><button type="button" class="till__tear" hidden>Tear off the receipt</button></div><div class="till__topics">${topics.map((topic) => `<div>${topic}</div>`).join('')}</div></section>`;
}

/** Every reviewed casino as a bubble Ah Ba has blown, alphabetical like the list in the text. All bubbles are the same size, so none reads as better. */
function bubbles(id, html) {
    const rows = listReviews().sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
    // The text itself stays word for word: the count gets 3D digits and each name points at its bubble.
    const names = `<p>${rows.map((r) => esc(r.name)).join(', ')}.</p>`;
    const count = `<p>We cover ${rows.length} operators. `;
    if (!html.includes(names) || !html.includes(count)) throw new Error('The text and the bubbles no longer list the same casinos');
    const digits = [...String(rows.length)].map((n) => `<img src="/assets/img/aba/things/num-${n}.webp" alt="" width="180" height="260">`);
    const linked = rows.map((r) => `<a href="/casino/${r.slug}" data-orb="${r.slug}" tabindex="-1">${esc(r.name)}</a>`);
    const [title, said] = html.split(/(?<=<\/h2>)/);
    const say = said
        .replace(count, `<p><span class="orbs__count">We cover <b><span>${rows.length}</span>${digits.join('')}</b> operators.</span> `)
        .replace(names, `<p class="orbs__names">${linked.join(', ')}.</p>`);
    const items = rows.map((r) => `<li><a class="orb${r.darkLogo ? ' dark' : ''}${r.logo.startsWith('/media/logos/') ? ' snug' : ''}" href="/casino/${r.slug}" data-casino="${r.slug}"><img src="${r.logo}" alt="${esc(r.name)}" width="150" height="60" loading="lazy" decoding="async"></a></li>`);
    return `<section${id} class="sc orbs"><div class="txt orbs__title">${title}</div><div class="txt"><div class="glass orbs__say">${say}</div></div><div class="orbs__ab"><i></i><i></i><i></i><i></i>${actor('diver', 600, 569)}</div><p class="orbs__hint">Pop a bubble for a short summary</p><ul class="orbs__all">${items.join('')}</ul></section>`;
}

/** Puts a 3D object on top of every cell, in order. An icon is a file in things/, or a cartridge with a studio's logo on it. */
function withIcons(body, icons) {
    const $ = cheerio.load(body, null, false);
    $('ul.cells > li, ol.cells > li').addClass('cell');
    const cells = $('.cell').toArray();
    if (cells.length !== icons.length) throw new Error('Every cell needs its own icon');
    cells.forEach((el, i) => {
        const [art, studio] = [icons[i]].flat();
        const logo = studio ? studioLogo(studio) : '';
        $(el).prepend(`<i class="cell__art" aria-hidden="true"><img src="/assets/img/aba/things/${art}.webp" alt="" loading="lazy" decoding="async">${logo}</i>`);
    });
    return $.html().replace('class="cells"', 'class="cells icons"');
}

/** Splits headed text into its intro, one { title, body } per h3, and whatever follows the last heading's first paragraph. */
function headed({ $, top }) {
    const at = top.findIndex((el) => el.name === 'h3');
    const html = (els) => els.map((el) => $.html(el)).join('');
    const parts = [];
    for (const el of top.slice(at)) {
        if (el.name === 'h3') parts.push([el]);
        else parts.at(-1).push(el);
    }
    const tail = parts.at(-1).splice(2);
    return { intro: html(top.slice(0, at)), parts: parts.map(html), tail: html(tail) };
}

/** The rows of a plain table as arrays of cell HTML, with the column names and the text around the table. */
function gridOf({ $, top }) {
    const at = top.findIndex((el) => $(el).is('.tw'));
    const html = (els) => els.map((el) => $.html(el)).join('');
    const $table = $(top[at]);
    return {
        heads: $table.find('th').toArray().map((th) => $(th).html()),
        rows: $table.find('tbody tr').toArray().map((tr) => $(tr).children().toArray().map((td) => $(td).children('div').html())),
        before: html(top.slice(0, at)),
        after: top.slice(at + 1),
    };
}

export const thing = (name) => `<img src="/assets/img/aba/things/${name}.webp" alt="" loading="lazy" decoding="async">`;

/** Awards nobody has been given yet: the trophy cabinet, with only the shadow of each trophy in it. */
function ghosts(id, x, art, icons) {
    const { heads, rows, before, after } = gridOf(x);
    if (rows.length !== icons.length || rows.some(([, pick]) => pick !== 'Not yet awarded')) throw new Error('The empty cabinet is only for awards that are not awarded yet');
    const cups = rows.map(([category, pick], i) => `<li class="cup"><div class="cup__nook" aria-hidden="true"><i>${thing(icons[i])}</i></div><div class="cup__txt"><h3><span class="sr">${heads[0]}: </span>${category}</h3><p class="cup__pick"><span class="sr">${heads[1]}: </span>${pick}</p></div></li>`);
    return `<section${id} class="sc awards ghosts"><div class="perch"><div class="txt">${before}</div>${pose(art)}</div><ul class="cabinet">${cups.join('')}</ul>${after.map((el) => x.$.html(el)).join('')}</section>`;
}

/** One playing card. Without a face it lies face down. */
const bcard = (cls, value, suit) => `<i class="bcard ${cls}${'♦♥'.includes(suit) ? ' red' : ''}"><span><b>${value}<em>${suit}</em></b><u>${suit}</u></span><s></s></i>`;

/** Each blackjack variant as a small table that acts out its difference when it is pointed at or tapped. Nobody wins on any of them. */
const TABLES = {
    'Classic blackjack': `<p class="who d">Dealer</p><p class="who y">You</p>${bcard('a', '10', '♠')}${bcard('b down', '3', '♦')}${bcard('c late', '4', '♣')}${bcard('e', '9', '♥')}${bcard('f', '8', '♣')}<b class="tag">17</b>`,
    'European blackjack': `<p class="who d">Dealer</p><p class="who y">You</p><i class="slot"></i>${bcard('a', '10', '♣')}${bcard('b late', '7', '♥')}${bcard('e', '6', '♠')}${bcard('f', '5', '♦')}`,
    'Lightning Blackjack': `<p class="who d">Dealer</p><p class="who y">You</p>${bcard('a', '9', '♦')}${bcard('b down', '8', '♠')}${bcard('e', '10', '♥')}${bcard('f', '7', '♠')}<b class="tag">×?</b><img class="bolt" src="/assets/img/aba/things/bj-bolt.webp" alt="" loading="lazy" decoding="async">`,
    'Multi-hand blackjack': [['8', '♣', '6', '♥'], ['10', '♦', '4', '♠'], ['5', '♠', '9', '♦']].map(([a, s, b, t], i) => `${bcard(`h${i} one`, a, s)}${bcard(`h${i} two`, b, t)}<i class="chip h${i}"></i>`).join(''),
};
function hand(id, x, art) {
    const { heads, rows, before, after } = gridOf(x);
    const items = rows.map((row, n) => {
        if (!TABLES[row[0]]) throw new Error(`No table for ${row[0]}`);
        return `<li class="vtable" data-game="${n}"><div class="vtable__felt" aria-hidden="true">${TABLES[row[0]]}</div><h3><span class="sr">${heads[0]}: </span>${row[0]}</h3><dl>${row.slice(1).map((value, i) => `<div><dt>${heads[i + 1]}</dt><dd>${value}</dd></div>`).join('')}</dl></li>`;
    });
    return `<section${id} class="sc hand"><div class="perch"><div class="txt">${before}</div>${pose(art)}</div><ul class="hand__row">${items.join('')}</ul>${after.map((el) => x.$.html(el)).join('')}</section>`;
}

/** The same small tables for the baccarat variations, which are headings instead of table rows. */
const names = '<p class="who d">Player</p><p class="who y">Banker</p>';
const BACCARAT = {
    'punto-banco': `${names}${bcard('a', '10', '♠')}${bcard('b', '4', '♦')}${bcard('c late', '3', '♣')}${bcard('e', 'K', '♥')}${bcard('f', '7', '♣')}`,
    'no-commission-baccarat': `${names}${bcard('a', '5', '♣')}${bcard('b', 'Q', '♥')}${bcard('e', '2', '♦')}${bcard('f', '4', '♠')}<b class="tag six">6</b><b class="tag">1 to 2</b>`,
    'speed-baccarat': `${names}${bcard('a', '8', '♦')}${bcard('b', 'J', '♠')}${bcard('e', '5', '♣')}${bcard('f', '3', '♥')}<svg class="clock" viewBox="0 0 60 60"><circle r="25" cx="30" cy="30"/><circle class="left" r="25" cx="30" cy="30" pathLength="1"/><path d="M30 30V14M30 30l9 6"/></svg>`,
    'baccarat-squeeze': `<div class="squeeze">${bcard('', '?', '♠')}<s></s></div>`,
};
function acts(id, x, art) {
    const { intro, parts, tail } = headed(x);
    const items = parts.map((part, n) => {
        const table = BACCARAT[part.match(/id="([^"]+)"/)[1]];
        if (!table || tail) throw new Error('Every variation needs its own table');
        return `<li class="vtable" data-game="${n}"><div class="vtable__felt" aria-hidden="true">${table}</div>${part}</li>`;
    });
    return `<section${id} class="sc hand"><div class="perch"><div class="txt">${intro}</div>${pose(art)}</div><ul class="hand__row">${items.join('')}</ul></section>`;
}

/** The five steps of a round, with a hand on the table that follows them. round.js deals it. No round ends in a win for the bet that is shown. */
const ROUNDS = {
    blackjack: {
        sums: [['dealer', 'Dealer', '9'], ['you', 'You', '16']],
        cards: [['d1', '9', '♣'], ['d2', '4', '♦'], ['d3', '7', '♠'], ['p1', '10', '♠'], ['p2', '6', '♦'], ['p3', '3', '♣']],
        spots: ['Hit', 'Stand', 'Double', 'Split'],
        named: 2,
    },
    baccarat: {
        sums: [['dealer', 'Player', '6 + 6'], ['you', 'Banker', '9 + 8']],
        cards: [['b1', '6', '♥'], ['b2', '6', '♣'], ['b3', '4', '♦'], ['b4', '9', '♦'], ['b5', '8', '♠']],
        spots: ['Player', 'Tie', 'Banker'],
        named: 0,
    },
};
function round(id, { $, top, list }, game, art) {
    const { sums, cards, spots, named } = ROUNDS[game];
    const steps = $(list).children('li').toArray().map((li) => $(li).html());
    if (steps.length !== 5 || !spots.every((spot) => steps[named].toLowerCase().includes(spot.toLowerCase()))) throw new Error('The practice table follows five steps, and one of them names the places on the table');
    const at = top.indexOf(list);
    const html = (els) => els.map((el) => $.html(el)).join('');
    const notes = top.slice(at + 1).filter((el) => $(el).text().trim()).map((el) => `<div>${$.html(el)}</div>`);
    return `<section${id} class="sc round ${game}"><div class="txt">${html(top.slice(0, at))}</div>
<div class="round__room"><div class="round__show" data-step="2" aria-hidden="true"><div class="round__ab">${actor(art, 600, 533)}</div><div class="round__felt">${sums.map(([cls, name, sum]) => `<p class="round__sum ${cls}">${name} <b>${sum}</b></p>`).join('')}<i class="round__bet"></i>${cards.map((card) => bcard(...card)).join('')}<ul>${spots.map((spot) => `<li>${spot}</li>`).join('')}</ul></div></div>
<div class="round__side"><ol>${steps.map((step, i) => `<li><button type="button" aria-pressed="${i === 1}"><b aria-hidden="true">${i + 1}</b><span>${step}</span></button></li>`).join('')}</ol>
<div class="round__foot"><p role="status">Tap a step, or watch a full round.</p><button type="button" class="btn">Deal a round</button></div></div></div>
${notes.length ? `<div class="round__notes">${notes.join('')}</div>` : ''}</section>`;
}

const SUITS = ['♣', '♦', '♠', '♥'];
/** The list of topics as cards that jump to their section. The words are the page's own; they only become links. */
const JUMPS = { 'How we rate': '/how-we-rate', 'Beginner guide': 'how to play baccarat', 'Payouts and odds': 'payouts and house edge', 'Sample round': 'your first round', Variations: 'variations', 'Real money': 'real money', FAQ: 'frequently asked' };
/** The 3D object on each card, in the page's order. */
const JUMP_ART = ['bon-value', 'slot-book', 'pay-fees', 'live-baccarat', 'deal-variants', 'pay-methods', 'bj-chat'];
function jump(id, { $, top, list }, art, ids) {
    const at = top.indexOf(list);
    const cards = $(list).children('li').toArray().map((li, i) => {
        const name = $(li).text().trim();
        const goal = JUMPS[name];
        const href = goal?.startsWith('/') ? goal : ids.find((section) => section.title.toLowerCase().includes(goal))?.id;
        if (!href) throw new Error(`Nothing to jump to for ${name}`);
        return `<li><a href="${goal.startsWith('/') ? href : `#${href}`}"><i aria-hidden="true"><b>${['A', 2, 3, 4, 5, 6, 7][i]}<u>${SUITS[i % 4]}</u></b>${thing(JUMP_ART[i])}</i><span>${name}</span></a></li>`;
    });
    if (cards.length !== 7) throw new Error('The jump cards run from ace to seven');
    const html = (els) => els.map((el) => $.html(el)).join('');
    return `<section${id} class="sc jump"><div class="perch"><div class="txt">${html(top.slice(0, at))}</div>${pose(art)}</div><ul>${cards.join('')}</ul>${html(top.slice(at + 1))}</section>`;
}

/** How a baccarat hand is counted, to try with your own cards. It opens on the example from the text: 7 plus 6 is 3. baccarat.js does the sums. */
const SPOTS = ['player', 'banker', 'tie'];
function tally(id, { $, top, list }, art) {
    const html = (els) => els.map((el) => $.html(el)).join('');
    const heads = top.map((el, i) => (el.name === 'h3' ? i : -1)).filter((i) => i > 0);
    const bets = $(list).children('li').toArray().map((li) => $(li).html());
    if (heads.length !== 3 || bets.length !== 3 || !html(top).includes('7 plus 6 is 3')) throw new Error('The counting table expects the goal, the card values and three bets');
    const keys = ['A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K'].map((card, i) => `<button type="button" data-card="${card}" data-value="${i < 9 ? i + 1 : 0}"${i % 2 ? ' class="red"' : ''}>${card}<i aria-hidden="true">${SUITS[i % 4]}</i></button>`);
    const spots = bets.map((bet, i) => {
        const [name, rest] = $('<i>').html(bet).text().split(/:\s*/);
        if (name.toLowerCase() !== SPOTS[i]) throw new Error('The three bets are Player, Banker and Tie');
        return `<li class="${SPOTS[i]}"><b>${name}<span class="sr">:</span></b> <p>${esc(rest)}</p></li>`;
    });
    return `<section${id} class="sc tally"><div class="perch"><div class="txt">${html(top.slice(0, heads[0]))}</div>${pose(art)}</div>
<div class="tally__room"><div class="tally__txt"><div>${html(top.slice(heads[0], heads[1]))}</div><div>${html(top.slice(heads[1], heads[2]))}</div></div>
<div class="tally__show" aria-hidden="true"><div class="tally__hand">${bcard('', '7', '♦')}${bcard('', '6', '♣')}</div><p class="tally__sum"><s>1</s><b>3</b></p></div>
<p class="tally__say" role="status">7 + 6 = 13. Drop the first digit and it counts 3.</p>
<div class="tally__keys" role="group" aria-label="Add a card to the hand">${keys.join('')}</div><p class="tally__foot"><span>Pick up to three cards of your own.</span><button type="button" class="btn">Clear the hand</button></p></div>
<div class="tally__bets">${html(top.slice(heads[2], top.indexOf(list)))}<ul>${spots.join('')}</ul></div>${html(top.slice(top.indexOf(list) + 1))}</section>`;
}

/** The payout table as places at the table, with the house edge drawn to one scale. The figures are read from the table itself. */
const PLACES = ['banker', 'player', 'tie', 'pair'];
function edges(id, x, art) {
    const { heads, rows, before, after } = gridOf(x);
    if (rows.length !== PLACES.length || heads.length !== 4) throw new Error('The house edge table has four bets and four columns');
    const items = rows.map(([bet, pays, edge, advice], i) => {
        const marks = [...edge.matchAll(/([\d.]+)%/g)].map((m) => Number(m[1]));
        if (!marks.length) throw new Error('A bet has no house edge');
        return `<li class="${PLACES[i]}"><div class="edges__bet"><h3><span class="sr">${heads[0]}: </span>${bet}</h3><dl><dt>${heads[1]}</dt><dd>${pays}</dd></dl></div><div class="edges__edge"><dl><dt>${heads[2]}</dt><dd>${edge}</dd></dl><div class="edges__bars" aria-hidden="true">${marks.map((mark) => `<i style="--e:${mark / 15}"></i>`).join('')}</div><p><span class="sr">${heads[3]}: </span>${advice}</p></div></li>`;
    });
    return `<section${id} class="sc edges"><div class="perch"><div class="txt">${before}</div>${pose(art)}</div><ul>${items.join('')}</ul>${after.map((el) => x.$.html(el)).join('')}</section>`;
}

/** Two choices side by side, each with its own Ah Ba. */
function duel(id, x, tone, arts) {
    const { intro, parts, tail } = headed(x);
    if (parts.length !== 2) throw new Error('A duel has two sides');
    const sides = parts.map((part, i) => `<div class="duel__side"><div class="duel__ab" aria-hidden="true">${arts[i].startsWith('play-') ? actor(arts[i].slice(5), 600, 533) : pose(arts[i])}</div><div class="duel__txt">${part}</div></div>`);
    return `<section${id} class="sc duel ${tone}"><div class="txt">${intro}</div><div class="duel__in">${sides.join('<b class="duel__or" aria-hidden="true">or</b>')}</div>${tail ? `<div class="duel__tail">${tail}</div>` : ''}</section>`;
}

/** Stake levels as three places at one table. Every place starts with the same 20 chips and bets more of them a hand; blackjack.js loses them hand by hand. */
const BETS = [1, 4, 10];
function stakes(id, x, art, icons) {
    const { heads, rows, before, after } = gridOf(x);
    const { $ } = x;
    if (rows.length !== BETS.length || after.length !== rows.length * 2) throw new Error('The table has three places, each with a heading and a paragraph');
    const seats = rows.map((row, i) => {
        const [title, text] = after.slice(i * 2, i * 2 + 2);
        if ($(title).text() !== row[0]) throw new Error('Every stake level needs its own heading');
        return `<li data-bet="${BETS[i]}"><div class="stakes__show" aria-hidden="true"><i class="stakes__tube">${'<b></b>'.repeat(20)}</i><i class="stakes__bet">${thing(icons[i])}</i><p><b>${20 / BETS[i]}</b> losing hands</p></div><div class="stakes__txt">${$.html(title)}${$.html(text)}</div><dl>${row.slice(1).map((value, n) => `<div><dt>${heads[n + 1]}</dt><dd>${value}</dd></div>`).join('')}</dl></li>`;
    });
    return `<section${id} class="sc stakes"><div class="perch"><div class="txt">${before}<p class="stakes__key">How long do 20 chips last? Pick a table.</p></div>${pose(art)}</div><ul>${seats.join('')}</ul></section>`;
}

/** Payment methods as cards standing in Ah Ba's wallet. */
const PAYS = { "Touch 'n Go eWallet": '019-touchngo_8f16c86d79', DuitNow: '020-duitnow_efa59446c8', GrabPay: '021-grabpay_8fb9d7be9f', Boost: '023-boost_b66cab15cf', Bitcoin: '' };
function wallet(id, x, art) {
    const { heads, rows, before, after } = gridOf(x);
    const cards = rows.map(([name, note], i) => {
        const logo = PAYS[x.$('<i>').html(name).text()];
        if (logo === undefined) throw new Error(`No card for ${name}`);
        return `<li style="--i:${i}"><span class="wallet__logo" aria-hidden="true">${logo ? `<img src="/media/${logo}.png" alt="" width="150" height="60" loading="lazy" decoding="async">` : '₿'}</span><h3><span class="sr">${heads[0]}: </span>${name}</h3><p><span class="sr">${heads[1]}: </span>${note}</p></li>`;
    });
    return `<section${id} class="sc wallet"><div class="perch"><div class="txt">${before}</div>${pose(art)}</div><ul>${cards.join('')}</ul><div class="wallet__pocket" aria-hidden="true"><i></i></div>${after.map((el) => x.$.html(el)).join('')}</section>`;
}

/* ---------- roulette ---------- */

const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const POCKETS = {
    european: '0 32 15 19 4 21 2 25 17 34 6 27 13 36 11 30 8 23 10 5 24 16 33 1 20 14 31 9 22 18 29 7 28 12 35 3 26'.split(' '),
    american: '0 28 9 26 30 11 7 20 32 17 5 22 34 15 3 24 36 13 1 00 27 10 25 29 12 8 19 31 18 6 21 33 16 4 23 35 14 2'.split(' '),
};
const hue = (n) => (Number(n) === 0 ? 'zero' : RED.has(Number(n)) ? 'red' : 'black');

/** A roulette wheel in its real pocket order. The zero is at the bottom. */
function wheelSvg(kind) {
    const pockets = POCKETS[kind];
    const step = 360 / pockets.length;
    const at = (deg, r) => `${(Math.sin((deg * Math.PI) / 180) * r).toFixed(2)} ${(-Math.cos((deg * Math.PI) / 180) * r).toFixed(2)}`;
    const half = step / 2;
    const parts = pockets.map((n, i) => `<g class="${hue(n)}" transform="rotate(${(180 + i * step).toFixed(3)})"><path d="M${at(-half, 88)}A88 88 0 0 1 ${at(half, 88)}L${at(half, 50)}A50 50 0 0 0 ${at(-half, 50)}Z"/><text transform="translate(0 -75) rotate(180)" y="3">${n}</text></g>`);
    return `<svg viewBox="-100 -100 200 200" aria-hidden="true"><circle class="bowl" r="98"/><circle class="rim" r="90"/><g class="spin">${parts.join('')}<circle class="lane" r="68"/><circle class="cone" r="50"/><path class="arms" d="M-30 0H30M0-30V30"/><circle class="hub" r="11"/></g><circle class="ball" cy="60" r="5.5"/></svg>`;
}

/** The four kinds of roulette, each with its wheel. The bars repeat the house edge from the text, all on one scale. */
const WHEELS = { 'european-roulette': ['european', '0'], 'american-roulette': ['american', '0', '00'], 'french-roulette': ['european', '0', '½'], 'specialty-games': [] };
function wheels(id, x, art) {
    const { intro, parts, tail } = headed(x);
    if (tail || parts.length !== 4) throw new Error('The wheels section has four headings with one paragraph each');
    const cards = parts.map((part) => {
        const key = part.match(/id="([^"]+)"/)[1];
        if (!WHEELS[key]) throw new Error(`No wheel for ${key}`);
        const edge = part.match(/house edge (?:to )?about ([\d.]+)%/)?.[1];
        const [kind, ...tags] = WHEELS[key];
        const show = kind ? `${wheelSvg(kind)}<p>${tags.map((tag) => `<b>${tag}</b>`).join('')}</p>` : `<div class="wheel__many">${wheelSvg('european').repeat(3)}${thing('bj-bolt')}</div>`;
        return `<li class="wheel ${key}"><div class="wheel__show" aria-hidden="true">${show}</div><div class="wheel__txt">${part}${edge ? `<div class="wheel__edge" style="--e:${edge / 6}" aria-hidden="true"><i></i><b>${edge}%</b></div>` : ''}</div></li>`;
    });
    return `<section${id} class="sc wheels"><div class="perch"><div class="txt">${intro}</div>${pose(art)}</div><ul>${cards.join('')}</ul></section>`;
}

/** The payout table as a real betting layout. Picking a bet lights up the numbers it covers; roulette.js moves the chip. */
const COVERS = [[17], [17, 20], [16, 17, 18], [17, 18, 20, 21], [16, 17, 18, 19, 20, 21], Array.from({ length: 12 }, (_, i) => i + 13), [...RED]];
const OUTSIDE = ['1–18', 'Even', 'Red', 'Black', 'Odd', '19–36'];
function layout(id, x, art) {
    const { $, top } = x;
    const { heads, rows, after } = gridOf(x);
    const html = (els) => els.map((el) => $.html(el)).join('');
    const lists = after.filter((el) => ['ol', 'ul'].includes(el.name));
    if (rows.length !== COVERS.length || lists.length !== 2 || $(lists[0]).children().length !== 5 || $(lists[1]).children().length !== 3) throw new Error('The betting layout expects seven bets, five steps and three tips');
    const at = top.findIndex((el) => el.name === 'h3');
    const table = top.findIndex((el) => $(el).is('.tw'));
    const terms = top.slice(at, table);
    const bets = rows.map(([name, pays], i) => `<li><button type="button" aria-pressed="${i === 0}" data-covers="${COVERS[i].join(' ')}"><span><span class="sr">${heads[0]}: </span>${name}</span><b><span class="sr">${heads[1]} </span>${pays}</b></button></li>`);
    const cells = Array.from({ length: 36 }, (_, i) => i + 1).map((n) => `<i class="${hue(n)}${n === 17 ? ' hit' : ''}" data-n="${n}" style="grid-area:${3 - ((n - 1) % 3)}/${Math.ceil(n / 3) + 1}">${n}</i>`);
    const steps = $(lists[0]).children().toArray().map((li, i) => `<li><i class="${['red', 'black', 'red', 'black', 'zero'][i]}" aria-hidden="true">${i + 1}</i><span>${$(li).html()}</span></li>`);
    const [a, b] = lists.map((list) => after.indexOf(list));
    return `<section${id} class="sc layout"><div class="perch"><div class="txt">${html(top.slice(0, at))}</div>${pose(art)}</div>
<div class="layout__room"><div class="layout__say"><div>${html(terms.slice(0, 2))}</div><div>${html(terms.slice(2))}</div></div>
<div class="layout__board" aria-hidden="true"><i class="zero" data-n="0">0</i>${cells.join('')}${[1, 2, 3].map((n) => `<i class="out dozen" data-dozen="${n}" style="grid-area:4/${n * 4 - 2}/5/span 4">${(n - 1) * 12 + 1}–${n * 12}</i>`).join('')}${OUTSIDE.map((name, i) => `<i class="out ${name.toLowerCase()}" style="grid-area:5/${i * 2 + 2}/6/span 2"><span>${name}</span></i>`).join('')}<b class="layout__chip"></b></div>
<ul class="layout__bets">${bets.join('')}</ul><p class="layout__count" role="status">Pick a bet to see what it covers.</p></div>
<div class="layout__steps">${html(after.slice(0, a))}<ol>${steps.join('')}</ol></div>
<div class="layout__tips">${html(after.slice(a + 1, b))}<ol class="cells">${$(lists[1]).html()}</ol>${html(after.slice(b + 1))}</div></section>`;
}

/** A game list with nothing in it yet: a screen that waits for a game. The live one has a curtain and a sign. */
function screen(id, x, live, art) {
    const { heads, rows, before, after } = gridOf(x);
    if (rows.length !== 1 || rows[0].some((cell) => cell !== 'Not yet verified')) throw new Error('The waiting screen is only for a list with nothing verified yet');
    return `<section${id} class="sc screen ${live}"><div class="txt">${before}</div><div class="screen__set"><div class="screen__ab" aria-hidden="true">${pose(art)}</div><div class="screen__glass"><div class="screen__bg" aria-hidden="true">${wheelSvg('european')}${live ? '<b>Live</b>' : ''}</div><dl>${rows[0].map((cell, i) => `<div><dt>${heads[i]}</dt><dd>${cell}</dd></div>`).join('')}</dl></div><i class="screen__foot" aria-hidden="true"></i></div>${after.map((el) => x.$.html(el)).join('')}</section>`;
}

/** The studios the text names, as casino chips. Betsoft has no logo file, so its chip carries the name. */
const MAKERS = { Evolution: '045-evolution_fd481f0a68', 'Pragmatic Play': '043-pragmatic_play_009a829a14', NetEnt: '046-netent_7e95e6d5f9', "Play'n GO": '044-playngo_3be762f566', Ezugi: '049-ezugi_30c013266d', Betsoft: '' };
function makers(id, html) {
    const text = textOf(html);
    if (Object.keys(MAKERS).some((name) => !text.includes(name))) throw new Error('A studio on the chips is not in the text');
    const chips = Object.entries(MAKERS).map(([name, logo]) => `<li><span>${logo ? `<img src="/media/${logo}.webp" alt="" loading="lazy" decoding="async">` : name}</span></li>`);
    return `<section${id} class="sc makers"><div class="txt">${html}</div><ul aria-hidden="true">${chips.join('')}</ul></section>`;
}

/** The guides as books on four shelves. A book opens to its summary; long shelves fold up in guides.js. */
function library(id, { $, top }, art) {
    const books = $('.story').toArray().map((el) => {
        const $el = $(el);
        const href = $el.find('a').attr('href');
        const title = $el.find('h3').text();
        const [shelf, object] = bookOf(href.replace(/\/$/, '').split('/').pop(), title);
        const [kind, time] = $el.find('.story__meta span').toArray().map((x) => $(x).text());
        return {
            shelf,
            html: `<li class="book"><a href="${esc(href)}"><span class="book__cover"><h4>${$el.find('h3').html()}</h4>${thing(object)}</span><span class="book__page"><span class="book__meta"><span>${kind}</span> <span>${time}</span></span><p>${$el.find('p').html()}</p><b>${$el.find('.story__more').html()}</b></span></a></li>`,
        };
    });
    const rows = SHELVES.map((shelf) => ({ ...shelf, books: books.filter((book) => book.shelf === shelf.id) })).filter((shelf) => shelf.books.length);
    const count = (n) => `${n} guide${n === 1 ? '' : 's'}`;
    return `<section${id} class="sc library"><div class="perch"><div class="txt">${top.filter((el) => !$(el).hasClass('stories')).map((el) => $.html(el)).join('')}</div>${pose(art)}</div>
<nav class="library__nav" aria-label="Guide topics">${rows.map((shelf) => `<a href="#shelf-${shelf.id}" class="${shelf.id}">${thing(shelf.art)}<span><b>${esc(shelf.name)}</b> ${count(shelf.books.length)}</span></a>`).join('')}</nav>
<div class="library__case">${rows.map((shelf) => `<div class="library__shelf ${shelf.id}" id="shelf-${shelf.id}"><h3>${esc(shelf.name)}</h3><ul>${shelf.books.map((book) => book.html).join('')}</ul><div class="library__plank"><button type="button" hidden></button></div></div>`).join('')}</div></section>`;
}

/** The news as a television and a list of headlines. news.js switches the channel, filters by topic and folds the list. */
function newsroom(id, { $, top }, art) {
    const stories = $('.story').toArray().map((el) => {
        const $el = $(el);
        const href = $el.find('a').attr('href');
        const [topic, object] = storyOf(href.replace(/\/$/, '').split('/').pop(), $el.find('h3').text());
        const [kind, time] = $el.find('.story__meta span').toArray().map((x) => $(x).text());
        return {
            topic,
            html: `<li class="item" data-topic="${topic}"><a href="${esc(href)}"><span class="item__pic">${thing(object)}</span><span class="item__meta"><span>${kind}</span> <span>${time}</span></span><h3>${$el.find('h3').html()}</h3><span class="item__more"><p>${$el.find('p').html()}</p><b>${$el.find('.story__more').html()}</b></span></a></li>`,
        };
    });
    const order = ['regulation', 'operators', 'launches'].map((key) => TOPICS.find((topic) => topic.id === key)).filter((topic) => stories.some((story) => story.topic === topic.id));
    const count = (key) => stories.filter((story) => story.topic === key).length;
    return `<section${id} class="sc newsroom"><div class="txt">${top.filter((el) => !$(el).hasClass('stories')).map((el) => $.html(el)).join('')}</div>
<div class="newsroom__topics" role="group" aria-label="News topics" hidden><button type="button" data-topic="" aria-pressed="true">All news <span>${stories.length}</span></button>${order.map((topic) => `<button type="button" data-topic="${topic.id}" aria-pressed="false">${topic.name} <span>${count(topic.id)}</span></button>`).join('')}</div>
<div class="newsroom__in"><div class="tv" hidden><div class="tv__ab" aria-hidden="true">${pose(art)}</div><div class="tv__set"><div class="tv__screen"><a class="tv__link" tabindex="-1" aria-hidden="true"></a></div><div class="tv__base"><i aria-hidden="true"></i><i aria-hidden="true"></i><button type="button">Next story</button></div></div></div>
<div class="newsroom__list"><ul>${stories.map((story) => story.html).join('')}</ul><button type="button" class="newsroom__all" hidden></button></div></div></section>`;
}

/** The checks before an install: a phone wrapped in warning tape. Each check a visitor ticks takes one tape off; apps.js counts them. */
const CHECKS = { 'Official source': 'deal-providers', Permissions: 'app-shield', 'Cashier match': 'pay-methods', 'Licence details': 'licence' };
function tape(id, x, art) {
    const { heads, rows, before, after } = gridOf(x);
    const cards = rows.map(([check, look, status], i) => {
        if (!CHECKS[check]) throw new Error(`No object for the ${check} check`);
        return `<li><label class="tape__check"><input type="checkbox" data-tape="${i}"><i class="tape__pic" aria-hidden="true">${thing(CHECKS[check])}</i><span class="tape__txt"><b><span class="sr">${heads[0]}: </span>${check}</b> <span><span class="sr">${heads[1]}: </span>${look}</span> <em>${heads[2]}: ${status}</em></span><i class="tape__box" aria-hidden="true"></i></label></li>`;
    });
    if (rows.length !== 4) throw new Error('The taped phone has four tapes');
    return `<section${id} class="sc tape"><div class="txt">${before}</div><div class="tape__in"><div class="tape__show"><div class="tape__ab" aria-hidden="true">${pose(art)}</div><div class="phone"><div class="phone__screen"><i class="tape__app" aria-hidden="true">${thing('app-install')}</i><p role="status"><b>0 of 4 checked</b></p></div>${rows.map((_, i) => `<i class="tape__strip s${i}" aria-hidden="true"></i>`).join('')}</div></div><ul>${cards.join('')}</ul></div>${after.map((el) => x.$.html(el)).join('')}</section>`;
}

/** App against mobile website: the table's two columns are two phones, with the factors between them. */
const FACTORS = { Install: 'app-install', 'Safety risk': 'app-shield', Updates: 'app-update', Storage: 'app-storage' };
function versus(id, x, art) {
    const { heads, rows, before, after } = gridOf(x);
    const lines = rows.map(([factor, app, site]) => {
        if (!FACTORS[factor]) throw new Error(`No object for ${factor}`);
        return `<tr><th scope="row"><i aria-hidden="true">${thing(FACTORS[factor])}</i>${factor}</th><td>${app}</td><td>${site}</td></tr>`;
    });
    return `<section${id} class="sc versus"><div class="perch"><div class="txt">${before}</div>${pose(art)}</div><div class="versus__in"><i class="versus__phone" aria-hidden="true"></i><i class="versus__phone site" aria-hidden="true"></i><table><thead><tr><th scope="col"><span class="sr">${heads[0]}</span></th><th scope="col">${heads[1]}</th><th scope="col">${heads[2]}</th></tr></thead><tbody>${lines.join('')}</tbody></table></div>${after.map((el) => x.$.html(el)).join('')}</section>`;
}

/** Two pop-ups that ask for too much. The only answer is the one in the text: close it. */
function popups(id, html, art) {
    if (!html.includes('asks to read your messages or contacts') || !html.includes('Close it.')) throw new Error('The pop-ups follow the text about messages and contacts');
    const asks = [['contacts', 'read your contacts'], ['messages', 'read your messages']];
    return `<section${id} class="sc popups"><div class="txt">${html}</div><div class="popups__show"><div class="popups__ab" aria-hidden="true">${pose(art)}</div><div class="phone"><div class="phone__screen"><p class="popups__done" role="status"></p></div>${asks.map(([name, ask], i) => `<div class="popup p${i}">${thing(`app-${name}`)}<p>This app asks to <b>${ask}</b></p><button type="button">Close it</button></div>`).join('')}</div></div></section>`;
}

/** The wallets of a table as cards in an open wallet. A card comes out of its pocket when a visitor asks for it; ewallet.js. */
const PURSE = { "Touch 'n Go eWallet": 'ew-tap', DuitNow: 'pay-route', GrabPay: 'ew-car', ShopeePay: 'ew-bag', Boost: 'news-rocket', 'GrabPay or Boost': 'ew-car', 'Skrill, Neteller, AstroPay': 'ew-globe' };
function purse(id, x, art) {
    const { heads, rows, before, after } = gridOf(x);
    const slots = rows.map(([name, good, check], i) => {
        if (!PURSE[name]) throw new Error(`No card for ${name}`);
        return `<li class="slot"><div class="wcard c${i}"><i aria-hidden="true">${thing(PURSE[name])}</i><button type="button" aria-expanded="false" aria-controls="wcard-${i}"><span><span class="sr">${heads[0]}: </span>${name}</span></button><dl id="wcard-${i}"><div><dt>${heads[1]}</dt><dd>${good}</dd></div><div><dt>${heads[2]}</dt><dd>${check}</dd></div></dl></div><i class="slot__pocket" aria-hidden="true"></i></li>`;
    });
    return `<section${id} class="sc purse"><noscript><style>.slot__pocket{display:none}.purse .slot{height:auto}.purse .wcard{position:static}.purse .wcard dl{visibility:visible}</style></noscript><div class="perch"><div class="txt">${before}</div>${pose(art)}</div><ul class="purse__in">${slots.join('')}</ul>${after.map((el) => x.$.html(el)).join('')}</section>`;
}

/** A table with one row and no figures in it yet: a receipt that is still waiting for them. */
function receipt(id, x, art) {
    const { heads, rows, before, after } = gridOf(x);
    // One row of blanks under many heads, or one blank per row.
    const wide = rows.length === 1;
    const lines = wide ? rows[0].map((cell, i) => [heads[i], cell]) : rows;
    const say = (i) => (wide ? '' : `<span class="sr">${heads[i]}: </span>`);
    if (lines.some((line) => line.length !== 2 || line[1] !== 'Not yet verified')) throw new Error('The empty receipt is only for a list with nothing verified yet');
    return `<section${id} class="sc receipt"><div class="txt">${before}<div class="receipt__ab" aria-hidden="true">${pose(art)}</div></div><div class="receipt__out"><dl>${lines.map(([name, cell]) => `<div><dt>${say(0)}${name}</dt><dd>${say(1)}${cell}</dd></div>`).join('')}</dl></div>${after.map((el) => x.$.html(el)).join('')}</section>`;
}

/** The three steps of a deposit beside a phone to practise them on. The wallet asks for more than was typed, which is the point of step three. */
function deposit(id, x, art) {
    const { intro, parts, tail } = headed(x);
    if (parts.length !== 3 || !parts[2].includes('check the amount before confirming')) throw new Error('The practice phone follows the three steps');
    return `<section${id} class="sc deposit"><div class="txt">${intro}</div><div class="deposit__in"><div class="deposit__show"><div class="deposit__ab" aria-hidden="true">${pose(art)}</div><div class="phone"><div class="phone__screen"><small>Practice only, no real money</small><div class="deposit__screen" role="status"></div></div></div></div><ol>${parts.map((part, i) => `<li><b class="deposit__n" aria-hidden="true">${i + 1}</b><div>${part}</div></li>`).join('')}</ol></div>${tail}</section>`;
}

/** One line of advice with the things it names, in order. */
function trio(id, html, art, icons, opt = '') {
    return `<section${id} class="sc trio ${opt}"><div class="txt">${html}</div><div class="trio__row" aria-hidden="true">${icons.map((icon) => `<i>${thing(icon)}</i>`).join('')}</div>${pose(art)}</section>`;
}

/** Four words of casino jargon on cards. The back says what they mean, in the words of the glossary page. */
const JARGON = [
    ['Wagering requirement', 'How many times you must bet a bonus before you can withdraw.', 'bon-wager'],
    ['House edge', 'The share of each bet the casino expects to keep over time.', 'pay-fees'],
    ['RTP (Return to Player)', 'The share of stakes a game is designed to return over a very large number of plays.', 'slot-video'],
    ['Volatility', "How often and how big a game's wins tend to be.", 'slot-bolt'],
];
function jargon(id, html, art) {
    const cards = JARGON.map(([term, meaning, icon], i) => `<li><button type="button" class="jcard j${i}" aria-expanded="false"><span class="jcard__front"><i aria-hidden="true">${thing(icon)}</i><b>${term}</b><small>Turn over</small></span><span class="jcard__back"><small>In plain words</small><span>${meaning}</span></span></button></li>`);
    return `<section${id} class="sc jargon"><div class="perch"><div class="txt">${html}</div>${pose(art)}</div><ul>${cards.join('')}</ul></section>`;
}

/** A slider that offers us commission, beside the list of checks that never moves. The checks are the ones the page's introduction names. */
function offer(id, html, art) {
    if (!textOf(html).includes('change how we score operators')) throw new Error('The commission slider follows the disclosure');
    const checks = ['Licences', 'Bonus terms', 'Games', 'Payments', 'Support'];
    return `<section${id} class="sc offer"><div class="txt">${html}</div><div class="offer__in"><div class="offer__desk"><p class="offer__say" role="status">Some commission. Same five checks.</p><div class="offer__ab" aria-hidden="true">${pose(art)}</div><div class="offer__pile" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<i class="k${i}">${thing('pay-fees')}</i>`).join('')}</div><label><span>Offer us commission</span><input type="range" min="0" max="3" value="1" step="1" aria-valuetext="Some"></label></div><div class="offer__list"><b>What we check</b><ul>${checks.map((check) => `<li>${check}</li>`).join('')}</ul><i class="offer__stamp" aria-hidden="true">No change</i></div></div></section>`;
}

/** The four places the text sends readers to, each behind its own door. */
const DOORS = [['/reviews', 'Casino reviews', 'cup-pick'], ['/bonus', 'Bonus guide', 'bonus'], ['/guides', 'Guides', 'slot-book'], ['/news', 'News', 'deal-providers']];
const WORD_DOORS = [['/online-casino-malaysia-legal', 'Legality guide', 'app-shield'], ['/fpx-casino-malaysia', 'FPX', 'pay-route'], ['/no-deposit-bonus-malaysia', 'No deposit', 'bon-free'], ['/slots', 'Slots', 'slot-cherry']];
const LAW_DOORS = [['/reviews', 'Casino reviews', 'cup-pick'], ['/best-online-casino-malaysia-ringgit', 'MYR checklist', 'myr'], ['/editorial-team', 'Editorial team', 'bon-clip']];
const PAY_DOORS = [['/duitnow-casino-malaysia', 'DuitNow', 'pay-route'], ['/touch-n-go-casino-malaysia', "Touch 'n Go", 'ew-tap'], ['/ewallet', 'E-wallet guide', 'pay-methods'], ['/best-online-casino-malaysia-ringgit', 'MYR checklist', 'myr'], ['/fast-withdrawal-casino-malaysia', 'Fast withdrawal', 'withdraw']];
const LEGAL = ['/online-casino-malaysia-legal', 'Legality guide', 'app-shield'];
const HUB = ['/slots', 'Slots hub', 'slot-cherry'];
const WAYS = ['/mahjong-ways', 'Mahjong Ways', 'news-mahjong'];
const PG = ['/pg-soft-slots-malaysia', 'PG Soft', 'cup-software'];
const DEMO = ['/slot-demo-malaysia', 'Demo play', 'slot-video'];
const DOOR_SETS = [
    ['See sic bo, live casino and baccarat', [['/sic-bo-malaysia', 'Sic bo', 'live-dice'], ['/live', 'Live casino', 'deal-providers'], ['/baccarat', 'Baccarat', 'live-baccarat'], LEGAL]],
    ['our legality guide, reviews and glossary. Our BK8 vs M88', [LEGAL, ['/reviews', 'Reviews', 'cup-pick'], ['/glossary', 'Glossary', 'slot-book'], ['/vs/bk8-vs-m88', 'BK8 vs M88', 'bon-value']]],
    ['our PG Soft page, the slots hub, demo play and our legality guide', [PG, HUB, DEMO, LEGAL]],
    ['Mahjong Ways, our slots hub, demo play and our MYR checklist', [WAYS, HUB, DEMO, ['/best-online-casino-malaysia-ringgit', 'MYR checklist', 'myr']]],
    ['our slots hub, Mahjong Ways, PG Soft and legality guide. Our demo vs real money guide', [HUB, WAYS, PG, LEGAL, ['/guide/demo-vs-real-money-slots', 'Demo vs real money', 'pay-fees']]],
    ['legality guide, FPX page, no deposit page and slots hub', WORD_DOORS],
    ['casino reviews, bonus guide, guides and news', DOORS],
    ['our casino reviews, our MYR checklist and our editorial team page', LAW_DOORS],
    ["See DuitNow, Touch 'n Go, our e-wallet guide and our MYR checklist", PAY_DOORS],
];
function doors(id, html, art) {
    const words = html.replace(/<[^>]+>/g, '');
    const set = DOOR_SETS.find(([names]) => words.includes(names));
    if (!set) throw new Error('The doors follow the text');
    return `<section${id} class="sc doors n${set[1].length}"><div class="perch"><div class="txt">${html}</div>${pose(art)}</div><ul>${set[1].map(([href, name, icon], i) => `<li><a class="door d${i}" href="${href}"><i class="door__frame" aria-hidden="true"><i class="door__in">${thing(icon)}</i><i class="door__leaf"></i></i><span>${name}</span></a></li>`).join('')}</ul></section>`;
}

/** Trust and help pages; the moves are in trust.js. */
const MIX_HUES = ['#1c5fd0', '#b3266b', '#0a7d58', '#8a2fb4', '#b03a18', '#0b5f6b', '#a3262a', '#4a45b8', '#7d5400', '#2d6a2f', '#9a2f8c', '#33545a'];
/** Weighted parts of a score: one bar in which every part is as long as its weight, with a card for each part under it. */
function mix(id, { $, top }, art, icons) {
    const html = (els) => els.map((el) => $.html(el)).join('');
    const tableAt = top.findIndex((el) => $(el).is('.tw'));
    const cellAt = top.findIndex((el) => $(el).is('.cells'));
    const listAt = top.findIndex((el) => $(el).is('.bars'));
    let parts;
    let intro;
    let key = '';
    if (tableAt >= 0) {
        const { heads, rows } = gridOf({ $, top });
        intro = html(top.slice(0, tableAt));
        parts = rows.map(([name, weight, covers]) => ({ weight, body: `<h3><span class="sr">${heads[0]}: </span>${name}</h3><p><span class="sr">${heads[2]}: </span>${covers}</p>`, label: `<span class="sr">${heads[1]}: </span>${weight}` }));
    } else {
        const from = cellAt >= 0 ? cellAt : top.findIndex((el) => el.name === 'h3');
        const cells = cheerio.load(cellAt >= 0 ? $(top[cellAt]).html() : cellsFrom(top.slice(from), $), null, false);
        parts = cells('.cell').toArray().map((el) => {
            const note = cells(el).find('.note').filter((_, n) => /Weight/.test(cells(n).text())).last();
            const weight = note.text().match(/\d+%/)[0];
            const label = note.html();
            note.remove();
            cells(el).find('.note').addClass('mix__flag');
            return { weight, label, body: cells(el).html() };
        });
        intro = html(top.slice(0, listAt >= 0 ? listAt : from));
        if (listAt >= 0) {
            const rows = $(top[listAt]).children('li').toArray().map((li, i) => `<li style="--c:${MIX_HUES[i]}"><span>${$(li).children('span').first().html()}</span> <strong>${$(li).children('strong').html()}</strong></li>`);
            key = `<ul class="mix__key">${rows.join('')}</ul><div class="mix__more">${html(top.slice(listAt + 1, from))}</div>`;
        }
    }
    const weights = parts.map((part) => parseInt(part.weight, 10));
    const sum = weights.reduce((a, b) => a + b, 0);
    if (parts.length !== icons.length || sum !== 100) throw new Error(`The parts of a score need a picture each and add up to 100, not ${sum}`);
    const bar = weights.map((w, i) => `<i data-i="${i}" style="--w:${w};--c:${MIX_HUES[i]}"${w < 8 ? ' class="thin"' : ''}>${thing(icons[i])}<b>${w}%</b></i>`).join('');
    const cards = parts.map((part, i) => `<li data-i="${i}" style="--c:${MIX_HUES[i]}"><div class="mix__top" ><i aria-hidden="true">${thing(icons[i])}</i><p class="mix__w">${part.label}</p></div>${part.body}</li>`).join('');
    return `<section${id} class="sc mix n${parts.length}"><div class="perch"><div class="txt">${intro}</div>${pose(art)}</div><div class="mix__bar" aria-hidden="true">${bar}</div>${key}<ul class="mix__cards">${cards}</ul></section>`;
}

/** Headed parts, or the lines of a list, as coloured cards with an object each. */
function deck(id, { $, top, list }, art, icons, opt) {
    const html = (els) => els.map((el) => $.html(el)).join('');
    const at = list ? top.indexOf(list) : top.findIndex((el) => el.name === 'h3' || $(el).is('.cells'));
    const cells = list ? null : cheerio.load($(top[at]).is('.cells') ? $(top[at]).html() : cellsFrom(top.slice(at), $), null, false);
    const bodies = list ? $(list).children('li').toArray().map((li) => `<p>${$(li).html()}</p>`) : cells('.cell').toArray().map((el) => cells(el).html());
    if (bodies.length !== icons.length) throw new Error(`${bodies.length} cards and ${icons.length} pictures`);
    return `<section${id} class="sc claims deck ${opt}"><div class="perch"><div class="txt">${html(top.slice(0, at))}</div>${pose(art)}</div><ul class="n${bodies.length}">${bodies.map((body, i) => `<li><i aria-hidden="true">${thing(icons[i])}</i><div>${body}</div></li>`).join('')}</ul>${list ? html(top.slice(at + 1)) : ''}</section>`;
}

/** A heading on its own, which leads to the sections after it. */
function ahead(id, html, icons) {
    const links = [['slot-method', 'Slot reviews'], ['provider-method', 'Providers'], ['bonus-method', 'Bonuses']];
    return `<section${id} class="sc onward ahead">${html}<ul>${links.map(([to, name], i) => `<li><a href="#${to}"><i aria-hidden="true">${thing(icons[i])}</i><span>${name}</span></a></li>`).join('')}</ul></section>`;
}
function checked(id, html, ids) {
    const to = ids.find(({ title }) => title === 'Sources and further reading');
    if (!to?.id) throw new Error('No sources to lead to');
    return `<section${id} class="sc checked"><i aria-hidden="true">${thing('slot-book')}</i>${html}<a class="btn" href="#${to.id}">See the sources</a></section>`;
}

/** The worked example of the text, with the wagering on a slider. trust.js uses the same three figures. */
function sums(id, html, art) {
    if (!/MYR 100 at 40x.*MYR 4,000 in bets.*5% house edge.*about MYR 200/s.test(textOf(html))) throw new Error('The sum follows the example in the text');
    return `<section${id} class="sc sums"><div class="txt">${html}</div><div class="sums__in"><div class="sums__ab" aria-hidden="true">${pose(art)}</div><div class="sums__cols" aria-hidden="true"><p class="gain"><i></i><b>MYR 100</b><span>Bonus</span></p><p class="cost"><i></i><b>MYR 200</b><span>Expected loss</span></p></div><label><span>Wagering <b>40x</b></span><input type="range" min="5" max="60" step="5" value="40"></label><p class="sums__say" role="status">MYR 4,000 in bets. The expected loss is more than the bonus.</p></div></section>`;
}

/** A log with nothing in it yet: an open book with one line filled in and the rest blank. */
function ledger(id, x, art) {
    const { heads, rows, before, after } = gridOf(x);
    if (rows.length !== 1 || !/None linked/.test(rows[0].at(-1))) throw new Error('The blank logbook is only for a log without evidence yet');
    return `<section${id} class="sc ledger"><div class="ledger__ab" aria-hidden="true">${pose(art)}</div><div class="ledger__book"><div class="ledger__page">${before}</div><dl>${rows[0].map((cell, i) => `<div><dt>${heads[i]}</dt><dd>${cell}</dd></div>`).join('')}</dl></div>${after.map((el) => x.$.html(el)).join('')}</section>`;
}

/** Three staff passes that are still waiting for a name. */
function passes(id, x, art) {
    const { heads, rows, before, after } = gridOf(x);
    if (rows.some(([, status]) => status !== 'Pending')) throw new Error('The blank passes are only for what is still pending');
    const marks = ['hello', 'trophy', 'inspect'];
    return `<section${id} class="sc passes"><div class="perch"><div class="txt">${before}</div>${pose(art)}</div><ul>${rows.map(([item, status], i) => `<li><div class="pass"><i class="pass__pic" aria-hidden="true">${pose(marks[i])}</i><h3><span class="sr">${heads[0]}: </span>${item}</h3><p><span class="sr">${heads[1]}: </span>${status}</p></div></li>`).join('')}</ul>${after.map((el) => x.$.html(el)).join('')}</section>`;
}

/** What to send, packed into an envelope one tick at a time. */
function envelope(id, { $, top, list }, art, icons) {
    const html = (els) => els.map((el) => $.html(el)).join('');
    const at = top.indexOf(list);
    const rows = $(list).children('li').toArray().map((li) => $(li).html());
    if (rows.length !== icons.length) throw new Error('Every item in the envelope needs a picture');
    return `<section${id} class="sc packing"><div class="txt">${html(top.slice(0, at))}<ol>${rows.map((row, i) => `<li><label><input type="checkbox"><b aria-hidden="true">${i + 1}</b><span>${row}</span></label></li>`).join('')}</ol><p><a class="btn" href="/contact">Open the contact page</a></p></div><div class="packing__show"><div class="packing__ab" aria-hidden="true">${pose(art)}</div><div class="mail" aria-hidden="true"><i class="mail__back"></i><i class="mail__flap"></i>${icons.map((icon, i) => `<i class="mail__item m${i}">${thing(icon)}</i>`).join('')}<i class="mail__front"></i><i class="mail__seal"></i></div><p class="packing__say" role="status">Empty envelope</p></div>${html(top.slice(at + 1))}</section>`;
}

/** The glossary: each word in both languages, and a switch for which of the two comes first. */
function lexicon(id, x, art, icons) {
    const { heads, rows, before, after } = gridOf(x);
    if (rows.length !== icons.length) throw new Error('Every word needs a picture');
    const cards = rows.map(([term, malay, meaning], i) => `<li><i aria-hidden="true">${thing(icons[i])}</i><p class="lex__en"><span class="sr">${heads[0]}: </span>${term}</p><p class="lex__ms"><span class="sr">${heads[1]}: </span><span lang="ms">${malay}</span></p><p class="lex__mean"><span class="sr">${heads[2]}: </span>${meaning}</p></li>`);
    return `<section${id} class="sc lex"><div class="perch"><div class="txt">${before}<div class="lex__pick" role="group" aria-label="Which language comes first"><button type="button" aria-pressed="true">English</button><button type="button" aria-pressed="false" lang="ms">Bahasa Malaysia</button></div></div>${pose(art)}</div><ul>${cards.join('')}</ul>${after.map((el) => x.$.html(el)).join('')}</section>`;
}

/** Practice switches for the four tools the text names. They change nothing outside the page. */
const LIMITS = [['Deposit limits', 'pay-limits'], ['Time limits', 'bon-expiry'], ['Cooling-off periods', 'app-update'], ['Self-exclusion', 'vault']];
function limits(id, html, art) {
    if (LIMITS.some(([name]) => !html.toLowerCase().includes(name.toLowerCase()))) throw new Error('The switches follow the tools in the text');
    return `<section${id} class="sc limits"><div class="txt">${html}</div><div class="limits__show"><div class="limits__ab" aria-hidden="true">${pose(art)}</div><div class="limits__panel"><p>Practice only. The real switches are in your casino account.</p>${LIMITS.map(([name, icon]) => `<label><i aria-hidden="true">${thing(icon)}</i><span>${name}</span><input type="checkbox" role="switch"></label>`).join('')}<p class="limits__say" role="status">0 of 4 switched on</p></div></div></section>`;
}

/** Casino law and payment pages; the moves are in pay.js. */
/** A list of checks we have no result for yet: a coloured card each, with its status on a luggage tag. */
function verify(id, x, art, icons, opt) {
    const { heads, rows, before, after } = gridOf(x);
    if (rows.length !== icons.length || rows.some((row) => row.at(-1) !== 'Not yet verified')) throw new Error('These cards are only for checks without a result yet');
    const cards = rows.map(([check, look, status], i) => `<li><i aria-hidden="true">${thing(icons[i])}</i><h3><span class="sr">${heads[0]}: </span>${check}</h3><p><span class="sr">${heads[1]}: </span>${look}</p><p class="verify__tag"><span class="sr">${heads[2]}: </span>${status}</p></li>`);
    return `<section${id} class="sc claims deck verify"><div class="perch"><div class="txt">${before}</div>${pose(art)}</div>${opt === 'reload' ? RELOAD : ''}<ul class="n${rows.length}">${cards.join('')}</ul>${after.map((el) => x.$.html(el)).join('')}${TRIES[opt]?.() ?? ''}</section>`;
}
/** Two steps that are easy to mix up: money into the wallet, and money out of it to a casino. */
const RELOAD = `<div class="twice" aria-hidden="true"><i>${thing('app-storage')}<b>Bank</b></i><span class="twice__go"><b>1</b>Reload</span><i>${thing('ew-tap')}<b>Wallet</b></i><span class="twice__go two"><b>2</b>Pay</span><i>${thing('deal-limits')}<b>Casino</b></i></div>`;
/** A practice transfer: one coin, two networks. */
const WIRES = `<div class="wires"><div class="wires__txt"><h3>Practice: send one coin</h3><p class="wires__say" role="status">The casino's address is on network A. Which network do you send on?</p><button type="button" class="btn wires__again" hidden>Send another coin</button></div><div class="wires__stage"><i class="wires__coin" aria-hidden="true"></i><button type="button" class="wires__pipe a"><span>Network A</span></button><button type="button" class="wires__pipe b"><span>Network B</span></button></div></div>`;

/** A casino cashier to practise on. Each answer leads to what the page says to do next. */
const CASHIERS = {
    label: { needs: 'Go by what the cashier shows', ask: 'What does the cashier call it?', picks: ['FPX', 'DuitNow Online Banking', 'Something else'] },
    listed: { needs: 'DuitNow', ask: 'Is DuitNow listed for your account?', picks: ['Yes, it is there', 'No, only a logo'] },
    risky: { needs: 'links to no installer or mirror', ask: 'An unknown app asks for your IC and bank details', picks: ['Type them in', 'Close the app'] },
};
function cashier(id, html, art, opt) {
    const { needs, ask, picks } = CASHIERS[opt];
    if (!textOf(html).includes(needs)) throw new Error('The practice cashier follows the text');
    return `<section${id} class="sc cashier"><div class="txt">${html}</div><div class="cashier__show"><div class="cashier__ab" aria-hidden="true">${pose(art)}</div><div class="phone"><div class="phone__screen" data-cashier="${opt}"><small>Practice only, no real money</small><b>${ask}</b>${picks.map((pick) => `<button type="button" aria-pressed="false">${pick}</button>`).join('')}<p role="status">Tap what you see.</p></div></div></div></section>`;
}

/** What a dated test has to record, beside two stopwatches: one for the casino and one for the payment provider. */
function clocks(id, { $, top, list }, art) {
    const html = (els) => els.map((el) => $.html(el)).join('');
    const at = top.indexOf(list);
    const rows = $(list).children('li').toArray().map((li) => $(li).html());
    if (rows.length !== 5 || !/approved it, and when the money arrived/.test(rows[3])) throw new Error('The two stopwatches follow the five parts of a test');
    const clock = (name) => `<div class="clock"><i aria-hidden="true"><u></u></i><b>${name}</b><span>0.0 s</span></div>`;
    return `<section${id} class="sc clocks"><div class="clocks__txt"><div class="txt">${html(top.slice(0, at))}</div><ol>${rows.map((row, i) => `<li><b aria-hidden="true">${i + 1}</b><span>${row}</span></li>`).join('')}</ol></div><div class="clocks__show"><div class="clocks__ab" aria-hidden="true">${pose(art)}</div><div class="clocks__pair">${clock('Casino')}${clock('Payment provider')}</div><button type="button" class="btn">Request a withdrawal</button><p class="clocks__say" role="status">Practice run. Time both clocks yourself.</p></div>${html(top.slice(at + 1))}</section>`;
}

/** Three steps as three toll gates. A gate opens when its step is ticked, and the car drives as far as it can. */
function gates(id, x, art) {
    const { intro, parts, tail } = headed(x);
    if (parts.length !== 3) throw new Error('The road has three gates');
    return `<section${id} class="sc gates"><div class="perch"><div class="txt">${intro}</div>${pose(art)}</div><div class="road" aria-hidden="true"><i class="road__car">${thing('ew-car')}</i>${[1, 2, 3].map((n) => `<i class="gate g${n}"><b>${n}</b><u></u></i>`).join('')}</div><ol>${parts.map((part, i) => `<li><label><input type="checkbox" aria-label="Step ${i + 1} checked"><span aria-hidden="true"></span></label><div>${part}</div></li>`).join('')}</ol><p class="gates__say" role="status">Tick a step to open its gate.</p>${tail}</section>`;
}

/** The four statutes the text names, as books on a shelf. */
const STATUTES = [['Common Gaming Houses Act', '1953'], ['Betting Act', '1953'], ['Pool Betting Act', '1967'], ['Lotteries Act', '1952']];
function statutes(id, html, art) {
    if (STATUTES.some(([name, year]) => !textOf(html).includes(`${name} ${year}`))) throw new Error('The books follow the laws in the text');
    return `<section${id} class="sc statutes"><div class="txt">${html}</div><div class="statutes__show" aria-hidden="true"><div class="statutes__ab">${pose(art)}</div><div class="statutes__row">${STATUTES.map(([name, year], i) => `<i class="tome t${i}"><b>${name}</b><span>${year}</span></i>`).join('')}</div></div></section>`;
}

/** A licence badge from a casino's footer. The back says what it leaves out. */
function badge(id, html, art) {
    if (!/not a Malaysian licence|It says nothing about whether the operator may offer services in Malaysia/.test(textOf(html))) throw new Error('The badge follows the text');
    return `<section${id} class="sc badge"><div class="txt">${html}</div><div class="badge__show"><div class="badge__ab" aria-hidden="true">${pose(art)}</div><button type="button" class="badge__card" aria-pressed="false"><span class="badge__front"><i aria-hidden="true">${thing('ew-globe')}</i><b>Offshore licence</b><small>Turn it over</small></span><span class="badge__back"><b>Not a Malaysian licence</b><span>It shows a regulator somewhere else, and nothing about Malaysia.</span></span></button></div></section>`;
}

/** The remaining game pages; the moves are in extras.js. */
const tryOut = (name, title, say, buttons, stage) => `<div class="try try--${name}"><div class="try__txt"><h3>${title}</h3><p class="try__say" role="status">${say}</p><div class="try__btns">${buttons.map((text) => `<button type="button" class="btn">${text}</button>`).join('')}</div></div><div class="try__stage">${stage}</div></div>`;
const face = (rank, suit) => `<b>${rank}<u>${suit}</u></b>`;
const TRIES = {
    wires: () => WIRES,
    clash: () => tryOut('clash', 'Compare two cards', 'One card each. The higher card wins.', ['Deal'], `<div class="clash dragon"><i aria-hidden="true">${thing('game-dragon')}</i><span class="clash__card">${face('9', '♦')}</span><strong>Dragon</strong></div><div class="clash tiger"><i aria-hidden="true">${thing('game-tiger')}</i><span class="clash__card">${face('4', '♣')}</span><strong>Tiger</strong></div>`),
    odds: () => tryOut('odds', 'One price, four formats', 'Slide the price. These are all the same odds.', [], `<label><span>Move the price</span><input type="range" min="0" max="11" step="1" value="5"></label><dl><div><dt>Decimal</dt><dd>2.00</dd></div><div><dt>Hong Kong</dt><dd>1.00</dd></div><div><dt>Malay</dt><dd>1.00</dd></div><div><dt>American</dt><dd>+100</dd></div></dl>`),
    info: () => tryOut('info', 'Find the RTP yourself', 'This practice game hides its RTP behind one button. Which one?', [], `<div class="toy"><div class="toy__reels" aria-hidden="true">${['news-mahjong', 'bon-free', 'news-mahjong'].map((name) => `<i>${thing(name)}</i>`).join('')}</div><p class="toy__panel" hidden><b>Information</b>RTP, rules and paytable for this version</p><div class="toy__bar"><button type="button" aria-label="Sound">♪</button><button type="button" aria-label="Information">i</button><button type="button" class="big">Spin</button><button type="button" aria-label="Bet size">±</button></div></div>`),
    lineup: () => tryOut('lineup', 'One studio, two casinos', 'The studio makes six games. Open a casino to see which ones it picked.', ['Casino A', 'Casino B'], `<ul>${['slot-cherry', 'news-mahjong', 'slot-fish', 'slot-candy', 'news-ra', 'slot-star'].map((name) => `<li><i aria-hidden="true">${thing(name)}</i></li>`).join('')}</ul><p>Made-up example</p>`),
    demo: () => tryOut('demo', 'Try to cash out', 'You have 5,000 in demo credit.', ['Withdraw it'], `<div class="atm" aria-hidden="true"><p><small>Demo credit</small><b>5,000</b></p><i class="atm__slot"></i><i class="atm__note">Pretend<br>money</i></div>`),
};

/** Three dice to roll, beside the rules. Totals are named the way the text names them. */
function roll(id, html) {
    if (!textOf(html).includes('Rules for triples vary')) throw new Error('The dice follow the rules in the text');
    const die = (n) => `<i class="die n${n}">${[1, 2, 3, 4, 5, 6].map((f) => `<u class="f${f}"></u>`).join('')}</i>`;
    return `<section${id} class="sc rolling"><div class="txt">${html}</div><div class="rolling__show"><div class="rolling__tray" aria-hidden="true">${[2, 5, 4].map(die).join('')}</div><p class="rolling__say" role="status">2 + 5 + 4 = 11</p><button type="button" class="btn">Roll three dice</button><small>Just for practice. No bets here.</small></div></section>`;
}

/** Three stalls the page keeps shut. */
const STALLS = [['Results', 'news-lottery'], ['Predictions', 'slot-star'], ['Tickets', 'bon-fair']];
function stalls(id, html, art) {
    if (!textOf(html).includes("won't show results, suggest numbers or send you to a ticket site")) throw new Error('The stalls follow the text');
    return `<section${id} class="sc stalls"><div class="perch"><div class="txt">${html}</div>${pose(art)}</div><ul>${STALLS.map(([name, icon], i) => `<li><button type="button" class="stall stall--${i}"><i class="stall__sign" aria-hidden="true">${thing(icon)}</i><b>${name}</b><i class="stall__shut" aria-hidden="true"><u>Closed</u></i></button></li>`).join('')}</ul><p class="stalls__say" role="status">Knock on a stall.</p></section>`;
}

/** Topic tiles that lead to the shelf of the same name. */
const toShelves = (html) => SHELVES.reduce((out, { id, name }) => {
    const head = `<h3>${esc(name)}</h3>`;
    if (!out.includes(head)) throw new Error(`No tile for the ${name} shelf`);
    return out.replace(head, `<h3><a href="#shelf-${id}">${esc(name)}</a></h3>`);
}, html);

function scene(section, x, [kind, opt = '', , icons], art, ids) {
    const id = section.id ? ` id="${esc(section.id)}"` : '';
    const pic = /^pic/.test(opt) ? '' : art && kind !== 'lead' ? `<div class="art">${art.startsWith('play-') ? actor(art.slice(5), 600, 533) : pose(art)}</div>` : '';
    const { $, top } = x;
    const html = (list) => list.map((el) => $.html(el)).join('');
    if (kind === 'raw') return `<section${id} class="sc plain ${opt}">${section.html}</section>`;
    if (kind === 'band') return `<section${id} class="sc band"><div class="txt">${section.html}</div>${pic}</section>`;
    if (kind === 'stories') return `<section${id} class="sc"><div class="perch"><div class="txt">${html(top.filter((el) => !$(el).hasClass('stories')))}</div>${pose(art)}</div>${$.html('.stories')}</section>`;
    if (kind === 'newsroom') return newsroom(id, x, art);
    if (kind === 'tape') return tape(id, x, art);
    if (kind === 'versus') return versus(id, x, art);
    if (kind === 'popups') return popups(id, section.html, art);
    if (kind === 'purse') return purse(id, x, art);
    if (kind === 'receipt') return receipt(id, x, art);
    if (kind === 'deposit') return deposit(id, x, art);
    if (kind === 'trio') return trio(id, section.html, art, icons, opt);
    if (kind === 'jargon') return jargon(id, section.html, art);
    if (kind === 'offer') return offer(id, section.html, art);
    if (kind === 'doors') return doors(id, section.html, art);
    if (kind === 'chapters') return chapters(id, x, art);
    if (kind === 'lead') return `<section${id} class="sc lead"><i aria-hidden="true">${thing(art)}</i><div class="txt">${section.html}</div></section>`;
    if (kind === 'mix') return mix(id, x, art, icons);
    if (kind === 'deck') return deck(id, x, art, icons, opt);
    if (kind === 'ahead') return ahead(id, section.html, icons);
    if (kind === 'checked') return checked(id, section.html, ids);
    if (kind === 'sums') return sums(id, section.html, art);
    if (kind === 'ledger') return ledger(id, x, art);
    if (kind === 'passes') return passes(id, x, art);
    if (kind === 'envelope') return envelope(id, x, art, icons);
    if (kind === 'lexicon') return lexicon(id, x, art, icons);
    if (kind === 'limits') return limits(id, section.html, art);
    if (kind === 'verify') return verify(id, x, art, icons, opt);
    if (kind === 'cashier') return cashier(id, section.html, art, opt);
    if (kind === 'clocks') return clocks(id, x, art);
    if (kind === 'gates') return gates(id, x, art);
    if (kind === 'statutes') return statutes(id, section.html, art);
    if (kind === 'badge') return badge(id, section.html, art);
    if (kind === 'roll') return roll(id, section.html);
    if (kind === 'stalls') return stalls(id, section.html, art);
    if (kind === 'says') return says(id, section.html, icons);
    if (kind === 'board') return board(id, x, art);
    if (kind === 'frame') return frame(id, section.html, art);
    if (kind === 'claims') return claims(id, x, art);
    if (kind === 'library') return library(id, x, art);
    if (kind === 'topics') return toShelves(scene(section, x, ['tiles', opt, '', icons], art, ids)).replace('sc tiles', 'sc tiles topics');
    if (kind === 'faq') {
        const at = top.findIndex((el) => el.name !== 'h2' && ($(el).hasClass('faq') || el.name === 'h3'));
        return `<section${id} class="sc faqs"><div class="side">${html(top.slice(0, at))}${pose(art)}</div><div class="txt">${opt === 'folded' ? foldQuestions(html(top.slice(at))) : html(top.slice(at))}</div></section>`;
    }
    if (kind === 'bubbles') return bubbles(id, section.html);
    if (kind === 'till') return till(id, section.html);
    if (kind === 'studios') return studios(id, section.html);
    if (kind === 'table') return dealt(id, section.html);
    if (kind === 'vault') return vault(id, x, art);
    if (kind === 'drawer') return cabinetOf(id, x, art);
    if (kind === 'shelf') return shelf(id, x, art);
    if (kind === 'arcade') return arcade(id, x, art, icons);
    if (kind === 'wheels') return wheels(id, x, art);
    if (kind === 'layout') return layout(id, x, art);
    if (kind === 'screen') return screen(id, x, opt, art);
    if (kind === 'makers') return makers(id, section.html);
    if (kind === 'ghosts') return ghosts(id, x, art, icons);
    if (kind === 'hand') return hand(id, x, art);
    if (kind === 'round') return round(id, x, opt || 'blackjack', art.replace('play-', ''));
    if (kind === 'acts') return acts(id, x, art);
    if (kind === 'jump') return jump(id, x, art, ids);
    if (kind === 'tally') return tally(id, x, art);
    if (kind === 'edges') return edges(id, x, art);
    if (kind === 'duel') return duel(id, x, opt, icons);
    if (kind === 'stakes') return stakes(id, x, art, icons);
    if (kind === 'wallet') return wallet(id, x, art);
    if (kind === 'king') return featured(id, x, opt);
    if (kind === 'laps') return laps(id, x);
    if (kind === 'stamps') return stamps(id, x, art, icons, opt);
    if (kind === 'tickets') return tickets(id, x, art, icons);
    if (kind === 'cabinet') return cabinet(id, x, art);
    if (kind === 'lens') return `<section${id} class="sc glance"><div class="txt">${section.html}</div>${LENS}</section>`;
    if (kind === 'card' && opt === 'play') return PLAY[art](id, section.html);
    if (kind === 'card' && opt === 'fold') {
        const [title, list] = section.html.split(/(?<=<\/h2>)/);
        return `<section${id} class="fold"><details><summary>${pose(art)}${title}</summary><div class="fold__in">${list}</div></details></section>`;
    }
    if (kind === 'card' && /^pic/.test(opt)) return `<section${id} class="card ${opt}"><i aria-hidden="true">${thing(art)}</i><div class="txt">${section.html}</div></section>`;
    if (kind === 'card') return `<section${id} class="card ${opt}"><div class="stage">${pose(art)}</div><div class="txt">${section.html}</div></section>`;
    if (kind === 'tiles') {
        let at;
        let body;
        let tail = [];
        if (x.table || x.cells) {
            at = top.findIndex((el) => $(el).is('.tw, .cells, .bars') || $(el).find('.tw, .cells').length);
            body = html(top.slice(at));
        } else if (x.listLen >= 3 && x.h3s <= 1) {
            at = top.indexOf(x.list);
            body = `<${x.list.name} class="cells">${$(x.list).html()}</${x.list.name}>`;
            tail = top.slice(at + 1);
        } else {
            at = top.findIndex((el) => el.name === 'h3');
            body = cellsFrom(top.slice(at), $);
        }
        if (icons === 'demos') body = withDemos(body);
        else if (Array.isArray(icons)) body = withIcons(body, icons);
        return `<section${id} class="sc tiles ${opt}"><div class="top"><div class="txt">${html(top.slice(0, at))}</div>${pic}</div>${body}${tail.length ? `<div class="after">${html(tail)}</div>` : ''}</section>`;
    }
    return `<section${id} class="sc ${kind} ${opt}"><div class="txt">${section.html}</div>${pic}</section>`;
}

/** A guide or a story: the opening paragraph gets the page's own object, and a section with many parts becomes cards. */
function forPost(plan, m, object) {
    return plan.map((row, i) => {
        if (i === 0 && row[0] === 'raw' && m[0].h3s === 0 && !m[0].table) return ['lead', '', object];
        if (/^long/.test(row[1] || '') && m[i].h3s >= 3) return ['chapters', ''];
        return row;
    });
}

/** Questions written as headings, each with its answer folded under it. */
const foldQuestions = (html) => `<div class="faq">${html.split(/(?=<h3)/).map((part) => part.replace(/^\s*(<h3[^>]*>.*?<\/h3>)(.*)$/s, '<details><summary>$1</summary><div class="ans">$2</div></details>')).join('')}</div>`;

/** A casino review: every page has the same sections, in the same order, so each gets its own design by its heading. */
const CASE = [
    [/^Key takeaways/, ['panel', 'deep flip', 'clipboard']],
    [/ says about its licence$/, ['says']],
    [/^What (the public record says|public sources add)$/, ['board', '', 'detective']],
    [/ licensed in Malaysia\?$/, ['frame', '', 'gavel']],
    [/^Bonuses and wagering at /, ['card', 'pic one', 'bonus']],
    [/^Payments in Malaysia$/, ['card', 'pic two', 'pay-methods']],
    [/^Bonuses, payments, games and payout speed$/, ['claims', '', 'watch']],
    [/^What to check before you deposit$/, ['tiles', '', 'calendar']],
    [/^Frequently asked questions$/, ['faq', 'folded', 'question']],
    [/^Related pages$/, ['card', 'fold', 'sign']],
    [/^Sources and further reading$/, ['card', 'fold', 'stack']],
];
function forCasino(m, casino) {
    return m.map(({ title }, i) => {
        if (i === 0 && !title) return ['lead', '', 'bon-fair'];
        const row = CASE.find(([name]) => name.test(title));
        if (!row) throw new Error(`No design for "${title}" in the ${casino.name} review`);
        const [kind, opt = '', art] = row[1];
        return [kind, opt, art, casino];
    });
}

/** The casino's own words, in a speech bubble that comes out of its logo. */
function says(id, html, { name, logo, darkLogo }) {
    return `<section${id} class="sc says"><i class="says__who${darkLogo ? ' dark' : ''}" aria-hidden="true">${logo ? `<img src="${logo}" alt="" width="150" height="60" loading="lazy" decoding="async">` : esc(name)}</i><div class="says__bubble"><div class="txt">${html}</div></div></section>`;
}

/** The evidence board: one pinned note for each thing we found, joined by a red string (drawn by casino.js). */
function board(id, { $, top, list }, art) {
    const html = (els) => els.map((el) => $.html(el)).join('');
    const at = top.indexOf(list);
    if (at < 0) throw new Error('The evidence board needs a list');
    const notes = $(list).children('li').toArray();
    return `<section${id} class="sc board" data-notes="${notes.length}"><div class="board__ab" aria-hidden="true">${pose(art)}</div><div class="board__in"><div class="board__head">${html(top.slice(0, at))}</div><svg class="board__string" aria-hidden="true"><path></path></svg><ul>${notes.map((li) => `<li><p>${$(li).html()}</p></li>`).join('')}</ul>${html(top.slice(at + 1))}</div></section>`;
}

/** The place on the wall where a Malaysian licence would hang. */
function frame(id, html, art) {
    if (!html.includes('we found no record that it does')) throw new Error('The empty frame is only for casinos without a Malaysian licence on record');
    return `<section${id} class="sc nolic"><div class="nolic__wall" aria-hidden="true"><div class="nolic__frame">${thing('licence')}<b>No record found</b></div>${pose(art)}</div><div class="txt">${html}</div></section>`;
}

const CLAIM_ART = [[/^Payout/, 'withdraw'], [/^Pay/, 'pay-methods'], [/^Games/, 'live-dice'], [/^Other offers/, 'bon-reload'], [/^(Bonus|Welcome)/, 'bonus'], [/certified/, 'bon-fair'], [/licen[cs]e/i, 'licence']];
/** What the site itself advertises, one card each; or four covered-up objects where we list nothing. */
function claims(id, { $, top, list }, art) {
    const html = (els) => els.map((el) => $.html(el)).join('');
    if (!list) return `<section${id} class="sc blank"><div class="txt">${html(top)}</div><div class="blank__row" aria-hidden="true">${['bonus', 'pay-methods', 'live-dice', 'withdraw'].map((name) => `<i>${thing(name)}</i>`).join('')}</div></section>`;
    const at = top.indexOf(list);
    const cards = $(list).children('li').toArray().map((li) => {
        const text = $(li).text();
        const found = CLAIM_ART.find(([word]) => word.test(text));
        if (!found) throw new Error(`No picture for "${text.slice(0, 40)}"`);
        return `<li><i aria-hidden="true">${thing(found[1])}</i><p>${$(li).html()}</p></li>`;
    });
    return `<section${id} class="sc claims"><div class="perch"><div class="txt">${html(top.slice(0, at))}</div>${pose(art)}</div><ul class="n${cards.length}">${cards.join('')}</ul><div class="after">${html(top.slice(at + 1))}</div></section>`;
}

/** Many parts under one heading, as cards in two columns. Nothing is folded away. */
function chapters(id, { $, top }, art) {
    const at = top.findIndex((el) => el.name === 'h3');
    const html = (els) => els.map((el) => $.html(el)).join('');
    return `<section${id} class="sc chapters"><div class="perch"><div class="txt">${html(top.slice(0, at))}</div>${pose(art)}</div>${cellsFrom(top.slice(at), $).replace('class="cells"', 'class="chapters__in"').replaceAll('class="cell"', 'class="chapter"')}</section>`;
}

function renderScenes(sections, { used = [], plan: fixed, object, casino } = {}) {
    const { m, plan: chosen } = choose(sections);
    const auto = casino ? forCasino(m, casino) : object ? forPost(chosen, m, object) : chosen;
    const plan = fixed && fixed.length === sections.length ? fixed : auto;
    const ids = sections.map(({ id }, n) => ({ id, title: m[n].title }));
    let out = '';
    for (let i = 0; i < sections.length; i += 1) {
        const draw = (n) => {
            const [kind, opt, art, icons] = plan[n];
            const name = kind === 'raw' ? '' : art || poseFor(m[n].title, used);
            return scene(sections[n], m[n], [kind, opt, art, icons], name, ids);
        };
        if (plan[i][0] === 'card' && plan[i + 1]?.[0] === 'card') {
            out += `<div class="duo">${draw(i)}${draw(i + 1)}</div>`;
            i += 1;
        } else out += draw(i);
    }
    return out;
}

/** Plain body HTML (reviews, posts) to scenes. */
export function scenesFromBody(html, options) {
    const $ = cheerio.load(html, null, false);
    return renderScenes(sectionsOf($, $.root().contents().toArray()), options);
}

/** A whole stored <main> to { crumbs, hero, body }. */
export function parseMain(mainHtml, options = {}) {
    const $ = cheerio.load(mainHtml, null, false);
    const { conv, kids } = cleaner($);
    const $main = $('main').first();
    const $hero = $main.find('h1').first().closest('section');
    const crumbs = $main
        .find('nav[aria-label="Breadcrumb"] li')
        .toArray()
        .map((li) => ({ text: $(li).text().trim(), href: $(li).find('a').attr('href') || '' }));
    const photo = $hero.find('.ref-hero-photo img').first();
    const hero = {
        h1: kids($hero.find('h1').get(0)),
        h1Id: $hero.find('h1').attr('id') || 'page-h1',
        kicker: $hero.find('.gh-kicker').length ? conv($hero.find('.gh-kicker').get(0)).replace(/^<p>|<\/p>$/g, '') : '',
        text: $hero
            .find('p')
            .not('.gh-kicker')
            .toArray()
            .map(conv)
            .join(''),
        pills: $hero.find('.home-intro__pill').toArray().map((p) => $(p).text().replace(/\s+/g, ' ').trim()),
        act: options.act ? actor(...options.act) : '',
        photo: photo.length ? { src: photo.attr('src'), alt: photo.attr('alt') || '' } : null,
    };
    $hero.remove();
    $main.find('nav[aria-label="Breadcrumb"]').remove();
    const used = [options.pose || poseFor(cheerio.load(hero.h1).text())];
    hero.pose = used[0];
    const sections = sectionsOf($, $main.contents().toArray());
    return {
        crumbs,
        hero,
        id: $main.attr('id') || 'main-content',
        body: renderScenes(sections, { ...options, used }),
    };
}
