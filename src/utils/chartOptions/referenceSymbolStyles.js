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
  line-height: ${referenceSymbolDiameter - 0.5}px;
  color: ${fontColors.normal};
  background-color: white;
  pointer-events: none;
`;

/** @type {Record<string, string>} */
const visualFixes = {
  A: `line-height: ${referenceSymbolDiameter - 1}px;`,
  C: 'transform: translateX(-0.5px);',
  F: 'transform: translate(-0.25px, 0.5px);',
  G: 'transform: translate(-0.1px, -0.25px);',
  J: 'transform: translateY(-1px); font-size: 10px;',
  K: 'transform: translate(-0.5px, 0px);',
  M: 'font-size: 11px;',
  O: 'transform: translateX(-0.1px);',
  Q: 'transform: translateY(-0.5px);',
  S: 'transform: translate(-0.25px, 0px);',
  W: 'font-size: 11px;',
  X: 'transform: translateY(-0.15px);',
};

/**
 * Return the reference symbol in the form of an HTML span for a given
 * referenceIndex. Formatting is a letter in a circle like Ⓐ
 * @param {number} referenceIndex;
 * @param {'block' | 'inline-block'} display?;
 */
export const referenceSymbolFor = (referenceIndex, display = 'block') => {
  const referenceLetter = getReferenceLetter(referenceIndex);
  const fix = visualFixes[referenceLetter] ?? '';
  return `<span style="${referenceCssStyles(display)}"><span style="display: block; ${fix}">${referenceLetter}</span></span>`;
};

/**
 * Return the reference symbol in the form of an inline block HTML span
 * for a given referenceIndex. Formatting is a letter in a circle like Ⓐ
 * @param {number} referenceIndex;
 */
export const footerReferenceSymbolFor = (referenceIndex) => {
  return referenceSymbolFor(referenceIndex);
};
