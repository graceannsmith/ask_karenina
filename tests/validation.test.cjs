// 1. Import testing utilities

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  validateSpans
} = require('../lib/validation.cjs');


// 2. Validate complete spans

test('accepts a single complete span', () => {
  assert.equal(
    validateSpans('Anna', [
      { start: 0, end: 4 }
    ]),
    true
  );
});

test('accepts multiple contiguous spans', () => {
  assert.equal(
    validateSpans('Anna spoke.', [
      { start: 0, end: 5 },
      { start: 5, end: 11 }
    ]),
    true
  );
});


// 3. Validate empty input

test('accepts empty text with no spans', () => {
  assert.equal(
    validateSpans('', []),
    true
  );
});

test('rejects nonempty text with no spans', () => {
  assert.equal(
    validateSpans('Anna', []),
    false
  );
});


// 4. Validate corpus coverage

test('rejects missing initial text', () => {
  assert.equal(
    validateSpans('Anna', [
      { start: 1, end: 4 }
    ]),
    false
  );
});

test('rejects missing final text', () => {
  assert.equal(
    validateSpans('Anna', [
      { start: 0, end: 3 }
    ]),
    false
  );
});


// 5. Validate span continuity

test('rejects gaps between spans', () => {
  assert.equal(
    validateSpans('Anna spoke.', [
      { start: 0, end: 4 },
      { start: 6, end: 11 }
    ]),
    false
  );
});

test('rejects overlapping spans', () => {
  assert.equal(
    validateSpans('Anna spoke.', [
      { start: 0, end: 7 },
      { start: 5, end: 11 }
    ]),
    false
  );
});


// 6. Validate individual span boundaries

test('rejects zero-length spans', () => {
  assert.equal(
    validateSpans('Anna', [
      { start: 0, end: 0 },
      { start: 0, end: 4 }
    ]),
    false
  );
});

test('rejects fractional offsets', () => {
  assert.equal(
    validateSpans('Anna', [
      { start: 0, end: 1.5 },
      { start: 1.5, end: 4 }
    ]),
    false
  );
});

test('rejects reversed spans', () => {
  assert.equal(
    validateSpans('Anna', [
      { start: 0, end: 3 },
      { start: 3, end: 2 },
      { start: 2, end: 4 }
    ]),
    false
  );
});

test('rejects out-of-bounds offsets', () => {
  assert.equal(
    validateSpans('Anna', [
      { start: 0, end: 5 },
      { start: 5, end: 4 }
    ]),
    false
  );
});


// 7. Validate UTF-16 offset conventions

test('accepts UTF-16 character offsets', () => {
  const text = 'A😀B';

  assert.equal(text.length, 4);

  assert.equal(
    validateSpans(text, [
      { start: 0, end: 1 },
      { start: 1, end: 3 },
      { start: 3, end: 4 }
    ]),
    true
  );
});