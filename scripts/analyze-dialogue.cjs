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


// 18. Isolate remaining capitalized-prefix candidates

function boundaryKey(candidate) {

  return (
    `${paragraphKey(candidate)}:` +
    `${candidate.boundaryOffset}`
  );
}

const remainingPrefixCandidates =
  prefixCandidates.filter(candidate =>
    !actualReportingRemovals.has(
      boundaryKey(candidate)
    )
  );

console.log('\nRemaining capitalized-prefix candidates:');

console.table({
  originalPrefixCandidates:
    prefixCandidates.length,

  previouslyCorrected:
    prefixCandidates.length -
    remainingPrefixCandidates.length,

  remainingCandidates:
    remainingPrefixCandidates.length
});


// 19. Rank remaining following words

const remainingFollowingWordCounts = new Map();

for (const candidate of remainingPrefixCandidates) {

  if (!candidate.followingWord) {
    continue;
  }

  const word =
    candidate.followingWord.toLowerCase();

  remainingFollowingWordCounts.set(
    word,
    (remainingFollowingWordCounts.get(word) || 0) + 1
  );
}

const rankedRemainingWords = [
  ...remainingFollowingWordCounts.entries()
].sort((a, b) => b[1] - a[1]);

console.log('\nRemaining following-word distribution:');

console.table(
  rankedRemainingWords.map(
    ([word, frequency]) => ({
      word,
      boundaryFrequency: frequency
    })
  )
);


// 20. Investigate secondary reporting verbs

const secondaryReportingVerbs = new Set([
  'shouted',
  'cried',
  'interrupted',
  'repeated',
  'queried',
  'thought',
  'answered',
  'resumed',
  'shrieked',
  'wondered',
  'assented',
  'questioned',
  'interposed',
  'objected',
  'urged',
  'responded',
  'added'
]);

const secondaryReportingCandidates =
  remainingPrefixCandidates.filter(candidate =>
    secondaryReportingVerbs.has(
      candidate.followingWord?.toLowerCase()
    )
  );

console.log('\nSecondary reporting verb candidates:');

console.log(
  'Total candidates:',
  secondaryReportingCandidates.length
);

for (const verb of secondaryReportingVerbs) {

  const candidates =
    secondaryReportingCandidates.filter(
      candidate =>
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


// 21. Consolidate validated reporting candidates

const combinedReportingCandidates = [
  ...primaryReportingCandidates,
  ...secondaryReportingCandidates
];

const combinedReportingRemovals = new Map();

for (const candidate of combinedReportingCandidates) {

  const key = paragraphKey(candidate);

  if (!combinedReportingRemovals.has(key)) {

    combinedReportingRemovals.set(
      key,
      new Set()
    );
  }

  combinedReportingRemovals
    .get(key)
    .add(candidate.boundaryOffset);
}

const combinedRemovalCount = [
  ...combinedReportingRemovals.values()
].reduce(
  (total, offsets) => total + offsets.size,
  0
);

console.log('\nCombined reporting candidates:');

console.table({
  primaryCandidates:
    primaryReportingCandidates.length,

  secondaryCandidates:
    secondaryReportingCandidates.length,

  combinedCandidates:
    combinedReportingCandidates.length,

  uniqueRemovalOffsets:
    combinedRemovalCount
});


// 22. Apply combined reporting corrections

const combinedDialogueParagraphs =
  paragraphs.map(paragraph => {

    const removalOffsets =
      combinedReportingRemovals.get(
        paragraphKey(paragraph)
      ) || new Set();

    return {
      ...paragraph,

      spansDialogueCombined:
        mergeReportingBoundaries(
          paragraph.spans,
          removalOffsets
        )
    };
  });

const combinedDialogueSpanCount =
  combinedDialogueParagraphs.reduce(
    (total, paragraph) =>
      total +
      paragraph.spansDialogueCombined.length,
    0
  );

console.log('\nCombined reporting correction results:');

console.table({
  originalSpans:
    originalSpanCount,

  primaryCorrectedSpans:
    dialogueSpanCount,

  combinedCorrectedSpans:
    combinedDialogueSpanCount,

  additionalRemovals:
    dialogueSpanCount -
    combinedDialogueSpanCount,

  totalRemovals:
    originalSpanCount -
    combinedDialogueSpanCount
});


// 23. Validate combined reporting corrections

const combinedStructuralErrors =
  combinedDialogueParagraphs.filter(
    paragraph =>
      !validateSpans(
        paragraph.text,
        paragraph.spansDialogueCombined
      )
  );

const combinedReconstructionErrors =
  combinedDialogueParagraphs.filter(
    paragraph =>
      paragraph.spansDialogueCombined
        .map(span =>
          paragraph.text.slice(
            span.start,
            span.end
          )
        )
        .join('') !== paragraph.text
  );

const expectedCombinedRemovals = new Set(
  combinedReportingCandidates.map(
    candidate => boundaryKey(candidate)
  )
);

const actualCombinedRemovals = new Set();

const unexpectedCombinedAdditions = [];

for (const paragraph of combinedDialogueParagraphs) {

  const key = paragraphKey(paragraph);

  const originalBoundaries = new Set(
    paragraph.spans.map(span => span.end)
  );

  const correctedBoundaries = new Set(
    paragraph.spansDialogueCombined.map(
      span => span.end
    )
  );

  for (const offset of originalBoundaries) {

    if (!correctedBoundaries.has(offset)) {

      actualCombinedRemovals.add(
        `${key}:${offset}`
      );
    }
  }

  for (const offset of correctedBoundaries) {

    if (!originalBoundaries.has(offset)) {

      unexpectedCombinedAdditions.push(
        `${key}:${offset}`
      );
    }
  }
}

const missingCombinedRemovals = [
  ...expectedCombinedRemovals
].filter(
  boundary =>
    !actualCombinedRemovals.has(boundary)
);

const unexpectedCombinedRemovals = [
  ...actualCombinedRemovals
].filter(
  boundary =>
    !expectedCombinedRemovals.has(boundary)
);

console.log('\nCombined reporting validation:');

console.table({
  paragraphs:
    combinedDialogueParagraphs.length,

  structuralErrors:
    combinedStructuralErrors.length,

  reconstructionErrors:
    combinedReconstructionErrors.length,

  expectedRemovals:
    expectedCombinedRemovals.size,

  actualRemovals:
    actualCombinedRemovals.size,

  missingRemovals:
    missingCombinedRemovals.length,

  unexpectedRemovals:
    unexpectedCombinedRemovals.length,

  unexpectedAdditions:
    unexpectedCombinedAdditions.length
});


// 24. Isolate remaining complex attribution candidates

const complexAttributionCandidates =
  prefixCandidates.filter(candidate =>
    !actualCombinedRemovals.has(
      boundaryKey(candidate)
    )
  );

console.log('\nRemaining complex attribution candidates:');

console.table({
  originalPrefixCandidates:
    prefixCandidates.length,

  validatedCorrections:
    actualCombinedRemovals.size,

  remainingCandidates:
    complexAttributionCandidates.length
});


// 25. Expand the grammatical observation window

const expandedAttributionCandidates =
  complexAttributionCandidates.map(candidate => {

    const words =
      candidate.currentText.match(wordPattern) || [];

    const followingWords =
      words.slice(candidate.prefixLength);

    return {
      ...candidate,

      followingWords,

      grammaticalWindow:
        followingWords.slice(0, 5).join(' ')
    };
  });

console.log('\nExpanded grammatical windows:');

console.table(
  expandedAttributionCandidates.map(candidate => ({
    prefix:
      candidate.prefix.join(' '),

    grammaticalWindow:
      candidate.grammaticalWindow
  }))
);


// 26. Group and inspect remaining attribution candidates

const complexCandidateGroups = new Map();

for (const candidate of expandedAttributionCandidates) {

  const followingWord =
    candidate.followingWord?.toLowerCase() ||
    '(none)';

  if (!complexCandidateGroups.has(followingWord)) {

    complexCandidateGroups.set(
      followingWord,
      []
    );
  }

  complexCandidateGroups
    .get(followingWord)
    .push(candidate);
}

const rankedComplexGroups = [
  ...complexCandidateGroups.entries()
].sort((a, b) => b[1].length - a[1].length);

console.log('\nGrouped complex attribution candidates:');

for (const [word, candidates] of rankedComplexGroups) {

  console.log(
    `\n--- ${word.toUpperCase()} ` +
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

    console.log(
      'Grammatical window: ' +
      candidate.grammaticalWindow
    );
  }
}

const groupedComplexCount = [
  ...complexCandidateGroups.values()
].reduce(
  (total, candidates) =>
    total + candidates.length,
  0
);

console.log('\nComplex candidate grouping validation:');

console.table({
  expectedCandidates:
    complexAttributionCandidates.length,

  groupedCandidates:
    groupedComplexCount,

  difference:
    complexAttributionCandidates.length -
    groupedComplexCount
});


// 27. Define validated complex attribution patterns

const complexAttributionPatterns = [

  /^was (thinking|saying|beginning)\b/u,

  /^began\b/u,

  /^called\b/u,

  /^broke in\b/u,

  /^put in\b/u,

  /^kept repeating\b/u,

  /^voice said\b/u,

  /^told\b/u,

  /^whispered\b/u,

  /^went on\b/u,

  /^suddenly interrupted\b/u,

  /^and anna assented\b/u,

  /^pursued\b/u,

  /^chimed in\b/u,

  /^appealed\b/u,

  /^exclaimed\b/u,

  /^proposed\b/u,

  /^articulated\b/u,

  /^inquired\b/u,

  /^almost shouted\b/u
];

const validatedComplexCandidates =
  expandedAttributionCandidates.filter(candidate => {

    const grammaticalWindow =
      candidate.grammaticalWindow.toLowerCase();

    return complexAttributionPatterns.some(
      pattern => pattern.test(grammaticalWindow)
    );
  });

console.log('\nValidated complex attribution candidates:');

console.table({
  availableCandidates:
    expandedAttributionCandidates.length,

  matchedCandidates:
    validatedComplexCandidates.length,

  unmatchedCandidates:
    expandedAttributionCandidates.length -
    validatedComplexCandidates.length
});

// 28. Inspect complex attribution classifications

const validatedComplexKeys = new Set(
  validatedComplexCandidates.map(
    candidate => boundaryKey(candidate)
  )
);

const unmatchedComplexCandidates =
  expandedAttributionCandidates.filter(
    candidate =>
      !validatedComplexKeys.has(
        boundaryKey(candidate)
      )
  );

console.log('\nMatched complex attribution candidates:');

console.table(
  validatedComplexCandidates.map(candidate => ({
    location: boundaryKey(candidate),

    prefix:
      candidate.prefix.join(' '),

    window:
      candidate.grammaticalWindow
  }))
);

console.log('\nUnmatched complex attribution candidates:');

console.table(
  unmatchedComplexCandidates.map(candidate => ({
    location: boundaryKey(candidate),

    prefix:
      candidate.prefix.join(' '),

    window:
      candidate.grammaticalWindow
  }))
);

console.log('\nComplex classification validation:');

console.table({
  originalCandidates:
    expandedAttributionCandidates.length,

  matchedCandidates:
    validatedComplexCandidates.length,

  unmatchedCandidates:
    unmatchedComplexCandidates.length,

  classificationDifference:
    expandedAttributionCandidates.length -
    validatedComplexCandidates.length -
    unmatchedComplexCandidates.length
});


// 29. Investigate ambiguous discourse dependencies

const ambiguousBoundaryKeys = new Set([

  '1:10:74:116',   // sighed

  '2:3:27:870',    // hesitated

  '4:7:24:47',     // hesitated

  '5:22:15:708',   // would have referred

  '6:2:5:45',      // took up meanwhile

  '7:15:14:54',    // heard ... saying

  '8:17:10:606'    // hardly had time to think

]);

const ambiguousCandidates =
  unmatchedComplexCandidates.filter(
    candidate =>
      ambiguousBoundaryKeys.has(
        boundaryKey(candidate)
      )
  );

const paragraphLookup = new Map(
  paragraphs.map(paragraph => [
    paragraphKey(paragraph),
    paragraph
  ])
);

console.log('\nAmbiguous discourse dependencies:');

for (const candidate of ambiguousCandidates) {

  const paragraph =
    paragraphLookup.get(
      paragraphKey(candidate)
    );

  if (!paragraph) {
    continue;
  }

  const offset = candidate.boundaryOffset;

  const markedParagraph =
    paragraph.text.slice(0, offset) +
    ' [BOUNDARY] ' +
    paragraph.text.slice(offset);

  console.log(
    '\n--- ' + boundaryKey(candidate) + ' ---'
  );

  console.log(
    'Grammatical window: ' +
    candidate.grammaticalWindow
  );

  console.log('\n' + markedParagraph);
}

console.log('\nAmbiguous candidate validation:');

console.table({
  expectedCandidates:
    ambiguousBoundaryKeys.size,

  retrievedCandidates:
    ambiguousCandidates.length,

  missingParagraphs:
    ambiguousCandidates.filter(
      candidate =>
        !paragraphLookup.has(
          paragraphKey(candidate)
        )
    ).length
});


// 30. Record contextual attribution decisions

const contextualDecisions = new Map([

  [
    '1:10:74:116',
    {
      merge: false,
      reason: 'Independent narrative action'
    }
  ],

  [
    '2:3:27:870',
    {
      merge: false,
      reason: 'Narrated hesitation and unspoken content'
    }
  ],

  [
    '4:7:24:47',
    {
      merge: true,
      reason: 'Hesitation within ongoing discourse'
    }
  ],

  [
    '5:22:15:708',
    {
      merge: false,
      reason: 'Unrealized speech action'
    }
  ],

  [
    '6:2:5:45',
    {
      merge: true,
      reason: 'Extended conversational attribution'
    }
  ],

  [
    '7:15:14:54',
    {
      merge: true,
      reason: 'Embedded perception attribution'
    }
  ],

  [
    '8:17:10:606',
    {
      merge: true,
      reason: 'Complex direct thought attribution'
    }
  ]

]);

const contextualMergeCandidates =
  ambiguousCandidates.filter(candidate =>
    contextualDecisions.get(
      boundaryKey(candidate)
    )?.merge === true
  );

const contextualPreserveCandidates =
  ambiguousCandidates.filter(candidate =>
    contextualDecisions.get(
      boundaryKey(candidate)
    )?.merge === false
  );

console.log('\nContextual attribution decisions:');

console.table(
  ambiguousCandidates.map(candidate => {

    const key = boundaryKey(candidate);
    const decision = contextualDecisions.get(key);

    return {
      location: key,
      decision: decision?.merge ? 'Merge' : 'Preserve',
      reason: decision?.reason
    };
  })
);

console.table({
  investigatedCandidates:
    ambiguousCandidates.length,

  contextualMerges:
    contextualMergeCandidates.length,

  contextualPreservations:
    contextualPreserveCandidates.length,

  unclassifiedCandidates:
    ambiguousCandidates.length -
    contextualMergeCandidates.length -
    contextualPreserveCandidates.length
});


// 31. Consolidate capitalized-prefix classifications

const capitalizedAttributionCandidates = [

  ...combinedReportingCandidates,

  ...validatedComplexCandidates,

  ...contextualMergeCandidates

];

const capitalizedAttributionKeys = new Set(
  capitalizedAttributionCandidates.map(
    candidate => boundaryKey(candidate)
  )
);

const preservedPrefixCandidates =
  prefixCandidates.filter(candidate =>
    !capitalizedAttributionKeys.has(
      boundaryKey(candidate)
    )
  );

console.log('\nCapitalized-prefix classification results:');

console.table({
  originalCandidates:
    prefixCandidates.length,

  primaryReporting:
    primaryReportingCandidates.length,

  secondaryReporting:
    secondaryReportingCandidates.length,

  complexAttribution:
    validatedComplexCandidates.length,

  contextualAttribution:
    contextualMergeCandidates.length,

  totalMergeCandidates:
    capitalizedAttributionCandidates.length,

  uniqueMergeCandidates:
    capitalizedAttributionKeys.size,

  preservedCandidates:
    preservedPrefixCandidates.length,

  classificationDifference:
    prefixCandidates.length -
    capitalizedAttributionKeys.size -
    preservedPrefixCandidates.length
});


// 32. Isolate non-prefix uppercase candidates

const allPrefixCandidateKeys = new Set(
  prefixCandidates.map(
    candidate => boundaryKey(candidate)
  )
);

const nonPrefixCandidates =
  uppercaseBoundaries.filter(candidate =>
    !allPrefixCandidateKeys.has(
      boundaryKey(candidate)
    )
  );

console.log('\nNon-prefix uppercase candidates:');

console.table({
  originalUppercaseCandidates:
    uppercaseBoundaries.length,

  capitalizedPrefixCandidates:
    prefixCandidates.length,

  nonPrefixCandidates:
    nonPrefixCandidates.length,

  partitionDifference:
    uppercaseBoundaries.length -
    prefixCandidates.length -
    nonPrefixCandidates.length
});


// 33. Rank non-prefix boundary-initial vocabulary

const nonPrefixVocabulary = new Map();

for (const candidate of nonPrefixCandidates) {

  const word = candidate.firstWord;

  nonPrefixVocabulary.set(
    word,
    (nonPrefixVocabulary.get(word) || 0) + 1
  );
}

const rankedNonPrefixVocabulary = [
  ...nonPrefixVocabulary.entries()
].sort((a, b) => b[1] - a[1]);

console.log('\nNon-prefix boundary vocabulary:');

console.table(
  rankedNonPrefixVocabulary.map(
    ([word, frequency]) => {

      const profile =
        lexicalLookup.get(word.toLowerCase());

      return {
        word,

        boundaryFrequency:
          frequency,

        corpusFrequency:
          profile?.total ?? 0,

        capitalizationPercentage:
          profile
            ? (profile.capitalizationRate * 100)
                .toFixed(2) + '%'
            : 'Unknown'
      };
    }
  )
);


// 34. Investigate personal pronoun constructions

const subjectPronouns = new Set([
  'I',
  'You',
  'He',
  'She',
  'It',
  'We',
  'They'
]);

const pronounCandidates =
  nonPrefixCandidates.filter(candidate =>
    subjectPronouns.has(
      candidate.firstWord
    )
  );

const pronounGroups = new Map();

for (const candidate of pronounCandidates) {

  const pronoun = candidate.firstWord;

  if (!pronounGroups.has(pronoun)) {
    pronounGroups.set(pronoun, []);
  }

  pronounGroups.get(pronoun).push(candidate);
}

console.log('\nPersonal pronoun candidate distribution:');

console.table(
  [...pronounGroups.entries()]
    .map(([pronoun, candidates]) => ({
      pronoun,
      frequency: candidates.length
    }))
    .sort((a, b) => b.frequency - a.frequency)
);

console.table({
  nonPrefixCandidates:
    nonPrefixCandidates.length,

  pronounCandidates:
    pronounCandidates.length,

  otherCandidates:
    nonPrefixCandidates.length -
    pronounCandidates.length
});

console.log('\nPersonal pronoun grammatical windows:');

for (const [pronoun, candidates] of pronounGroups) {

  console.log(
    `\n--- ${pronoun.toUpperCase()} ` +
    `(${candidates.length} candidates) ---`
  );

  for (const candidate of candidates) {

    const words =
      candidate.currentText.match(wordPattern) || [];

    console.log(
      '\nLocation: ' +
      boundaryKey(candidate)
    );

    console.log(
      candidate.previousText.slice(-180) +
      ' | ' +
      candidate.currentText
    );

    console.log(
      'Grammatical window: ' +
      words.slice(1, 6).join(' ')
    );
  }
}


// 35. Investigate exceptional pronoun constructions

const exceptionalPronounKeys = new Set([

  '1:22:6:146',
  '4:20:2:48',
  '6:28:8:485',
  '7:9:17:18',
  '1:4:41:515',
  '4:16:16:35',
  '6:18:17:664',
  '7:24:40:285',
  '7:30:4:123'

]);

const exceptionalPronounCandidates =
  pronounCandidates.filter(candidate =>
    exceptionalPronounKeys.has(
      boundaryKey(candidate)
    )
  );

console.log('\nExceptional pronoun constructions:');

for (const candidate of exceptionalPronounCandidates) {

  const paragraph =
    paragraphLookup.get(
      paragraphKey(candidate)
    );

  if (!paragraph) {
    continue;
  }

  const offset = candidate.boundaryOffset;

  console.log(
    '\n--- ' + boundaryKey(candidate) + ' ---'
  );

  console.log(
    paragraph.text.slice(0, offset) +
    ' [BOUNDARY] ' +
    paragraph.text.slice(offset)
  );
}

console.log('\nExceptional pronoun validation:');

console.table({
  totalPronounCandidates:
    pronounCandidates.length,

  expectedExceptionalCandidates:
    exceptionalPronounKeys.size,

  retrievedExceptionalCandidates:
    exceptionalPronounCandidates.length,

  otherPronounCandidates:
    pronounCandidates.length -
    exceptionalPronounCandidates.length,

  missingParagraphs:
    exceptionalPronounCandidates.filter(
      candidate =>
        !paragraphLookup.has(
          paragraphKey(candidate)
        )
    ).length
});


// 36. Investigate conjunction-led boundaries

const initialConjunctions = new Set([
  'And',
  'But'
]);

const conjunctionCandidates =
  nonPrefixCandidates.filter(candidate =>
    initialConjunctions.has(
      candidate.firstWord
    )
  );

const conjunctionGroups = new Map();

for (const candidate of conjunctionCandidates) {

  const conjunction = candidate.firstWord;

  if (!conjunctionGroups.has(conjunction)) {
    conjunctionGroups.set(conjunction, []);
  }

  conjunctionGroups
    .get(conjunction)
    .push(candidate);
}

console.log('\nConjunction candidate distribution:');

console.table(
  [...conjunctionGroups.entries()].map(
    ([conjunction, candidates]) => ({
      conjunction,
      frequency: candidates.length
    })
  )
);

console.log('\nConjunction grammatical windows:');

for (const [conjunction, candidates] of conjunctionGroups) {

  console.log(
    `\n--- ${conjunction.toUpperCase()} ` +
    `(${candidates.length} candidates) ---`
  );

  for (const candidate of candidates) {

    const words =
      candidate.currentText.match(wordPattern) || [];

    console.log(
      '\nLocation: ' +
      boundaryKey(candidate)
    );

    console.log(
      candidate.previousText.slice(-180) +
      ' | ' +
      candidate.currentText
    );

    console.log(
      'Grammatical window: ' +
      words.slice(1, 7).join(' ')
    );
  }
}

console.log('\nNon-prefix population partition:');

console.table({
  originalNonPrefixCandidates:
    nonPrefixCandidates.length,

  pronounCandidates:
    pronounCandidates.length,

  conjunctionCandidates:
    conjunctionCandidates.length,

  remainingOtherCandidates:
    nonPrefixCandidates.length -
    pronounCandidates.length -
    conjunctionCandidates.length
});


// 37. Record pronoun and conjunction preservation

const preservedPronounCandidates = [
  ...pronounCandidates
];

const preservedConjunctionCandidates = [
  ...conjunctionCandidates
];

const preservedNonPrefixCandidates = [

  ...preservedPronounCandidates,

  ...preservedConjunctionCandidates

];

const preservedNonPrefixKeys = new Set(
  preservedNonPrefixCandidates.map(
    candidate => boundaryKey(candidate)
  )
);

console.log('\nNon-prefix preservation decisions:');

console.table({
  preservedPronouns:
    preservedPronounCandidates.length,

  preservedConjunctions:
    preservedConjunctionCandidates.length,

  totalPreserved:
    preservedNonPrefixCandidates.length,

  uniquePreserved:
    preservedNonPrefixKeys.size,

  duplicateDecisions:
    preservedNonPrefixCandidates.length -
    preservedNonPrefixKeys.size
});


// 38. Isolate remaining uppercase candidates

const finalUppercaseCandidates =
  nonPrefixCandidates.filter(candidate =>
    !preservedNonPrefixKeys.has(
      boundaryKey(candidate)
    )
  );

console.log('\nFinal uppercase population:');

console.table({
  originalUppercaseCandidates:
    uppercaseBoundaries.length,

  classifiedPrefixCandidates:
    prefixCandidates.length,

  classifiedPronounCandidates:
    preservedPronounCandidates.length,

  classifiedConjunctionCandidates:
    preservedConjunctionCandidates.length,

  remainingCandidates:
    finalUppercaseCandidates.length,

  partitionDifference:
    uppercaseBoundaries.length -
    prefixCandidates.length -
    preservedNonPrefixKeys.size -
    finalUppercaseCandidates.length
});


// 39. Investigate final grammatical constructions

const finalCandidateGroups = new Map();

for (const candidate of finalUppercaseCandidates) {

  const word = candidate.firstWord;

  if (!finalCandidateGroups.has(word)) {
    finalCandidateGroups.set(word, []);
  }

  finalCandidateGroups
    .get(word)
    .push(candidate);
}

const rankedFinalGroups = [
  ...finalCandidateGroups.entries()
].sort((a, b) => b[1].length - a[1].length);

console.log('\nFinal grammatical constructions:');

for (const [word, candidates] of rankedFinalGroups) {

  console.log(
    `\n--- ${word.toUpperCase()} ` +
    `(${candidates.length} candidates) ---`
  );

  for (const candidate of candidates) {

    const words =
      candidate.currentText.match(wordPattern) || [];

    console.log(
      '\nLocation: ' +
      boundaryKey(candidate)
    );

    console.log(
      candidate.previousText.slice(-180) +
      ' | ' +
      candidate.currentText
    );

    console.log(
      'Grammatical window: ' +
      words.slice(0, 8).join(' ')
    );
  }
}

const finalGroupedCount = [
  ...finalCandidateGroups.values()
].reduce(
  (total, candidates) =>
    total + candidates.length,
  0
);

console.log('\nFinal population validation:');

console.table({
  expectedCandidates:
    finalUppercaseCandidates.length,

  groupedCandidates:
    finalGroupedCount,

  distinctInitialWords:
    finalCandidateGroups.size,

  groupingDifference:
    finalUppercaseCandidates.length -
    finalGroupedCount
});


// 40. Record final uppercase decisions

const finalAttributionDecisions = new Map([

  [
    '1:15:8:18',
    'Progressive reporting predicate with definite noun phrase'
  ],

  [
    '2:28:3:25',
    'Reporting predicate following title and proper name'
  ]

]);

const finalMergeCandidates =
  finalUppercaseCandidates.filter(candidate =>
    finalAttributionDecisions.has(
      boundaryKey(candidate)
    )
  );

const finalPreserveCandidates =
  finalUppercaseCandidates.filter(candidate =>
    !finalAttributionDecisions.has(
      boundaryKey(candidate)
    )
  );

console.log('\nFinal uppercase decisions:');

console.table(
  finalMergeCandidates.map(candidate => ({
    location: boundaryKey(candidate),

    reason: finalAttributionDecisions.get(
      boundaryKey(candidate)
    )
  }))
);

console.table({
  investigatedCandidates:
    finalUppercaseCandidates.length,

  expectedMerges:
    finalAttributionDecisions.size,

  actualMerges:
    finalMergeCandidates.length,

  preservedCandidates:
    finalPreserveCandidates.length,

  classificationDifference:
    finalUppercaseCandidates.length -
    finalMergeCandidates.length -
    finalPreserveCandidates.length
});


// 41. Consolidate all uppercase classifications

const allUppercaseMergeCandidates = [

  ...capitalizedAttributionCandidates,

  ...finalMergeCandidates

];

const allUppercasePreserveCandidates = [

  ...preservedPrefixCandidates,

  ...preservedNonPrefixCandidates,

  ...finalPreserveCandidates

];

const allUppercaseMergeKeys = new Set(
  allUppercaseMergeCandidates.map(
    candidate => boundaryKey(candidate)
  )
);

const allUppercasePreserveKeys = new Set(
  allUppercasePreserveCandidates.map(
    candidate => boundaryKey(candidate)
  )
);

const overlappingUppercaseDecisions = [
  ...allUppercaseMergeKeys
].filter(key =>
  allUppercasePreserveKeys.has(key)
);

const unclassifiedUppercaseCandidates =
  uppercaseBoundaries.filter(candidate => {

    const key = boundaryKey(candidate);

    return (
      !allUppercaseMergeKeys.has(key) &&
      !allUppercasePreserveKeys.has(key)
    );
  });

const originalUppercaseKeys = new Set(
  uppercaseBoundaries.map(
    candidate => boundaryKey(candidate)
  )
);

const unexpectedUppercaseDecisions = [
  ...allUppercaseMergeKeys,
  ...allUppercasePreserveKeys
].filter(key =>
  !originalUppercaseKeys.has(key)
);

console.log('\nComplete uppercase classification:');

console.table({
  originalCandidates:
    uppercaseBoundaries.length,

  mergeCandidates:
    allUppercaseMergeCandidates.length,

  uniqueMergeCandidates:
    allUppercaseMergeKeys.size,

  preserveCandidates:
    allUppercasePreserveCandidates.length,

  uniquePreserveCandidates:
    allUppercasePreserveKeys.size,

  overlappingDecisions:
    overlappingUppercaseDecisions.length,

  unclassifiedCandidates:
    unclassifiedUppercaseCandidates.length,

  unexpectedDecisions:
    unexpectedUppercaseDecisions.length
});


// 42. Construct complete uppercase removal index

const completeUppercaseRemovals = new Map();

for (const candidate of allUppercaseMergeCandidates) {

  const key = paragraphKey(candidate);

  if (!completeUppercaseRemovals.has(key)) {
    completeUppercaseRemovals.set(
      key,
      new Set()
    );
  }

  completeUppercaseRemovals
    .get(key)
    .add(candidate.boundaryOffset);
}

const completeRemovalCount = [
  ...completeUppercaseRemovals.values()
].reduce(
  (total, offsets) =>
    total + offsets.size,
  0
);

console.log('\nComplete uppercase removal index:');

console.table({
  expectedRemovals:
    allUppercaseMergeKeys.size,

  indexedRemovals:
    completeRemovalCount,

  affectedParagraphs:
    completeUppercaseRemovals.size,

  indexingDifference:
    allUppercaseMergeKeys.size -
    completeRemovalCount
});


// 43. Apply complete uppercase corrections

const completeDialogueParagraphs =
  paragraphs.map(paragraph => {

    const removalOffsets =
      completeUppercaseRemovals.get(
        paragraphKey(paragraph)
      ) || new Set();

    return {
      ...paragraph,

      spansDialogueComplete:
        mergeReportingBoundaries(
          paragraph.spans,
          removalOffsets
        )
    };
  });

const completeDialogueSpanCount =
  completeDialogueParagraphs.reduce(
    (total, paragraph) =>
      total +
      paragraph.spansDialogueComplete.length,
    0
  );

const completeAffectedParagraphs =
  completeDialogueParagraphs.filter(
    paragraph =>
      paragraph.spans.length !==
      paragraph.spansDialogueComplete.length
  );

console.log('\nComplete dialogue correction results:');

console.table({
  originalSpans:
    originalSpanCount,

  primaryCorrectedSpans:
    dialogueSpanCount,

  combinedCorrectedSpans:
    combinedDialogueSpanCount,

  completeCorrectedSpans:
    completeDialogueSpanCount,

  additionalRemovals:
    combinedDialogueSpanCount -
    completeDialogueSpanCount,

  totalRemovals:
    originalSpanCount -
    completeDialogueSpanCount,

  affectedParagraphs:
    completeAffectedParagraphs.length
});


// 44. Validate complete dialogue structural integrity

const completeStructuralErrors =
  completeDialogueParagraphs.filter(
    paragraph =>
      !validateSpans(
        paragraph.text,
        paragraph.spansDialogueComplete
      )
  );

const completeReconstructionErrors =
  completeDialogueParagraphs.filter(
    paragraph => {

      const reconstructedText =
        paragraph.spansDialogueComplete
          .map(span =>
            paragraph.text.slice(
              span.start,
              span.end
            )
          )
          .join('');

      return reconstructedText !== paragraph.text;
    }
  );

console.log('\nComplete dialogue structural validation:');

console.table({
  originalParagraphs:
    paragraphs.length,

  correctedParagraphs:
    completeDialogueParagraphs.length,

  structuralErrors:
    completeStructuralErrors.length,

  reconstructionErrors:
    completeReconstructionErrors.length
});


// 45. Validate complete boundary identities

const completeActualRemovals = new Set();

const completeUnexpectedAdditions = new Set();

const completeSurvivingBoundaries = new Set();

for (const paragraph of completeDialogueParagraphs) {

  const key = paragraphKey(paragraph);

  const originalBoundaries = new Set(
    paragraph.spans.map(span => span.end)
  );

  const correctedBoundaries = new Set(
    paragraph.spansDialogueComplete.map(
      span => span.end
    )
  );

  for (const offset of originalBoundaries) {

    if (!correctedBoundaries.has(offset)) {

      completeActualRemovals.add(
        `${key}:${offset}`
      );
    }
  }

  for (const offset of correctedBoundaries) {

    const identity = `${key}:${offset}`;

    completeSurvivingBoundaries.add(identity);

    if (!originalBoundaries.has(offset)) {

      completeUnexpectedAdditions.add(
        identity
      );
    }
  }
}

const completeMissingRemovals = [
  ...allUppercaseMergeKeys
].filter(key =>
  !completeActualRemovals.has(key)
);

const completeUnexpectedRemovals = [
  ...completeActualRemovals
].filter(key =>
  !allUppercaseMergeKeys.has(key)
);

const completeMissingPreservations = [
  ...allUppercasePreserveKeys
].filter(key =>
  !completeSurvivingBoundaries.has(key)
);

console.log('\nComplete boundary identity validation:');

console.table({
  expectedRemovals:
    allUppercaseMergeKeys.size,

  actualRemovals:
    completeActualRemovals.size,

  missingRemovals:
    completeMissingRemovals.length,

  unexpectedRemovals:
    completeUnexpectedRemovals.length,

  unexpectedAdditions:
    completeUnexpectedAdditions.size,

  expectedPreservations:
    allUppercasePreserveKeys.size,

  actualPreservations:
    allUppercasePreserveKeys.size -
    completeMissingPreservations.length,

  missingPreservations:
    completeMissingPreservations.length
});


// 46. Establish final validation gate

const finalValidation = {

  indexingDifference:
    allUppercaseMergeKeys.size -
    completeRemovalCount,

  duplicateMergeDecisions:
    allUppercaseMergeCandidates.length -
    allUppercaseMergeKeys.size,

  duplicatePreserveDecisions:
    allUppercasePreserveCandidates.length -
    allUppercasePreserveKeys.size,

  overlappingDecisions:
    overlappingUppercaseDecisions.length,

  unclassifiedCandidates:
    unclassifiedUppercaseCandidates.length,

  unexpectedDecisions:
    unexpectedUppercaseDecisions.length,

  paragraphDifference:
    paragraphs.length -
    completeDialogueParagraphs.length,

  structuralErrors:
    completeStructuralErrors.length,

  reconstructionErrors:
    completeReconstructionErrors.length,

  missingRemovals:
    completeMissingRemovals.length,

  unexpectedRemovals:
    completeUnexpectedRemovals.length,

  unexpectedAdditions:
    completeUnexpectedAdditions.size,

  missingPreservations:
    completeMissingPreservations.length,

  removalCountDifference:
    originalSpanCount -
    completeDialogueSpanCount -
    allUppercaseMergeKeys.size
};

const failedValidationChecks =
  Object.entries(finalValidation)
    .filter(([check, value]) => value !== 0);

console.log('\nFinal validation gate:');

console.table(finalValidation);

if (failedValidationChecks.length > 0) {

  console.error(
    'Validation failed. Export aborted.'
  );

  console.table(failedValidationChecks);

  process.exit(1);
}

console.log(
  'All validation checks passed.'
);


// 47. Export dialogue-corrected sentence spans

const fs = require('node:fs');
const path = require('node:path');

const dialogueOutputPath = path.join(
  __dirname,
  '../data/generated/dialogue-spans.json'
);

const dialogueExport =
  completeDialogueParagraphs.map(paragraph => ({

    part: paragraph.part,

    chapter: paragraph.chapter,

    paragraph: paragraph.paragraph,

    text: paragraph.text,

    spans: paragraph.spansDialogueComplete

  }));

fs.mkdirSync(
  path.dirname(dialogueOutputPath),
  { recursive: true }
);

fs.writeFileSync(
  dialogueOutputPath,
  JSON.stringify(dialogueExport, null, 2),
  'utf8'
);

console.log('\nDialogue dataset exported:');

console.table({
  paragraphs:
    dialogueExport.length,

  sentenceSpans:
    completeDialogueSpanCount,

  fileSizeBytes:
    fs.statSync(dialogueOutputPath).size
});

console.log(dialogueOutputPath);


// 48. Validate serialized dialogue dataset

const reloadedDialogueDataset = JSON.parse(
  fs.readFileSync(
    dialogueOutputPath,
    'utf8'
  )
);

const reloadedSpanCount =
  reloadedDialogueDataset.reduce(
    (total, paragraph) =>
      total + paragraph.spans.length,
    0
  );

const reloadedStructuralErrors =
  reloadedDialogueDataset.filter(
    paragraph =>
      !validateSpans(
        paragraph.text,
        paragraph.spans
      )
  );

const serializationMatches =
  JSON.stringify(reloadedDialogueDataset) ===
  JSON.stringify(dialogueExport);

console.log('\nSerialized dialogue dataset validation:');

console.table({
  expectedParagraphs:
    dialogueExport.length,

  reloadedParagraphs:
    reloadedDialogueDataset.length,

  expectedSpans:
    completeDialogueSpanCount,

  reloadedSpans:
    reloadedSpanCount,

  structuralErrors:
    reloadedStructuralErrors.length,

  exactSerializationMatch:
    serializationMatches
});

if (
  !serializationMatches ||
  reloadedStructuralErrors.length > 0
) {
  console.error(
    'Serialized dataset validation failed.'
  );

  process.exit(1);
}
