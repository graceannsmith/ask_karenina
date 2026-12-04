// 1. Construct a unique paragraph identifier

function paragraphKey(paragraph) {
  return [
    paragraph.part,
    paragraph.chapter,
    paragraph.paragraph
  ].join(':');
}


// 2. Export shared corpus functions

module.exports = {
  paragraphKey
};