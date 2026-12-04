// 1. Calculate the intersection of two text spans

function intersectTextSpans(a, b) {

  const start = Math.max(a.start, b.start);
  const end = Math.min(a.end, b.end);

  if (start >= end) {
    return null;
  }

  return {
    start,
    end,
    length: end - start
  };
}


// 2. Classify sentence-quotation relationships

function classifySentenceQuotationRelationship(
  sentence,
  quotation
) {

  const intersection = intersectTextSpans(
    sentence,
    quotation
  );

  if (!intersection) {
    return 'outside';
  }

  if (
    sentence.start === quotation.start &&
    sentence.end === quotation.end
  ) {
    return 'coextensive';
  }

  if (
    sentence.start >= quotation.start &&
    sentence.end <= quotation.end
  ) {
    return 'sentence-contained';
  }

  if (
    quotation.start >= sentence.start &&
    quotation.end <= sentence.end
  ) {
    return 'quotation-contained';
  }

  if (quotation.start > sentence.start) {
    return 'quotation-begins-inside';
  }

  return 'quotation-ends-inside';
}


// 3. Export shared interval functions

module.exports = {
  intersectTextSpans,
  classifySentenceQuotationRelationship
};