// 1. Import intermediate analysis datasets

const paragraphs = require(
  '../data/generated/sentence-spans.json'
);

const lexicalProfiles = require(
  '../data/generated/lexical-profiles.json'
);

// 2. Construct a lexical lookup

const lexicalLookup = new Map(
  lexicalProfiles.map(profile => [
    profile.word,
    profile
  ])
);

const wordPattern = /\p{L}+(?:[’'-]\p{L}+)*/gu;

console.log('\nDialogue analysis datasets:');

console.table({
  paragraphs: paragraphs.length,
  sentenceSpans: paragraphs.reduce(
    (total, paragraph) =>
      total + paragraph.spans.length,
    0
  ),
  lexicalProfiles: lexicalProfiles.length,
  lexicalLookupEntries: lexicalLookup.size
});


// 3. Extract unresolved uppercase boundaries

const uppercaseBoundaries = [];

for (const paragraph of paragraphs) {
  for (let i = 1; i < paragraph.spans.length; i++) {

    const previousSpan = paragraph.spans[i - 1];
    const currentSpan = paragraph.spans[i];

    const previousText = paragraph.text.slice(
      previousSpan.start,
      previousSpan.end
    ).trim();

    const currentText = paragraph.text.slice(
      currentSpan.start,
      currentSpan.end
    ).trim();

    const followsQuotedPunctuation =
      /[.!?…](?:_?[”"]|[”"]_)$/u.test(previousText);

    const startsWithUppercase =
      /^\p{Lu}/u.test(currentText);

    if (
      !followsQuotedPunctuation ||
      !startsWithUppercase
    ) {
      continue;
    }

    const words = currentText.match(wordPattern) || [];

    uppercaseBoundaries.push({
      part: paragraph.part,
      chapter: paragraph.chapter,
      paragraph: paragraph.paragraph,
      boundaryOffset: currentSpan.start,
      previousText,
      currentText,
      firstWord: words[0],
      secondWord: words[1] || null,
      thirdWord: words[2] || null
    });
  }
}

console.log('\nUnresolved uppercase boundaries:');
console.log('Total candidates:', uppercaseBoundaries.length);


// 4. Inspect representative boundary candidates

console.log('\nSample uppercase boundaries:');

for (const candidate of uppercaseBoundaries.slice(0, 20)) {

  console.log(
    `\nPart ${candidate.part}, ` +
    `Chapter ${candidate.chapter}, ` +
    `Paragraph ${candidate.paragraph}`
  );

  console.log(
    candidate.previousText.slice(-120) +
    ' | ' +
    candidate.currentText.slice(0, 120)
  );
}


// 5. Rank boundary-initial vocabulary

const boundaryVocabulary = new Map();

for (const candidate of uppercaseBoundaries) {
  const word = candidate.firstWord;

  boundaryVocabulary.set(
    word,
    (boundaryVocabulary.get(word) || 0) + 1
  );
}

const rankedBoundaryVocabulary = [
  ...boundaryVocabulary.entries()
].sort((a, b) => b[1] - a[1]);

console.log('\nBoundary-initial vocabulary:');

console.table(
  rankedBoundaryVocabulary.slice(0, 30).map(
    ([word, frequency]) => ({
      word,
      boundaryFrequency: frequency
    })
  )
);


// 6. Examine lexical evidence at uppercase boundaries

console.log('\nBoundary-initial lexical evidence:');

console.table(
  rankedBoundaryVocabulary.slice(0, 40).map(
    ([word, frequency]) => {

      const profile = lexicalLookup.get(
        word.toLowerCase()
      );

      return {
        word,
        boundaryFrequency: frequency,

        corpusFrequency:
          profile?.total ?? 0,

        capitalizationPercentage:
          profile
            ? (profile.capitalizationRate * 100)
                .toFixed(2)
            : null,

        paragraphNonInitial:
          profile?.paragraphNonInitial ?? 0,

        dictionaryMatch:
          profile?.dictionaryMatch ?? null
      };
    }
  )
);


// 7. Identify consistently capitalized prefixes

function isConsistentlyCapitalized(word) {

  const profile = lexicalLookup.get(
    word.toLowerCase()
  );

  return Boolean(
    profile &&
    profile.total >= 5 &&
    profile.capitalizationRate === 1 &&
    /^\p{Lu}/u.test(word)
  );
}

function extractCapitalizedPrefix(text) {

  const words = text.match(wordPattern) || [];
  const prefix = [];

  let index = 0;

  while (
    index < words.length &&
    isConsistentlyCapitalized(words[index])
  ) {
    prefix.push(words[index]);
    index++;
  }

  return {
    prefix,
    prefixLength: prefix.length,
    followingWord: words[index] || null,
    nextWord: words[index + 1] || null
  };
}

const prefixCandidates = uppercaseBoundaries
  .map(candidate => ({
    ...candidate,
    ...extractCapitalizedPrefix(
      candidate.currentText
    )
  }))
  .filter(candidate => candidate.prefixLength > 0);

console.log('\nCapitalized prefix candidates:');

console.log(
  'Total uppercase boundaries:',
  uppercaseBoundaries.length
);

console.log(
  'Boundaries with capitalized prefixes:',
  prefixCandidates.length
);

console.table(
  prefixCandidates.slice(0, 30).map(candidate => ({
    prefix: candidate.prefix.join(' '),
    prefixLength: candidate.prefixLength,
    followingWord: candidate.followingWord,
    nextWord: candidate.nextWord
  }))
);


// 8. Measure capitalized prefix lengths

const prefixLengthCounts = new Map();

for (const candidate of prefixCandidates) {

  const length = candidate.prefixLength;

  prefixLengthCounts.set(
    length,
    (prefixLengthCounts.get(length) || 0) + 1
  );
}

console.log('\nCapitalized prefix length distribution:');

console.table(
  [...prefixLengthCounts.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([length, frequency]) => ({
      prefixLength: length,
      frequency
    }))
);


// 9. Rank words following capitalized prefixes

const followingWordCounts = new Map();

for (const candidate of prefixCandidates) {

  if (!candidate.followingWord) {
    continue;
  }

  const word =
    candidate.followingWord.toLowerCase();

  followingWordCounts.set(
    word,
    (followingWordCounts.get(word) || 0) + 1
  );
}

const rankedFollowingWords = [
  ...followingWordCounts.entries()
].sort((a, b) => b[1] - a[1]);

console.log('\nWords following capitalized prefixes:');

console.table(
  rankedFollowingWords.slice(0, 40).map(
    ([word, frequency]) => ({
      word,
      boundaryFrequency: frequency,
      corpusFrequency:
        lexicalLookup.get(word)?.total ?? 0
    })
  )
);


// 10. Validate lexical integration

const missingBoundaryProfiles =
  uppercaseBoundaries.filter(candidate =>
    !lexicalLookup.has(
      candidate.firstWord.toLowerCase()
    )
  );

const missingPrefixProfiles =
  prefixCandidates.filter(candidate =>
    candidate.prefix.some(word =>
      !lexicalLookup.has(word.toLowerCase())
    )
  );

const classifiedPrefixCount = [
  ...prefixLengthCounts.values()
].reduce(
  (total, count) => total + count,
  0
);

console.log('\nLexical integration validation:');

console.table([
  {
    measurement: 'Missing boundary profiles',
    expected: 0,
    actual: missingBoundaryProfiles.length
  },
  {
    measurement: 'Missing prefix profiles',
    expected: 0,
    actual: missingPrefixProfiles.length
  },
  {
    measurement: 'Classified prefixes',
    expected: prefixCandidates.length,
    actual: classifiedPrefixCount
  }
]);


// 11. Measure contextual relative frequency

const contextualWordProfiles =
  rankedFollowingWords.map(
    ([word, boundaryFrequency]) => {

      const corpusFrequency =
        lexicalLookup.get(word)?.total ?? 0;

      return {
        word,
        boundaryFrequency,
        corpusFrequency,

        contextualRate:
          corpusFrequency > 0
            ? boundaryFrequency / corpusFrequency
            : 0
      };
    }
  );

console.log('\nContextual relative frequency:');

console.table(
  contextualWordProfiles
    .filter(profile =>
      profile.boundaryFrequency >= 2
    )
    .sort((a, b) =>
      b.contextualRate - a.contextualRate
    )
    .map(profile => ({
      word: profile.word,
      boundaryFrequency:
        profile.boundaryFrequency,
      corpusFrequency:
        profile.corpusFrequency,
      contextualPercentage:
        (profile.contextualRate * 100).toFixed(2)
    }))
);


// 12. Investigate primary reporting verb candidates

const primaryReportingVerbs = new Set([
  'said',
  'asked'
]);

const primaryReportingCandidates =
  prefixCandidates.filter(candidate =>
    primaryReportingVerbs.has(
      candidate.followingWord?.toLowerCase()
    )
  );

console.log('\nPrimary reporting verb candidates:');

console.log(
  'Total candidates:',
  primaryReportingCandidates.length
);

for (const verb of primaryReportingVerbs) {

  const candidates =
    primaryReportingCandidates.filter(candidate =>
      candidate.followingWord.toLowerCase() === verb
    );

  console.log(
    `\n--- ${verb.toUpperCase()} ` +
    `(${candidates.length} candidates) ---`
  );

  for (const candidate of candidates) {

    console.log(
      `\nPart ${candidate.part}, ` +
      `Chapter ${candidate.chapter}, ` +
      `Paragraph ${candidate.paragraph}, ` +
      `Offset ${candidate.boundaryOffset}`
    );

    console.log(
      candidate.previousText.slice(-180) +
      ' | ' +
      candidate.currentText
    );
  }
}


// 13. Implement primary reporting boundary correction

function mergeReportingBoundaries(
  spans,
  removalOffsets
) {

  const correctedSpans = [];

  for (const span of spans) {

    const previousSpan =
      correctedSpans[correctedSpans.length - 1];

    if (
      previousSpan &&
      removalOffsets.has(span.start)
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


// 14. Apply primary reporting corrections

function paragraphKey(paragraph) {

  return [
    paragraph.part,
    paragraph.chapter,
    paragraph.paragraph
  ].join(':');
}

const reportingRemovals = new Map();

for (const candidate of primaryReportingCandidates) {

  const key = paragraphKey(candidate);

  if (!reportingRemovals.has(key)) {
    reportingRemovals.set(key, new Set());
  }

  reportingRemovals
    .get(key)
    .add(candidate.boundaryOffset);
}

const dialogueCorrectedParagraphs =
  paragraphs.map(paragraph => {

    const removalOffsets =
      reportingRemovals.get(
        paragraphKey(paragraph)
      ) || new Set();

    return {
      ...paragraph,

      spansDialogue: mergeReportingBoundaries(
        paragraph.spans,
        removalOffsets
      )
    };
  });


// 15. Evaluate primary reporting corrections

const originalSpanCount = paragraphs.reduce(
  (total, paragraph) =>
    total + paragraph.spans.length,
  0
);

const dialogueSpanCount =
  dialogueCorrectedParagraphs.reduce(
    (total, paragraph) =>
      total + paragraph.spansDialogue.length,
    0
  );

const affectedDialogueParagraphs =
  dialogueCorrectedParagraphs.filter(
    paragraph =>
      paragraph.spans.length !==
      paragraph.spansDialogue.length
  );

const dialogueReconstructionErrors =
  dialogueCorrectedParagraphs.filter(
    paragraph =>
      paragraph.spansDialogue
        .map(span =>
          paragraph.text.slice(
            span.start,
            span.end
          )
        )
        .join('') !== paragraph.text
  );

console.log('\nPrimary reporting correction results:');

console.table({
  originalSpans: originalSpanCount,

  correctedSpans: dialogueSpanCount,

  removedBoundaries:
    originalSpanCount - dialogueSpanCount,

  affectedParagraphs:
    affectedDialogueParagraphs.length,

  reconstructionErrors:
    dialogueReconstructionErrors.length
});


// 16. Validate individual reporting removals

const expectedReportingRemovals = new Set(
  primaryReportingCandidates.map(candidate =>
    `${paragraphKey(candidate)}:${candidate.boundaryOffset}`
  )
);

const actualReportingRemovals = new Set();

const unexpectedAddedBoundaries = [];

for (const paragraph of dialogueCorrectedParagraphs) {

  const key = paragraphKey(paragraph);

  const originalBoundaries = new Set(
    paragraph.spans.map(span => span.end)
  );

  const correctedBoundaries = new Set(
    paragraph.spansDialogue.map(span => span.end)
  );

  for (const offset of originalBoundaries) {

    if (!correctedBoundaries.has(offset)) {
      actualReportingRemovals.add(
        `${key}:${offset}`
      );
    }
  }

  for (const offset of correctedBoundaries) {

    if (!originalBoundaries.has(offset)) {
      unexpectedAddedBoundaries.push(
        `${key}:${offset}`
      );
    }
  }
}

const missingReportingRemovals = [
  ...expectedReportingRemovals
].filter(
  boundary => !actualReportingRemovals.has(boundary)
);

const unexpectedReportingRemovals = [
  ...actualReportingRemovals
].filter(
  boundary => !expectedReportingRemovals.has(boundary)
);

console.log('\nReporting boundary validation:');

console.table({
  expectedRemovals:
    expectedReportingRemovals.size,

  actualRemovals:
    actualReportingRemovals.size,

  missingRemovals:
    missingReportingRemovals.length,

  unexpectedRemovals:
    unexpectedReportingRemovals.length,

  unexpectedAdditions:
    unexpectedAddedBoundaries.length
});


// 17. Validate dialogue span structural integrity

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

const dialogueStructuralErrors =
  dialogueCorrectedParagraphs.filter(
    paragraph =>
      !validateSpans(
        paragraph.text,
        paragraph.spansDialogue
      )
  );

console.log('\nDialogue structural validation:');

console.table({
  originalParagraphs: paragraphs.length,

  correctedParagraphs:
    dialogueCorrectedParagraphs.length,

  structuralErrors:
    dialogueStructuralErrors.length,

  reconstructionErrors:
    dialogueReconstructionErrors.length
});
