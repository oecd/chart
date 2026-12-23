import { TinyColor } from '@ctrl/tinycolor';
import * as R from 'ramda';

import { getIdentifyCodeOrLabel } from './getIdentifyCodeOrLabel';
import { annotationTypes, chartTypes } from '../../constants/chart';
import { frequencies } from '../dateUtil';
import { mapWithIndex } from '../ramdaUtil';
import {
  fontColors,
  fontFamilies,
  fontStyleByTextElementTypes,
  textElementTypes,
} from '../../constants/styling';

const normalizeAnnotationCodes = (data, annotations) => {
  const identify = getIdentifyCodeOrLabel(data.series, data.categories);

  return R.filter(
    R.isNotNil,
    R.map((annotation) => {
      let annotationWithCodes;

      if (annotation.type === annotationTypes.point) {
        // Point Annotation
        const { seriesCode, categoryCode } = annotation;

        const resultSeries = identify(seriesCode, 'series');
        const resultCategory = identify(categoryCode, 'category');

        annotationWithCodes = R.mergeRight(annotation, {
          seriesCode: resultSeries?.code ?? seriesCode,
          categoryCode: resultCategory?.code ?? categoryCode,
        });
      } else {
        // Band Annotation
        const { fromCategoryCode, toCategoryCode } = annotation;

        const resultFromCategory = identify(fromCategoryCode, 'category');
        const resultToCategory = identify(toCategoryCode, 'category');

        annotationWithCodes = R.mergeRight(annotation, {
          fromCategoryCode: resultFromCategory?.code ?? fromCategoryCode,
          toCategoryCode: resultToCategory?.code ?? toCategoryCode,
        });
      }

      return annotationWithCodes;
    }, annotations),
  );
};

const noMinMax = [undefined, undefined];

const getTimeRange = (categories, categoriesFrequency) => {
  if (!categoriesFrequency) {
    return noMinMax;
  }
  const firstCategory = R.head(categories);
  const lastCategory = R.last(categories);
  if (!(firstCategory && lastCategory)) {
    return noMinMax;
  }
  const minDateRaw = categoriesFrequency.tryParse(firstCategory.code);
  if (!minDateRaw) {
    return noMinMax;
  }
  const maxDateRaw =
    firstCategory !== lastCategory
      ? categoriesFrequency.tryParse(lastCategory.code)
      : minDateRaw;
  if (!maxDateRaw) {
    return noMinMax;
  }
  return [minDateRaw.getTime(), maxDateRaw.getTime()];
};

export const filterAndSortAnnotations = (chartType, data, annotations) => {
  if (data.categories.length === 0) {
    return [];
  }

  const annotationWithoutForbiddenBandOnes = R.when(
    () =>
      R.includes(chartType, [
        chartTypes.map,
        chartTypes.pie,
        chartTypes.radar,
        chartTypes.sankey,
      ]),
    R.reject(R.propEq(annotationTypes.band, 'type')),
  )(annotations);

  if (R.isEmpty(annotationWithoutForbiddenBandOnes)) {
    return [];
  }

  // Determine category time frequency
  const categoriesFrequency = data.areCategoriesDates
    ? R.prop(data.categoriesDateFormat, frequencies)
    : null;

  // For time categories, determine min/max timestamps to determine
  // whether a band annotation lies within the time range of the data.
  const [minTimestamp, maxTimestamp] = getTimeRange(
    data.categories,
    categoriesFrequency,
  );

  const categoryCodeToIndex = new Map(
    mapWithIndex(
      ({ code }, index) => [R.toLower(code), index],
      data.categories,
    ),
  );

  const seriesCodeToIndex = new Map(
    mapWithIndex(({ code }, index) => [R.toLower(code), index], data.series),
  );

  const getCorrespondingDataPointFor = (annotation) => {
    const { categoryCode, seriesCode } = annotation;
    const categoryIndex = categoryCodeToIndex.get(categoryCode);
    const seriesIndex = seriesCodeToIndex.get(seriesCode);
    if (categoryIndex === undefined || seriesIndex === undefined) {
      return null;
    }

    return R.flow(data.series, [
      R.pluck('data'),
      R.pluck(categoryIndex),
      R.pluck('value'),
    ])[seriesIndex];
  };

  return R.compose(
    // Sort annotations so alphabetical references appear left-to-right (A, B, C etc.)
    R.sortBy(
      data.areCategoriesDates
        ? // Date: Sort by string representation (e.g. "2020-Q4")
          ({ categoryCode, fromCategoryCode }) =>
            categoryCode ?? fromCategoryCode
        : // String: Sort by index so the annotation order equals the category order
          ({ categoryCode, fromCategoryCode }) =>
            categoryCodeToIndex.get(categoryCode ?? fromCategoryCode),
    ),
    // Filter annotations allowing annotations whose category/categories
    // appear in the data range.
    R.filter((annotation) => {
      const { categoryCode, fromCategoryCode, toCategoryCode } = annotation;
      // Point annotation: Point needs to appear in the categories explicitly
      // and needs a corresponding data point in the series.
      if (categoryCode) {
        return (
          // In maps, labels come from the TopoJSON we cannot load here.
          chartType === chartTypes.map ||
          (categoryCodeToIndex.has(categoryCode) &&
            !R.isNil(getCorrespondingDataPointFor(annotation)))
        );
      }
      // Band annotation, categories are dates: from and to categories
      // need to appear in the time range implicitly.
      // Given there are data point for 2010 and 2020 only and the
      // band annotation reaches from 2015 to 2016, it is permitted.
      if (
        categoriesFrequency &&
        minTimestamp !== undefined &&
        maxTimestamp !== undefined
      ) {
        const fromTimestamp = categoriesFrequency.tryParse(fromCategoryCode);
        const toTimestamp = categoriesFrequency.tryParse(toCategoryCode);
        if (!(fromTimestamp && toTimestamp)) {
          return false;
        }
        const inTimeRange =
          minTimestamp <= fromTimestamp.getTime() &&
          toTimestamp.getTime() <= maxTimestamp;
        return inTimeRange;
      }
      // Band annotation, categories are strings: from and to need to appear in the data explicitly
      return (
        categoryCodeToIndex.has(fromCategoryCode) &&
        categoryCodeToIndex.has(toCategoryCode)
      );
    }),
  )(annotationWithoutForbiddenBandOnes);
};

const translateAnnotations = (annotations, codeLabelMapping) =>
  R.map(
    (annotation) =>
      R.assoc(
        'label',
        R.propOr(
          annotation.label,
          R.toUpper(annotation.label),
          codeLabelMapping,
        ),
        annotation,
      ),
    annotations,
  );

export const processAnnotations = (chartType, data, annotations) => {
  if (!data || !annotations) {
    return [];
  }

  const normalizedAnnotations = normalizeAnnotationCodes(data, annotations);

  const filteredAnnotations = filterAndSortAnnotations(
    chartType,
    data,
    normalizedAnnotations,
  );

  const translatedAnnotations = translateAnnotations(
    filteredAnnotations,
    data.codeLabelMapping,
  );

  return translatedAnnotations;
};

const referenceFontSize = '12px';
export const referenceDiameter = 16;
const referenceDiameterPx = `${referenceDiameter}px`;
const referenceBorder = 1;

const referenceCssStyles = (display = 'block') => `
  box-sizing: content-box;
  display: ${display};
  width: ${referenceDiameterPx};
  height: ${referenceDiameterPx};
  border: ${referenceBorder}px solid ${fontColors.normal};
  border-radius: 50%;
  text-align: center;
  font-size: ${referenceFontSize};
  font-weight: normal;
  line-height: ${referenceDiameter - 0.5}px;
  color: ${fontColors.normal};
  background-color: white;
  pointer-events: none;
`;

const getReferenceLetter = (index) =>
  // Latin alphabet starting with capital A, B, C…
  String.fromCodePoint(65 + (index % 26));

export const referenceSymbolFor = (referenceIndex) => {
  const referenceLetter = getReferenceLetter(referenceIndex);
  return `<span style="${referenceCssStyles()}">${referenceLetter}</span>`;
};

export const footerReferenceSymbolFor = (referenceIndex) => {
  const referenceLetter = getReferenceLetter(referenceIndex);
  return `<span style="${referenceCssStyles('inline-block')}">${referenceLetter}</span>`;
};

export const createAnnotationsText = (annotations, chartType) =>
  R.compose(
    R.join('\n'),
    mapWithIndex((annotation, index) => {
      return `<p>${footerReferenceSymbolFor(index)} ${annotation.label}</p>`;
    }),
    R.filter((annotation) => {
      return (
        !annotation.showLabelInline ||
        chartType === chartTypes.row ||
        chartType === chartTypes.stackedRow
      );
    }),
  )(annotations);

const getContinuousBandAnnotations = ({ annotations }) => {
  return R.filter(
    R.isNotNil,
    R.map((annotation) => {
      const { fromCategoryCode, toCategoryCode } = annotation;
      let from = parseFloat(fromCategoryCode);
      let to = parseFloat(toCategoryCode);
      if (isNaN(from) || isNaN(to)) {
        return;
      }
      // Start/end one half before/after the categories so they are enclosed with padding
      from -= 0.5;
      to += 0.5;
      return R.mergeRight(annotation, { from, to });
    }, annotations),
  );
};

const getQualitativeBandAnnotations = ({ annotations, categories }) => {
  const normalizedCategoryCodes = R.map(R.toLower, R.pluck('code', categories));

  return R.filter(
    R.isNotNil,
    R.map((annotation) => {
      let from = R.findIndex(
        R.equals(annotation.fromCategoryCode),
        normalizedCategoryCodes,
      );
      if (from === -1) {
        return;
      }
      let to = R.findIndex(
        R.equals(annotation.toCategoryCode),
        normalizedCategoryCodes,
      );
      if (to === -1) {
        return;
      }
      // Start/end one half before/after the categories so they are enclosed with padding
      from -= 0.5;
      to += 0.5;
      return R.mergeRight(annotation, { from, to });
    }, annotations),
  );
};

const getTimeBandAnnotations = ({ annotations, categoriesFrequency }) => {
  return R.filter(
    R.isNotNil,
    R.map((annotation) => {
      const { fromCategoryCode, toCategoryCode } = annotation;

      const fromDate = categoriesFrequency.tryParse(fromCategoryCode);
      if (!fromDate) {
        return;
      }
      // Start one half before the from date
      const from = categoriesFrequency.getMiddle(fromDate, -1).getTime();

      const toDate = categoriesFrequency.tryParse(toCategoryCode);
      if (!toDate) {
        return;
      }
      // End one half after the to date
      const to = categoriesFrequency.getMiddle(toDate, 1).getTime();

      return R.mergeRight(annotation, { from, to });
    }, annotations),
  );
};

const createPositionedBandAnnotations = ({
  annotations,
  categories,
  areCategoriesNumbers,
  areCategoriesDates,
  forceXAxisToBeTreatedAsCategories,
  categoriesFrequency,
}) => {
  if (areCategoriesNumbers && !forceXAxisToBeTreatedAsCategories) {
    return getContinuousBandAnnotations({ annotations });
  }

  if (
    areCategoriesDates &&
    categoriesFrequency &&
    !forceXAxisToBeTreatedAsCategories
  ) {
    return getTimeBandAnnotations({
      annotations,
      categoriesFrequency,
    });
  }

  return getQualitativeBandAnnotations({
    annotations,
    categories,
  });
};

export const createPositionedAnnotations = ({
  data,
  annotations,
  categoriesFrequency,
  forceXAxisToBeTreatedAsCategories,
  chartType,
}) => {
  if (data.series.length === 0) {
    return {
      positionedBandAnnotations: [],
      positionedPointAnnotations: [],
    };
  }

  // Add an index so that the numbering of the reference symbols
  // is equal in plot and footer.
  const referencedAnnotations = R.filter(
    (annotation) =>
      annotation.type === annotationTypes.band
        ? !(
            annotation.showLabelInline &&
            chartType !== chartTypes.row &&
            chartType !== chartTypes.stackedRow
          )
        : true,
    annotations,
  );

  const indexedAnnotations = R.map(
    (annotation) =>
      R.assoc(
        'referenceIndex',
        R.findIndex(R.identical(annotation), referencedAnnotations),
        annotation,
      ),
    annotations,
  );

  const groupedAnnotations = R.groupBy(R.prop('type'), indexedAnnotations);
  const bandAnnotations = groupedAnnotations.band;
  // Point annotation don't need positioning thanks to dataLabels
  const positionedPointAnnotations = groupedAnnotations.point ?? [];

  const positionedBandAnnotations = bandAnnotations
    ? createPositionedBandAnnotations({
        annotations: bandAnnotations,
        categories: data.categories,
        areCategoriesNumbers: data.areCategoriesNumbers,
        areCategoriesDates: data.areCategoriesDates,
        forceXAxisToBeTreatedAsCategories,
        categoriesFrequency,
      })
    : [];

  return { positionedBandAnnotations, positionedPointAnnotations };
};

/** Default band fill color */
const BAND_COLOR = '#F0F4F8';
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
      // This needs to be a string with unit, the Highcharts types are wrong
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
  if (positionedBandAnnotations.length === 0) {
    return [];
  }

  const fontSizePxInline =
    fontStyleByTextElementTypes[textElementTypes.source].fontSize[chartSize];
  const fontSizeNumberInline = parseFloat(fontSizePxInline);

  return R.map((annotation) => {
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
  }, positionedBandAnnotations);
};
