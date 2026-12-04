// Switches the site's absolute address (used by link previews) in one go.
// Set at launch (2026-12-04): `npm run set-site-url -- https://www.techforgoodorganisers.uk/`
// It rewrites docs/index.html: the marked `<!-- site-url: ... -->` line and
// every URL that starts with the old address.
import { readFileSync, writeFileSync } from 'node:fs';

const next = process.argv[2];
if (!next || !/^https:\/\/\S+\/$/.test(next)) { console.error('Give the new address, starting https:// and ending /'); process.exit(1); }
const file = new URL('../docs/index.html', import.meta.url);
const html = readFileSync(file, 'utf8');
const old = (html.match(/<!-- site-url: (\S+) -->/) || [])[1];
if (!old) { console.error('No <!-- site-url: ... --> line in docs/index.html'); process.exit(1); }
writeFileSync(file, html.split(old).join(next));
console.log(`site address: ${old} -> ${next}`);
