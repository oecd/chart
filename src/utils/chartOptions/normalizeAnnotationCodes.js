import * as R from 'ramda';
import { getIdentifyCodeOrLabel } from './getIdentifyCodeOrLabel';
import { annotationTypes } from '../../constants/chart';

export const normalizeAnnotationCodes = (data, annotations) => {
  const identify = getIdentifyCodeOrLabel(data.series, data.categories);

  return annotations
    .map((annotation) => {
      let annotationWithCodes;

      if (annotation.type === annotationTypes.point) {
        // Point Annotation
        const { seriesCode, categoryCode } = annotation;

        const resultSeries = identify(seriesCode, 'series');
        const resultCategory = identify(categoryCode, 'category');

        annotationWithCodes = {
          ...annotation,
          seriesCode: resultSeries?.code ?? seriesCode,
          categoryCode: resultCategory?.code ?? categoryCode,
        };
      } else {
        // Band Annotation
        const { fromCategoryCode, toCategoryCode } = annotation;

        const resultFromCategory = identify(fromCategoryCode, 'category');
        const resultToCategory = identify(toCategoryCode, 'category');

        annotationWithCodes = {
          ...annotation,
          fromCategoryCode: resultFromCategory?.code ?? fromCategoryCode,
          toCategoryCode: resultToCategory?.code ?? toCategoryCode,
        };
      }

      return annotationWithCodes;
    })
    .filter(R.isNotNil);
};
