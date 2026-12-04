// 1. Create our sentence segmenter

const segmenter = new Intl.Segmenter('en', {
  granularity: 'sentence'
});

// 3. Represent sentences as character spans

function segmentWithSpans(text) {
  return Array.from(
    segmenter.segment(text),
    item => ({
      start: item.index,
      end: item.index + item.segment.length
    })
  );
}

// 4. Retrieve the text associated with a span

function getSpanText(text, span) {
  return text.slice(span.start, span.end);
}

// 13. Create a reusable span correction function

function mergeLowercaseContinuations(
  text,
  punctuationPattern
) {
  const spans = segmentWithSpans(text);
  const correctedSpans = [];

  for (const span of spans) {
    const previousSpan =
      correctedSpans[correctedSpans.length - 1];

    const currentText =
      getSpanText(text, span).trim();

    const previousText = previousSpan
      ? getSpanText(text, previousSpan).trim()
      : '';

    const followsPunctuation =
      punctuationPattern.test(previousText);

    const startsWithLowercase =
      /^\p{Ll}/u.test(currentText);

    if (
      previousSpan &&
      followsPunctuation &&
      startsWithLowercase
    ) {
      correctedSpans[correctedSpans.length - 1] = {
        start: previousSpan.start,
        end: span.end
      };
    } else {
      correctedSpans.push({ ...span });
    }
  }

  return correctedSpans;
}

// 14. Define segmentation variants using shared logic

function segmentWithSpanV1Refactored(text) {
  return mergeLowercaseContinuations(
    text,
    /[.!?…][”"]$/
  );
}

function segmentWithSpanV2(text) {
  return mergeLowercaseContinuations(
    text,
    /[.!?…][”"]?$/
  );
}

// 17. Define span-based Hybrid V3

const nameAbbreviations = new Set([
  'St.',
  'Mlle.',
  'M.',
  'Mr.'
]);

function segmentWithSpanV3(text) {
  const spans = segmentWithSpanV2(text);
  const correctedSpans = [];

  for (const span of spans) {
    const previousSpan =
      correctedSpans[correctedSpans.length - 1];

    const currentText =
      getSpanText(text, span).trim();

    const previousText = previousSpan
      ? getSpanText(text, previousSpan).trim()
      : '';

    const match =
      previousText.match(/\b(\p{L}{1,5})\.$/u);

    const endsWithNameAbbreviation =
      match && nameAbbreviations.has(match[1] + '.');

    const startsWithUppercase =
      /^\p{Lu}/u.test(currentText);

    if (
      previousSpan &&
      endsWithNameAbbreviation &&
      startsWithUppercase
    ) {
      correctedSpans[correctedSpans.length - 1] = {
        start: previousSpan.start,
        end: span.end
      };
    } else {
      correctedSpans.push({ ...span });
    }
  }

  return correctedSpans;
}

// 26. Correct misplaced closing italic delimiters

function correctItalicBoundaries(text, spans) {
  const correctedSpans = [];

  for (const span of spans) {
    const previousSpan =
      correctedSpans[correctedSpans.length - 1];

    const currentText = getSpanText(text, span);

    if (
      !previousSpan ||
      !currentText.trimStart().startsWith('_')
    ) {
      correctedSpans.push({ ...span });
      continue;
    }

    const underscoreOffset =
      span.start + currentText.indexOf('_');

    const precedingUnderscores =
      (text.slice(0, underscoreOffset).match(/_/g) || [])
        .length;

    const isClosingDelimiter =
      precedingUnderscores % 2 !== 0;

    if (!isClosingDelimiter) {
      correctedSpans.push({ ...span });
      continue;
    }

    const closingPrefix =
      currentText.match(/^\s*_[”"’»]*\s*/u);

    const newBoundary =
      span.start + closingPrefix[0].length;

    // Extend the preceding span
    correctedSpans[correctedSpans.length - 1] = {
      start: previousSpan.start,
      end: newBoundary
    };

    // Retain any remaining content
    if (newBoundary < span.end) {
      correctedSpans.push({
        start: newBoundary,
        end: span.end
      });
    }
  }

  return correctedSpans;
}

// 31. Merge formatting-aware lowercase continuations

function mergeItalicLowercaseContinuations(text, spans) {
  const correctedSpans = [];

  for (const span of spans) {
    const previousSpan =
      correctedSpans[correctedSpans.length - 1];

    const currentText =
      getSpanText(text, span).trim();

    const previousText = previousSpan
      ? getSpanText(text, previousSpan).trim()
      : '';

    // Identify punctuation with a trailing italic delimiter
    const endsWithItalicPunctuation =
      /[.!?…](?:_[”"]?|[”"]_)$/u.test(previousText);

    // Remove the formatting marker for analysis only
    const analyticalText =
      previousText.replace(/_(?=[”"]?$)/u, '');

    const followsPunctuation =
      /[.!?…][”"]?$/.test(analyticalText);

    const startsWithLowercase =
      /^\p{Ll}/u.test(currentText);

    if (
      previousSpan &&
      endsWithItalicPunctuation &&
      followsPunctuation &&
      startsWithLowercase
    ) {
      correctedSpans[correctedSpans.length - 1] = {
        start: previousSpan.start,
        end: span.end
      };
    } else {
      correctedSpans.push({ ...span });
    }
  }

  return correctedSpans;
}

// Segment a normalized paragraph using the complete
// grammatical segmentation pipeline.

function segmentParagraph(text) {

  const grammaticalSpans =
    segmentWithSpanV3(text);

  const italicCorrectedSpans =
    correctItalicBoundaries(
      text,
      grammaticalSpans
    );

  const formattingAwareSpans =
    mergeItalicLowercaseContinuations(
      text,
      italicCorrectedSpans
    );

  return formattingAwareSpans;
}

// Export reusable segmentation functions

module.exports = {
  segmentWithSpans,
  getSpanText,
  mergeLowercaseContinuations,
  segmentWithSpanV1Refactored,
  segmentWithSpanV2,
  segmentWithSpanV3,
  correctItalicBoundaries,
  mergeItalicLowercaseContinuations,
  segmentParagraph
};