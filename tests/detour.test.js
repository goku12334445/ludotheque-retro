'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const Detour = require('../detour.js');

function render(w, h, background, subject = () => false) {
  const rgba = new Uint8ClampedArray(w * h * 4);
  const expected = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x, p = i * 4, isSubject = subject(x, y);
      const color = isSubject ? [45, 95, 160] : background(x, y);
      rgba[p] = color[0];
      rgba[p + 1] = color[1];
      rgba[p + 2] = color[2];
      rgba[p + 3] = 255;
      expected[i] = isSubject ? 1 : 0;
    }
  }
  return { rgba, expected };
}

function radialBackground(x, y, w, h) {
  const radius = Math.hypot((x - w / 2) / w, (y - h / 2) / h);
  const value = Math.round(245 - 150 * radius);
  return [value, value, value];
}

function controller(x, y) {
  return (
    ((x - 260) / 109) ** 2 + ((y - 183) / 66) ** 2 <= 1
    || ((x - 176) / 47) ** 2 + ((y - 261) / 35) ** 2 <= 1
    || ((x - 344) / 47) ** 2 + ((y - 261) / 35) ** 2 <= 1
  );
}

function assertMaskOverlap(expected, actual, threshold) {
  let intersection = 0, union = 0;
  for (let i = 0; i < expected.length; i++) {
    if (expected[i] || actual[i]) union++;
    if (expected[i] && actual[i]) intersection++;
  }
  assert.ok(intersection / union >= threshold, `expected at least ${threshold * 100}% mask overlap`);
}

test('rejects a radial background when there is no foreground object', () => {
  const w = 520, h = 390;
  const { rgba } = render(w, h, (x, y) => radialBackground(x, y, w, h));

  assert.equal(Detour.detect(rgba, w, h) === null, true);
});

test('keeps a centered object against a uniform background', () => {
  const w = 520, h = 390;
  const { rgba, expected } = render(w, h, () => [245, 245, 245], controller);
  const result = Detour.detect(rgba, w, h);

  assert.ok(result, 'expected a cutout mask');
  assertMaskOverlap(expected, result.mask, 0.9);
});

test('keeps a centered object against a radial background', () => {
  const w = 520, h = 390;
  const { rgba, expected } = render(w, h, (x, y) => radialBackground(x, y, w, h), controller);
  const result = Detour.detect(rgba, w, h);

  assert.ok(result, 'expected a cutout mask');
  assertMaskOverlap(expected, result.mask, 0.9);
});
