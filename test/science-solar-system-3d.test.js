import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const runtimePath = path.resolve(here, '../assets/js/science-solar-system-3d-v1.js');
const source = fs.existsSync(runtimePath) ? fs.readFileSync(runtimePath, 'utf8') : '';
const sandbox = { window: {}, Math, Number, Object, Array };
vm.runInNewContext(source || 'window.PennySolarSystem3D = undefined;', sandbox, {
  filename: 'science-solar-system-3d-v1.js'
});
const api = sandbox.window.PennySolarSystem3D;

test('solar system model contains all eight planets with sourced mean orbital values', () => {
  assert.ok(api, 'solar system lab module must be available');
  assert.deepEqual(Array.from(api.planets, planet => planet.id), [
    'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'
  ]);
  for (const planet of api.planets) {
    assert.ok(Number.isFinite(planet.orbitAu) && planet.orbitAu > 0);
    assert.ok(Number.isFinite(planet.periodDays) && planet.periodDays > 0);
    assert.ok(Number.isFinite(planet.meanRadiusKm) && planet.meanRadiusKm > 0);
    assert.ok(planet.nameZh && planet.nameEn);
  }
  assert.equal(api.planets.find(planet => planet.id === 'earth').orbitAu, 1);
  assert.ok(Math.abs(api.planets.find(planet => planet.id === 'earth').periodDays - 365.256) < 0.01);
});

test('orbital position is deterministic and returns to the same phase after one orbital period', () => {
  assert.ok(api && typeof api.positionAt === 'function');
  const earth = api.planets.find(planet => planet.id === 'earth');
  const first = api.positionAt('earth', 0);
  const afterOneOrbit = api.positionAt('earth', earth.periodDays);
  for (const key of ['x', 'y', 'z']) {
    assert.ok(Number.isFinite(first[key]));
    assert.ok(Math.abs(first[key] - afterOneOrbit[key]) < 1e-8);
  }
  const quarterOrbit = api.positionAt('earth', earth.periodDays / 4);
  assert.ok(Math.abs(first.z - quarterOrbit.z) > 0.1);
});

test('solar system launch card explains the pedagogical scale and launch affordance', () => {
  assert.ok(api && typeof api.renderLaunchCard === 'function');
  const html = api.renderLaunchCard();
  assert.match(html, /太阳系三维轨道实验室/);
  assert.match(html, /开启三维实验/);
  assert.match(html, /不按真实尺寸比例/);
  assert.match(html, /轨道半径经过教学压缩/);
  assert.match(html, /aria-label/);
});

test('scene runtime has a single renderer lifecycle, reduced-motion handling and 2D fallback', () => {
  assert.ok(api);
  assert.match(source, /THREE_VERSION\s*=\s*'0\.187\.0'/);
  assert.match(source, /prefers-reduced-motion/);
  assert.match(source, /webgl|WebGL/i);
  assert.match(source, /2D|canvas/i);
  assert.match(source, /dispose/);
  assert.match(source, /visibilitychange/);
});
