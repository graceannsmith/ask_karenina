# Corpus Segmentation

## Source

The corpus is the Project Gutenberg edition of *Anna Karenina* (ebook #1399), translated by Constance Garnett.

## Methodology

The preprocessing pipeline combines:

- Paragraph normalization
- Native JavaScript sentence segmentation using `Intl.Segmenter`
- Lowercase continuation corrections
- Abbreviation handling
- Italic delimiter preservation
- Corpus-derived lexical and capitalization profiles
- Reporting predicate recognition
- Contextual grammatical and discourse analysis

## Current baseline

| Stage | Sentence spans |
|---|---:|
| Initial segmentation | 21,527 |
| Hybrid segmentation V1 | 20,297 |
| Hybrid segmentation V2 | 20,096 |
| Abbreviation corrections | 20,083 |
| Italic corrections | 20,071 |
| Formatting-aware corrections | 20,054 |
| Dialogue corrections | 19,898 |

The uppercase boundary investigation classified 427 candidates, identifying 156 boundaries for removal and 271 for preservation.

## Validation

The corrected dataset contains 7,435 paragraphs. Structural validation, text reconstruction, exact boundary removal validation and preservation validation passed without errors.

These checks establish data integrity and implementation consistency, not universal linguistic accuracy.

## Known limitations

- Segmentation rules are corpus-specific and have not been evaluated against an independent annotated dataset.
- Capitalization-based subject recognition is heuristic rather than formal named-entity recognition.
- Some reporting patterns may be overly broad and require further contextual review.
- Explicit contextual decisions depend on the current source edition and normalized character offsets.
- Lowercase continuation rules may incorrectly merge sentences containing source-text capitalization anomalies. One example occurs in Part 1, Chapter 23, Paragraph 2.
- Grammatical sentence segmentation does not yet establish complete quotation boundaries.
- Vocabulary analysis currently depends on a locally available system dictionary.

## Regenerating intermediate datasets

Run from the project root:

```bash
node scripts/analyze-vocabulary.cjs
node scripts/analyze-spans.cjs
node scripts/analyze-dialogue.cjs
```

Generated intermediate datasets are stored in `data/generated/` and excluded from version control.

## Next phase

Investigate quotation boundaries, including multi-sentence dialogue, embedded quotations, interrupted speech and quotations spanning multiple paragraphs.