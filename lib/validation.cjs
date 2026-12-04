// 1. Validate complete, contiguous text spans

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


// 2. Export shared validation functions

module.exports = {
  validateSpans
};