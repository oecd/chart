import * as R from 'ramda';
import { annotationTypes, chartTypes } from '../../constants/chart';
import { createPositionedBandAnnotations } from './createPositionedBandAnnotations';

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
