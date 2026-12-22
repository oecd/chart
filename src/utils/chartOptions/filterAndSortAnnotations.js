// @ts-check
import * as R from 'ramda';
import { annotationTypes, chartTypes } from '../../constants/chart';
import { frequencies } from '../dateUtil';

/** @type {[undefined, undefined]} */
const noMinMax = [undefined, undefined];

/**
 * @param {{ code: string }[]} categories
 * @param {{ tryParse: (str: string) => Date | false } | null} categoriesFrequency
 * @returns {[number, number] | [undefined, undefined]}
 */
const getTimeRange = (categories, categoriesFrequency) => {
  if (!categoriesFrequency) return noMinMax;
  const firstCategory = R.head(categories);
  const lastCategory = R.last(categories);
  if (!(firstCategory && lastCategory)) return noMinMax;
  const minDateRaw = categoriesFrequency.tryParse(firstCategory.code);
  if (!minDateRaw) return noMinMax;
  const maxDateRaw =
    firstCategory !== lastCategory
      ? categoriesFrequency.tryParse(lastCategory.code)
      : minDateRaw;
  if (!maxDateRaw) return noMinMax;
  return [minDateRaw.getTime(), maxDateRaw.getTime()];
};

/**
 * @param {import("./annotation").ChartType} chartType
 * @param {{
 * series: { code: string }[];
 * categories: { code: string }[];
 * areCategoriesDates: boolean;
 * categoriesDateFormat: keyof typeof import('../../constants/chart').frequencyTypes
 * }} data
 * @param {import('./annotation').Annotation[]} annotations
 * @returns {import('./annotation').Annotation[]}
 */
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
    data.categories.map(({ code }, index) => [code.toLowerCase(), index]),
  );

  const seriesCodeToIndex = new Map(
    data.series.map(({ code }, index) => [code.toLowerCase(), index]),
  );

  /**
   * @param {import('./annotation').PointAnnotation} annotation
   * @returns {number | null}
   */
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
        if (!(fromTimestamp && toTimestamp)) return false;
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
