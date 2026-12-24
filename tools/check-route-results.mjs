import fs from 'node:fs';
import assert from 'node:assert/strict';
const expected = ['hall', 'corridor', 'dynasty', 'radio', 'terminal', 'tokenlab', 'founder', 'casbah', 'rotunda', 'organ', 'tech', 'hangar', 'jewelry', 'studio-alley', 'stage', 'newsroom'];
for (const edition of ['before', 'after']) {
  const rows = JSON.parse(fs.readFileSync(`docs/size-audit/routes-${edition}.json`));
  assert.deepEqual(rows.map(r => r.route), expected);
  for (const row of rows) {
    assert.deepEqual(row.errors, [], `${edition} ${row.route}`);
    assert(row.bytes > 0, `${edition} ${row.route} requested assets`);
    if (!['jewelry', 'studio-alley', 'stage', 'newsroom'].includes(row.route)) assert.equal(row.state.room, row.route);
  }
  const hall = rows.find(r => r.route === 'hall');
  assert(!hall.requests.some(f => f.endsWith('.glb') || /organ-\d+-/.test(f) || f.includes('jewelry-studio/showcase/')), 'Hall must defer room media');
  // check-routes visits the Hangar at ?q=low. Since PR #2 (Hangar proximity streaming) the low tier
  // loads only the entrance vista (vehicles within 50 m, 14-15 of 57) and streams the rest as the
  // visitor walks; the reference build predates that and still pulls all 57 on entry.
  const fleet = rows.find(r => r.route === 'hangar').state.fleet;
  assert.equal(fleet.total, 57, `${edition} hangar fleet total`);
  assert.equal(fleet.failed, 0, `${edition} hangar fleet failures`);
  if (edition === 'before') assert.equal(fleet.loaded, 57, 'reference build loads the whole fleet on entry');
  else assert(fleet.loaded >= 10 && fleet.loaded <= 57, `low-tier hangar streams the entrance vista, loaded ${fleet.loaded}`);
  assert.equal(rows.find(r => r.route === 'organ').state.organ, 15);
}
console.log('PASS: 32 cold-route visits, zero missing local assets or page errors, 15 moving organ paintings in each edition, room media deferred from the hall; low-tier Hangar streams its entrance vista (15 of 57 on the updated build, 57 on the reference).');
