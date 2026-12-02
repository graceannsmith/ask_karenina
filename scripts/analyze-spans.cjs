
const parts = require('./prepare-book.cjs');

// 1. Create our sentence segmenter

const segmenter = new Intl.Segmenter('en', {
  granularity: 'sentence'
});

// 2. Create a flat collection of paragraphs

const allParagraphs = parts.flatMap(part =>
  part.chapters.flatMap(chapter =>
    chapter.paragraphs.map(paragraph => ({
      part: part.number,
      chapter: chapter.number,
      paragraph: paragraph.number,
      text: paragraph.normalizedText
    }))
  )
);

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

// 5. Segment the entire corpus

const spanParagraphs = allParagraphs.map(paragraph => ({
  ...paragraph,
  spans: segmentWithSpans(paragraph.text)
}));

// 6. Count the spans

const totalSpans = spanParagraphs.reduce(
  (total, paragraph) => total + paragraph.spans.length,
  0
);

// 7. Validate exact reconstruction

const reconstructionMismatches = spanParagraphs.filter(
  paragraph => {
    const reconstructed = paragraph.spans
      .map(span => getSpanText(paragraph.text, span))
      .join('');

    return reconstructed !== paragraph.text;
  }
);

// 8. Display corpus-wide results

console.log('Total paragraphs:', spanParagraphs.length);
console.log('Total spans:', totalSpans);

console.log(
  'Reconstruction mismatches:',
  reconstructionMismatches.length
);

// 9. Inspect our italicized example

const example = spanParagraphs.find(
  paragraph =>
    paragraph.part === 1 &&
    paragraph.chapter === 17 &&
    paragraph.paragraph === 13
);

console.log('\nOriginal paragraph:');
console.log(example.text);

console.log('\nSentence spans:');
console.dir(example.spans, { depth: null });

console.log('\nRetrieved text:');

console.dir(
  example.spans.map(span => ({
    ...span,
    text: getSpanText(example.text, span)
  })),
  { depth: null }
);


// 10. Define span-based Hybrid V1

function segmentWithSpanV1(text) {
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

    const followsQuotedPunctuation =
      /[.!?…][”"]$/.test(previousText);

    const startsWithLowercase =
      /^\p{Ll}/u.test(currentText);

    if (
      previousSpan &&
      followsQuotedPunctuation &&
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


// 11. Evaluate span-based Hybrid V1

const spanV1Paragraphs = spanParagraphs.map(paragraph => ({
  ...paragraph,
  spansV1: segmentWithSpanV1(paragraph.text)
}));

const totalSpansV1 = spanV1Paragraphs.reduce(
  (total, paragraph) =>
    total + paragraph.spansV1.length,
  0
);

const affectedV1Paragraphs = spanV1Paragraphs.filter(
  paragraph =>
    paragraph.spans.length !== paragraph.spansV1.length
);

const reconstructionMismatchesV1 =
  spanV1Paragraphs.filter(paragraph => {
    const reconstructed = paragraph.spansV1
      .map(span => getSpanText(paragraph.text, span))
      .join('');

    return reconstructed !== paragraph.text;
  });

console.log('\nSpan-based Hybrid V1 results:\n');

console.table([
  {
    method: 'Original spans',
    segments: totalSpans,
    mismatches: reconstructionMismatches.length
  },
  {
    method: 'Span Hybrid V1',
    segments: totalSpansV1,
    mismatches: reconstructionMismatchesV1.length
  }
]);

console.log(
  'Boundaries removed:',
  totalSpans - totalSpansV1
);

console.log(
  'Paragraphs affected:',
  affectedV1Paragraphs.length
);

// 12. Inspect the first span-based V1 correction

const firstV1Example = affectedV1Paragraphs[0];

if (firstV1Example) {
  console.log('\nFirst corrected paragraph:');

  console.log(
    `Part ${firstV1Example.part}, ` +
    `Chapter ${firstV1Example.chapter}, ` +
    `Paragraph ${firstV1Example.paragraph}`
  );

  console.log('\nOriginal spans:');

  console.dir(
    firstV1Example.spans.map(span => ({
      ...span,
      text: getSpanText(firstV1Example.text, span)
    })),
    { depth: null }
  );

  console.log('\nCorrected spans:');

  console.dir(
    firstV1Example.spansV1.map(span => ({
      ...span,
      text: getSpanText(firstV1Example.text, span)
    })),
    { depth: null }
  );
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


// 15. Validate refactored Hybrid V1

const refactoringMismatches = spanV1Paragraphs.filter(
  paragraph => {
    const refactoredSpans =
      segmentWithSpanV1Refactored(paragraph.text);

    return (
      JSON.stringify(paragraph.spansV1) !==
      JSON.stringify(refactoredSpans)
    );
  }
);

console.log('\nV1 refactoring validation:');

console.log(
  'Paragraphs with different spans:',
  refactoringMismatches.length
);


// 16. Evaluate span-based Hybrid V2

const spanV2Paragraphs = spanV1Paragraphs.map(
  paragraph => ({
    ...paragraph,
    spansV2: segmentWithSpanV2(paragraph.text)
  })
);

const totalSpansV2 = spanV2Paragraphs.reduce(
  (total, paragraph) =>
    total + paragraph.spansV2.length,
  0
);

const affectedV2Paragraphs = spanV2Paragraphs.filter(
  paragraph =>
    paragraph.spansV1.length !==
    paragraph.spansV2.length
);

const reconstructionMismatchesV2 =
  spanV2Paragraphs.filter(paragraph => {
    const reconstructed = paragraph.spansV2
      .map(span => getSpanText(paragraph.text, span))
      .join('');

    return reconstructed !== paragraph.text;
  });

console.log('\nSpan-based Hybrid V2 results:\n');

console.table([
  {
    method: 'Original spans',
    segments: totalSpans,
    mismatches: reconstructionMismatches.length
  },
  {
    method: 'Span Hybrid V1',
    segments: totalSpansV1,
    mismatches: reconstructionMismatchesV1.length
  },
  {
    method: 'Span Hybrid V2',
    segments: totalSpansV2,
    mismatches: reconstructionMismatchesV2.length
  }
]);

console.log(
  'Additional boundaries removed:',
  totalSpansV1 - totalSpansV2
);

console.log(
  'Additional paragraphs affected:',
  affectedV2Paragraphs.length
);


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


// 18. Evaluate span-based Hybrid V3

const spanV3Paragraphs = spanV2Paragraphs.map(
  paragraph => ({
    ...paragraph,
    spansV3: segmentWithSpanV3(paragraph.text)
  })
);

const totalSpansV3 = spanV3Paragraphs.reduce(
  (total, paragraph) =>
    total + paragraph.spansV3.length,
  0
);

const affectedV3Paragraphs = spanV3Paragraphs.filter(
  paragraph =>
    paragraph.spansV2.length !==
    paragraph.spansV3.length
);

const reconstructionMismatchesV3 =
  spanV3Paragraphs.filter(paragraph => {
    const reconstructed = paragraph.spansV3
      .map(span => getSpanText(paragraph.text, span))
      .join('');

    return reconstructed !== paragraph.text;
  });

console.log('\nSpan-based Hybrid V3 results:\n');

console.table([
  {
    method: 'Original spans',
    segments: totalSpans,
    mismatches: reconstructionMismatches.length
  },
  {
    method: 'Span Hybrid V1',
    segments: totalSpansV1,
    mismatches: reconstructionMismatchesV1.length
  },
  {
    method: 'Span Hybrid V2',
    segments: totalSpansV2,
    mismatches: reconstructionMismatchesV2.length
  },
  {
    method: 'Span Hybrid V3',
    segments: totalSpansV3,
    mismatches: reconstructionMismatchesV3.length
  }
]);

console.log(
  'Abbreviation boundaries removed:',
  totalSpansV2 - totalSpansV3
);

console.log(
  'Paragraphs affected by abbreviations:',
  affectedV3Paragraphs.length
);


// 19. Inspect removed abbreviation boundaries

console.log('\nRemoved abbreviation boundaries:\n');

for (const paragraph of affectedV3Paragraphs) {
  const retainedBoundaries = new Set(
    paragraph.spansV3.map(span => span.end)
  );

  for (let i = 0; i < paragraph.spansV2.length - 1; i++) {
    const previousSpan = paragraph.spansV2[i];
    const currentSpan = paragraph.spansV2[i + 1];

    if (!retainedBoundaries.has(previousSpan.end)) {
      const previousText =
        getSpanText(paragraph.text, previousSpan);

      const currentText =
        getSpanText(paragraph.text, currentSpan);

      console.log(
        `Part ${paragraph.part}, ` +
        `Chapter ${paragraph.chapter}, ` +
        `Paragraph ${paragraph.paragraph}`
      );

      console.log(
        previousText.trimEnd().slice(-60) +
        ' | ' +
        currentText.trimStart().slice(0, 60)
      );

      console.log(
        'Removed boundary at offset:',
        previousSpan.end
      );

      console.log('');
    }
  }
}


// 20. Validate the structural integrity of spans

function validateSpans(text, spans) {
  if (spans.length === 0) {
    return text.length === 0;
  }

  if (spans[0].start !== 0) {
    return false;
  }

  if (spans[spans.length - 1].end !== text.length) {
    return false;
  }

  for (let i = 0; i < spans.length; i++) {
    const span = spans[i];

    if (
      !Number.isInteger(span.start) ||
      !Number.isInteger(span.end)
    ) {
      return false;
    }

    if (
      span.start < 0 ||
      span.end > text.length ||
      span.start >= span.end
    ) {
      return false;
    }

    if (
      i > 0 &&
      spans[i - 1].end !== span.start
    ) {
      return false;
    }
  }

  return true;
}


// 21. Validate every segmentation method

const spanMethods = [
  { name: 'Original spans', key: 'spans' },
  { name: 'Span Hybrid V1', key: 'spansV1' },
  { name: 'Span Hybrid V2', key: 'spansV2' },
  { name: 'Span Hybrid V3', key: 'spansV3' }
];

const structuralValidation = spanMethods.map(method => {
  const invalidParagraphs = spanV3Paragraphs.filter(
    paragraph =>
      !validateSpans(
        paragraph.text,
        paragraph[method.key]
      )
  );

  return {
    method: method.name,
    paragraphs: spanV3Paragraphs.length,
    invalid: invalidParagraphs.length
  };
});

console.log('\nStructural span validation:\n');
console.table(structuralValidation);


// 22. Investigate boundaries preceding underscores

const underscoreBoundaries = [];

for (const paragraph of spanV3Paragraphs) {
  for (let i = 1; i < paragraph.spansV3.length; i++) {
    const previousSpan = paragraph.spansV3[i - 1];
    const currentSpan = paragraph.spansV3[i];

    const previousText =
      getSpanText(paragraph.text, previousSpan);

    const currentText =
      getSpanText(paragraph.text, currentSpan);

    if (currentText.trimStart().startsWith('_')) {
      underscoreBoundaries.push({
        part: paragraph.part,
        chapter: paragraph.chapter,
        paragraph: paragraph.paragraph,
        offset: currentSpan.start,
        previous: previousText.trimEnd().slice(-80),
        current: currentText.trimStart().slice(0, 80)
      });
    }
  }
}

console.log('\nBoundaries preceding underscores:');

console.log(
  'Total candidates:',
  underscoreBoundaries.length
);

console.dir(
  underscoreBoundaries.slice(0, 20),
  { depth: null }
);


// 23. Investigate underscore pairing

const italicParagraphs = spanV3Paragraphs
  .map(paragraph => ({
    ...paragraph,
    underscoreCount:
      (paragraph.text.match(/_/g) || []).length
  }))
  .filter(paragraph => paragraph.underscoreCount > 0);

const unbalancedItalicParagraphs =
  italicParagraphs.filter(
    paragraph => paragraph.underscoreCount % 2 !== 0
  );

const totalUnderscores = italicParagraphs.reduce(
  (total, paragraph) =>
    total + paragraph.underscoreCount,
  0
);

console.log('\nItalic delimiter statistics:');

console.log(
  'Paragraphs containing underscores:',
  italicParagraphs.length
);

console.log(
  'Total underscores:',
  totalUnderscores
);

console.log(
  'Paragraphs with odd underscore counts:',
  unbalancedItalicParagraphs.length
);

console.dir(
  unbalancedItalicParagraphs.slice(0, 10).map(
    paragraph => ({
      part: paragraph.part,
      chapter: paragraph.chapter,
      paragraph: paragraph.paragraph,
      underscoreCount: paragraph.underscoreCount,
      text: paragraph.text
    })
  ),
  { depth: null }
);


// 24. Classify opening and closing italic delimiters

const classifiedUnderscoreBoundaries = [];

for (const paragraph of spanV3Paragraphs) {
  for (let i = 1; i < paragraph.spansV3.length; i++) {
    const previousSpan = paragraph.spansV3[i - 1];
    const currentSpan = paragraph.spansV3[i];

    const currentText =
      getSpanText(paragraph.text, currentSpan);

    if (!currentText.trimStart().startsWith('_')) {
      continue;
    }

    const underscoreOffset =
      currentSpan.start + currentText.indexOf('_');

    const precedingText =
      paragraph.text.slice(0, underscoreOffset);

    const precedingUnderscores =
      (precedingText.match(/_/g) || []).length;

    const classification =
      precedingUnderscores % 2 === 0
        ? 'opening'
        : 'closing';

    classifiedUnderscoreBoundaries.push({
      part: paragraph.part,
      chapter: paragraph.chapter,
      paragraph: paragraph.paragraph,
      boundaryOffset: currentSpan.start,
      underscoreOffset,
      precedingUnderscores,
      classification,
      previous: getSpanText(
        paragraph.text,
        previousSpan
      ).trimEnd().slice(-80),
      current: currentText.trimStart().slice(0, 80)
    });
  }
}

const openingCandidates =
  classifiedUnderscoreBoundaries.filter(
    candidate => candidate.classification === 'opening'
  );

const closingCandidates =
  classifiedUnderscoreBoundaries.filter(
    candidate => candidate.classification === 'closing'
  );

console.log('\nItalic boundary classification:');

console.table([
  {
    classification: 'Opening delimiter',
    candidates: openingCandidates.length
  },
  {
    classification: 'Closing delimiter',
    candidates: closingCandidates.length
  }
]);

console.log('\nOpening delimiter examples:');
console.dir(openingCandidates.slice(0, 5), {
  depth: null
});

console.log('\nClosing delimiter examples:');
console.dir(closingCandidates.slice(0, 10), {
  depth: null
});


// 25. Classify closing delimiter contexts

function classifyClosingContext(text) {
  const remainder = text
    .replace(/^_[”"’»]*/, '')
    .trimStart();

  if (remainder.length === 0) {
    return 'Closing delimiters only';
  }

  if (/^\p{Lu}/u.test(remainder)) {
    return 'Uppercase continuation';
  }

  if (/^\p{Ll}/u.test(remainder)) {
    return 'Lowercase continuation';
  }

  if (/^[—–-]/.test(remainder)) {
    return 'Dash continuation';
  }

  return 'Other continuation';
}

const closingContextCounts = new Map();
const closingContextExamples = new Map();

for (const candidate of closingCandidates) {
  const context =
    classifyClosingContext(candidate.current);

  closingContextCounts.set(
    context,
    (closingContextCounts.get(context) || 0) + 1
  );

  if (!closingContextExamples.has(context)) {
    closingContextExamples.set(context, []);
  }

  closingContextExamples.get(context).push(candidate);
}

console.log('\nClosing delimiter contexts:');

console.table(
  [...closingContextCounts.entries()].map(
    ([context, count]) => ({
      context,
      count
    })
  )
);

for (const [context, examples] of closingContextExamples) {
  console.log(`\n${context}:`);

  console.dir(
    examples.slice(0, 5),
    { depth: null }
  );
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


// 27. Evaluate italic boundary correction

const italicCorrectedParagraphs = spanV3Paragraphs.map(
  paragraph => ({
    ...paragraph,
    spansItalic: correctItalicBoundaries(
      paragraph.text,
      paragraph.spansV3
    )
  })
);

const totalSpansItalic =
  italicCorrectedParagraphs.reduce(
    (total, paragraph) =>
      total + paragraph.spansItalic.length,
    0
  );

const affectedItalicParagraphs =
  italicCorrectedParagraphs.filter(
    paragraph =>
      JSON.stringify(paragraph.spansV3) !==
      JSON.stringify(paragraph.spansItalic)
  );

const italicReconstructionMismatches =
  italicCorrectedParagraphs.filter(paragraph => {
    const reconstructed = paragraph.spansItalic
      .map(span => getSpanText(paragraph.text, span))
      .join('');

    return reconstructed !== paragraph.text;
  });

const italicStructuralMismatches =
  italicCorrectedParagraphs.filter(
    paragraph =>
      !validateSpans(
        paragraph.text,
        paragraph.spansItalic
      )
  );

console.log('\nItalic boundary correction results:');

console.table([
  {
    method: 'Span Hybrid V3',
    segments: totalSpansV3,
    reconstructionErrors:
      reconstructionMismatchesV3.length
  },
  {
    method: 'Italic corrected spans',
    segments: totalSpansItalic,
    reconstructionErrors:
      italicReconstructionMismatches.length
  }
]);

console.log(
  'Boundaries eliminated:',
  totalSpansV3 - totalSpansItalic
);

console.log(
  'Paragraphs affected:',
  affectedItalicParagraphs.length
);

console.log(
  'Structural errors:',
  italicStructuralMismatches.length
);


// 28. Validate individual italic boundary corrections

let preservedOpeningBoundaries = 0;
let relocatedClosingBoundaries = 0;
let eliminatedClosingBoundaries = 0;

const unexpectedItalicCorrections = [];

for (const paragraph of italicCorrectedParagraphs) {
  const originalBoundaries = new Set(
    paragraph.spansV3.map(span => span.end)
  );

  const correctedBoundaries = new Set(
    paragraph.spansItalic.map(span => span.end)
  );

  const expectedBoundaries = new Set(
    originalBoundaries
  );

  const candidates = classifiedUnderscoreBoundaries
    .filter(candidate =>
      candidate.part === paragraph.part &&
      candidate.chapter === paragraph.chapter &&
      candidate.paragraph === paragraph.paragraph
    );

  for (const candidate of candidates) {
    const oldBoundary = candidate.boundaryOffset;

    if (candidate.classification === 'opening') {
      if (correctedBoundaries.has(oldBoundary)) {
        preservedOpeningBoundaries++;
      } else {
        unexpectedItalicCorrections.push({
          ...candidate,
          reason: 'Opening boundary removed'
        });
      }

      continue;
    }

    const originalSpan = paragraph.spansV3.find(
      span => span.start === oldBoundary
    );

    const currentText = getSpanText(
      paragraph.text,
      originalSpan
    );

    const prefix = currentText.match(
      /^\s*_[”"’»]*\s*/u
    );

    const expectedBoundary =
      oldBoundary + prefix[0].length;

    expectedBoundaries.delete(oldBoundary);
    expectedBoundaries.add(expectedBoundary);

    if (
      correctedBoundaries.has(oldBoundary) ||
      !correctedBoundaries.has(expectedBoundary)
    ) {
      unexpectedItalicCorrections.push({
        ...candidate,
        expectedBoundary,
        reason: 'Incorrect closing boundary correction'
      });

      continue;
    }

    if (expectedBoundary === originalSpan.end) {
      eliminatedClosingBoundaries++;
    } else {
      relocatedClosingBoundaries++;
    }
  }

  const missingBoundaries =
    [...expectedBoundaries].filter(
      boundary => !correctedBoundaries.has(boundary)
    );

  const unexpectedBoundaries =
    [...correctedBoundaries].filter(
      boundary => !expectedBoundaries.has(boundary)
    );

  if (
    missingBoundaries.length > 0 ||
    unexpectedBoundaries.length > 0
  ) {
    unexpectedItalicCorrections.push({
      part: paragraph.part,
      chapter: paragraph.chapter,
      paragraph: paragraph.paragraph,
      missingBoundaries,
      unexpectedBoundaries,
      reason: 'Unexpected boundary differences'
    });
  }
}

console.log('\nItalic boundary regression validation:');

console.table([
  {
    measurement: 'Opening boundaries preserved',
    expected: 41,
    actual: preservedOpeningBoundaries
  },
  {
    measurement: 'Closing boundaries relocated',
    expected: 50,
    actual: relocatedClosingBoundaries
  },
  {
    measurement: 'Closing boundaries eliminated',
    expected: 12,
    actual: eliminatedClosingBoundaries
  },
  {
    measurement: 'Unexpected corrections',
    expected: 0,
    actual: unexpectedItalicCorrections.length
  }
]);

console.dir(unexpectedItalicCorrections, {
  depth: null
});


// 29. Inspect representative italic corrections

const italicRegressionExamples = [
  {
    part: 1, chapter: 9, paragraph: 21,
    description: 'Opening and closing delimiters'
  },
  {
    part: 1, chapter: 17, paragraph: 13,
    description: 'Uppercase continuation'
  },
  {
    part: 1, chapter: 17, paragraph: 22,
    description: 'Reporting clause'
  },
  {
    part: 2, chapter: 7, paragraph: 75,
    description: 'Orphaned closing delimiters'
  },
  {
    part: 3, chapter: 14, paragraph: 6,
    description: 'Postscript and em dash'
  },
  {
    part: 7, chapter: 29, paragraph: 4,
    description: 'Consecutive italicized expressions'
  }
];

console.log('\nItalic regression examples:');

for (const example of italicRegressionExamples) {
  const paragraph = italicCorrectedParagraphs.find(
    paragraph =>
      paragraph.part === example.part &&
      paragraph.chapter === example.chapter &&
      paragraph.paragraph === example.paragraph
  );

  if (!paragraph) {
    throw new Error(
      `Regression example not found: ${example.description}`
    );
  }

  console.log(`\n${example.description}`);

  console.log(
    `Part ${example.part}, ` +
    `Chapter ${example.chapter}, ` +
    `Paragraph ${example.paragraph}`
  );

  console.log('\nBefore:');

  console.log(
    paragraph.spansV3
      .map(span => getSpanText(paragraph.text, span))
      .join(' | ')
  );

  console.log('\nAfter:');

  console.log(
    paragraph.spansItalic
      .map(span => getSpanText(paragraph.text, span))
      .join(' | ')
  );
}


// 30. Investigate lowercase continuations
// after italic boundary correction

const italicLowercaseCandidates = closingCandidates.filter(
  candidate =>
    classifyClosingContext(candidate.current) ===
    'Lowercase continuation'
);

console.log('\nItalic lowercase continuations:');

console.log(
  'Total candidates:',
  italicLowercaseCandidates.length
);

for (const candidate of italicLowercaseCandidates) {
  const paragraph = italicCorrectedParagraphs.find(
    paragraph =>
      paragraph.part === candidate.part &&
      paragraph.chapter === candidate.chapter &&
      paragraph.paragraph === candidate.paragraph
  );

  const currentSpanIndex = paragraph.spansItalic.findIndex(
    span => span.start > candidate.underscoreOffset
  );

  if (currentSpanIndex < 1) {
    console.log('Unable to locate corrected boundary:', candidate);
    continue;
  }

  const previousSpan =
    paragraph.spansItalic[currentSpanIndex - 1];

  const currentSpan =
    paragraph.spansItalic[currentSpanIndex];

  const previousText =
    getSpanText(paragraph.text, previousSpan);

  const currentText =
    getSpanText(paragraph.text, currentSpan);

  console.log(
    `\nPart ${candidate.part}, ` +
    `Chapter ${candidate.chapter}, ` +
    `Paragraph ${candidate.paragraph}`
  );

  console.log(
    previousText.trimEnd() +
    ' | ' +
    currentText.trimStart()
  );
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


// 32. Evaluate formatting-aware grammatical correction

const formattingAwareParagraphs =
  italicCorrectedParagraphs.map(paragraph => ({
    ...paragraph,
    spansFormattingAware:
      mergeItalicLowercaseContinuations(
        paragraph.text,
        paragraph.spansItalic
      )
  }));

const totalSpansFormattingAware =
  formattingAwareParagraphs.reduce(
    (total, paragraph) =>
      total + paragraph.spansFormattingAware.length,
    0
  );

const affectedFormattingAwareParagraphs =
  formattingAwareParagraphs.filter(
    paragraph =>
      paragraph.spansItalic.length !==
      paragraph.spansFormattingAware.length
  );

const formattingReconstructionErrors =
  formattingAwareParagraphs.filter(paragraph =>
    paragraph.spansFormattingAware
      .map(span => getSpanText(paragraph.text, span))
      .join('') !== paragraph.text
  );

const formattingStructuralErrors =
  formattingAwareParagraphs.filter(paragraph =>
    !validateSpans(
      paragraph.text,
      paragraph.spansFormattingAware
    )
  );

console.log('\nFormatting-aware correction results:');

console.table([
  {
    method: 'Italic corrected',
    segments: totalSpansItalic
  },
  {
    method: 'Formatting aware',
    segments: totalSpansFormattingAware
  }
]);

console.log(
  'Boundaries eliminated:',
  totalSpansItalic - totalSpansFormattingAware
);

console.log(
  'Paragraphs affected:',
  affectedFormattingAwareParagraphs.length
);

console.log(
  'Reconstruction errors:',
  formattingReconstructionErrors.length
);

console.log(
  'Structural errors:',
  formattingStructuralErrors.length
);


// 33. Validate formatting-aware boundary corrections

const expectedFormattingRemovals = new Set();

for (const candidate of italicLowercaseCandidates) {
  const paragraph = italicCorrectedParagraphs.find(
    paragraph =>
      paragraph.part === candidate.part &&
      paragraph.chapter === candidate.chapter &&
      paragraph.paragraph === candidate.paragraph
  );

  const correctedSpan = paragraph.spansItalic.find(
    span => span.start > candidate.underscoreOffset
  );

  if (!correctedSpan) {
    throw new Error('Expected corrected boundary not found.');
  }

  const address =
    `${paragraph.part}:` +
    `${paragraph.chapter}:` +
    `${paragraph.paragraph}:` +
    `${correctedSpan.start}`;

  expectedFormattingRemovals.add(address);
}

const actualFormattingRemovals = new Set();

for (const paragraph of formattingAwareParagraphs) {
  const retainedBoundaries = new Set(
    paragraph.spansFormattingAware.map(span => span.end)
  );

  for (const span of paragraph.spansItalic) {
    if (!retainedBoundaries.has(span.end)) {
      const address =
        `${paragraph.part}:` +
        `${paragraph.chapter}:` +
        `${paragraph.paragraph}:` +
        `${span.end}`;

      actualFormattingRemovals.add(address);
    }
  }
}

const missingFormattingRemovals =
  [...expectedFormattingRemovals].filter(
    address => !actualFormattingRemovals.has(address)
  );

const unexpectedFormattingRemovals =
  [...actualFormattingRemovals].filter(
    address => !expectedFormattingRemovals.has(address)
  );

console.log('\nFormatting-aware regression validation:');

console.table([
  {
    measurement: 'Expected removals',
    count: expectedFormattingRemovals.size
  },
  {
    measurement: 'Actual removals',
    count: actualFormattingRemovals.size
  },
  {
    measurement: 'Missing removals',
    count: missingFormattingRemovals.length
  },
  {
    measurement: 'Unexpected removals',
    count: unexpectedFormattingRemovals.length
  }
]);

console.log('Missing:', missingFormattingRemovals);
console.log('Unexpected:', unexpectedFormattingRemovals);


// 34. Investigate unusual italic continuations

const unusualItalicCandidates = closingCandidates.filter(
  candidate => {
    const context = classifyClosingContext(
      candidate.current
    );

    return (
      context === 'Dash continuation' ||
      context === 'Other continuation'
    );
  }
);

console.log('\nUnusual italic continuations:');

console.log(
  'Total candidates:',
  unusualItalicCandidates.length
);

for (const candidate of unusualItalicCandidates) {
  const paragraph = formattingAwareParagraphs.find(
    paragraph =>
      paragraph.part === candidate.part &&
      paragraph.chapter === candidate.chapter &&
      paragraph.paragraph === candidate.paragraph
  );

  const currentSpanIndex =
    paragraph.spansFormattingAware.findIndex(
      span => span.start > candidate.underscoreOffset
    );

  if (currentSpanIndex < 1) {
    console.log('Unable to locate boundary:', candidate);
    continue;
  }

  const previousSpan =
    paragraph.spansFormattingAware[currentSpanIndex - 1];

  const currentSpan =
    paragraph.spansFormattingAware[currentSpanIndex];

  console.log(
    `\nPart ${candidate.part}, ` +
    `Chapter ${candidate.chapter}, ` +
    `Paragraph ${candidate.paragraph}`
  );

  console.log(
    'Classification:',
    classifyClosingContext(candidate.current)
  );

  console.log(
    getSpanText(paragraph.text, previousSpan).trimEnd() +
    ' | ' +
    getSpanText(paragraph.text, currentSpan).trimStart()
  );
}


// 35. Export formatting-aware sentence spans

const fs = require('node:fs');
const path = require('node:path');

const spanOutputPath = path.join(
  __dirname,
  '../data/generated/sentence-spans.json'
);

const spanExport = formattingAwareParagraphs.map(
  paragraph => ({
    part: paragraph.part,
    chapter: paragraph.chapter,
    paragraph: paragraph.paragraph,
    text: paragraph.text,
    spans: paragraph.spansFormattingAware
  })
);

fs.mkdirSync(
  path.dirname(spanOutputPath),
  { recursive: true }
);

fs.writeFileSync(
  spanOutputPath,
  JSON.stringify(spanExport, null, 2),
  'utf8'
);

console.log('\nSentence span export:');

console.log('Exported paragraphs:', spanExport.length);

console.log(
  'Exported spans:',
  spanExport.reduce(
    (total, paragraph) =>
      total + paragraph.spans.length,
    0
  )
);

console.log('Output file:', spanOutputPath);
