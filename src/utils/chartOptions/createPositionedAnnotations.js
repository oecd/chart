// @ts-check
import * as R from 'ramda';
import { annotationTypes, chartTypes } from '../../constants/chart';
import { createPositionedBandAnnotations } from './createPositionedBandAnnotations';

/**
 * Adds positions for Highcharts to the annotations.
 *
 * @param {{
 * data: {
 *   series: { code: string; data: { value: number | null }[] }[];
 *   categories: { code: string }[];
 *   areCategoriesDates: boolean;
 *   areCategoriesNumbers: boolean;
 * };
 * annotations: import('./annotation').Annotation[];
 * categoriesFrequency: {
 *   tryParse: (str: string) => Date | false;
 *   getMiddle: (date: Date, step: number) => Date;
 * } | null;
 * forceXAxisToBeTreatedAsCategories: boolean;
 * chartType: import('./annotation').ChartType;
 * }} options
 * @return {{
 * positionedBandAnnotations: import('./annotation').PositionedBandAnnotation[];
 * positionedPointAnnotations: import('./annotation').PositionedPointAnnotation[];
 * }}
 */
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
  const referencedAnnotations = annotations.filter((annotation) =>
    annotation.type === annotationTypes.band
      ? !(
          annotation.showLabelInline &&
          chartType !== chartTypes.row &&
          chartType !== chartTypes.stackedRow
        )
      : true,
  );

  const indexedAnnotations = annotations.map((annotation) => ({
    ...annotation,
    referenceIndex: referencedAnnotations.indexOf(annotation),
  }));

  const groupedAnnotations = R.groupBy(R.prop('type'), indexedAnnotations);
  const bandAnnotations =
    /** @type {import('./annotation').IndexedBandAnnotation[] | undefined} */ (
      groupedAnnotations.band
    );
  // Point annotation don't need positioning thanks to dataLabels
  const positionedPointAnnotations =
    /** @type {import('./annotation').PositionedPointAnnotation[]} */ (
      groupedAnnotations.point ?? []
    );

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
