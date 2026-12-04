
// 1. Import dialogue-corrected sentence spans

const paragraphs = require(
  '../data/generated/dialogue-spans.json'
);

const sentenceSpanCount = paragraphs.reduce(
  (total, paragraph) =>
    total + paragraph.spans.length,
  0
);

const characterCount = paragraphs.reduce(
  (total, paragraph) =>
    total + paragraph.text.length,
  0
);

console.log('\nQuotation analysis dataset:');

console.table({
  paragraphs: paragraphs.length,
  sentenceSpans: sentenceSpanCount,
  characters: characterCount
});


// 2. Define quotation-related characters

const quotationCharacters = new Map([

  ['“', 'Left double quotation mark'],

  ['”', 'Right double quotation mark'],

  ['‘', 'Left single quotation mark'],

  ['’', 'Right single quotation mark / apostrophe'],

  ['"', 'Straight double quotation mark'],

  ["'", 'Straight single quotation mark / apostrophe'],

  ['«', 'Left double angle quotation mark'],

  ['»', 'Right double angle quotation mark'],

  ['‹', 'Left single angle quotation mark'],

  ['›', 'Right single angle quotation mark'],

  ['„', 'Double low quotation mark'],

  ['‚', 'Single low quotation mark']

]);


// 3. Construct quotation character inventory

const quotationInventory = new Map(
  [...quotationCharacters.keys()].map(
    character => [
      character,
      {
        occurrences: 0,
        paragraphs: 0
      }
    ]
  )
);

for (const paragraph of paragraphs) {

  const encounteredCharacters = new Set();

  for (const character of paragraph.text) {

    if (!quotationInventory.has(character)) {
      continue;
    }

    const profile =
      quotationInventory.get(character);

    profile.occurrences++;

    encounteredCharacters.add(character);
  }

  for (const character of encounteredCharacters) {

    quotationInventory
      .get(character)
      .paragraphs++;
  }
}

console.log('\nQuotation character inventory:');

console.table(
  [...quotationInventory.entries()].map(
    ([character, profile]) => ({

      character,

      description:
        quotationCharacters.get(character),

      unicode:
        'U+' +
        character.codePointAt(0)
          .toString(16)
          .toUpperCase()
          .padStart(4, '0'),

      occurrences:
        profile.occurrences,

      paragraphs:
        profile.paragraphs
    })
  )
);


// 4. Examine quotation delimiter balance

const quotationPairs = [

  {
    type: 'Curly double',
    opening: '“',
    closing: '”'
  },

  {
    type: 'Curly single',
    opening: '‘',
    closing: '’'
  },

  {
    type: 'Double angle',
    opening: '«',
    closing: '»'
  },

  {
    type: 'Single angle',
    opening: '‹',
    closing: '›'
  }

];

const quotationBalance = quotationPairs.map(
  pair => {

    const openingCount =
      quotationInventory
        .get(pair.opening)
        .occurrences;

    const closingCount =
      quotationInventory
        .get(pair.closing)
        .occurrences;

    return {

      type: pair.type,

      opening: pair.opening,

      closing: pair.closing,

      openingCount,

      closingCount,

      difference:
        openingCount - closingCount
    };
  }
);

console.log('\nQuotation delimiter balance:');

console.table(quotationBalance);


// 5. Investigate paragraph-level quotation balance

const paragraphQuotationProfiles =
  paragraphs.map(paragraph => {

    const openingCount =
      (paragraph.text.match(/“/gu) || [])
        .length;

    const closingCount =
      (paragraph.text.match(/”/gu) || [])
        .length;

    return {

      part: paragraph.part,

      chapter: paragraph.chapter,

      paragraph: paragraph.paragraph,

      text: paragraph.text,

      openingCount,

      closingCount,

      difference:
        openingCount - closingCount,

      totalMarks:
        openingCount + closingCount
    };
  });

const paragraphsWithoutDoubleQuotes =
  paragraphQuotationProfiles.filter(
    profile => profile.totalMarks === 0
  );

const balancedQuotationParagraphs =
  paragraphQuotationProfiles.filter(
    profile =>
      profile.totalMarks > 0 &&
      profile.difference === 0
  );

const excessOpeningParagraphs =
  paragraphQuotationProfiles.filter(
    profile => profile.difference > 0
  );

const excessClosingParagraphs =
  paragraphQuotationProfiles.filter(
    profile => profile.difference < 0
  );

console.log('\nParagraph-level quotation balance:');

console.table({

  totalParagraphs:
    paragraphs.length,

  withoutDoubleQuotes:
    paragraphsWithoutDoubleQuotes.length,

  balancedWithQuotes:
    balancedQuotationParagraphs.length,

  excessOpening:
    excessOpeningParagraphs.length,

  excessClosing:
    excessClosingParagraphs.length
});


// 6. Measure paragraph imbalance distribution

const quotationDifferenceCounts =
  new Map();

for (const profile of paragraphQuotationProfiles) {

  const difference = profile.difference;

  quotationDifferenceCounts.set(

    difference,

    (quotationDifferenceCounts.get(
      difference
    ) || 0) + 1
  );
}

const rankedQuotationDifferences = [
  ...quotationDifferenceCounts.entries()
].sort(
  (a, b) => a[0] - b[0]
);

console.log('\nParagraph imbalance distribution:');

console.table(
  rankedQuotationDifferences.map(
    ([difference, count]) => ({

      difference,

      paragraphs: count,

      contribution:
        difference * count
    })
  )
);


// 7. Validate paragraph quotation inventory

const paragraphOpeningTotal =
  paragraphQuotationProfiles.reduce(
    (total, profile) =>
      total + profile.openingCount,
    0
  );

const paragraphClosingTotal =
  paragraphQuotationProfiles.reduce(
    (total, profile) =>
      total + profile.closingCount,
    0
  );

const paragraphDifferenceTotal =
  paragraphQuotationProfiles.reduce(
    (total, profile) =>
      total + profile.difference,
    0
  );

const classifiedParagraphCount =

  paragraphsWithoutDoubleQuotes.length +

  balancedQuotationParagraphs.length +

  excessOpeningParagraphs.length +

  excessClosingParagraphs.length;

const distributedParagraphCount = [
  ...quotationDifferenceCounts.values()
].reduce(
  (total, count) => total + count,
  0
);

console.log('\nParagraph inventory validation:');

console.table({

  expectedOpeningMarks:
    quotationInventory.get('“').occurrences,

  actualOpeningMarks:
    paragraphOpeningTotal,

  expectedClosingMarks:
    quotationInventory.get('”').occurrences,

  actualClosingMarks:
    paragraphClosingTotal,

  expectedDifference:
    quotationInventory.get('“').occurrences -
    quotationInventory.get('”').occurrences,

  actualDifference:
    paragraphDifferenceTotal,

  classificationDifference:
    paragraphs.length -
    classifiedParagraphCount,

  distributionDifference:
    paragraphs.length -
    distributedParagraphCount
});


// 8. Inspect unbalanced quotation paragraphs

const unbalancedQuotationParagraphs =
  paragraphQuotationProfiles.filter(
    profile => profile.difference !== 0
  );

console.log('\nUnbalanced quotation paragraphs:');

console.table(
  unbalancedQuotationParagraphs.map(
    profile => ({

      location: [
        profile.part,
        profile.chapter,
        profile.paragraph
      ].join(':'),

      opening:
        profile.openingCount,

      closing:
        profile.closingCount,

      difference:
        profile.difference,

      beginsWith:
        profile.text.slice(0, 90),

      endsWith:
        profile.text.slice(-90)
    })
  )
);


// 9. Group consecutive unbalanced paragraphs

const imbalanceGroups = [];

for (const profile of unbalancedQuotationParagraphs) {

  const previousGroup =
    imbalanceGroups[imbalanceGroups.length - 1];

  const previousProfile =
    previousGroup?.[previousGroup.length - 1];

  const isConsecutive =

    previousProfile &&

    profile.part === previousProfile.part &&

    profile.chapter === previousProfile.chapter &&

    profile.paragraph ===
      previousProfile.paragraph + 1;

  if (isConsecutive) {

    previousGroup.push(profile);

  } else {

    imbalanceGroups.push([profile]);

  }
}

console.log('\nConsecutive imbalance groups:');

console.table(
  imbalanceGroups.map((group, index) => ({

    group: index + 1,

    part: group[0].part,

    chapter: group[0].chapter,

    firstParagraph:
      group[0].paragraph,

    lastParagraph:
      group[group.length - 1].paragraph,

    paragraphCount:
      group.length,

    combinedDifference:
      group.reduce(
        (total, profile) =>
          total + profile.difference,
        0
      )
  }))
);


// 10. Expand contextual observation windows

const paragraphIndexLookup = new Map(
  paragraphQuotationProfiles.map(
    (profile, index) => [

      [
        profile.part,
        profile.chapter,
        profile.paragraph
      ].join(':'),

      index
    ]
  )
);

function quotationParagraphKey(profile) {

  return [
    profile.part,
    profile.chapter,
    profile.paragraph
  ].join(':');
}

const contextualImbalanceGroups =
  imbalanceGroups.map((group, index) => {

    const firstProfile = group[0];

    const lastProfile =
      group[group.length - 1];

    const firstIndex =
      paragraphIndexLookup.get(
        quotationParagraphKey(firstProfile)
      );

    const lastIndex =
      paragraphIndexLookup.get(
        quotationParagraphKey(lastProfile)
      );

    const contextStart =
      Math.max(0, firstIndex - 2);

    const contextEnd =
      Math.min(
        paragraphQuotationProfiles.length,
        lastIndex + 3
      );

    const context =
      paragraphQuotationProfiles
        .slice(contextStart, contextEnd)
        .filter(profile =>

          profile.part === firstProfile.part &&

          profile.chapter === firstProfile.chapter

        );

    return {

      group: index + 1,

      coreParagraphs: group,

      context

    };
  });

console.log('\nContextual imbalance groups:');

console.table(
  contextualImbalanceGroups.map(group => ({

    group: group.group,

    coreParagraphs:
      group.coreParagraphs.length,

    contextualParagraphs:
      group.context.length,

    contextStart:
      quotationParagraphKey(group.context[0]),

    contextEnd:
      quotationParagraphKey(
        group.context[group.context.length - 1]
      )
  }))
);


// 11. Validate contextual grouping

const groupedImbalanceCount =
  imbalanceGroups.reduce(
    (total, group) =>
      total + group.length,
    0
  );

const groupedImbalanceDifference =
  imbalanceGroups.reduce(
    (total, group) =>

      total + group.reduce(
        (subtotal, profile) =>
          subtotal + profile.difference,
        0
      ),

    0
  );

const missingContextualParagraphs = [];

for (const group of contextualImbalanceGroups) {

  const contextualKeys = new Set(
    group.context.map(
      quotationParagraphKey
    )
  );

  for (const profile of group.coreParagraphs) {

    const key =
      quotationParagraphKey(profile);

    if (!contextualKeys.has(key)) {

      missingContextualParagraphs.push(key);

    }
  }
}

console.log('\nContextual grouping validation:');

console.table({

  originalUnbalancedParagraphs:
    unbalancedQuotationParagraphs.length,

  groupedUnbalancedParagraphs:
    groupedImbalanceCount,

  groupingDifference:
    unbalancedQuotationParagraphs.length -
    groupedImbalanceCount,

  originalImbalance:
    paragraphDifferenceTotal,

  groupedImbalance:
    groupedImbalanceDifference,

  missingContextualParagraphs:
    missingContextualParagraphs.length,

  totalGroups:
    imbalanceGroups.length

});


// 12. Inspect selected contextual groups

function inspectImbalanceGroup(groupNumber) {

  const group =
    contextualImbalanceGroups.find(
      item => item.group === groupNumber
    );

  if (!group) {

    console.log(
      `Group ${groupNumber} not found.`
    );

    return;
  }

  const coreKeys = new Set(
    group.coreParagraphs.map(
      quotationParagraphKey
    )
  );

  console.log(
    `\n=== Imbalance group ${groupNumber} ===`
  );

  for (const profile of group.context) {

    const key =
      quotationParagraphKey(profile);

    const role =
      coreKeys.has(key)
        ? 'CORE'
        : 'CONTEXT';

    console.log(

      `\n[${role}] ${key}` +

      ` | Opening: ${profile.openingCount}` +

      ` | Closing: ${profile.closingCount}` +

      ` | Difference: ${profile.difference}\n`

    );

    console.log(profile.text);
  }
}

const requestedGroups =
  process.argv.slice(2).map(Number);

for (const groupNumber of requestedGroups) {

  inspectImbalanceGroup(groupNumber);

}


// 13. Construct quotation character events

const quotationEvents = [];

for (const paragraph of paragraphs) {

  const text = paragraph.text;

  for (let offset = 0; offset < text.length; offset++) {

    const character = text[offset];

    if (!quotationCharacters.has(character)) {
      continue;
    }

    quotationEvents.push({

      part: paragraph.part,

      chapter: paragraph.chapter,

      paragraph: paragraph.paragraph,

      offset,

      character,

      previousCharacter:
        text[offset - 1] || null,

      nextCharacter:
        text[offset + 1] || null,

      paragraphInitial:
        offset === 0,

      paragraphFinal:
        offset === text.length - 1,

      precedingContext:
        text.slice(
          Math.max(0, offset - 40),
          offset
        ),

      followingContext:
        text.slice(
          offset + 1,
          offset + 41
        )

    });
  }
}

console.log('\nQuotation character events:');

console.table({

  totalEvents:
    quotationEvents.length,

  doubleOpeningEvents:
    quotationEvents.filter(
      event => event.character === '“'
    ).length,

  doubleClosingEvents:
    quotationEvents.filter(
      event => event.character === '”'
    ).length,

  singleOpeningEvents:
    quotationEvents.filter(
      event => event.character === '‘'
    ).length,

  singleClosingOrApostropheEvents:
    quotationEvents.filter(
      event => event.character === '’'
    ).length

});


// 14. Investigate quotation event positions

const quotationPositionProfiles =
  [...quotationCharacters.keys()].map(
    character => {

      const events =
        quotationEvents.filter(
          event =>
            event.character === character
        );

      return {

        character,

        total:
          events.length,

        paragraphInitial:
          events.filter(
            event => event.paragraphInitial
          ).length,

        paragraphFinal:
          events.filter(
            event => event.paragraphFinal
          ).length,

        paragraphInternal:
          events.filter(
            event =>
              !event.paragraphInitial &&
              !event.paragraphFinal
          ).length

      };
    }
  ).filter(profile => profile.total > 0);

console.log('\nQuotation event positions:');

console.table(quotationPositionProfiles);


// 15. Validate quotation event identities

function quotationEventKey(event) {

  return (
    quotationParagraphKey(event) +
    ':' +
    event.offset
  );
}

const quotationEventKeys = new Set(
  quotationEvents.map(
    quotationEventKey
  )
);

const expectedQuotationEventCount =
  [...quotationInventory.values()].reduce(
    (total, profile) =>
      total + profile.occurrences,
    0
  );

const quotationEventCharacterErrors =
  quotationEvents.filter(event => {

    const paragraphIndex =
      paragraphIndexLookup.get(
        quotationParagraphKey(event)
      );

    const paragraph =
      paragraphs[paragraphIndex];

    return (
      !paragraph ||
      paragraph.text[event.offset] !==
        event.character
    );
  });

const quotationEventFrequencyErrors = [];

for (const [character, profile] of quotationInventory) {

  const actualCount =
    quotationEvents.filter(
      event => event.character === character
    ).length;

  if (actualCount !== profile.occurrences) {

    quotationEventFrequencyErrors.push({
      character,
      expected: profile.occurrences,
      actual: actualCount
    });

  }
}

console.log('\nQuotation event validation:');

console.table({

  expectedEvents:
    expectedQuotationEventCount,

  actualEvents:
    quotationEvents.length,

  uniqueEvents:
    quotationEventKeys.size,

  duplicateEvents:
    quotationEvents.length -
    quotationEventKeys.size,

  characterErrors:
    quotationEventCharacterErrors.length,

  frequencyErrors:
    quotationEventFrequencyErrors.length

});


// 16. Record initial contextual quotation decisions

const contextualQuotationDecisions = new Map([

  [
    '1:10:51',
    {
      action: 'carry',
      reason: 'Nested verse quotation'
    }
  ],

  [
    '1:11:25',
    {
      action: 'carry',
      reason: 'German verse quotation'
    }
  ],

  [
    '1:16:7',
    {
      action: 'carry',
      reason: 'Continuous internal monologue'
    }
  ],

  [
    '1:17:6',
    {
      action: 'carry',
      reason: 'Repeated verse quotation'
    }
  ],

  [
    '2:3:10',
    {
      action: 'infer-close',
      reason: 'Interrupted dialogue; speaker changes'
    }
  ],

  [
    '2:8:7',
    {
      action: 'carry',
      reason: 'Continuous reasoning; thought to speech',
      provisional: true
    }
  ],

  [
    '3:14:4',
    {
      action: 'carry',
      reason: 'Letter with signature and postscript'
    }
  ],

  [
    '3:16:8',
    {
      action: 'carry',
      reason: 'Continuous reflection'
    }
  ],

  [
    '3:28:16',
    {
      action: 'infer-close',
      reason: 'Dialogue; responding speaker'
    }
  ]

]);

console.log('\nInitial contextual quotation decisions:');

console.table(
  [...contextualQuotationDecisions.entries()]
    .map(([location, decision]) => ({

      location,

      action: decision.action,

      reason: decision.reason,

      provisional:
        decision.provisional || false

    }))
);


// 17. Validate contextual quotation decisions

const excessOpeningKeys = new Set(
  excessOpeningParagraphs.map(
    quotationParagraphKey
  )
);

const invalidContextualQuotationDecisions = [
  ...contextualQuotationDecisions.keys()
].filter(
  key => !excessOpeningKeys.has(key)
);

const carryDecisions = [
  ...contextualQuotationDecisions.values()
].filter(
  decision => decision.action === 'carry'
);

const inferredClosureDecisions = [
  ...contextualQuotationDecisions.values()
].filter(
  decision => decision.action === 'infer-close'
);

const unresolvedExcessOpeningParagraphs =
  excessOpeningParagraphs.filter(
    profile =>
      !contextualQuotationDecisions.has(
        quotationParagraphKey(profile)
      )
  );

console.log('\nContextual quotation decision validation:');

console.table({

  excessOpeningParagraphs:
    excessOpeningParagraphs.length,

  recordedDecisions:
    contextualQuotationDecisions.size,

  carryDecisions:
    carryDecisions.length,

  inferredClosureDecisions:
    inferredClosureDecisions.length,

  unresolvedParagraphs:
    unresolvedExcessOpeningParagraphs.length,

  invalidDecisions:
    invalidContextualQuotationDecisions.length,

  coverageDifference:

    excessOpeningParagraphs.length -

    contextualQuotationDecisions.size -

    unresolvedExcessOpeningParagraphs.length

});


// 18. Extend contextual quotation decisions

const additionalQuotationDecisions = [

  [
    '5:23:8',
    {
      action: 'carry',
      reason: 'Letter salutation'
    }
  ],

  [
    '5:23:9',
    {
      action: 'carry',
      reason: 'Letter body preceding signature'
    }
  ],

  [
    '5:25:18',
    {
      action: 'carry',
      reason: 'Letter salutation'
    }
  ],

  [
    '5:25:19',
    {
      action: 'carry',
      reason: 'Letter body preceding signature'
    }
  ],

  [
    '5:27:14',
    {
      action: 'reinterpret-close',
      anchor: '—“',
      reason: 'Incorrectly oriented final delimiter'
    }
  ],

  [
    '6:16:16',
    {
      action: 'carry',
      reason: 'Continuous internal monologue'
    }
  ],

  [
    '7:25:65',
    {
      action: 'infer-close-internal',
      anchor: '_tant pis pour elle._',
      reason: 'Transition from thought to narration'
    }
  ],

  [
    '7:28:3',
    {
      action: 'infer-close-internal',
      anchor: '_Modes et robes,_',
      reason: 'Transition to reading attribution'
    }
  ],

  [
    '7:31:2',
    {
      action: 'infer-close-internal',
      anchor: '_ma tante!_',
      reason: 'Missing delimiter before reporting clause'
    }
  ],

  [
    '8:2:17',
    {
      action: 'infer-close-internal',
      anchor: '_Jivio!_',
      reason: 'Missing delimiter before reporting clause'
    }
  ]

];

for (const [key, decision] of additionalQuotationDecisions) {

  if (contextualQuotationDecisions.has(key)) {

    throw new Error(
      `Duplicate quotation decision: ${key}`
    );

  }

  contextualQuotationDecisions.set(
    key,
    decision
  );
}

console.log('\nAdditional contextual quotation decisions:');

console.table(
  additionalQuotationDecisions.map(
    ([location, decision]) => ({

      location,

      action: decision.action,

      anchor: decision.anchor || '',

      reason: decision.reason

    })
  )
);


// 19. Resolve contextual boundary offsets

const resolvedQuotationOverrides = [];

const quotationAnchorErrors = [];

for (const [location, decision] of contextualQuotationDecisions) {

  if (!decision.anchor) {
    continue;
  }

  const paragraphIndex =
    paragraphIndexLookup.get(location);

  const paragraph =
    paragraphs[paragraphIndex];

  if (!paragraph) {

    quotationAnchorErrors.push({
      location,
      error: 'Paragraph not found'
    });

    continue;
  }

  const anchorStart =
    paragraph.text.indexOf(decision.anchor);

  const anchorEnd =
    anchorStart + decision.anchor.length;

  const anchorIsUnique =

    anchorStart !== -1 &&

    anchorStart ===
      paragraph.text.lastIndexOf(
        decision.anchor
      );

  if (!anchorIsUnique) {

    quotationAnchorErrors.push({
      location,
      error: 'Anchor missing or ambiguous'
    });

    continue;
  }

  const offset =

    decision.action === 'reinterpret-close'

      ? anchorEnd - 1

      : anchorEnd;

  const physicalCharacter =

    decision.action === 'reinterpret-close'

      ? paragraph.text[offset]

      : null;

  if (

    decision.action === 'reinterpret-close' &&

    physicalCharacter !== '“'

  ) {

    quotationAnchorErrors.push({
      location,
      error: 'Unexpected physical character'
    });

    continue;
  }

  resolvedQuotationOverrides.push({

    location,

    action: decision.action,

    offset,

    physicalCharacter,

    inferred:
      decision.action === 'infer-close-internal',

    precedingContext:
      paragraph.text.slice(
        Math.max(0, offset - 40),
        offset
      ),

    followingContext:
      paragraph.text.slice(
        offset,
        offset + 40
      ),

    reason: decision.reason

  });
}

console.log('\nResolved quotation boundary overrides:');

console.table(resolvedQuotationOverrides);

console.log('\nQuotation anchor errors:');

console.table(quotationAnchorErrors);


// 20. Recalculate contextual decision coverage

const updatedActionCounts = new Map();

for (const decision of contextualQuotationDecisions.values()) {

  updatedActionCounts.set(

    decision.action,

    (updatedActionCounts.get(
      decision.action
    ) || 0) + 1

  );
}

const remainingQuotationDecisions =
  excessOpeningParagraphs.filter(
    profile =>
      !contextualQuotationDecisions.has(
        quotationParagraphKey(profile)
      )
  );

const updatedInvalidDecisions = [
  ...contextualQuotationDecisions.keys()
].filter(
  key => !excessOpeningKeys.has(key)
);

console.log('\nUpdated quotation action counts:');

console.table(
  [...updatedActionCounts.entries()].map(
    ([action, count]) => ({
      action,
      count
    })
  )
);

console.log('\nUpdated contextual decision validation:');

console.table({

  excessOpeningParagraphs:
    excessOpeningParagraphs.length,

  recordedDecisions:
    contextualQuotationDecisions.size,

  unresolvedParagraphs:
    remainingQuotationDecisions.length,

  invalidDecisions:
    updatedInvalidDecisions.length,

  resolvedBoundaryOverrides:
    resolvedQuotationOverrides.length,

  anchorErrors:
    quotationAnchorErrors.length,

  coverageDifference:

    excessOpeningParagraphs.length -

    contextualQuotationDecisions.size -

    remainingQuotationDecisions.length

});

console.log('\nRemaining quotation decisions:');

console.table(
  remainingQuotationDecisions.map(
    profile => ({

      location:
        quotationParagraphKey(profile),

      difference:
        profile.difference,

      beginsWith:
        profile.text.slice(0, 80)

    })
  )
);


// 21. Complete contextual quotation decisions

const extendedMonologueRanges = [

  {
    part: 8,
    chapter: 12,
    start: 4,
    end: 9
  },

  {
    part: 8,
    chapter: 12,
    start: 11,
    end: 12
  },

  {
    part: 8,
    chapter: 12,
    start: 22,
    end: 22
  },

  {
    part: 8,
    chapter: 13,
    start: 5,
    end: 11
  },

  {
    part: 8,
    chapter: 13,
    start: 14,
    end: 14
  },

  {
    part: 8,
    chapter: 19,
    start: 4,
    end: 5
  },

  {
    part: 8,
    chapter: 19,
    start: 13,
    end: 14
  }

];

let extendedMonologueDecisionCount = 0;

for (const range of extendedMonologueRanges) {

  for (

    let paragraph = range.start;

    paragraph <= range.end;

    paragraph++

  ) {

    const key = [

      range.part,

      range.chapter,

      paragraph

    ].join(':');

    if (contextualQuotationDecisions.has(key)) {

      throw new Error(
        `Duplicate quotation decision: ${key}`
      );

    }

    contextualQuotationDecisions.set(

      key,

      {
        action: 'carry',
        reason: 'Extended internal monologue'
      }

    );

    extendedMonologueDecisionCount++;
  }
}

console.log('\nExtended monologue decisions:');

console.table({

  ranges:
    extendedMonologueRanges.length,

  additionalDecisions:
    extendedMonologueDecisionCount,

  totalDecisions:
    contextualQuotationDecisions.size

});


// 22. Validate complete contextual coverage

const finalQuotationActionCounts = new Map();

for (const decision of contextualQuotationDecisions.values()) {

  finalQuotationActionCounts.set(

    decision.action,

    (finalQuotationActionCounts.get(
      decision.action
    ) || 0) + 1

  );
}

const finalUnresolvedQuotationParagraphs =
  excessOpeningParagraphs.filter(
    profile =>
      !contextualQuotationDecisions.has(
        quotationParagraphKey(profile)
      )
  );

const finalInvalidQuotationDecisions = [
  ...contextualQuotationDecisions.keys()
].filter(
  key => !excessOpeningKeys.has(key)
);

const validQuotationActions = new Set([

  'carry',

  'infer-close',

  'reinterpret-close',

  'infer-close-internal'

]);

const invalidQuotationActions = [
  ...contextualQuotationDecisions.entries()
].filter(
  ([key, decision]) =>
    !validQuotationActions.has(
      decision.action
    )
);

console.log('\nFinal quotation action counts:');

console.table(
  [...finalQuotationActionCounts.entries()]
    .map(([action, count]) => ({

      action,

      count

    }))
);

console.log('\nComplete contextual coverage validation:');

console.table({

  excessOpeningParagraphs:
    excessOpeningParagraphs.length,

  recordedDecisions:
    contextualQuotationDecisions.size,

  unresolvedParagraphs:
    finalUnresolvedQuotationParagraphs.length,

  invalidDecisions:
    finalInvalidQuotationDecisions.length,

  invalidActions:
    invalidQuotationActions.length,

  anchorErrors:
    quotationAnchorErrors.length

});


// 23. Reconcile global quotation imbalance

const unmarkedVerseCarryKeys = new Set([

  '1:10:51',

  '1:11:25',

  '1:17:6'

]);

const invalidVerseCarryKeys = [
  ...unmarkedVerseCarryKeys
].filter(
  key =>
    contextualQuotationDecisions.get(key)
      ?.action !== 'carry'
);

const totalCarryCount =
  finalQuotationActionCounts.get('carry') || 0;

const expectedRepeatedOpeningCount =

  totalCarryCount -

  unmarkedVerseCarryKeys.size;

const expectedInferredClosingCount =

  (finalQuotationActionCounts.get(
    'infer-close'
  ) || 0) +

  (finalQuotationActionCounts.get(
    'infer-close-internal'
  ) || 0);

const expectedReinterpretedClosingCount =
  finalQuotationActionCounts.get(
    'reinterpret-close'
  ) || 0;

const explainedQuotationImbalance =

  expectedRepeatedOpeningCount +

  expectedInferredClosingCount +

  (2 * expectedReinterpretedClosingCount);

const effectiveOpeningCount =

  quotationInventory.get('“').occurrences -

  expectedRepeatedOpeningCount -

  expectedReinterpretedClosingCount;

const effectiveClosingCount =

  quotationInventory.get('”').occurrences +

  expectedInferredClosingCount +

  expectedReinterpretedClosingCount;

console.log('\nGlobal quotation imbalance reconciliation:');

console.table({

  originalImbalance:
    paragraphDifferenceTotal,

  totalCarryDecisions:
    totalCarryCount,

  unmarkedVerseCarries:
    unmarkedVerseCarryKeys.size,

  expectedRepeatedOpenings:
    expectedRepeatedOpeningCount,

  expectedInferredClosures:
    expectedInferredClosingCount,

  expectedReinterpretedClosures:
    expectedReinterpretedClosingCount,

  explainedImbalance:
    explainedQuotationImbalance,

  unexplainedImbalance:

    paragraphDifferenceTotal -

    explainedQuotationImbalance,

  effectiveOpeningCount,

  effectiveClosingCount,

  effectiveDifference:

    effectiveOpeningCount -

    effectiveClosingCount,

  invalidVerseCarryKeys:
    invalidVerseCarryKeys.length

});



// 24. Construct functional double quotation events

const quotationOverrideLookup = new Map(

  resolvedQuotationOverrides.map(
    override => [

      `${override.location}:${override.offset}`,

      override

    ]
  )
);

const functionalDoubleEvents = quotationEvents

  .filter(event =>
    event.character === '“' ||
    event.character === '”'
  )

  .map(event => {

    const override =
      quotationOverrideLookup.get(
        quotationEventKey(event)
      );

    const reinterpreted =
      override?.action === 'reinterpret-close';

    return {

      location:
        quotationParagraphKey(event),

      offset:
        event.offset,

      character:
        event.character,

      role:

        reinterpreted ||
        event.character === '”'

          ? 'close'

          : 'open',

      origin:

        reinterpreted

          ? 'reinterpreted'

          : 'physical',

      width: 1

    };
  });

for (const override of resolvedQuotationOverrides) {

  if (override.action !== 'infer-close-internal') {
    continue;
  }

  functionalDoubleEvents.push({

    location: override.location,

    offset: override.offset,

    character: null,

    role: 'close',

    origin: 'inferred-internal',

    width: 0

  });
}

for (const [location, decision] of contextualQuotationDecisions) {

  if (decision.action !== 'infer-close') {
    continue;
  }

  const paragraph =
    paragraphs[
      paragraphIndexLookup.get(location)
    ];

  functionalDoubleEvents.push({

    location,

    offset: paragraph.text.length,

    character: null,

    role: 'close',

    origin: 'inferred-paragraph-end',

    width: 0

  });
}

console.log('\nFunctional double quotation events:');

console.table({

  physicalOpenings:
    functionalDoubleEvents.filter(
      event => event.role === 'open'
    ).length,

  physicalClosures:
    functionalDoubleEvents.filter(
      event =>
        event.role === 'close' &&
        event.origin === 'physical'
    ).length,

  reinterpretedClosures:
    functionalDoubleEvents.filter(
      event => event.origin === 'reinterpreted'
    ).length,

  inferredInternalClosures:
    functionalDoubleEvents.filter(
      event => event.origin === 'inferred-internal'
    ).length,

  inferredParagraphClosures:
    functionalDoubleEvents.filter(
      event => event.origin === 'inferred-paragraph-end'
    ).length,

  totalEvents:
    functionalDoubleEvents.length

});


// 25. Index functional quotation events

const functionalEventLookup = new Map();

for (const event of functionalDoubleEvents) {

  if (!functionalEventLookup.has(event.location)) {

    functionalEventLookup.set(
      event.location,
      []
    );

  }

  functionalEventLookup
    .get(event.location)
    .push(event);
}

for (const events of functionalEventLookup.values()) {

  events.sort((a, b) =>

    a.offset - b.offset ||

    a.width - b.width

  );
}

const indexedFunctionalEventCount =
  [...functionalEventLookup.values()].reduce(
    (total, events) =>
      total + events.length,
    0
  );

console.log('\nFunctional quotation event indexing:');

console.table({

  totalEvents:
    functionalDoubleEvents.length,

  indexedEvents:
    indexedFunctionalEventCount,

  indexedParagraphs:
    functionalEventLookup.size,

  indexingDifference:

    functionalDoubleEvents.length -

    indexedFunctionalEventCount

});


// 26. Parse double quotation units

const doubleQuotationUnits = [];

const repeatedOpeningEvents = [];

const doubleQuotationParserErrors = [];

let activeDoubleQuotation = null;

let previousParagraph = null;

let nextQuotationId = 1;

for (const paragraph of paragraphs) {

  const location =
    quotationParagraphKey(paragraph);

  const events =
    functionalEventLookup.get(location) || [];

  const chapterChanged =

    previousParagraph &&

    (

      paragraph.part !==
        previousParagraph.part ||

      paragraph.chapter !==
        previousParagraph.chapter

    );

  if (chapterChanged && activeDoubleQuotation) {

    doubleQuotationParserErrors.push({

      location,

      error: 'Open quotation at chapter boundary',

      quotationId: activeDoubleQuotation.id

    });

    activeDoubleQuotation = null;
  }

  for (const event of events) {

    if (event.role === 'open') {

      if (activeDoubleQuotation) {

        if (event.offset === 0) {

          repeatedOpeningEvents.push({

            location,

            offset: event.offset,

            quotationId: activeDoubleQuotation.id

          });

          activeDoubleQuotation
            .continuationLocations
            .push(location);

        } else {

          doubleQuotationParserErrors.push({

            location,

            offset: event.offset,

            error: 'Unexpected internal opening',

            quotationId: activeDoubleQuotation.id

          });

        }

      } else {

        activeDoubleQuotation = {

          id: nextQuotationId++,

          start: {

            location,

            offset: event.offset

          },

          continuationLocations: []

        };
      }

    } else if (event.role === 'close') {

      if (!activeDoubleQuotation) {

        doubleQuotationParserErrors.push({

          location,

          offset: event.offset,

          error: 'Closing without active quotation'

        });

        continue;
      }

      doubleQuotationUnits.push({

        ...activeDoubleQuotation,

        end: {

          location,

          offset: event.offset + event.width

        },

        closingOrigin: event.origin

      });

      activeDoubleQuotation = null;
    }
  }

  const decision =
    contextualQuotationDecisions.get(location);

  if (activeDoubleQuotation) {

    const authorizedCarry =

      decision?.action === 'carry' ||

      (

        events.length === 0 &&

        previousParagraph !== null &&

        !chapterChanged

      );

    if (!authorizedCarry) {

      doubleQuotationParserErrors.push({

        location,

        error: 'Unauthorized paragraph carry',

        quotationId: activeDoubleQuotation.id

      });

    }

  } else if (decision?.action === 'carry') {

    doubleQuotationParserErrors.push({

      location,

      error: 'Expected carry without active quotation'

    });

  }

  previousParagraph = paragraph;
}

if (activeDoubleQuotation) {

  doubleQuotationParserErrors.push({

    location:
      quotationParagraphKey(previousParagraph),

    error: 'Unclosed quotation at end of corpus',

    quotationId: activeDoubleQuotation.id

  });
}

console.log('\nDouble quotation parser results:');

console.table({

  completedQuotations:
    doubleQuotationUnits.length,

  repeatedOpenings:
    repeatedOpeningEvents.length,

  parserErrors:
    doubleQuotationParserErrors.length,

  unfinishedQuotation:
    activeDoubleQuotation ? 1 : 0

});

console.log('\nDouble quotation parser errors:');

console.table(doubleQuotationParserErrors);


// 27. Validate double quotation parser results

const multiParagraphDoubleQuotations =
  doubleQuotationUnits.filter(
    quotation =>
      quotation.start.location !==
      quotation.end.location
  );

const inferredDoubleQuotations =
  doubleQuotationUnits.filter(
    quotation =>
      quotation.closingOrigin.startsWith(
        'inferred'
      )
  );

const reinterpretedDoubleQuotations =
  doubleQuotationUnits.filter(
    quotation =>
      quotation.closingOrigin ===
        'reinterpreted'
  );

console.log('\nDouble quotation parser validation:');

console.table({

  expectedQuotationUnits:
    effectiveOpeningCount,

  actualQuotationUnits:
    doubleQuotationUnits.length,

  quotationCountDifference:

    effectiveOpeningCount -

    doubleQuotationUnits.length,

  expectedRepeatedOpenings:
    expectedRepeatedOpeningCount,

  actualRepeatedOpenings:
    repeatedOpeningEvents.length,

  repeatedOpeningDifference:

    expectedRepeatedOpeningCount -

    repeatedOpeningEvents.length,

  expectedInferredClosures:
    expectedInferredClosingCount,

  actualInferredClosures:
    inferredDoubleQuotations.length,

  expectedReinterpretedClosures:
    expectedReinterpretedClosingCount,

  actualReinterpretedClosures:
    reinterpretedDoubleQuotations.length,

  multiParagraphQuotations:
    multiParagraphDoubleQuotations.length,

  parserErrors:
    doubleQuotationParserErrors.length

});

console.log('\nMulti-paragraph double quotations:');

console.table(

  multiParagraphDoubleQuotations.map(
    quotation => ({

      id: quotation.id,

      startLocation:
        quotation.start.location,

      startOffset:
        quotation.start.offset,

      endLocation:
        quotation.end.location,

      endOffset:
        quotation.end.offset,

      repeatedOpenings:
        quotation.continuationLocations.length,

      closingOrigin:
        quotation.closingOrigin

    })
  )
);


// 28. Construct paragraph-local quotation spans

const doubleQuotationSpans = [];

const quotationProjectionErrors = [];

for (const quotation of doubleQuotationUnits) {

  const startIndex =
    paragraphIndexLookup.get(
      quotation.start.location
    );

  const endIndex =
    paragraphIndexLookup.get(
      quotation.end.location
    );

  if (

    startIndex === undefined ||

    endIndex === undefined ||

    startIndex > endIndex

  ) {

    quotationProjectionErrors.push({

      quotationId: quotation.id,

      error: 'Invalid paragraph range'

    });

    continue;
  }

  for (

    let index = startIndex;

    index <= endIndex;

    index++

  ) {

    const paragraph = paragraphs[index];

    const start =

      index === startIndex

        ? quotation.start.offset

        : 0;

    const end =

      index === endIndex

        ? quotation.end.offset

        : paragraph.text.length;

    doubleQuotationSpans.push({

      quotationId: quotation.id,

      location:
        quotationParagraphKey(paragraph),

      start,

      end,

      containsOpening:
        index === startIndex,

      containsClosingBoundary:
        index === endIndex

    });
  }
}

console.log('\nParagraph-local quotation spans:');

console.table({

  quotationUnits:
    doubleQuotationUnits.length,

  localQuotationSpans:
    doubleQuotationSpans.length,

  additionalParagraphSpans:

    doubleQuotationSpans.length -

    doubleQuotationUnits.length,

  projectionErrors:
    quotationProjectionErrors.length

});


// 29. Index paragraph-local quotation spans

const doubleQuotationSpanLookup = new Map();

for (const span of doubleQuotationSpans) {

  if (!doubleQuotationSpanLookup.has(span.location)) {

    doubleQuotationSpanLookup.set(
      span.location,
      []
    );

  }

  doubleQuotationSpanLookup
    .get(span.location)
    .push(span);
}

for (const spans of doubleQuotationSpanLookup.values()) {

  spans.sort(
    (a, b) => a.start - b.start
  );

}

const indexedDoubleQuotationSpanCount =
  [...doubleQuotationSpanLookup.values()]
    .reduce(
      (total, spans) =>
        total + spans.length,
      0
    );

console.log('\nQuotation span indexing:');

console.table({

  localQuotationSpans:
    doubleQuotationSpans.length,

  indexedQuotationSpans:
    indexedDoubleQuotationSpanCount,

  paragraphsContainingQuotedMaterial:
    doubleQuotationSpanLookup.size,

  indexingDifference:

    doubleQuotationSpans.length -

    indexedDoubleQuotationSpanCount

});


// 30. Validate quotation span structure

const quotationSpanStructuralErrors = [];

for (const [location, spans] of doubleQuotationSpanLookup) {

  const paragraph =
    paragraphs[
      paragraphIndexLookup.get(location)
    ];

  for (let index = 0; index < spans.length; index++) {

    const span = spans[index];

    const previousSpan = spans[index - 1];

    const invalidOffsets =

      !Number.isInteger(span.start) ||

      !Number.isInteger(span.end) ||

      span.start < 0 ||

      span.end > paragraph.text.length ||

      span.start >= span.end;

    if (invalidOffsets) {

      quotationSpanStructuralErrors.push({

        location,

        quotationId: span.quotationId,

        error: 'Invalid quotation span offsets'

      });
    }

    if (

      previousSpan &&

      previousSpan.end > span.start

    ) {

      quotationSpanStructuralErrors.push({

        location,

        quotationId: span.quotationId,

        error: 'Overlapping outer quotation spans'

      });
    }

    if (

      span.containsOpening &&

      paragraph.text[span.start] !== '“'

    ) {

      quotationSpanStructuralErrors.push({

        location,

        quotationId: span.quotationId,

        error: 'Invalid opening delimiter'

      });
    }
  }
}

console.log('\nQuotation span structural validation:');

console.table({

  validatedSpans:
    doubleQuotationSpans.length,

  structuralErrors:
    quotationSpanStructuralErrors.length

});

console.table(quotationSpanStructuralErrors);


// 31. Validate quotation boundaries and continuity

const quotationSpansById = new Map();

for (const span of doubleQuotationSpans) {

  if (!quotationSpansById.has(span.quotationId)) {

    quotationSpansById.set(
      span.quotationId,
      []
    );

  }

  quotationSpansById
    .get(span.quotationId)
    .push(span);
}

const quotationContinuityErrors = [];

for (const quotation of doubleQuotationUnits) {

  const spans =
    quotationSpansById.get(quotation.id) || [];

  const startIndex =
    paragraphIndexLookup.get(
      quotation.start.location
    );

  const endIndex =
    paragraphIndexLookup.get(
      quotation.end.location
    );

  const expectedSpanCount =
    endIndex - startIndex + 1;

  const firstSpan = spans[0];

  const lastSpan = spans[spans.length - 1];

  const invalidEndpoints =

    !firstSpan ||

    !lastSpan ||

    firstSpan.location !== quotation.start.location ||

    firstSpan.start !== quotation.start.offset ||

    lastSpan.location !== quotation.end.location ||

    lastSpan.end !== quotation.end.offset;

  if (

    invalidEndpoints ||

    spans.length !== expectedSpanCount

  ) {

    quotationContinuityErrors.push({

      quotationId: quotation.id,

      error: 'Incorrect quotation projection'

    });
  }

  for (let index = 0; index < spans.length; index++) {

    const span = spans[index];

    const paragraph =
      paragraphs[startIndex + index];

    const openingParagraph =
      paragraphs[startIndex];

    if (

      !paragraph ||

      span.location !==
        quotationParagraphKey(paragraph) ||

      paragraph.part !== openingParagraph.part ||

      paragraph.chapter !== openingParagraph.chapter ||

      (index > 0 && span.start !== 0) ||

      (
        index < spans.length - 1 &&
        span.end !== paragraph.text.length
      ) ||

      span.containsOpening !== (index === 0) ||

      span.containsClosingBoundary !==
        (index === spans.length - 1)

    ) {

      quotationContinuityErrors.push({

        quotationId: quotation.id,

        location: span.location,

        error: 'Invalid paragraph continuity'

      });
    }
  }

  const closingEvents =

    (
      functionalEventLookup.get(
        quotation.end.location
      ) || []
    ).filter(event =>

      event.role === 'close' &&

      event.offset + event.width ===
        quotation.end.offset &&

      event.origin === quotation.closingOrigin

    );

  if (closingEvents.length !== 1) {

    quotationContinuityErrors.push({

      quotationId: quotation.id,

      error: 'Invalid functional closing boundary'

    });
  }
}

console.log('\nQuotation continuity validation:');

console.table({

  validatedQuotationUnits:
    doubleQuotationUnits.length,

  projectedQuotationIds:
    quotationSpansById.size,

  continuityErrors:
    quotationContinuityErrors.length

});

console.table(quotationContinuityErrors);


// 32. Identify unmarked quoted paragraphs

const unmarkedQuotedParagraphs =

  paragraphs.filter(paragraph => {

    const location =
      quotationParagraphKey(paragraph);

    return (

      doubleQuotationSpanLookup.has(location) &&

      !/[“”]/u.test(paragraph.text)

    );
  });

console.log('\nUnmarked quoted paragraphs:');

console.table(

  unmarkedQuotedParagraphs.map(paragraph => {

    const location =
      quotationParagraphKey(paragraph);

    const spans =
      doubleQuotationSpanLookup.get(location);

    return {

      location,

      quotationIds:

        spans.map(
          span => span.quotationId
        ).join(', '),

      fullyQuoted:

        spans.length === 1 &&

        spans[0].start === 0 &&

        spans[0].end === paragraph.text.length,

      text: paragraph.text

    };
  })
);

console.log('\nUnmarked quotation coverage:');

console.table({

  paragraphsWithDoubleQuotationMarks:

    paragraphs.length -

    paragraphsWithoutDoubleQuotes.length,

  paragraphsContainingQuotedMaterial:
    doubleQuotationSpanLookup.size,

  unmarkedQuotedParagraphs:
    unmarkedQuotedParagraphs.length

});


// 33. Investigate single quotation containment

const singleOpeningEvents =
  quotationEvents.filter(
    event => event.character === '‘'
  );

const singleRightEvents =
  quotationEvents.filter(
    event => event.character === '’'
  );

function findContainingDoubleQuotation(
  location,
  offset
) {

  const spans =
    doubleQuotationSpanLookup.get(location) || [];

  return spans.find(
    span =>

      offset >= span.start &&

      offset < span.end

  ) || null;
}

const singleOpeningProfiles =
  singleOpeningEvents.map(event => {

    const location =
      quotationParagraphKey(event);

    const containingSpan =
      findContainingDoubleQuotation(
        location,
        event.offset
      );

    return {

      location,

      offset: event.offset,

      outerQuotationId:
        containingSpan?.quotationId ?? null,

      insideDoubleQuotation:
        containingSpan !== null,

      precedingContext:
        event.precedingContext,

      followingContext:
        event.followingContext

    };
  });

const nestedSingleOpeningProfiles =
  singleOpeningProfiles.filter(
    profile => profile.insideDoubleQuotation
  );

const independentSingleOpeningProfiles =
  singleOpeningProfiles.filter(
    profile => !profile.insideDoubleQuotation
  );

console.log('\nSingle quotation containment:');

console.table({

  singleOpeningMarks:
    singleOpeningEvents.length,

  rightSingleMarks:
    singleRightEvents.length,

  insideDoubleQuotations:
    nestedSingleOpeningProfiles.length,

  outsideDoubleQuotations:
    independentSingleOpeningProfiles.length,

  classificationDifference:

    singleOpeningEvents.length -

    nestedSingleOpeningProfiles.length -

    independentSingleOpeningProfiles.length

});

console.log('\nIndependent single opening marks:');

console.table(
  independentSingleOpeningProfiles
);


// 34. Classify right single mark environments

function isQuotationAdjacentLetter(character) {

  return (

    typeof character === 'string' &&

    /^\p{L}$/u.test(character)

  );
}

const rightSingleMarkProfiles =
  singleRightEvents.map(event => {

    const previousIsLetter =
      isQuotationAdjacentLetter(
        event.previousCharacter
      );

    const nextIsLetter =
      isQuotationAdjacentLetter(
        event.nextCharacter
      );

    let environment;

    if (previousIsLetter && nextIsLetter) {

      environment = 'letter-letter';

    } else if (previousIsLetter) {

      environment = 'letter-nonletter';

    } else if (nextIsLetter) {

      environment = 'nonletter-letter';

    } else {

      environment = 'nonletter-nonletter';

    }

    const location =
      quotationParagraphKey(event);

    const containingSpan =
      findContainingDoubleQuotation(
        location,
        event.offset
      );

    return {

      ...event,

      location,

      environment,

      outerQuotationId:
        containingSpan?.quotationId ?? null

    };
  });

const rightSingleEnvironmentCounts =
  new Map();

for (const profile of rightSingleMarkProfiles) {

  const environment =
    profile.environment;

  rightSingleEnvironmentCounts.set(

    environment,

    (rightSingleEnvironmentCounts.get(
      environment
    ) || 0) + 1

  );
}

console.log('\nRight single mark environments:');

console.table(

  [...rightSingleEnvironmentCounts.entries()]
    .map(([environment, count]) => ({

      environment,

      count,

      percentage:

        (
          count /
          singleRightEvents.length *
          100
        ).toFixed(2) + '%'

    }))
);

const classifiedRightSingleCount =
  [...rightSingleEnvironmentCounts.values()]
    .reduce(
      (total, count) => total + count,
      0
    );

console.log('\nRight single mark validation:');

console.table({

  originalEvents:
    singleRightEvents.length,

  classifiedEvents:
    classifiedRightSingleCount,

  classificationDifference:

    singleRightEvents.length -

    classifiedRightSingleCount

});


// 35. Examine potential single quotation closures

const rightSingleEventsByOuterId =
  new Map();

for (const profile of rightSingleMarkProfiles) {

  if (profile.outerQuotationId === null) {
    continue;
  }

  const id =
    profile.outerQuotationId;

  if (!rightSingleEventsByOuterId.has(id)) {

    rightSingleEventsByOuterId.set(id, []);

  }

  rightSingleEventsByOuterId
    .get(id)
    .push(profile);
}

function compareQuotationPositions(a, b) {

  return (

    paragraphIndexLookup.get(a.location) -

    paragraphIndexLookup.get(b.location)

  ) || (

    a.offset - b.offset

  );
}

const singleClosureCandidateProfiles =
  nestedSingleOpeningProfiles.map(opening => {

    const rightEvents =

      rightSingleEventsByOuterId.get(
        opening.outerQuotationId
      ) || [];

    const subsequentRightEvents =
      rightEvents.filter(
        event =>
          compareQuotationPositions(
            event,
            opening
          ) > 0
      );

    const potentialClosures =
      subsequentRightEvents.filter(
        event =>
          event.environment !== 'letter-letter'
      );

    return {

      opening,

      subsequentRightEvents,

      potentialClosures

    };
  });

const singleClosureCandidateCounts =
  new Map();

for (const profile of singleClosureCandidateProfiles) {

  const count =
    profile.potentialClosures.length;

  singleClosureCandidateCounts.set(

    count,

    (singleClosureCandidateCounts.get(
      count
    ) || 0) + 1

  );
}

console.log('\nSingle closure candidate distribution:');

console.table(

  [...singleClosureCandidateCounts.entries()]

    .sort((a, b) => a[0] - b[0])

    .map(([candidates, openings]) => ({

      candidates,

      openings

    }))
);

console.log('\nSingle openings without closure candidates:');

console.table(

  singleClosureCandidateProfiles

    .filter(
      profile =>
        profile.potentialClosures.length === 0
    )

    .map(profile => profile.opening)
);

console.log('\nAmbiguous single closure candidates:');

console.table(

  singleClosureCandidateProfiles

    .filter(
      profile =>
        profile.potentialClosures.length > 1
    )

    .map(profile => ({

      location:
        profile.opening.location,

      offset:
        profile.opening.offset,

      outerQuotationId:
        profile.opening.outerQuotationId,

      candidates:
        profile.potentialClosures.length,

      openingContext:
        profile.opening.followingContext,

      candidateContexts:

        profile.potentialClosures.map(
          event =>
            event.precedingContext.slice(-20) +
            '’' +
            event.followingContext.slice(0, 20)
        ).join(' | ')

    }))
);


// 36. Constrain single quotation closure candidates

const singleOpeningsByOuterId = new Map();

for (const opening of nestedSingleOpeningProfiles) {

  const id = opening.outerQuotationId;

  if (!singleOpeningsByOuterId.has(id)) {

    singleOpeningsByOuterId.set(id, []);

  }

  singleOpeningsByOuterId
    .get(id)
    .push(opening);
}

for (const openings of singleOpeningsByOuterId.values()) {

  openings.sort(compareQuotationPositions);

}

const constrainedSingleClosureProfiles =
  singleClosureCandidateProfiles.map(profile => {

    const opening = profile.opening;

    const siblingOpenings =

      singleOpeningsByOuterId.get(
        opening.outerQuotationId
      ) || [];

    const nextOpening =
      siblingOpenings.find(
        candidate =>

          compareQuotationPositions(
            candidate,
            opening
          ) > 0
      ) || null;

    const constrainedCandidates =
      profile.potentialClosures.filter(
        candidate =>

          !nextOpening ||

          compareQuotationPositions(
            candidate,
            nextOpening
          ) < 0
      );

    return {

      opening,

      nextOpening,

      originalCandidateCount:
        profile.potentialClosures.length,

      constrainedCandidates

    };
  });

const constrainedCandidateCounts = new Map();

for (const profile of constrainedSingleClosureProfiles) {

  const count =
    profile.constrainedCandidates.length;

  constrainedCandidateCounts.set(

    count,

    (constrainedCandidateCounts.get(count) || 0) + 1

  );
}

console.log('\nConstrained single closure distribution:');

console.table(

  [...constrainedCandidateCounts.entries()]

    .sort((a, b) => a[0] - b[0])

    .map(([candidates, openings]) => ({

      candidates,

      openings

    }))
);


// 37. Measure single closure ambiguity reduction

const originalSingleCandidateTotal =
  singleClosureCandidateProfiles.reduce(

    (total, profile) =>

      total + profile.potentialClosures.length,

    0
  );

const constrainedSingleCandidateTotal =
  constrainedSingleClosureProfiles.reduce(

    (total, profile) =>

      total + profile.constrainedCandidates.length,

    0
  );

const uniquelyConstrainedSingleOpenings =
  constrainedSingleClosureProfiles.filter(
    profile =>
      profile.constrainedCandidates.length === 1
  );

const unresolvedSingleOpenings =
  constrainedSingleClosureProfiles.filter(
    profile =>
      profile.constrainedCandidates.length !== 1
  );

console.log('\nSingle closure ambiguity reduction:');

console.table({

  originalOpenings:
    singleOpeningEvents.length,

  originalCandidateTotal:
    originalSingleCandidateTotal,

  constrainedCandidateTotal:
    constrainedSingleCandidateTotal,

  eliminatedCandidates:

    originalSingleCandidateTotal -

    constrainedSingleCandidateTotal,

  uniquelyConstrainedOpenings:
    uniquelyConstrainedSingleOpenings.length,

  unresolvedOpenings:
    unresolvedSingleOpenings.length,

  classificationDifference:

    singleOpeningEvents.length -

    uniquelyConstrainedSingleOpenings.length -

    unresolvedSingleOpenings.length

});

console.log('\nRemaining unresolved single openings:');

console.table(

  unresolvedSingleOpenings.map(profile => ({

    location:
      profile.opening.location,

    offset:
      profile.opening.offset,

    outerQuotationId:
      profile.opening.outerQuotationId,

    candidates:
      profile.constrainedCandidates.length,

    openingContext:
      profile.opening.followingContext,

    candidateContexts:

      profile.constrainedCandidates.map(
        event =>

          event.precedingContext.slice(-30) +

          '’' +

          event.followingContext.slice(0, 30)

      ).join(' | ')

  }))
);


// 38. Inspect proposed embedded quotations

function extractQuotationRange(start, end) {

  const startIndex =
    paragraphIndexLookup.get(start.location);

  const endIndex =
    paragraphIndexLookup.get(end.location);

  if (

    startIndex === undefined ||

    endIndex === undefined ||

    startIndex > endIndex

  ) {

    throw new Error(
      'Invalid quotation extraction range'
    );

  }

  const fragments = [];

  for (

    let index = startIndex;

    index <= endIndex;

    index++

  ) {

    const paragraph = paragraphs[index];

    const startOffset =

      index === startIndex

        ? start.offset

        : 0;

    const endOffset =

      index === endIndex

        ? end.offset

        : paragraph.text.length;

    if (

      !Number.isInteger(startOffset) ||

      !Number.isInteger(endOffset) ||

      startOffset < 0 ||

      endOffset > paragraph.text.length ||

      startOffset > endOffset

    ) {

      throw new Error(
        'Invalid quotation extraction offsets'
      );

    }

    fragments.push(

      paragraph.text.slice(
        startOffset,
        endOffset
      )

    );
  }

  return fragments.join('\n\n');
}

const proposedSingleQuotationUnits =
  uniquelyConstrainedSingleOpenings.map(
    profile => {

      const opening = profile.opening;

      const closing =
        profile.constrainedCandidates[0];

      const start = {

        location: opening.location,

        offset: opening.offset

      };

      const end = {

        location: closing.location,

        offset: closing.offset + 1

      };

      return {

        outerQuotationId:
          opening.outerQuotationId,

        start,

        end,

        text:
          extractQuotationRange(start, end)

      };
    }
  );

console.log('\nProposed embedded single quotations:');

for (const quotation of proposedSingleQuotationUnits) {

  console.log(

    '\n' +

    quotation.start.location +

    ':' +

    quotation.start.offset +

    ' → ' +

    quotation.end.location +

    ':' +

    quotation.end.offset

  );

  console.log(quotation.text);
}


// 39. Resolve contextual single quotation ambiguity

const singleQuotationDecisions = new Map([

  [
    '4:6:9:97',
    {
      expectedText: '‘Karenin’',
      reason: 'Quoted name preceding plural possessive'
    }
  ]

]);

const resolvedSingleQuotationUnits = [];

const singleQuotationResolutionErrors = [];

for (const profile of unresolvedSingleOpenings) {

  const opening = profile.opening;

  const key =
    `${opening.location}:${opening.offset}`;

  const decision =
    singleQuotationDecisions.get(key);

  if (!decision) {

    singleQuotationResolutionErrors.push({
      key,
      error: 'Missing contextual decision'
    });

    continue;
  }

  const start = {
    location: opening.location,
    offset: opening.offset
  };

  const matchingCandidates =
    profile.constrainedCandidates.filter(
      candidate => {

        const end = {
          location: candidate.location,
          offset: candidate.offset + 1
        };

        return (

          extractQuotationRange(start, end) ===
          decision.expectedText

        );
      }
    );

  if (matchingCandidates.length !== 1) {

    singleQuotationResolutionErrors.push({
      key,
      error: 'Contextual decision is not unique'
    });

    continue;
  }

  const closing = matchingCandidates[0];

  const end = {
    location: closing.location,
    offset: closing.offset + 1
  };

  resolvedSingleQuotationUnits.push({

    outerQuotationId: opening.outerQuotationId,

    start,

    end,

    text: extractQuotationRange(start, end),

    resolution: 'contextual'

  });
}

console.log('\nResolved single quotation ambiguity:');

console.table(resolvedSingleQuotationUnits);

console.log('\nSingle quotation resolution validation:');

console.table({

  unresolvedOpenings:
    unresolvedSingleOpenings.length,

  resolvedOpenings:
    resolvedSingleQuotationUnits.length,

  remainingUnresolved:

    unresolvedSingleOpenings.length -
    resolvedSingleQuotationUnits.length,

  resolutionErrors:
    singleQuotationResolutionErrors.length

});


// 40. Consolidate embedded quotation units

const singleQuotationUnits = [

  ...proposedSingleQuotationUnits.map(
    quotation => ({
      ...quotation,
      resolution: 'structural'
    })
  ),

  ...resolvedSingleQuotationUnits

]

.sort(
  (a, b) =>
    compareQuotationPositions(a.start, b.start)
)

.map(
  (quotation, index) => ({

    id: index + 1,

    ...quotation

  })
);

const doubleQuotationUnitLookup = new Map(

  doubleQuotationUnits.map(
    quotation => [
      quotation.id,
      quotation
    ]
  )

);

const multiParagraphSingleQuotations =
  singleQuotationUnits.filter(
    quotation =>

      quotation.start.location !==
      quotation.end.location

  );

console.log('\nConsolidated embedded quotations:');

console.table({

  totalSingleQuotations:
    singleQuotationUnits.length,

  structuralResolutions:
    proposedSingleQuotationUnits.length,

  contextualResolutions:
    resolvedSingleQuotationUnits.length,

  multiParagraphSingleQuotations:
    multiParagraphSingleQuotations.length,

  distinctParentQuotations:

    new Set(

      singleQuotationUnits.map(
        quotation => quotation.outerQuotationId
      )

    ).size

});

console.log('\nMulti-paragraph embedded quotations:');

console.table(multiParagraphSingleQuotations);


// 41. Validate embedded quotation structure

const singleQuotationStructuralErrors = [];

const usedSingleOpeningKeys = new Set();

const usedSingleClosingKeys = new Set();

let previousSingleQuotation = null;

for (const quotation of singleQuotationUnits) {

  const openingKey =

    `${quotation.start.location}:${quotation.start.offset}`;

  const closingKey =

    `${quotation.end.location}:${quotation.end.offset - 1}`;

  const parent =
    doubleQuotationUnitLookup.get(
      quotation.outerQuotationId
    );

  const startParagraph =
    paragraphs[
      paragraphIndexLookup.get(
        quotation.start.location
      )
    ];

  const endParagraph =
    paragraphs[
      paragraphIndexLookup.get(
        quotation.end.location
      )
    ];

  if (

    !startParagraph ||

    !endParagraph ||

    startParagraph.text[quotation.start.offset] !== '‘' ||

    endParagraph.text[quotation.end.offset - 1] !== '’' ||

    compareQuotationPositions(
      quotation.start,
      quotation.end
    ) >= 0

  ) {

    singleQuotationStructuralErrors.push({

      id: quotation.id,

      error: 'Invalid single quotation delimiters or range'

    });
  }

  if (

    !parent ||

    compareQuotationPositions(
      quotation.start,
      parent.start
    ) <= 0 ||

    compareQuotationPositions(
      quotation.end,
      parent.end
    ) > 0

  ) {

    singleQuotationStructuralErrors.push({

      id: quotation.id,

      error: 'Invalid parent quotation containment'

    });
  }

  if (

    previousSingleQuotation &&

    compareQuotationPositions(
      previousSingleQuotation.end,
      quotation.start
    ) > 0

  ) {

    singleQuotationStructuralErrors.push({

      id: quotation.id,

      error: 'Overlapping embedded quotations'

    });
  }

  if (

    usedSingleOpeningKeys.has(openingKey) ||

    usedSingleClosingKeys.has(closingKey)

  ) {

    singleQuotationStructuralErrors.push({

      id: quotation.id,

      error: 'Reused single quotation delimiter'

    });
  }

  usedSingleOpeningKeys.add(openingKey);

  usedSingleClosingKeys.add(closingKey);

  previousSingleQuotation = quotation;
}

const missingSingleOpeningEvents =
  singleOpeningEvents.filter(
    event =>

      !usedSingleOpeningKeys.has(
        quotationEventKey(event)
      )

  );

const originalRightSingleKeys = new Set(
  singleRightEvents.map(quotationEventKey)
);

const unexpectedSingleClosingKeys =
  [...usedSingleClosingKeys].filter(
    key => !originalRightSingleKeys.has(key)
  );

console.log('\nEmbedded quotation structural validation:');

console.table({

  originalOpeningMarks:
    singleOpeningEvents.length,

  completedSingleQuotations:
    singleQuotationUnits.length,

  uniqueOpeningDelimiters:
    usedSingleOpeningKeys.size,

  uniqueClosingDelimiters:
    usedSingleClosingKeys.size,

  missingOpeningEvents:
    missingSingleOpeningEvents.length,

  unexpectedClosingEvents:
    unexpectedSingleClosingKeys.length,

  structuralErrors:
    singleQuotationStructuralErrors.length

});

console.table(singleQuotationStructuralErrors);


// 42. Reconcile single quotation character inventory

const assignedSingleClosingEvents =
  singleRightEvents.filter(
    event =>

      usedSingleClosingKeys.has(
        quotationEventKey(event)
      )

  );

const nonClosingRightSingleEvents =
  singleRightEvents.filter(
    event =>

      !usedSingleClosingKeys.has(
        quotationEventKey(event)
      )

  );

console.log('\nSingle quotation inventory reconciliation:');

console.table({

  physicalLeftSingleMarks:
    singleOpeningEvents.length,

  physicalRightSingleMarks:
    singleRightEvents.length,

  assignedClosingDelimiters:
    assignedSingleClosingEvents.length,

  remainingRightSingleMarks:
    nonClosingRightSingleEvents.length,

  functionalQuotationDifference:

    singleOpeningEvents.length -
    assignedSingleClosingEvents.length,

  inventoryDifference:

    singleRightEvents.length -

    assignedSingleClosingEvents.length -

    nonClosingRightSingleEvents.length

});

const singleClosingEnvironmentCounts = new Map();

for (const profile of rightSingleMarkProfiles) {

  if (

    !usedSingleClosingKeys.has(
      quotationEventKey(profile)
    )

  ) {

    continue;
  }

  singleClosingEnvironmentCounts.set(

    profile.environment,

    (singleClosingEnvironmentCounts.get(
      profile.environment
    ) || 0) + 1

  );
}

console.log('\nConfirmed single closing environments:');

console.table(

  [...singleClosingEnvironmentCounts.entries()]
    .map(([environment, count]) => ({

      environment,

      count

    }))
);


// 43. Construct globally addressable sentence records

const corpusSentenceRecords = [];

const corpusSentenceLookup = new Map();

for (const paragraph of paragraphs) {

  const location =
    quotationParagraphKey(paragraph);

  for (

    let index = 0;

    index < paragraph.spans.length;

    index++

  ) {

    const span = paragraph.spans[index];

    const record = {

      id: corpusSentenceRecords.length + 1,

      location,

      paragraphSentenceIndex: index,

      start: span.start,

      end: span.end

    };

    corpusSentenceRecords.push(record);

    corpusSentenceLookup.set(
      record.id,
      record
    );
  }
}

console.log('\nCorpus sentence records:');

console.table({

  originalSentenceSpans:
    sentenceSpanCount,

  sentenceRecords:
    corpusSentenceRecords.length,

  uniqueSentenceIds:
    corpusSentenceLookup.size,

  recordDifference:

    sentenceSpanCount -
    corpusSentenceRecords.length

});

console.log('\nFirst five sentence records:');

console.table(
  corpusSentenceRecords.slice(0, 5)
);

console.log('\nLast five sentence records:');

console.table(
  corpusSentenceRecords.slice(-5)
);


// 44. Implement interval intersection

function intersectTextSpans(a, b) {

  const start = Math.max(
    a.start,
    b.start
  );

  const end = Math.min(
    a.end,
    b.end
  );

  if (start >= end) {

    return null;

  }

  return {

    start,

    end,

    length: end - start

  };
}

function classifySentenceQuotationRelationship(
  sentence,
  quotation
) {

  const intersection =
    intersectTextSpans(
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


// 45. Test interval relationship functions

const intervalTestSentence = {
  start: 20,
  end: 100
};

const intervalRelationshipTests = [

  {
    quotation: { start: 110, end: 140 },
    expected: 'outside',
    expectedLength: 0
  },

  {
    quotation: { start: 0, end: 20 },
    expected: 'outside',
    expectedLength: 0
  },

  {
    quotation: { start: 100, end: 140 },
    expected: 'outside',
    expectedLength: 0
  },

  {
    quotation: { start: 10, end: 120 },
    expected: 'sentence-contained',
    expectedLength: 80
  },

  {
    quotation: { start: 60, end: 140 },
    expected: 'quotation-begins-inside',
    expectedLength: 40
  },

  {
    quotation: { start: 0, end: 60 },
    expected: 'quotation-ends-inside',
    expectedLength: 40
  },

  {
    quotation: { start: 40, end: 80 },
    expected: 'quotation-contained',
    expectedLength: 40
  },

  {
    quotation: { start: 20, end: 100 },
    expected: 'coextensive',
    expectedLength: 80
  }

];

const intervalTestResults =
  intervalRelationshipTests.map(test => {

    const actual =
      classifySentenceQuotationRelationship(

        intervalTestSentence,

        test.quotation

      );

    const intersection =
      intersectTextSpans(

        intervalTestSentence,

        test.quotation

      );

    const actualLength =
      intersection?.length || 0;

    return {

      quotationStart: test.quotation.start,

      quotationEnd: test.quotation.end,

      expected: test.expected,

      actual,

      expectedLength: test.expectedLength,

      actualLength,

      passed:

        actual === test.expected &&

        actualLength === test.expectedLength

    };
  });

const failedIntervalTests =
  intervalTestResults.filter(
    result => !result.passed
  );

console.log('\nInterval relationship tests:');

console.table(intervalTestResults);

console.log('\nInterval test validation:');

console.table({

  totalTests: intervalTestResults.length,

  passedTests:

    intervalTestResults.length -
    failedIntervalTests.length,

  failedTests: failedIntervalTests.length

});


// 46. Construct sentence-to-quotation relationships

const sentenceQuotationProfiles =
  corpusSentenceRecords.map(sentence => {

    const quotationSpans =

      doubleQuotationSpanLookup.get(
        sentence.location
      ) || [];

    const relationships = [];

    for (const quotationSpan of quotationSpans) {

      const intersection =
        intersectTextSpans(
          sentence,
          quotationSpan
        );

      if (!intersection) {
        continue;
      }

      relationships.push({

        quotationId:
          quotationSpan.quotationId,

        relationship:

          classifySentenceQuotationRelationship(
            sentence,
            quotationSpan
          ),

        intersectionStart:
          intersection.start,

        intersectionEnd:
          intersection.end,

        intersectionLength:
          intersection.length

      });
    }

    const sentenceLength =
      sentence.end - sentence.start;

    const quotedCharacterCount =
      relationships.reduce(

        (total, relationship) =>

          total + relationship.intersectionLength,

        0
      );

    let quotationCoverage;

    if (quotedCharacterCount === 0) {

      quotationCoverage = 'none';

    } else if (

      quotedCharacterCount === sentenceLength

    ) {

      quotationCoverage = 'complete';

    } else {

      quotationCoverage = 'partial';

    }

    return {

      ...sentence,

      sentenceLength,

      relationships,

      quotedCharacterCount,

      quotationCoverage,

      quotationIds:

        relationships.map(
          relationship =>
            relationship.quotationId
        )

    };
  });

const sentenceQuotationCoverageCounts =
  new Map();

const sentenceQuotationRelationshipCounts =
  new Map();

for (const profile of sentenceQuotationProfiles) {

  const coverage =
    profile.quotationCoverage;

  sentenceQuotationCoverageCounts.set(

    coverage,

    (sentenceQuotationCoverageCounts.get(
      coverage
    ) || 0) + 1

  );

  for (const relationship of profile.relationships) {

    const type =
      relationship.relationship;

    sentenceQuotationRelationshipCounts.set(

      type,

      (sentenceQuotationRelationshipCounts.get(
        type
      ) || 0) + 1

    );
  }
}

console.log('\nSentence quotation coverage:');

console.table(

  [...sentenceQuotationCoverageCounts.entries()]

    .map(([coverage, count]) => ({

      coverage,

      count,

      percentage:

        (
          count /
          sentenceQuotationProfiles.length *
          100
        ).toFixed(2) + '%'

    }))
);

console.log('\nSentence quotation relationship types:');

console.table(

  [...sentenceQuotationRelationshipCounts.entries()]

    .map(([relationship, count]) => ({

      relationship,

      count

    }))
);


// 47. Investigate sentence quotation multiplicity

const sentenceQuotationMultiplicityCounts =
  new Map();

for (const profile of sentenceQuotationProfiles) {

  const count =
    profile.quotationIds.length;

  sentenceQuotationMultiplicityCounts.set(

    count,

    (sentenceQuotationMultiplicityCounts.get(
      count
    ) || 0) + 1

  );
}

const multipleQuotationSentences =
  sentenceQuotationProfiles.filter(
    profile => profile.quotationIds.length > 1
  );

console.log('\nSentence quotation multiplicity:');

console.table(

  [...sentenceQuotationMultiplicityCounts.entries()]

    .sort((a, b) => a[0] - b[0])

    .map(([quotations, sentences]) => ({

      quotations,

      sentences

    }))
);

console.log('\nSentences intersecting multiple quotations:');

console.table(

  multipleQuotationSentences

    .slice(0, 15)

    .map(profile => {

      const paragraph =

        paragraphs[
          paragraphIndexLookup.get(
            profile.location
          )
        ];

      return {

        sentenceId: profile.id,

        location: profile.location,

        quotationIds:
          profile.quotationIds.join(', '),

        text:

          paragraph.text.slice(
            profile.start,
            profile.end
          )

      };
    })
);

const sentenceRelationshipCoverageErrors =
  sentenceQuotationProfiles.filter(
    profile =>

      profile.quotedCharacterCount < 0 ||

      profile.quotedCharacterCount >
        profile.sentenceLength

  );

const classifiedSentenceCoverageCount =

  [...sentenceQuotationCoverageCounts.values()]

    .reduce(
      (total, count) => total + count,
      0
    );

console.log('\nSentence relationship validation:');

console.table({

  expectedSentences:
    sentenceSpanCount,

  actualSentenceProfiles:
    sentenceQuotationProfiles.length,

  classifiedSentences:
    classifiedSentenceCoverageCount,

  classificationDifference:

    sentenceSpanCount -
    classifiedSentenceCoverageCount,

  coverageErrors:
    sentenceRelationshipCoverageErrors.length,

  multipleQuotationSentences:
    multipleQuotationSentences.length

});


// 48. Construct reverse quotation index

const quotationSentenceLookup = new Map();

const sentenceQuotationLookup = new Map();

for (const profile of sentenceQuotationProfiles) {

  sentenceQuotationLookup.set(
    profile.id,
    profile.quotationIds
  );

  for (const quotationId of profile.quotationIds) {

    if (!quotationSentenceLookup.has(quotationId)) {

      quotationSentenceLookup.set(
        quotationId,
        []
      );

    }

    quotationSentenceLookup
      .get(quotationId)
      .push(profile.id);
  }
}

const forwardRelationshipCount =
  sentenceQuotationProfiles.reduce(
    (total, profile) =>
      total + profile.quotationIds.length,
    0
  );

const reverseRelationshipCount =
  [...quotationSentenceLookup.values()]
    .reduce(
      (total, ids) => total + ids.length,
      0
    );

const quotationsWithoutSentences =
  doubleQuotationUnits.filter(
    quotation =>
      !quotationSentenceLookup.has(quotation.id)
  );

console.log('\nBidirectional quotation indexing:');

console.table({

  indexedSentences:
    sentenceQuotationLookup.size,

  indexedQuotations:
    quotationSentenceLookup.size,

  forwardRelationships:
    forwardRelationshipCount,

  reverseRelationships:
    reverseRelationshipCount,

  relationshipDifference:

    forwardRelationshipCount -
    reverseRelationshipCount,

  quotationsWithoutSentences:
    quotationsWithoutSentences.length

});


// 49. Implement quotation expansion

function expandSentenceQuotationContext(sentenceId) {

  if (!corpusSentenceLookup.has(sentenceId)) {

    throw new Error(
      `Unknown sentence ID: ${sentenceId}`
    );

  }

  const visitedSentences = new Set([
    sentenceId
  ]);

  const visitedQuotations = new Set();

  const queue = [sentenceId];

  let cursor = 0;

  while (cursor < queue.length) {

    const currentSentenceId =
      queue[cursor++];

    const quotationIds =

      sentenceQuotationLookup.get(
        currentSentenceId
      ) || [];

    for (const quotationId of quotationIds) {

      if (visitedQuotations.has(quotationId)) {
        continue;
      }

      visitedQuotations.add(quotationId);

      const relatedSentenceIds =

        quotationSentenceLookup.get(
          quotationId
        ) || [];

      for (const relatedId of relatedSentenceIds) {

        if (visitedSentences.has(relatedId)) {
          continue;
        }

        visitedSentences.add(relatedId);

        queue.push(relatedId);
      }
    }
  }

  const sentenceIds =
    [...visitedSentences]
      .sort((a, b) => a - b);

  const quotationIds =
    [...visitedQuotations]
      .sort((a, b) => a - b);

  return {

    selectedSentenceId: sentenceId,

    sentenceIds,

    quotationIds,

    startSentenceId: sentenceIds[0],

    endSentenceId:
      sentenceIds[sentenceIds.length - 1]

  };
}


// 50. Investigate corpus-wide quotation expansion

const sentenceExpansionProfiles =
  corpusSentenceRecords.map(sentence =>

    expandSentenceQuotationContext(
      sentence.id
    )

  );

const expansionSizeCounts = new Map();

for (const profile of sentenceExpansionProfiles) {

  const size = profile.sentenceIds.length;

  expansionSizeCounts.set(

    size,

    (expansionSizeCounts.get(size) || 0) + 1

  );
}

const expandedSentenceProfiles =
  sentenceExpansionProfiles.filter(
    profile => profile.sentenceIds.length > 1
  );

const largestSentenceExpansions =

  [...sentenceExpansionProfiles]

    .sort(
      (a, b) =>
        b.sentenceIds.length -
        a.sentenceIds.length
    )

    .slice(0, 10);

console.log('\nSentence expansion size distribution:');

console.table(

  [...expansionSizeCounts.entries()]

    .sort((a, b) => a[0] - b[0])

    .map(([size, count]) => ({

      includedSentences: size,

      possibleSelections: count

    }))
);

console.log('\nCorpus-wide expansion summary:');

console.table({

  totalSelections:
    sentenceExpansionProfiles.length,

  unchangedSelections:

    sentenceExpansionProfiles.length -
    expandedSentenceProfiles.length,

  expandedSelections:
    expandedSentenceProfiles.length,

  largestExpansion:

    largestSentenceExpansions[0]
      .sentenceIds.length

});

console.log('\nLargest sentence expansions:');

console.table(

  largestSentenceExpansions.map(profile => ({

    selectedSentenceId:
      profile.selectedSentenceId,

    startSentenceId:
      profile.startSentenceId,

    endSentenceId:
      profile.endSentenceId,

    includedSentences:
      profile.sentenceIds.length,

    includedQuotations:
      profile.quotationIds.length

  }))
);


// 51. Validate quotation expansion

const sentenceExpansionErrors = [];

for (const profile of sentenceExpansionProfiles) {

  const sentenceSet =
    new Set(profile.sentenceIds);

  const quotationSet =
    new Set(profile.quotationIds);

  const selectedSentence =
    corpusSentenceLookup.get(
      profile.selectedSentenceId
    );

  const selectedChapter =
    selectedSentence.location
      .split(':')
      .slice(0, 2)
      .join(':');

  if (!sentenceSet.has(profile.selectedSentenceId)) {

    sentenceExpansionErrors.push({

      selectedSentenceId:
        profile.selectedSentenceId,

      error: 'Original sentence missing'

    });
  }

  const expectedRangeLength =

    profile.endSentenceId -
    profile.startSentenceId + 1;

  if (

    sentenceSet.size !== expectedRangeLength ||

    sentenceSet.size !== profile.sentenceIds.length

  ) {

    sentenceExpansionErrors.push({

      selectedSentenceId:
        profile.selectedSentenceId,

      error: 'Non-contiguous or duplicate sentences'

    });
  }

  for (const sentenceId of profile.sentenceIds) {

    const sentence =
      corpusSentenceLookup.get(sentenceId);

    const chapter =
      sentence.location
        .split(':')
        .slice(0, 2)
        .join(':');

    if (chapter !== selectedChapter) {

      sentenceExpansionErrors.push({

        selectedSentenceId:
          profile.selectedSentenceId,

        sentenceId,

        error: 'Expansion crosses chapter boundary'

      });
    }

    const relatedQuotations =

      sentenceQuotationLookup.get(
        sentenceId
      ) || [];

    for (const quotationId of relatedQuotations) {

      if (!quotationSet.has(quotationId)) {

        sentenceExpansionErrors.push({

          selectedSentenceId:
            profile.selectedSentenceId,

          quotationId,

          error: 'Missing related quotation'

        });
      }
    }
  }

  for (const quotationId of profile.quotationIds) {

    const relatedSentences =

      quotationSentenceLookup.get(
        quotationId
      ) || [];

    for (const sentenceId of relatedSentences) {

      if (!sentenceSet.has(sentenceId)) {

        sentenceExpansionErrors.push({

          selectedSentenceId:
            profile.selectedSentenceId,

          sentenceId,

          quotationId,

          error: 'Incomplete quotation expansion'

        });
      }
    }
  }
}

console.log('\nSentence expansion validation:');

console.table({

  validatedSelections:
    sentenceExpansionProfiles.length,

  expansionErrors:
    sentenceExpansionErrors.length

});

console.table(
  sentenceExpansionErrors.slice(0, 20)
);


// 52. Inspect expanded quotation passages

function inspectSentenceExpansion(sentenceId) {

  const expansion =
    expandSentenceQuotationContext(sentenceId);

  const firstSentence =
    corpusSentenceLookup.get(
      expansion.startSentenceId
    );

  const lastSentence =
    corpusSentenceLookup.get(
      expansion.endSentenceId
    );

  const selectedSentence =
    corpusSentenceLookup.get(sentenceId);

  const passage = extractQuotationRange(

    {
      location: firstSentence.location,
      offset: firstSentence.start
    },

    {
      location: lastSentence.location,
      offset: lastSentence.end
    }

  );

  const selectedText = extractQuotationRange(

    {
      location: selectedSentence.location,
      offset: selectedSentence.start
    },

    {
      location: selectedSentence.location,
      offset: selectedSentence.end
    }

  );

  console.log(
    `\n=== Sentence expansion ${sentenceId} ===`
  );

  console.table({

    location:
      selectedSentence.location,

    selectedSentenceId:
      sentenceId,

    startSentenceId:
      expansion.startSentenceId,

    endSentenceId:
      expansion.endSentenceId,

    includedSentences:
      expansion.sentenceIds.length,

    includedQuotations:
      expansion.quotationIds.length,

    passageCharacters:
      passage.length

  });

  console.log('\nOriginally selected sentence:');

  console.log(selectedText);

  console.log('\nExpanded passage:');

  console.log(passage);
}

const maximumMultiplicitySentence =

  [...sentenceQuotationProfiles]

    .sort(
      (a, b) =>
        b.quotationIds.length -
        a.quotationIds.length
    )[0];

const expansionInspectionIds = new Set([

  202,

  maximumMultiplicitySentence.id,

  largestSentenceExpansions[0]
    .selectedSentenceId

]);

for (const sentenceId of expansionInspectionIds) {

  inspectSentenceExpansion(sentenceId);

}


// 53. Consolidate retrieval components

const retrievalComponents = [];

const retrievalComponentLookup = new Map();

const sentenceComponentLookup = new Map();

const retrievalComponentErrors = [];

for (const profile of sentenceExpansionProfiles) {

  const key =

    `${profile.startSentenceId}:${profile.endSentenceId}`;

  let component =
    retrievalComponentLookup.get(key);

  if (!component) {

    component = {

      id: retrievalComponents.length + 1,

      startSentenceId:
        profile.startSentenceId,

      endSentenceId:
        profile.endSentenceId,

      sentenceIds:
        [...profile.sentenceIds],

      quotationIds:
        [...profile.quotationIds]

    };

    retrievalComponents.push(component);

    retrievalComponentLookup.set(
      key,
      component
    );

  } else {

    const matchingSentences =

      JSON.stringify(component.sentenceIds) ===
      JSON.stringify(profile.sentenceIds);

    const matchingQuotations =

      JSON.stringify(component.quotationIds) ===
      JSON.stringify(profile.quotationIds);

    if (!matchingSentences || !matchingQuotations) {

      retrievalComponentErrors.push({

        sentenceId:
          profile.selectedSentenceId,

        error: 'Inconsistent component membership'

      });
    }
  }

  sentenceComponentLookup.set(

    profile.selectedSentenceId,

    component.id

  );
}

const singletonRetrievalComponents =
  retrievalComponents.filter(
    component => component.sentenceIds.length === 1
  );

const expandedRetrievalComponents =
  retrievalComponents.filter(
    component => component.sentenceIds.length > 1
  );

console.log('\nRetrieval component consolidation:');

console.table({

  originalExpansionProfiles:
    sentenceExpansionProfiles.length,

  uniqueRetrievalComponents:
    retrievalComponents.length,

  singletonComponents:
    singletonRetrievalComponents.length,

  expandedComponents:
    expandedRetrievalComponents.length,

  redundantExpansionRecords:

    sentenceExpansionProfiles.length -
    retrievalComponents.length,

  indexedSentences:
    sentenceComponentLookup.size,

  consolidationErrors:
    retrievalComponentErrors.length

});


// 54. Validate retrieval component membership

const componentMembershipErrors = [];

const assignedComponentSentences = new Set();

const assignedComponentQuotations = new Set();

for (const component of retrievalComponents) {

  for (const sentenceId of component.sentenceIds) {

    if (

      assignedComponentSentences.has(sentenceId) ||

      sentenceComponentLookup.get(sentenceId) !==
        component.id

    ) {

      componentMembershipErrors.push({

        componentId: component.id,

        sentenceId,

        error: 'Invalid sentence membership'

      });
    }

    assignedComponentSentences.add(sentenceId);
  }

  for (const quotationId of component.quotationIds) {

    if (assignedComponentQuotations.has(quotationId)) {

      componentMembershipErrors.push({

        componentId: component.id,

        quotationId,

        error: 'Quotation belongs to multiple components'

      });
    }

    assignedComponentQuotations.add(quotationId);
  }
}

const missingComponentSentences =
  corpusSentenceRecords.filter(
    sentence =>
      !assignedComponentSentences.has(sentence.id)
  );

const missingComponentQuotations =
  doubleQuotationUnits.filter(
    quotation =>
      !assignedComponentQuotations.has(quotation.id)
  );

console.log('\nRetrieval component membership validation:');

console.table({

  totalComponents:
    retrievalComponents.length,

  assignedSentences:
    assignedComponentSentences.size,

  assignedQuotations:
    assignedComponentQuotations.size,

  missingSentences:
    missingComponentSentences.length,

  missingQuotations:
    missingComponentQuotations.length,

  membershipErrors:
    componentMembershipErrors.length

});

console.table(
  componentMembershipErrors.slice(0, 20)
);


// 55. Measure retrieval component sizes

const retrievalComponentSizeCounts = new Map();

for (const component of retrievalComponents) {

  const size = component.sentenceIds.length;

  retrievalComponentSizeCounts.set(

    size,

    (retrievalComponentSizeCounts.get(size) || 0) + 1

  );
}

console.log('\nDistinct retrieval component sizes:');

console.table(

  [...retrievalComponentSizeCounts.entries()]

    .sort((a, b) => a[0] - b[0])

    .map(([size, count]) => ({

      sentencesPerComponent: size,

      distinctComponents: count,

      possibleSelections: size * count

    }))
);

const componentDistributionErrors = [];

for (const [size, count] of expansionSizeCounts) {

  const componentCount =

    retrievalComponentSizeCounts.get(size) || 0;

  if (size * componentCount !== count) {

    componentDistributionErrors.push({

      size,

      expectedSelections: count,

      actualSelections: size * componentCount

    });
  }
}

console.log('\nComponent distribution validation:');

console.table({

  expansionSizeCategories:
    expansionSizeCounts.size,

  componentSizeCategories:
    retrievalComponentSizeCounts.size,

  distributionErrors:
    componentDistributionErrors.length

});

console.table(componentDistributionErrors);


// 56. Test component-based retrieval

const retrievalComponentsById = new Map(

  retrievalComponents.map(
    component => [
      component.id,
      component
    ]
  )

);

function retrieveSentenceComponent(sentenceId) {

  const componentId =
    sentenceComponentLookup.get(sentenceId);

  const component =
    retrievalComponentsById.get(componentId);

  if (!component) {

    throw new Error(
      `No retrieval component for sentence ${sentenceId}`
    );
  }

  return {

    selectedSentenceId: sentenceId,

    componentId,

    startSentenceId:
      component.startSentenceId,

    endSentenceId:
      component.endSentenceId,

    sentenceIds:
      [...component.sentenceIds],

    quotationIds:
      [...component.quotationIds]

  };
}

const componentRetrievalErrors = [];

for (const original of sentenceExpansionProfiles) {

  const retrieved =
    retrieveSentenceComponent(
      original.selectedSentenceId
    );

  if (

    retrieved.selectedSentenceId !==
      original.selectedSentenceId ||

    retrieved.startSentenceId !==
      original.startSentenceId ||

    retrieved.endSentenceId !==
      original.endSentenceId ||

    JSON.stringify(retrieved.sentenceIds) !==
      JSON.stringify(original.sentenceIds) ||

    JSON.stringify(retrieved.quotationIds) !==
      JSON.stringify(original.quotationIds)

  ) {

    componentRetrievalErrors.push({

      sentenceId:
        original.selectedSentenceId,

      error: 'Component retrieval differs from graph expansion'

    });
  }
}

console.log('\nComponent-based retrieval validation:');

console.table({

  testedSelections:
    sentenceExpansionProfiles.length,

  equivalentRetrievals:

    sentenceExpansionProfiles.length -
    componentRetrievalErrors.length,

  retrievalErrors:
    componentRetrievalErrors.length

});

console.table(
  componentRetrievalErrors.slice(0, 20)
);


// 57. Construct quotation-aware corpus export

const quotationAwareCorpus = {

  metadata: {

    schemaVersion: 1,

    title: 'Anna Karenina',

    author: 'Leo Tolstoy',

    translator: 'Constance Garnett',

    source: 'Project Gutenberg #1399',

    offsetConvention: 'UTF-16, end-exclusive',

    selectionUnit: 'sentence',

    retrievalPolicy: 'complete-connected-quotation-context',

    statistics: {

      paragraphs: paragraphs.length,

      sentences: corpusSentenceRecords.length,

      outerQuotations: doubleQuotationUnits.length,

      embeddedQuotations: singleQuotationUnits.length,

      multiParagraphOuterQuotations:
        multiParagraphDoubleQuotations.length,

      multiParagraphEmbeddedQuotations:
        multiParagraphSingleQuotations.length,

      sentenceQuotationRelationships:
        forwardRelationshipCount,

      retrievalComponents:
        retrievalComponents.length,

      expandedComponents:
        expandedRetrievalComponents.length,

      maximumExpansionSize:
        largestSentenceExpansions[0]
          .sentenceIds.length

    }
  },

  paragraphs: paragraphs.map(paragraph => ({

    location: quotationParagraphKey(paragraph),

    part: paragraph.part,

    chapter: paragraph.chapter,

    paragraph: paragraph.paragraph,

    text: paragraph.text

  })),

  sentences: sentenceQuotationProfiles.map(
    profile => ({

      ...profile,

      componentId:
        sentenceComponentLookup.get(profile.id)

    })
  ),

  outerQuotations: doubleQuotationUnits,

  embeddedQuotations: singleQuotationUnits,

  quotationDecisions: {

    outer: [...contextualQuotationDecisions.entries()]
      .map(([location, decision]) => ({

        location,

        ...decision

      })),

    embedded: [...singleQuotationDecisions.entries()]
      .map(([location, decision]) => ({

        location,

        ...decision

      })),

    resolvedBoundaryOverrides:
      resolvedQuotationOverrides

  },

  retrievalComponents

};

console.log('\nQuotation-aware corpus export summary:');

console.table(
  quotationAwareCorpus.metadata.statistics
);


// 58. Establish pre-export validation gate

const quotationExportChecks = [

  {
    check: 'Unresolved outer quotation decisions',
    errors: finalUnresolvedQuotationParagraphs.length
  },

  {
    check: 'Invalid outer quotation decisions',
    errors: finalInvalidQuotationDecisions.length
  },

  {
    check: 'Invalid quotation actions',
    errors: invalidQuotationActions.length
  },

  {
    check: 'Quotation anchor errors',
    errors: quotationAnchorErrors.length
  },

  {
    check: 'Outer quotation parser errors',
    errors: doubleQuotationParserErrors.length
  },

  {
    check: 'Quotation projection errors',
    errors: quotationProjectionErrors.length
  },

  {
    check: 'Quotation span structural errors',
    errors: quotationSpanStructuralErrors.length
  },

  {
    check: 'Quotation continuity errors',
    errors: quotationContinuityErrors.length
  },

  {
    check: 'Embedded quotation resolution errors',
    errors: singleQuotationResolutionErrors.length
  },

  {
    check: 'Embedded quotation structural errors',
    errors: singleQuotationStructuralErrors.length
  },

  {
    check: 'Missing embedded openings',
    errors: missingSingleOpeningEvents.length
  },

  {
    check: 'Unexpected embedded closures',
    errors: unexpectedSingleClosingKeys.length
  },

  {
    check: 'Failed interval tests',
    errors: failedIntervalTests.length
  },

  {
    check: 'Sentence coverage errors',
    errors: sentenceRelationshipCoverageErrors.length
  },

  {
    check: 'Sentence expansion errors',
    errors: sentenceExpansionErrors.length
  },

  {
    check: 'Component consolidation errors',
    errors: retrievalComponentErrors.length
  },

  {
    check: 'Component membership errors',
    errors: componentMembershipErrors.length
  },

  {
    check: 'Missing component sentences',
    errors: missingComponentSentences.length
  },

  {
    check: 'Missing component quotations',
    errors: missingComponentQuotations.length
  },

  {
    check: 'Component distribution errors',
    errors: componentDistributionErrors.length
  },

  {
    check: 'Component retrieval errors',
    errors: componentRetrievalErrors.length
  },

  {
    check: 'Quotations without sentences',
    errors: quotationsWithoutSentences.length
  },

  {
    check: 'Relationship indexing difference',
    errors: Math.abs(
      forwardRelationshipCount -
      reverseRelationshipCount
    )
  }

];

const failedQuotationExportChecks =
  quotationExportChecks.filter(
    result => result.errors !== 0
  );

console.log('\nQuotation export validation gate:');

console.table(quotationExportChecks);

console.log('\nQuotation export gate summary:');

console.table({

  totalChecks:
    quotationExportChecks.length,

  passedChecks:

    quotationExportChecks.length -
    failedQuotationExportChecks.length,

  failedChecks:
    failedQuotationExportChecks.length

});

if (failedQuotationExportChecks.length > 0) {

  throw new Error(
    'Quotation-aware corpus failed export validation'
  );
}


// 59. Export quotation-aware corpus

const quotationExportFs = require('node:fs');

const quotationExportPath = require('node:path');

const quotationAwareOutputPath =
  quotationExportPath.join(

    __dirname,

    '../data/generated/quotation-aware-corpus.json'

  );

quotationExportFs.mkdirSync(

  quotationExportPath.dirname(
    quotationAwareOutputPath
  ),

  { recursive: true }

);

const serializedQuotationAwareCorpus =
  JSON.stringify(
    quotationAwareCorpus,
    null,
    2
  );

quotationExportFs.writeFileSync(

  quotationAwareOutputPath,

  serializedQuotationAwareCorpus,

  'utf8'

);

console.log('\nQuotation-aware corpus exported:');

console.table({

  outputPath:
    quotationAwareOutputPath,

  bytes:

    quotationExportFs.statSync(
      quotationAwareOutputPath
    ).size,

  paragraphs:
    quotationAwareCorpus.paragraphs.length,

  sentences:
    quotationAwareCorpus.sentences.length,

  outerQuotations:
    quotationAwareCorpus.outerQuotations.length,

  embeddedQuotations:
    quotationAwareCorpus.embeddedQuotations.length,

  retrievalComponents:
    quotationAwareCorpus.retrievalComponents.length

});


// 60. Validate reloaded quotation-aware corpus

const reloadedQuotationCorpus = JSON.parse(

  quotationExportFs.readFileSync(

    quotationAwareOutputPath,

    'utf8'

  )
);

const reloadedParagraphLookup = new Map(

  reloadedQuotationCorpus.paragraphs.map(
    paragraph => [

      paragraph.location,

      paragraph.text

    ]
  )
);

const reloadedSentenceLookup = new Map(

  reloadedQuotationCorpus.sentences.map(
    sentence => [

      sentence.id,

      sentence

    ]
  )
);

const reloadedComponentLookup = new Map(

  reloadedQuotationCorpus.retrievalComponents.map(
    component => [

      component.id,

      component

    ]
  )
);

const reloadedRetrievalErrors = [];

for (const original of sentenceExpansionProfiles) {

  const sentence =
    reloadedSentenceLookup.get(
      original.selectedSentenceId
    );

  const component =
    reloadedComponentLookup.get(
      sentence?.componentId
    );

  if (

    !sentence ||

    !component ||

    component.startSentenceId !==
      original.startSentenceId ||

    component.endSentenceId !==
      original.endSentenceId ||

    JSON.stringify(component.sentenceIds) !==
      JSON.stringify(original.sentenceIds) ||

    JSON.stringify(component.quotationIds) !==
      JSON.stringify(original.quotationIds)

  ) {

    reloadedRetrievalErrors.push({

      sentenceId:
        original.selectedSentenceId,

      error: 'Reloaded retrieval mismatch'

    });

    continue;
  }

  const paragraphText =
    reloadedParagraphLookup.get(
      sentence.location
    );

  const originalParagraph =

    paragraphs[
      paragraphIndexLookup.get(
        sentence.location
      )
    ];

  const originalSentence =
    corpusSentenceLookup.get(
      original.selectedSentenceId
    );

  if (

    typeof paragraphText !== 'string' ||

    paragraphText.slice(
      sentence.start,
      sentence.end
    ) !==

    originalParagraph.text.slice(
      originalSentence.start,
      originalSentence.end
    )

  ) {

    reloadedRetrievalErrors.push({

      sentenceId:
        original.selectedSentenceId,

      error: 'Reloaded sentence text mismatch'

    });
  }
}

const quotationSerializationMatch =

  JSON.stringify(reloadedQuotationCorpus) ===
  JSON.stringify(quotationAwareCorpus);

console.log('\nReloaded quotation-aware corpus validation:');

console.table({

  reloadedParagraphs:
    reloadedParagraphLookup.size,

  reloadedSentences:
    reloadedSentenceLookup.size,

  reloadedComponents:
    reloadedComponentLookup.size,

  testedSelections:
    sentenceExpansionProfiles.length,

  retrievalErrors:
    reloadedRetrievalErrors.length,

  exactSerializationMatch:
    quotationSerializationMatch

});

console.table(
  reloadedRetrievalErrors.slice(0, 20)
);

if (

  reloadedRetrievalErrors.length > 0 ||

  !quotationSerializationMatch

) {

  throw new Error(
    'Reloaded quotation-aware corpus failed validation'
  );
}