/**
 * Copy static assets into astro-public/ so Astro's publicDir stays separate
 * from source files in public/.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dest = path.join(root, 'astro-public');

function copyDir(from, to) {
    fs.mkdirSync(to, { recursive: true });
    fs.cpSync(from, to, { recursive: true });
}

fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(dest, { recursive: true });

copyDir(path.join(root, 'public', 'assets'), path.join(dest, 'assets'));
copyDir(path.join(root, 'public', 'media'), path.join(dest, 'media'));

const llms = path.join(root, 'public', 'llms.txt');
if (fs.existsSync(llms)) fs.copyFileSync(llms, path.join(dest, 'llms.txt'));

console.log('Synced astro-public assets');
