// @ts-check
import { fontColors } from '../../constants/styling';
import { getReferenceLetter } from './getReferenceLetter';

const referenceFontSize = '12px';
export const referenceSymbolDiameter = 16;
const referenceSymbolDiameterPx = `${referenceSymbolDiameter}px`;
const referenceSymbolBorder = 1;

/**
 * Return styles for the annotation referring to the footer.
 * A reference is a letter in a circle, e.g. (A).
 *
 * @param {'block' | 'inline-block'} display
 */
export const referenceCssStyles = (display = 'block') => `
  box-sizing: content-box;
  display: ${display};
  width: ${referenceSymbolDiameterPx};
  height: ${referenceSymbolDiameterPx};
  border: ${referenceSymbolBorder}px solid ${fontColors.normal};
  border-radius: 50%;
  text-align: center;
  font-size: ${referenceFontSize};
  font-weight: normal;
  line-height: ${referenceSymbolDiameter - 0.5}px;
  color: ${fontColors.normal};
  background-color: white;
  pointer-events: none;
`;

/**
 * Return the reference symbol in the form of an HTML span for a given
 * referenceIndex. Formatting is a letter in a circle like Ⓐ
 * @param {number} referenceIndex;
 */
export const referenceSymbolFor = (referenceIndex) => {
  const referenceLetter = getReferenceLetter(referenceIndex);
  return `<span style="${referenceCssStyles()}">${referenceLetter}</span>`;
};

/**
 * Return the reference symbol in the form of an inline block HTML span
 * for a given referenceIndex. Formatting is a letter in a circle like Ⓐ
 * @param {number} referenceIndex;
 */
export const footerReferenceSymbolFor = (referenceIndex) => {
  const referenceLetter = getReferenceLetter(referenceIndex);
  return `<span style="${referenceCssStyles('inline-block')}">${referenceLetter}</span>`;
};
