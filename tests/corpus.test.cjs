// 1. Import testing utilities

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  paragraphKey
} = require('../lib/corpus.cjs');


// 2. Validate paragraph identifiers

test('constructs a paragraph identifier', () => {
  assert.equal(
    paragraphKey({
      part: 4,
      chapter: 6,
      paragraph: 9
    }),
    '4:6:9'
  );
});

test('supports multidigit location values', () => {
  assert.equal(
    paragraphKey({
      part: 7,
      chapter: 25,
      paragraph: 65
    }),
    '7:25:65'
  );
});

test('ignores unrelated paragraph properties', () => {
  assert.equal(
    paragraphKey({
      part: 1,
      chapter: 2,
      paragraph: 3,
      text: 'Anna spoke.',
      spans: []
    }),
    '1:2:3'
  );
});


// 3. Validate location identity

test('distinguishes different paragraphs', () => {
  assert.notEqual(
    paragraphKey({
      part: 1,
      chapter: 2,
      paragraph: 3
    }),
    paragraphKey({
      part: 1,
      chapter: 2,
      paragraph: 4
    })
  );
});

test('distinguishes different chapters', () => {
  assert.notEqual(
    paragraphKey({
      part: 1,
      chapter: 2,
      paragraph: 3
    }),
    paragraphKey({
      part: 1,
      chapter: 3,
      paragraph: 3
    })
  );
});

test('distinguishes different parts', () => {
  assert.notEqual(
    paragraphKey({
      part: 1,
      chapter: 2,
      paragraph: 3
    }),
    paragraphKey({
      part: 2,
      chapter: 2,
      paragraph: 3
    })
  );
});