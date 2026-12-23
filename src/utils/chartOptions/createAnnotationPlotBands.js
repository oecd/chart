import { TinyColor } from '@ctrl/tinycolor';
import {
  fontColors,
  fontFamilies,
  fontStyleByTextElementTypes,
  textElementTypes,
} from '../../constants/styling';
import { referenceSymbolFor } from './referenceSymbolStyles';

/** Default band fill color */
const BAND_COLOR = '#F0F4F8';

const referenceFontSize = '12px';
const referenceDiameter = 16;
const referenceDiameterPx = `${referenceDiameter}px`;
const referenceBorder = 1;
export const referenceOuterSize = referenceDiameter + referenceBorder * 2;
export const referenceGap = 3;

const escapeHTML = (string) =>
  string.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const lineHeightFactor = 1.25;
const numberOfLines = 2;

const getInlineLabelOptions = (label, fontSizePx, fontSizeNumber) => {
  const height = fontSizeNumber * lineHeightFactor * numberOfLines;
  const style = `
display: block;
display: -webkit-box;
-webkit-box-orient: vertical;
-webkit-line-clamp: ${numberOfLines};
overflow: hidden;
white-space: normal;
background-color: white;
pointer-events: none;
`;
  return {
    useHTML: true,
    text: `<span style="${style}">${escapeHTML(label)}</span>`,
    align: 'left',
    x: 0,
    // y: 0 is approx. half of the font size on top of the plot band rect
    y: -((numberOfLines - 0.6) * fontSizeNumber * lineHeightFactor),
    style: {
      // @ts-ignore This needs to be a string with unit, the Highcharts types are wrong
      height: `${height}px`,
      display: 'flex',
      // Vertically align bottom
      'align-items': 'flex-end',
      fontFamily: fontFamilies.condensed,
      fontSize: fontSizePx,
      lineHeight: lineHeightFactor,
      color: fontColors.normal,
    },
  };
};

const getReferenceLabelOptions = (index, position) => {
  const isRight = position === 'right';
  return {
    align: isRight ? 'right' : 'center',
    useHTML: true,
    text: referenceSymbolFor(index),
    x: isRight ? referenceOuterSize + referenceGap : undefined,
    y: isRight ? 3 : -(referenceOuterSize / 2),
    style: {
      fontFamily: fontFamilies.condensed,
      fontSize: referenceFontSize,
      lineHeight: referenceDiameterPx,
      color: fontColors.normal,
    },
  };
};

export const createAnnotationPlotBands = ({
  positionedBandAnnotations,
  chartSize,
  showLabelsInline,
  position,
}) => {
  if (positionedBandAnnotations.length === 0) return [];

  const fontSizePxInline =
    fontStyleByTextElementTypes[textElementTypes.source].fontSize[chartSize];
  const fontSizeNumberInline = parseFloat(fontSizePxInline);

  return positionedBandAnnotations.map((annotation) => {
    const { label, showLabelInline, from, to } = annotation;

    const labelOptions =
      showLabelsInline && showLabelInline && position !== 'right'
        ? // Inline annotation
          getInlineLabelOptions(label, fontSizePxInline, fontSizeNumberInline)
        : // Reference annotation in footer
          getReferenceLabelOptions(annotation.referenceIndex, position);

    const borderColor = new TinyColor(BAND_COLOR).darken(6).toRgbString();

    const plotBand = {
      from,
      to,
      color: BAND_COLOR,
      borderColor,
      borderWidth: 0.5,
      label: labelOptions,
    };
    return plotBand;
  });
};
