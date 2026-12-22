// @ts-check
import * as R from 'ramda';
import { getIdentifyCodeOrLabel } from './getIdentifyCodeOrLabel';
import { annotationTypes } from '../../constants/chart';

/**
 * Transforms annotations from case-insensitive codes or labels
 * to lowercase codes.
 *
 * @param {{
 * series: { code: string; label: string; }[];
 * categories: { code: string; label: string; }[];
 * }} data
 * @param {import('./annotation').Annotation[]} annotations
 * @returns {import('./annotation').Annotation[]}
 */
export const normalizeAnnotationCodes = (data, annotations) => {
  const identify = getIdentifyCodeOrLabel(data.series, data.categories);

  return annotations
    .map((annotation) => {
      /** @type import('./annotation').Annotation */
      let annotationWithCodes;

      if (annotation.type === annotationTypes.point) {
        // Point Annotation
        const { seriesCode, categoryCode } = annotation;

        const resultSeries = identify(seriesCode, 'series');
        const resultCategory = identify(categoryCode, 'category');

        /** @type {import('./annotation').PointAnnotation} */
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

        /** @type {import('./annotation').BandAnnotation} */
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
