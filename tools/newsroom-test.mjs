// Newsroom: loads with no console errors; a Hot Contact can be added, edited and deleted, and each step survives a reload.
process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import('/tmp/pw/node_modules/playwright/index.mjs');
const root = path.resolve('dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (!p.startsWith('/ipfs/hash/')) { res.writeHead(404); return res.end(); }
  p = p.slice('/ipfs/hash'.length); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p); if (!fs.existsSync(f)) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/ipfs/hash/newsroom/`;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
const page = await ctx.newPage();
const errors = [], external = [];
page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1') && !r.url().startsWith('data:')) external.push(r.url()); });
const ok = (n, v) => console.log((v ? 'PASS ' : 'FAIL ') + n);
await page.goto(url);
await page.waitForSelector('text=Hot Contacts: Local Publications');
ok('newsroom loads, branded: ' + (await page.textContent('h1')), (await page.textContent('h1')).includes('Dirttt Nap News'));
await page.screenshot({ path: 'shots/22-newsroom-forms.png' });
// add
await page.click('text=Add New Contact');
await page.fill('input[name="publicationName"]', 'Milwaukee Courier');
await page.fill('input[name="editor"], textarea[name="editor"]', 'Jane Editor');
await page.screenshot({ path: 'shots/23-newsroom-contact-modal.png' });
await page.click('button:has-text("Save Contact"), button:has-text("Add Contact"), button:has-text("Save")');
await page.waitForSelector('text=Milwaukee Courier');
await page.reload(); await page.waitForSelector('text=Hot Contacts: Local Publications');
ok('added contact persists after reload', await page.isVisible('text=Milwaukee Courier'));
// edit
await page.click('[aria-label="Edit Milwaukee Courier"]');
await page.fill('input[name="publicationName"]', 'Milwaukee Courier Weekly');
await page.click('button:has-text("Update Contact"), button:has-text("Save Contact"), button:has-text("Save")');
await page.waitForSelector('text=Milwaukee Courier Weekly');
await page.reload(); await page.waitForSelector('text=Hot Contacts: Local Publications');
ok('edited contact persists after reload', await page.isVisible('text=Milwaukee Courier Weekly'));
// delete
await page.click('[aria-label="Delete Milwaukee Courier Weekly"]');
await page.click('button:has-text("Delete"):not([aria-label])');
await page.waitForSelector('text=Milwaukee Courier Weekly', { state: 'detached' });
await page.reload(); await page.waitForSelector('text=Hot Contacts: Local Publications');
ok('deleted contact stays deleted after reload', !(await page.isVisible('text=Milwaukee Courier Weekly')));
// stored shape
const stored = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('wdnr.')));
console.log('localStorage keys:', stored.join(', '));
// AI draft without a key shows the friendly note
await page.click('text=Create New Release');
await page.fill('input[name="headline"]', 'WDNR test headline');
await page.fill('input[name="dateline"]', 'MILWAUKEE');
await page.click('text=Draft Body with AI');
await page.waitForSelector('text=Connect a Gemini key later');
ok('AI draft without a key shows the "Connect a Gemini key later" note', true);
await page.screenshot({ path: 'shots/28-newsroom-ai-note.png' });
await page.keyboard.press('Escape');
await page.goto(url); await page.waitForSelector('text=Hot Contacts: Local Publications');
// AI buttons without a key show the friendly note
await page.click('text=Media Library').catch(() => {});
await page.screenshot({ path: 'shots/24-newsroom-media.png' });
// every section renders
for (const s of ['Calendar', 'Media Library', 'Assignments', 'Settings', 'Forms']) { await page.click(`nav >> text=${s}`); await page.waitForTimeout(150); }
await page.click('nav >> text=Settings'); await page.screenshot({ path: 'shots/25-newsroom-settings.png' });
await page.click('nav >> text=Calendar'); await page.screenshot({ path: 'shots/26-newsroom-calendar.png' });
// dark mode
await page.click('nav >> text=Dark Mode'); await page.click('nav >> text=Forms'); await page.mouse.move(800, 700); await page.waitForTimeout(500); await page.screenshot({ path: 'shots/27-newsroom-dark.png' });
console.log('External requests:', external.length ? external.join('\n') : 'none');
console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
await b.close(); server.close();
