import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bunkerGeometry, rockGeometry, ruinGeometry, sandbagGeometry, tentGeometry, treeGeometry, trapGeometry, wireGeometry, wreckGeometry } from './shapes.ts';

test('every obstacle shape builds into one non-empty geometry', () => {
  const builds = { tree: treeGeometry, rock: rockGeometry, wire: wireGeometry, trap: trapGeometry, sandbag: sandbagGeometry, tent: tentGeometry, bunker: bunkerGeometry, wreck: wreckGeometry, ruin: () => ruinGeometry(false), building: () => ruinGeometry(true) };
  for (const [name, make] of Object.entries(builds)) {
    const g = make();
    assert.ok(g.attributes.position.count > 0, name);
  }
});

test('ruin geometry keeps uv coordinates so the brick texture can repeat', () => {
  assert.ok(ruinGeometry(false).attributes.uv.count > 0);
});

import { tankGeometry, turretGeometry, jeepGeometry, heliBodyGeometry, rotorGeometry } from './shapes.ts';

test('every vehicle shape builds into one non-empty geometry', () => {
  for (const [name, make] of Object.entries({ tank: tankGeometry, turret: turretGeometry, jeep: jeepGeometry, heli: heliBodyGeometry, rotor: rotorGeometry })) assert.ok(make().attributes.position.count > 0, name);
});

import { destroyerGeometry, gunboatGeometry, jetGeometry, truckGeometry, apcGeometry, radarDishGeometry, aaGunGeometry } from './shapes.ts';

test('every ship, jet, convoy and air-defence shape builds into one non-empty geometry', () => {
  for (const [name, make] of Object.entries({ destroyer: destroyerGeometry, gunboat: gunboatGeometry, jet: jetGeometry, truck: truckGeometry, apc: apcGeometry, radar: radarDishGeometry, aa: aaGunGeometry })) assert.ok(make().attributes.position.count > 0, name);
});
