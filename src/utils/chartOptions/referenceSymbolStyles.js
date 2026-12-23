import { fontColors } from '../../constants/styling';
import { getReferenceLetter } from './getReferenceLetter';

const referenceFontSize = '12px';
export const referenceSymbolDiameter = 16;
const referenceSymbolDiameterPx = `${referenceSymbolDiameter}px`;
const referenceSymbolBorder = 1;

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

export const referenceSymbolFor = (referenceIndex) => {
  const referenceLetter = getReferenceLetter(referenceIndex);
  return `<span style="${referenceCssStyles()}">${referenceLetter}</span>`;
};

export const footerReferenceSymbolFor = (referenceIndex) => {
  const referenceLetter = getReferenceLetter(referenceIndex);
  return `<span style="${referenceCssStyles('inline-block')}">${referenceLetter}</span>`;
};
