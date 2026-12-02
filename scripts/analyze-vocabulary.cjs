
const fs = require('node:fs');
const parts = require('./prepare-book.cjs');

// 1. Load the external dictionary

const dictionaryPath = '/usr/share/dict/words';

const dictionaryText = fs.readFileSync(
  dictionaryPath,
  'utf8'
);

// 2. Extract individual dictionary entries

const dictionaryWords = dictionaryText
  .split(/\r?\n/)
  .map(word => word.trim())
  .filter(Boolean);

// 3. Create case-sensitive and case-insensitive dictionaries

const dictionary = new Set(dictionaryWords);

const lowercaseDictionary = new Set(
  dictionaryWords.map(word => word.toLowerCase())
);

// 4. Inspect dictionary statistics

console.log('\nDictionary statistics:');

console.table([
  {
    measurement: 'Total dictionary entries',
    count: dictionaryWords.length
  },
  {
    measurement: 'Unique case-sensitive entries',
    count: dictionary.size
  },
  {
    measurement: 'Unique case-insensitive entries',
    count: lowercaseDictionary.size
  }
]);


// 5. Create a flat collection of paragraphs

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

// 6. Extract word tokens

const wordPattern = /\p{L}+(?:[’'-]\p{L}+)*/gu;

const tokens = allParagraphs.flatMap(
  paragraph => paragraph.text.match(wordPattern) || []
);

// 7. Construct a vocabulary frequency map

const vocabulary = new Map();

for (const token of tokens) {
  vocabulary.set(
    token,
    (vocabulary.get(token) || 0) + 1
  );
}

console.log('\nCorpus vocabulary statistics:');

console.table([
  {
    measurement: 'Paragraphs',
    count: allParagraphs.length
  },
  {
    measurement: 'Total word tokens',
    count: tokens.length
  },
  {
    measurement: 'Unique word forms',
    count: vocabulary.size
  },
  {
    measurement: 'Unique lowercase word forms',
    count: new Set(
      tokens.map(token => token.toLowerCase())
    ).size
  }
]);


// 8. Measure dictionary coverage

const coverage = {
  exactMatch: {
    types: 0,
    tokens: 0
  },
  caseInsensitiveOnly: {
    types: 0,
    tokens: 0
  },
  outOfVocabulary: {
    types: 0,
    tokens: 0
  }
};

const outOfVocabulary = [];

for (const [word, frequency] of vocabulary) {
  let category;

  if (dictionary.has(word)) {
    category = 'exactMatch';
  } else if (
    lowercaseDictionary.has(word.toLowerCase())
  ) {
    category = 'caseInsensitiveOnly';
  } else {
    category = 'outOfVocabulary';

    outOfVocabulary.push({
      word,
      frequency
    });
  }

  coverage[category].types++;
  coverage[category].tokens += frequency;
}

console.log('\nDictionary coverage:');

console.table(
  Object.entries(coverage).map(([category, counts]) => ({
    category,
    types: counts.types,
    typePercentage:
      (counts.types / vocabulary.size * 100).toFixed(2),
    tokens: counts.tokens,
    tokenPercentage:
      (counts.tokens / tokens.length * 100).toFixed(2)
  }))
);


// 9. Rank out-of-vocabulary word forms

const rankedOOV = [...outOfVocabulary].sort(
  (a, b) => b.frequency - a.frequency
);

console.log('\nMost frequent out-of-vocabulary words:');

console.table(rankedOOV.slice(0, 40));


// 10. Validate dictionary coverage classification

const classifiedTypes = Object.values(coverage).reduce(
  (total, category) => total + category.types,
  0
);

const classifiedTokens = Object.values(coverage).reduce(
  (total, category) => total + category.tokens,
  0
);

console.log('\nVocabulary classification validation:');

console.table([
  {
    measurement: 'Word types',
    expected: vocabulary.size,
    actual: classifiedTypes,
    difference: vocabulary.size - classifiedTypes
  },
  {
    measurement: 'Word tokens',
    expected: tokens.length,
    actual: classifiedTokens,
    difference: tokens.length - classifiedTokens
  }
]);


// 11. Investigate morphological dictionary coverage

const morphologicalExamples = [
  ['eyes', 'eye'],
  ['has', 'have'],
  ['began', 'begin'],
  ['looked', 'look'],
  ['asked', 'ask'],
  ['seemed', 'seem'],
  ['words', 'word'],
  ['heard', 'hear'],
  ['answered', 'answer'],
  ['hands', 'hand'],
  ['wanted', 'want'],
  ['things', 'thing'],
  ['walked', 'walk'],
  ['having', 'have'],
  ['peasants', 'peasant'],
  ['liked', 'like'],
  ['called', 'call'],
  ['women', 'woman']
];

console.log('\nMorphological dictionary coverage:');

console.table(
  morphologicalExamples.map(([inflected, base]) => ({
    inflected,
    base,
    inflectedInDictionary:
      lowercaseDictionary.has(inflected),
    baseInDictionary:
      lowercaseDictionary.has(base),
    inflectedFrequency:
      vocabulary.get(inflected) || 0,
    baseFrequency:
      vocabulary.get(base) || 0
  }))
);


// 12. Investigate apostrophe normalization

const apostropheExamples = [
  'don’t',
  'I’m',
  'it’s',
  'can’t',
  'that’s',
  'I’ve',
  'I’ll',
  'he’s',
  'won’t',
  'there’s'
];

console.log('\nApostrophe normalization experiment:');

console.table(
  apostropheExamples.map(word => {
    const normalized = word.replace(/’/g, "'");

    return {
      original: word,
      normalized,
      originalInDictionary:
        lowercaseDictionary.has(word.toLowerCase()),
      normalizedInDictionary:
        lowercaseDictionary.has(
          normalized.toLowerCase()
        ),
      frequency: vocabulary.get(word) || 0
    };
  })
);


// 13. Construct capitalization profiles

const capitalizationProfiles = new Map();

for (const [word, frequency] of vocabulary) {
  const lowercase = word.toLowerCase();

  if (!capitalizationProfiles.has(lowercase)) {
    capitalizationProfiles.set(lowercase, {
      word: lowercase,
      total: 0,
      capitalized: 0,
      lowercase: 0,
      forms: {}
    });
  }

  const profile =
    capitalizationProfiles.get(lowercase);

  profile.total += frequency;

  if (/^\p{Lu}/u.test(word)) {
    profile.capitalized += frequency;
  }

  if (/^\p{Ll}/u.test(word)) {
    profile.lowercase += frequency;
  }

  profile.forms[word] = frequency;
}

console.log('\nCapitalization profile statistics:');

console.log(
  'Total profiles:',
  capitalizationProfiles.size
);


// 14. Examine selected capitalization profiles

const capitalizationExamples = [
  'Anna',
  'Karenina',
  'Levin',
  'Kitty',
  'Dolly',
  'Vronsky',
  'Stiva',
  'Moscow',
  'eyes',
  'looked',
  'asked',
  'began',
  'love',
  'happiness',
  'the',
  'I',
  'God',
  'French',
  'English'
];

console.log('\nSelected capitalization profiles:');

console.table(
  capitalizationExamples.map(word => {
    const profile = capitalizationProfiles.get(
      word.toLowerCase()
    );

    return {
      word,
      total: profile?.total || 0,
      capitalized: profile?.capitalized || 0,
      lowercase: profile?.lowercase || 0,
      capitalizationRate: profile
        ? (
            profile.capitalized /
            profile.total * 100
          ).toFixed(2) + '%'
        : 'N/A',
      dictionaryMatch:
        lowercaseDictionary.has(word.toLowerCase())
    };
  })
);


// 15. Investigate capitalization thresholds

const profiles = [...capitalizationProfiles.values()];

const frequencyThresholds = [
  1,
  2,
  3,
  5,
  10,
  20,
  50,
  100
];

console.log('\nCapitalization threshold experiment:');

console.table(
  frequencyThresholds.map(minimumFrequency => {
    const candidates = profiles.filter(profile =>
      profile.total >= minimumFrequency &&
      profile.capitalized === profile.total
    );

    return {
      minimumFrequency,
      candidates: candidates.length,
      dictionaryMatches: candidates.filter(
        profile => lowercaseDictionary.has(profile.word)
      ).length,
      dictionaryNonMatches: candidates.filter(
        profile => !lowercaseDictionary.has(profile.word)
      ).length
    };
  })
);


// 16. Rank consistently capitalized vocabulary

const consistentlyCapitalized = profiles
  .filter(profile =>
    profile.total >= 5 &&
    profile.capitalized === profile.total
  )
  .sort((a, b) => b.total - a.total);

console.log('\nConsistently capitalized vocabulary:');

console.table(
  consistentlyCapitalized.slice(0, 60).map(profile => ({
    forms: Object.keys(profile.forms).join(', '),
    frequency: profile.total,
    dictionaryMatch:
      lowercaseDictionary.has(profile.word)
  }))
);


// 17. Construct paragraph-position profiles

const positionalProfiles = new Map();

for (const paragraph of allParagraphs) {
  const matches = [
    ...paragraph.text.matchAll(wordPattern)
  ];

  for (let i = 0; i < matches.length; i++) {
    const word = matches[i][0];
    const lowercase = word.toLowerCase();

    if (!positionalProfiles.has(lowercase)) {
      positionalProfiles.set(lowercase, {
        word: lowercase,
        paragraphInitial: 0,
        paragraphNonInitial: 0,
        initialCapitalized: 0,
        nonInitialCapitalized: 0
      });
    }

    const profile =
      positionalProfiles.get(lowercase);

    const isCapitalized =
      /^\p{Lu}/u.test(word);

    if (i === 0) {
      profile.paragraphInitial++;

      if (isCapitalized) {
        profile.initialCapitalized++;
      }
    } else {
      profile.paragraphNonInitial++;

      if (isCapitalized) {
        profile.nonInitialCapitalized++;
      }
    }
  }
}


// 18. Examine positional capitalization evidence

console.log('\nPositional capitalization evidence:');

console.table(
  consistentlyCapitalized.slice(0, 60).map(profile => {
    const position =
      positionalProfiles.get(profile.word);

    return {
      forms: Object.keys(profile.forms).join(', '),
      frequency: profile.total,
      paragraphInitial: position.paragraphInitial,
      paragraphNonInitial:
        position.paragraphNonInitial,
      nonInitialPercentage: (
        position.paragraphNonInitial /
        profile.total * 100
      ).toFixed(2)
    };
  })
);


// 19. Validate positional profiles

const positionMismatches = [];

for (const [word, profile] of capitalizationProfiles) {
  const position = positionalProfiles.get(word);

  if (
    !position ||
    position.paragraphInitial +
      position.paragraphNonInitial !== profile.total ||
    position.initialCapitalized +
      position.nonInitialCapitalized !==
        profile.capitalized
  ) {
    positionMismatches.push(word);
  }
}

const totalInitialTokens = [
  ...positionalProfiles.values()
].reduce(
  (total, profile) =>
    total + profile.paragraphInitial,
  0
);

const paragraphsWithWords = allParagraphs.filter(
  paragraph => paragraph.text.match(wordPattern)
).length;

console.log('\nPositional profile validation:');

console.table([
  {
    measurement: 'Unique profiles',
    expected: capitalizationProfiles.size,
    actual: positionalProfiles.size
  },
  {
    measurement: 'Paragraph-initial tokens',
    expected: paragraphsWithWords,
    actual: totalInitialTokens
  },
  {
    measurement: 'Profile mismatches',
    expected: 0,
    actual: positionMismatches.length
  }
]);


// 20. Measure paragraph-initial enrichment

const baselineInitialRate =
  totalInitialTokens / tokens.length;

const enrichedProfiles = consistentlyCapitalized.map(
  profile => {
    const position =
      positionalProfiles.get(profile.word);

    const initialRate =
      position.paragraphInitial / profile.total;

    return {
      word: Object.keys(profile.forms).join(', '),
      frequency: profile.total,
      initialOccurrences: position.paragraphInitial,
      initialRate,
      enrichment: initialRate / baselineInitialRate
    };
  }
);

console.log('\nCorpus paragraph-initial baseline:');

console.log(
  (baselineInitialRate * 100).toFixed(2) + '%'
);

console.log('\nParagraph-initial enrichment:');

console.table(
  enrichedProfiles.slice(0, 60).map(profile => ({
    word: profile.word,
    frequency: profile.frequency,
    initialOccurrences: profile.initialOccurrences,
    initialPercentage:
      (profile.initialRate * 100).toFixed(2),
    enrichment: profile.enrichment.toFixed(2)
  }))
);


// 21. Export lexical profiles

const path = require('node:path');

const lexicalOutputPath = path.join(
  __dirname,
  '../data/generated/lexical-profiles.json'
);

const lexicalExport = [
  ...capitalizationProfiles.values()
].map(profile => {
  const position =
    positionalProfiles.get(profile.word);

  return {
    word: profile.word,
    total: profile.total,
    capitalized: profile.capitalized,
    lowercase: profile.lowercase,
    forms: profile.forms,

    capitalizationRate:
      profile.capitalized / profile.total,

    dictionaryMatch:
      lowercaseDictionary.has(profile.word),

    paragraphInitial:
      position.paragraphInitial,

    paragraphNonInitial:
      position.paragraphNonInitial,

    initialCapitalized:
      position.initialCapitalized,

    nonInitialCapitalized:
      position.nonInitialCapitalized,

    paragraphInitialEnrichment:
      (position.paragraphInitial / profile.total) /
      baselineInitialRate
  };
});

fs.mkdirSync(
  path.dirname(lexicalOutputPath),
  { recursive: true }
);

fs.writeFileSync(
  lexicalOutputPath,
  JSON.stringify(lexicalExport, null, 2),
  'utf8'
);

console.log('\nLexical profile export:');

console.log('Exported profiles:', lexicalExport.length);
console.log('Output file:', lexicalOutputPath);
