// 1. Import testing utilities

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  segmentParagraph,
  getSpanText,
  correctItalicBoundaries,
  mergeItalicLowercaseContinuations
} = require('../lib/segmentation.cjs');

const {
  validateSpans
} = require('../lib/validation.cjs');


// 2. Create a text-based testing helper

function segmentedText(text) {
  return segmentParagraph(text).map(
    span => getSpanText(text, span)
  );
}


// 3. Test basic sentence segmentation

test('segments ordinary sentences', () => {
  assert.deepEqual(
    segmentedText('Anna spoke. Levin listened.'),
    ['Anna spoke. ', 'Levin listened.']
  );
});

test('accepts an empty paragraph', () => {
  assert.deepEqual(
    segmentParagraph(''),
    []
  );
});

test('preserves a single sentence', () => {
  assert.deepEqual(
    segmentedText('Anna smiled.'),
    ['Anna smiled.']
  );
});

test('recognizes different terminal punctuation', () => {
  assert.deepEqual(
    segmentedText('Anna spoke. Why? How strange!'),
    ['Anna spoke. ', 'Why? ', 'How strange!']
  );
});


// 4. Test grammatical continuations

test('preserves a lowercase reporting clause', () => {
  assert.deepEqual(
    segmentedText('“Why?” she asked.'),
    ['“Why?” she asked.']
  );
});

test('preserves a separate uppercase sentence', () => {
  assert.deepEqual(
    segmentedText('“Why?” Anna turned away.'),
    ['“Why?” ', 'Anna turned away.']
  );
});

test('preserves name abbreviations', () => {
  assert.deepEqual(
    segmentedText('M. Karenin arrived. Anna smiled.'),
    ['M. Karenin arrived. ', 'Anna smiled.']
  );
});


// 5. Test italic boundary correction

test('reattaches a closing italic delimiter', () => {

  const text = '_How strange!_ Anna smiled.';

  const boundary = text.lastIndexOf('_');

  const spans = [
    { start: 0, end: boundary },
    { start: boundary, end: text.length }
  ];

  const corrected = correctItalicBoundaries(
    text,
    spans
  );

  assert.deepEqual(
    corrected.map(span => getSpanText(text, span)),
    ['_How strange!_ ', 'Anna smiled.']
  );
});

test('preserves an opening italic delimiter', () => {

  const text = 'Anna spoke. _How strange!_';

  const boundary = text.indexOf('_');

  const spans = [
    { start: 0, end: boundary },
    { start: boundary, end: text.length }
  ];

  assert.deepEqual(
    correctItalicBoundaries(text, spans),
    spans
  );
});


// 6. Test formatting-aware continuations

test('merges a lowercase continuation after italics', () => {

  const text = '_How strange!_ she thought.';

  const boundary = text.indexOf('she');

  const spans = [
    { start: 0, end: boundary },
    { start: boundary, end: text.length }
  ];

  assert.deepEqual(
    mergeItalicLowercaseContinuations(text, spans),
    [{ start: 0, end: text.length }]
  );
});

test('preserves an uppercase continuation after italics', () => {

  const text = '_How strange!_ Anna smiled.';

  const boundary = text.indexOf('Anna');

  const spans = [
    { start: 0, end: boundary },
    { start: boundary, end: text.length }
  ];

  assert.deepEqual(
    mergeItalicLowercaseContinuations(text, spans),
    spans
  );
});


// 7. Test structural integrity and reconstruction

test('produces structurally valid spans', () => {

  const text =
    '“Why?” she asked. M. Karenin turned away.';

  assert.equal(
    validateSpans(text, segmentParagraph(text)),
    true
  );
});

test('preserves every character and formatting marker', () => {

  const text =
    'Anna spoke. _How strange!_ Levin listened.';

  assert.equal(
    segmentedText(text).join(''),
    text
  );
});