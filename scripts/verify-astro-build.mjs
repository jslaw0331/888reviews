import fs from 'fs';
import path from 'path';

const dist = path.join(process.cwd(), 'dist');
const read = (rel) => fs.readFileSync(path.join(dist, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(dist, rel));

const checks = [];
function check(name, ok, detail = '') {
    checks.push({ name, ok, detail });
}

const home = read('index.html');
const casino = read('casino/m88/index.html');
const guides = read('guides/index.html');
const news = read('news/index.html');
const ms = read('ms/glossary/index.html');
const slot = read('slot/starburst/index.html');
const guide = read('guide/how-to-choose-safe-online-casino/index.html');
const sitemap = read('sitemap.xml');
const robots = read('robots.txt');

check('home title', home.includes('Online Casino Malaysia 2027: Reviews and Terms Checked'));
check('home h1', home.includes('Online Casino Malaysia in 2027: Reviews, Licences and Terms'));
check('home canonical', home.includes('rel="canonical" href="https://888reviews.com/"'));
check('reviews page', exists('reviews/index.html'));
check('bonus hub', exists('bonus/index.html'));
check('casino h1', casino.includes('M88 Review for Malaysian Players (2027)'));
check('casino unpublished score', casino.includes('Not yet scored'));
check('casino body', casino.includes('c27-review'));
check('guides cards', (guides.match(/guide-card/g) || []).length >= 31);
check('news cards', (news.match(/guide-card/g) || []).length >= 27);
check('ms noindex', ms.includes('noindex, follow') && ms.includes('lang="ms"'));
check('slot page', slot.includes('Starburst'));
check('guide page', guide.includes('How to Choose a Safe Online Casino'));
check('sitemap count', (sitemap.match(/<loc>/g) || []).length === 148, String((sitemap.match(/<loc>/g) || []).length));
check('sitemap no ms', !sitemap.includes('/ms/'));
check('robots sitemap', robots.includes('Sitemap: https://888reviews.com/sitemap.xml'));
check('llms', exists('llms.txt'));
check('css', exists('assets/css/styles.css'));
check('media', exists('media/007-m88_png_c39d532067.webp'));
check('no api fetch on home', !home.includes('/api/'));
check('no bonus detail pages', !exists('bonus/bc-game/index.html'));
check('no provider pages', !exists('provider/pragmatic-play/index.html') || read('provider/pragmatic-play/index.html').includes('Redirecting'));

const failed = checks.filter((c) => !c.ok);
for (const c of checks) {
    console.log(`${c.ok ? 'OK' : 'FAIL'} ${c.name}${c.detail ? ` (${c.detail})` : ''}`);
}
if (failed.length) {
    process.exitCode = 1;
    console.error(`${failed.length} checks failed`);
} else {
    console.log('All checks passed');
}
