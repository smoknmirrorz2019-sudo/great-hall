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
  const fleet = rows.find(r => r.route === 'hangar').state.fleet;
  assert.equal(fleet.total, 57); assert.equal(fleet.loaded, 57); assert.equal(fleet.failed, 0);
  assert.equal(rows.find(r => r.route === 'organ').state.organ, 15);
}
console.log('PASS: 32 cold-route visits, zero missing local assets or page errors, 57 vehicles and 15 moving organ paintings in each edition, room media deferred from the hall.');
