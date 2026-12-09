/**
 * Get a reference letter for the given annotation index.
 * @param {number} index
 */
export const getReferenceLetter = (index) =>
  // Latin alphabet starting with capital A, B, C…
  String.fromCodePoint(65 + (index % 26));
