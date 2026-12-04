// 1. Import testing utilities

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  intersectTextSpans,
  classifySentenceQuotationRelationship
} = require('../lib/intervals.cjs');


// 2. Test interval intersections

test('calculates a partial intersection', () => {
  assert.deepEqual(
    intersectTextSpans(
      { start: 0, end: 10 },
      { start: 5, end: 15 }
    ),
    { start: 5, end: 10, length: 5 }
  );
});

test('calculates a contained intersection', () => {
  assert.deepEqual(
    intersectTextSpans(
      { start: 0, end: 20 },
      { start: 5, end: 10 }
    ),
    { start: 5, end: 10, length: 5 }
  );
});

test('calculates an identical intersection', () => {
  assert.deepEqual(
    intersectTextSpans(
      { start: 0, end: 10 },
      { start: 0, end: 10 }
    ),
    { start: 0, end: 10, length: 10 }
  );
});

test('returns null for disjoint intervals', () => {
  assert.equal(
    intersectTextSpans(
      { start: 0, end: 5 },
      { start: 10, end: 15 }
    ),
    null
  );
});

test('returns null for touching intervals', () => {
  assert.equal(
    intersectTextSpans(
      { start: 0, end: 5 },
      { start: 5, end: 10 }
    ),
    null
  );
});

test('intersection is independent of argument order', () => {

  const a = { start: 0, end: 10 };
  const b = { start: 5, end: 15 };

  assert.deepEqual(
    intersectTextSpans(a, b),
    intersectTextSpans(b, a)
  );
});


// 3. Test sentence-quotation relationships

test('classifies an outside quotation', () => {
  assert.equal(
    classifySentenceQuotationRelationship(
      { start: 0, end: 5 },
      { start: 10, end: 15 }
    ),
    'outside'
  );
});

test('classifies touching spans as outside', () => {
  assert.equal(
    classifySentenceQuotationRelationship(
      { start: 0, end: 5 },
      { start: 5, end: 10 }
    ),
    'outside'
  );
});

test('classifies coextensive spans', () => {
  assert.equal(
    classifySentenceQuotationRelationship(
      { start: 0, end: 10 },
      { start: 0, end: 10 }
    ),
    'coextensive'
  );
});

test('classifies a contained sentence', () => {
  assert.equal(
    classifySentenceQuotationRelationship(
      { start: 5, end: 10 },
      { start: 0, end: 15 }
    ),
    'sentence-contained'
  );
});

test('classifies a contained quotation', () => {
  assert.equal(
    classifySentenceQuotationRelationship(
      { start: 0, end: 15 },
      { start: 5, end: 10 }
    ),
    'quotation-contained'
  );
});

test('classifies a quotation beginning inside', () => {
  assert.equal(
    classifySentenceQuotationRelationship(
      { start: 0, end: 10 },
      { start: 5, end: 15 }
    ),
    'quotation-begins-inside'
  );
});

test('classifies a quotation ending inside', () => {
  assert.equal(
    classifySentenceQuotationRelationship(
      { start: 5, end: 15 },
      { start: 0, end: 10 }
    ),
    'quotation-ends-inside'
  );
});


// 4. Test shared boundary conditions

test('recognizes containment with a shared start', () => {
  assert.equal(
    classifySentenceQuotationRelationship(
      { start: 0, end: 5 },
      { start: 0, end: 10 }
    ),
    'sentence-contained'
  );
});

test('recognizes containment with a shared end', () => {
  assert.equal(
    classifySentenceQuotationRelationship(
      { start: 0, end: 10 },
      { start: 5, end: 10 }
    ),
    'quotation-contained'
  );
});