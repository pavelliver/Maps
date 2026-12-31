import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FIRST_YEAR, formatWindow, formatYear, fromSigned, fromTyped } from '../rules/years.ts';
test('there is no year 0', () => {
  assert.equal(fromTyped(1, false) - fromTyped(1, true), 1);
  assert.equal(fromTyped(3, false) - fromTyped(5, true), 7);
  assert.equal(fromSigned(-1), fromTyped(1, true));
  assert.equal(FIRST_YEAR, -499);
  assert.throws(() => fromTyped(0, false));
});
test('years are written for people', () => {
  assert.equal(formatYear(-499), '500 BCE'); assert.equal(formatYear(476), '476 CE'); assert.equal(formatYear(1648), '1648');
  assert.equal(formatWindow(1648, 1659), '1648 to 1659'); assert.equal(formatWindow(-30, -26), '31 to 27 BCE'); assert.equal(formatWindow(0, 1), '1 BCE to 1 CE');
});
