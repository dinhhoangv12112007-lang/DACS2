import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const folder = resolve(root, 'public/js');
const files = readdirSync(folder).filter((name) => name.endsWith('.js'));
for (const name of files) {
    const result = spawnSync(process.execPath, ['--check', resolve(folder, name)], { encoding: 'utf8' });
    if (result.status !== 0) throw new Error(result.stderr || `Invalid JavaScript: ${name}`);
    const source = readFileSync(resolve(folder, name), 'utf8');
    for (const [, dependency] of source.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
        if (!dependency.startsWith('./') || !existsSync(resolve(folder, dependency))) {
            throw new Error(`Missing or non-local dependency in ${name}: ${dependency}`);
        }
    }
}
const html = readFileSync(resolve(root, 'resources/html/app.html'), 'utf8');
for (const [, asset] of html.matchAll(/(?:src|href)="(\/(?:js|css)\/[^"?]+)[^"]*"/g)) {
    if (!existsSync(resolve(root, `public${asset}`))) throw new Error(`Missing HTML asset: ${asset}`);
}
if ((html.match(/__PAGE_DATA__/g) || []).length !== 1) throw new Error('Invalid bootstrap data placeholder');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
if (new Set(ids).size !== ids.length) throw new Error('Duplicate ID in the HTML shell');
const css = readFileSync(resolve(root, 'public/css/app.css'), 'utf8');
const defined = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map((match) => match[1]));
for (const [, variable] of css.matchAll(/var\((--[\w-]+)/g)) {
    if (!defined.has(variable)) throw new Error(`Undefined design token: ${variable}`);
}
console.log(`PASS: ${files.length} JavaScript files; local imports, HTML assets/IDs and CSS tokens.`);
