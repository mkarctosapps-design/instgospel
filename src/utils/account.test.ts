import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluatePasswordStrength,
  isDeleteConfirmationInputReady,
  isSafeImageSource,
  normalizeHandle,
  validateEmail,
  validateHandle,
  validateSignupForm,
} from './account';

test('normalizeHandle lowercases and prefixes @ cleanly', () => {
  assert.equal(normalizeHandle('  Marina.Sec '), '@marina.sec');
  assert.equal(normalizeHandle('@Lucas_Dev'), '@lucas_dev');
  assert.equal(normalizeHandle('   '), '');
});

test('validateHandle enforces length and safe characters', () => {
  assert.equal(validateHandle('ab').valid, false);
  assert.equal(validateHandle('@marina!sec').valid, false);
  assert.equal(validateHandle('marina..sec').valid, false);
  const ok = validateHandle('marina.sec');
  assert.equal(ok.valid, true);
  assert.equal(ok.normalized, '@marina.sec');
});

test('validateEmail accepts standard emails and rejects malformed ones', () => {
  assert.equal(validateEmail('USER@Example.COM ').valid, true);
  assert.equal(validateEmail('USER@Example.COM ').normalized, 'user@example.com');
  assert.equal(validateEmail('invalid-email').valid, false);
  assert.equal(validateEmail('').valid, false);
});

test('evaluatePasswordStrength scores weak through excellent passwords', () => {
  assert.equal(evaluatePasswordStrength('').score, 0);
  assert.equal(evaluatePasswordStrength('abc').score, 1);
  assert.equal(evaluatePasswordStrength('abcdefgh').score, 1);
  assert.equal(evaluatePasswordStrength('Abcdefgh1').score, 3);
  assert.equal(evaluatePasswordStrength('Abcdefgh1!@#').score, 4);
});

test('validateSignupForm detects missing fields and passes valid payload', () => {
  const invalid = validateSignupForm({
    fullName: 'A',
    handle: 'x',
    email: 'bad',
    password: '123',
    acceptedTerms: false,
  });
  assert.ok(invalid.fullName);
  assert.ok(invalid.handle);
  assert.ok(invalid.email);
  assert.ok(invalid.password);
  assert.ok(invalid.acceptedTerms);

  const valid = validateSignupForm({
    fullName: 'Marina Costa',
    handle: 'marina.costa',
    email: 'marina@cipher.app',
    password: 'StrongPassword#2026',
    acceptedTerms: true,
  });
  assert.deepEqual(valid, {});
});

test('isDeleteConfirmationInputReady accepts EXCLUIR or password-length confirmation', () => {
  assert.equal(isDeleteConfirmationInputReady(''), false);
  assert.equal(isDeleteConfirmationInputReady('excluir'), true);
  assert.equal(isDeleteConfirmationInputReady('EXCLUIR'), true);
  assert.equal(isDeleteConfirmationInputReady('short'), false);
  assert.equal(isDeleteConfirmationInputReady('MinhaSenhaSegura1'), true);
});

test('isSafeImageSource blocks javascript: and SVG XSS data URLs while allowing safe images', () => {
  assert.equal(isSafeImageSource('javascript:alert(1)'), false);
  assert.equal(isSafeImageSource('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isSafeImageSource('/src/assets/images/avatar_user_1797272051578.jpg'), true);
  assert.equal(isSafeImageSource('data:image/png;base64,iVBORw0KGgo='), true);
});
