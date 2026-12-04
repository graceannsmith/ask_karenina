# Quotation Analysis and Contextual Retrieval

## Purpose

This stage of corpus preprocessing identifies quotation boundaries, models relationships between grammatical sentences and quoted material, and constructs complete contextual passages for the Ask Karenina application.

The analysis operates on the dialogue-aware grammatical segmentation of Leo Tolstoy's *Anna Karenina*, translated by Constance Garnett and obtained from Project Gutenberg #1399.

Grammatical sentence boundaries and quotation boundaries are treated as distinct linguistic layers.

## Input Corpus

- Normalized paragraphs: 7,435
- Grammatical sentence spans: 19,898
- Normalized text length: 1,946,518 UTF-16 code units
- Input dataset: `data/generated/dialogue-spans.json`

All textual offsets use UTF-16 indexing with exclusive ending boundaries.

## Quotation Character Inventory

| Character | Occurrences |
|---|---:|
| Left double quotation mark (U+201C) | 7,014 |
| Right double quotation mark (U+201D) | 6,976 |
| Left single quotation mark (U+2018) | 84 |
| Right single quotation mark (U+2019) | 6,631 |
| Total | 20,705 |

The physical character inventory does not directly correspond to functional quotation boundaries.

Repeated paragraph-initial opening marks, apostrophes, missing delimiters and incorrectly oriented delimiters require contextual interpretation.

## Outer Quotation Analysis

Paragraph-level quotation imbalance analysis identified 43 paragraphs containing unequal numbers of opening and closing double quotation marks.

These paragraphs were organized into 25 contextual groups for inspection.

Forty excess-opening paragraphs received explicit contextual decisions:

| Decision | Count |
|---|---:|
| Carry quotation into subsequent paragraph | 33 |
| Infer closure at paragraph end | 2 |
| Infer internal closure | 4 |
| Reinterpret incorrectly oriented delimiter | 1 |

Three carry decisions represent verse continuations without repeated opening delimiters.

The original double quotation imbalance of 38 is reconciled through 30 repeated opening marks, six inferred closures and one reinterpreted closing delimiter.

Source text is preserved. Inferred boundaries are represented as zero-width events rather than inserted punctuation.

The resulting model contains 6,983 outer quotation units, including 18 spanning multiple paragraphs.

Projection of these units onto paragraph-local intervals produces 7,019 quotation spans.

## Embedded Quotation Analysis

All 84 left single quotation marks occur within outer quotation units.

Right single quotation marks were classified according to adjacent character environments.

Candidate closing delimiters were constrained by:

- Containment within the same outer quotation.
- Occurrence after the opening delimiter.
- Exclusion of letter–letter environments.
- Occurrence before the next embedded opening delimiter.

These constraints reduced 105 candidate pairing relationships to 85.

Eighty-three embedded quotations were resolved structurally. One remaining ambiguity was resolved contextually by distinguishing the quoted name ‘Karenin’ from the subsequent plural possessive in “visitors’ list.”

The completed model contains 84 embedded quotation units distributed among 67 parent quotations. One embedded quotation spans multiple paragraphs.

The remaining 6,547 right single marks are not assigned to quotation closure. Their individual morphological functions have not been exhaustively classified.

## Sentence–Quotation Relationships

Paragraph-local interval intersection is used to identify relationships between grammatical sentences and outer quotation spans.

Relationship classifications include:

- Coextensive intervals.
- Sentence contained within quotation.
- Quotation contained within sentence.
- Quotation beginning inside sentence.
- Quotation ending inside sentence.

The corpus contains 11,817 sentence–quotation relationships.

| Sentence coverage | Count |
|---|---:|
| No quoted material | 8,698 |
| Partial quotation coverage | 4,241 |
| Complete quotation coverage | 6,959 |

A total of 592 sentences intersect multiple outer quotation units. The maximum observed multiplicity is five quotations within one sentence.

Coverage measurements include original whitespace within sentence spans.

## Graph-Based Contextual Retrieval

Sentences and outer quotations are represented as nodes in a bipartite graph.

Edges represent nonempty textual intersections between sentence spans and quotation spans.

Forward and reverse indexes support traversal in both directions.

Breadth-first search identifies the complete connected quotation context for any selected sentence. Traversal continues until no additional connected sentences or quotations remain.

Every possible sentence selection was tested.

- Total selections: 19,898
- Selections requiring no additional sentences: 12,832
- Selections requiring expansion: 7,066
- Maximum expansion: 25 sentences
- Expansion validation errors: 0

Expansion validation checks preservation of the selected sentence, continuous sentence ranges, chapter containment and completeness of quotation relationships.

## Retrieval Components

Equivalent expansion results are consolidated into connected retrieval components.

Each grammatical sentence belongs to exactly one retrieval component. Each outer quotation also belongs to exactly one component.

| Measurement | Count |
|---|---:|
| Distinct retrieval components | 15,064 |
| Singleton components | 12,832 |
| Multi-sentence components | 2,232 |
| Redundant expansion records eliminated | 4,834 |

Component-based retrieval was tested against graph-based expansion for all 19,898 possible sentence selections, with zero mismatches.

This permits runtime retrieval through indexed lookup rather than graph traversal.

Uniform random sentence selection is retained so that consolidation does not change the original sentence-selection probability distribution.

## Analytical Dataset

Output: `data/generated/quotation-aware-corpus.json`

Schema version: 1

The exported dataset contains:

- Corpus metadata.
- Normalized paragraph text.
- Grammatical sentence spans.
- Sentence–quotation relationships.
- Outer quotation units.
- Embedded quotation units.
- Contextual quotation decisions.
- Resolved boundary overrides.
- Retrieval components.

The analytical export is intentionally more comprehensive than the eventual production dataset.

## Validation

The export is protected by 23 validation checks covering quotation decisions, parser structure, interval relationships, expansion completeness and retrieval component membership.

All 23 checks passed.

The serialized dataset was reloaded, and retrieval indexes were reconstructed from the exported data.

All 19,898 reloaded retrievals matched their expected results. Exact serialization equivalence was confirmed.

## Limitations

- Quotation interpretations are specific to the source edition and translation.
- Structural validation does not establish independently annotated linguistic accuracy.
- The thought-to-speech continuation at `2:8:7` remains a provisional contextual interpretation.
- Inferred quotation closures represent editorial interpretations rather than modifications to the source text.
- The parser currently permits unmarked continuation paragraphs under broader conditions than the three observed unmarked continuation cases.
- The embedded quotation model assumes sequential, non-overlapping single quotations within outer quotation units.
- Whitespace and quotation delimiters contribute to interval coverage measurements.
- Retrieval expansion currently uses outer quotation relationships rather than independent embedded quotation relationships.
- Reporting clauses outside the connected grammatical sentence range are not automatically incorporated.
- Existing grammatical segmentation limitations remain applicable.
- No maximum passage length is imposed.
- The production dataset and browser integration remain future work.

## Regeneration

From the project root, run the preprocessing scripts in dependency order:

```bash
node scripts/analyze-vocabulary.cjs
node scripts/analyze-spans.cjs
node scripts/analyze-dialogue.cjs
node scripts/analyze-quotations.cjs
```

Generated analytical datasets are excluded from Git.

The preprocessing scripts and methodology documentation are retained in version control.

## Reproducibility and Development Environment

The complete preprocessing pipeline was regenerated in dependency order and the resulting quotation-aware corpus was compared against the previous export using SHA-256 checksum verification.

### Recorded Environment

- Operating system: macOS
- Node.js version: v20.19.5
- ICU version: 77.1
- Dictionary source: `/usr/share/dict/words`
- Analytical dataset size: 16,195,578 bytes

### Reproducibility Results

- All four preprocessing stages completed successfully.
- All 23 quotation export validation checks passed.
- All 19,898 reloaded sentence retrievals matched their expected results.
- Exact serialization equivalence was confirmed.
- SHA-256 checksum verification passed.

The regenerated analytical dataset was byte-for-byte identical to the previous export.

These results establish deterministic regeneration under the recorded local development environment. Reproducibility across different operating systems, Node.js versions, ICU versions and dictionary installations has not yet been established.