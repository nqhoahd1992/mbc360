// Is the speaker document still in step with the slides?  npm run presentation:check
//
// The slides live in a Claude artifact (https://claude.ai/artifact/TeCmo3yuwR19QE93DruyWX); docs/presentations/deck/ is a mirror of them (pull it
// again whenever the artifact has been edited — see README.md). This compares the mirror with speaker-doc/reviewed.json, which records the hash
// of each slide at the moment its section of the document was last written or checked. A slide whose hash moved has a section that may now say
// something the slide no longer does.
//
//   node check.mjs                    report; exit 1 when anything needs a look
//   node check.mjs --ack <id> [id…]   record that the section of these slides has been checked against the current slide
//   node check.mjs --ack all          the same, for every slide
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = dirname(here);
// Line endings are normalised so a checkout with CRLF (git autocrlf on Windows) hashes the same as the artifact's LF file.
const sha = (file) => createHash('sha256').update(readFileSync(file, 'utf8').split('\r\n').join('\n')).digest('hex');
const order = JSON.parse(readFileSync(join(root, 'deck', 'deck.json'), 'utf8')).order;
const slideFile = (id) => join(root, 'deck', 'slides', `${id}.html`);
const reviewedPath = join(here, 'reviewed.json');
const reviewed = existsSync(reviewedPath) ? JSON.parse(readFileSync(reviewedPath, 'utf8')) : {};
const notCoveredPath = join(here, 'not-covered.json');
// Slides the owner chose to leave out of the document (id -> why). They are not asked for a section and their changes are not reported.
const notCovered = existsSync(notCoveredPath) ? JSON.parse(readFileSync(notCoveredPath, 'utf8')) : {};
const sections = [...readFileSync(join(here, 'build.py'), 'utf8').matchAll(/\bslide\('([a-z0-9-]+)'/g)].map((m) => m[1]);

const args = process.argv.slice(2);
if (args[0] === '--ack') {
  const ids = args[1] === 'all' ? order.filter((id) => !(id in notCovered)) : args.slice(1);
  if (ids.length === 0) throw new Error('usage: --ack <slide-id …> | --ack all');
  for (const id of ids) {
    if (!order.includes(id)) throw new Error(`"${id}" is not a slide of deck/deck.json`);
    reviewed[id] = sha(slideFile(id));
  }
  for (const id of Object.keys(reviewed)) if (!order.includes(id) || id in notCovered) delete reviewed[id];
  writeFileSync(reviewedPath, `${JSON.stringify(reviewed, null, 2)}\n`);
  console.log(`recorded ${ids.length} slide(s) as checked`);
  process.exit(0);
}

const synced = existsSync(join(root, 'deck', 'SYNCED_VERSION.txt')) ? readFileSync(join(root, 'deck', 'SYNCED_VERSION.txt'), 'utf8').trim() : '(unknown)';
console.log(`Deck mirror: ${synced}`);
console.log('If the slides were edited on the artifact page since then, pull them into docs/presentations/deck/ first (README.md).\n');

const problems = [];
for (const id of order) {
  if (id in notCovered) continue;
  if (!existsSync(slideFile(id))) problems.push(`MISSING FILE   ${id}: in deck.json but deck/slides/${id}.html is not there — re-sync the mirror`);
  else if (!sections.includes(id)) problems.push(`NEW SLIDE      ${id}: no section in speaker-doc/build.py — add one (slide('${id}', …))`);
  else if (!reviewed[id]) problems.push(`NEVER CHECKED  ${id}: its section has not been checked against the slide`);
  else if (reviewed[id] !== sha(slideFile(id))) problems.push(`SLIDE CHANGED  ${id}: the slide changed since its section was written — read both, update the section, then --ack ${id}`);
}
for (const id of Object.keys(notCovered)) if (sections.includes(id)) problems.push(`CONTRADICTION ${id}: listed in not-covered.json but build.py has a section for it — remove one`);
for (const id of sections) if (!order.includes(id)) problems.push(`REMOVED SLIDE  ${id}: the document still has a section for a slide that is no longer in the deck — delete the section`);

if (problems.length === 0) {
  console.log(`OK: ${order.length - Object.keys(notCovered).length} slides with a section, all checked against the current slide (${Object.keys(notCovered).length} left out on purpose: speaker-doc/not-covered.json).`);
} else {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} thing(s) to look at. Then: npm run presentation:doc  (rebuilds the PDF)`);
  process.exit(1);
}
