# Preprocessing Architecture

## Purpose

The preprocessing architecture separates reusable corpus-processing algorithms from exploratory linguistic analysis.

This separation allows individual algorithms to be tested, maintained, and reused without executing corpus-wide analytical experiments.

## Shared Modules

| Module | Responsibility |
|---|---|
| `lib/validation.cjs` | Structural validation of contiguous text spans |
| `lib/corpus.cjs` | Construction of paragraph location identifiers |
| `lib/intervals.cjs` | Text-span intersections and sentence-quotation relationship classification |
| `lib/segmentation.cjs` | Grammatical sentence segmentation and formatting-aware boundary correction |

## Grammatical Segmentation Pipeline

The `segmentParagraph(text)` function coordinates the following processing stages:

1. Initial segmentation using `Intl.Segmenter`.
2. Lowercase continuation correction.
3. Name abbreviation boundary correction.
4. Closing italic delimiter correction.
5. Formatting-aware lowercase continuation correction.

The function accepts normalized paragraph text and returns sentence spans using inclusive starting offsets and exclusive ending offsets, measured in UTF-16 code units.

## Testing

The project uses the built-in Node.js test runner without additional testing dependencies.

Run the complete unit test suite from the project root:

```bash
node --test tests/*.test.cjs
```

The initial modular test suite contains 47 tests covering structural validation, paragraph identity, interval relationships, and grammatical segmentation.

## Regression Validation

The modular segmentation pipeline was compared against all 7,435 paragraphs in the existing corpus and reproduced all 20,054 grammatical sentence spans without mismatches.

The analytical segmentation script also compares modular segmentation results against its historical processing results before exporting the sentence dataset.

SHA-256 checksums are used during refactoring to detect changes in generated datasets.

## Analytical Scripts

The original analytical scripts are retained to preserve the research methodology, historical algorithm variants, diagnostic output, and corpus-wide validation.

## Limitations

This refactoring preserves existing linguistic behavior rather than introducing new linguistic rules.

Agreement with historical results establishes regression consistency, not independently measured linguistic accuracy.

Segmentation behavior remains dependent on the Node.js and ICU environment. Existing corpus-specific assumptions and contextual decisions remain in effect.

## Future Development

- Extract reusable dialogue processing.
- Separate quotation parsing from exploratory analysis.
- Extract quotation-aware retrieval algorithms.
- Consolidate corpus-specific contextual rules.
- Establish a unified preprocessing entry point.
- Generate a compact dataset for browser consumption.