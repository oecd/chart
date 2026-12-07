// @ts-check

import * as R from 'ramda';
import { chartTypes, stackingOptions } from '../../constants/chart';

/**
 * @param {{
 * annotations: import('./annotation').IndexedPointAnnotation[];
 * data: {
 *   series: { code: string; data: { value: number | null }[] }[];
 *   categories: { code: string }[];
 * };
 * categoriesFrequency: { tryParse: (str: string) => Date | false } | null;
 * areCategoriesDates: boolean;
 * areCategoriesNumbers: boolean;
 * chartType: import("./annotation").ChartType;
 * stacking: import("./annotation").stackingOption;
 *}} options
 * @returns {import('./annotation').PositionedPointAnnotation[]}
 */
export const createPositionedPointAnnotations = ({
  annotations,
  data,
  categoriesFrequency,
  areCategoriesDates,
  areCategoriesNumbers,
  chartType,
  stacking,
}) => {
  // In maps, annotations do not need an x/y positioning.
  if (chartType === chartTypes.map) {
    return annotations.map((annotation) => ({ ...annotation, x: 0, y: 0 }));
  }

  /**
   * @type {Map<string, {
   *   datapoints: number[],
   *   maximum: number,
   *   midpoints: number[],
   *   total: number,
   *   stackedValues: number[],
   * }>}
   */
  const dataByCategories = new Map(
    data.categories.map((category, index) => {
      /** @type number[] */
      const datapoints = [];
      /** @type number[] */
      const midpoints = [];
      let currentSegmentBottomXPos = 0;
      let maximum = 0;
      let total = 0;
      /** @type number[] */
      let stackedValues = [];

      data.series.forEach((series) => {
        const value = series.data[index].value ?? 0;
        datapoints.push(value);
        midpoints.push(value / 2 + currentSegmentBottomXPos);
        currentSegmentBottomXPos += value;
        maximum = maximum > value ? maximum : value;
        total += value;
        stackedValues.push(total);
      });

      return [
        category.code.toLowerCase(),
        {
          datapoints,
          maximum,
          midpoints,
          total,
          stackedValues,
        },
      ];
    }),
  );

  /**
   * @param {number} maxValue
   * @param {number} value
   * @returns number
   */
  const scaledAsPercentage = (maxValue, value) => {
    const scalingFactor = maxValue / 100;
    return value / scalingFactor;
  };

  const positionedAnnotations = annotations
    .map((annotation) => {
      const { seriesCode, categoryCode } = annotation;
      const categoryIndex = data.categories.findIndex(
        (category) => category.code.toLowerCase() === categoryCode,
      );
      if (categoryIndex === -1) return;

      const seriesIndex = data.series.findIndex(
        (series) => series.code.toLowerCase() == seriesCode,
      );
      if (seriesIndex === -1) return;

      const dataForCategory = dataByCategories.get(categoryCode);
      if (!dataForCategory) return;

      // -------- Determine x value --------
      /** @type {number} */
      let x;
      const category = data.categories[categoryIndex];
      if (areCategoriesDates) {
        const date = categoriesFrequency?.tryParse(category.code);
        if (!date) return;
        x = date.getTime();
      } else if (areCategoriesNumbers) {
        x = Number(categoryCode);
      } else {
        x = categoryIndex;
      }

      // -------- Determine y value --------
      /** @type {number} */
      let y;

      switch (chartType) {
        case chartTypes.line:
          y = dataForCategory.datapoints[seriesIndex];
          break;
        case chartTypes.bar:
        case chartTypes.row:
          y = dataForCategory.maximum;
          break;
        case chartTypes.stackedBar:
        case chartTypes.stackedRow: {
          let midpoint = dataForCategory.midpoints[seriesIndex];
          y =
            stacking === stackingOptions.normal.value
              ? midpoint
              : scaledAsPercentage(dataForCategory.total, midpoint);
          break;
        }
        case chartTypes.stackedArea: {
          let stackedValue = dataForCategory.stackedValues[seriesIndex];
          y =
            stacking === stackingOptions.normal.value
              ? stackedValue
              : scaledAsPercentage(dataForCategory.total, stackedValue);
          break;
        }
        default:
          y = dataForCategory.datapoints[seriesIndex];
      }

      return { ...annotation, x, y };
    })
    .filter(R.isNotNil);

  return positionedAnnotations;
};
