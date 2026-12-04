// @ts-check
import * as R from 'ramda';
import { getIdentifyCodeOrLabel } from './getIdentifyCodeOrLabel';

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

      if (annotation.type === 'point') {
        // Point Annotation
        const { seriesCode, categoryCode } = annotation;

        const resultSeries = identify(seriesCode, 'series');
        // Drop point annotations whose series/category does not appear in the data
        if (!resultSeries) return;
        const resultCategory = identify(categoryCode, 'category');
        if (!resultCategory) return;

        /** @type {import('./annotation').PointAnnotation} */
        annotationWithCodes = {
          ...annotation,
          seriesCode: resultSeries.code,
          categoryCode: resultCategory.code,
        };
      } else {
        // Band Annotation
        const { fromCategoryCode, toCategoryCode } = annotation;

        const resultFromCategory = identify(fromCategoryCode, 'category');
        const resultToCategory = identify(toCategoryCode, 'category');

        /** @type {import('./annotation').BandAnnotation} */
        annotationWithCodes = {
          ...annotation,
          // Allow band annotations whose series/category does not appear in the data
          // explicitly. This allows a band annotation from e.g. 2011-2013 when
          // there are data points for 2010 and 2014.
          fromCategoryCode: resultFromCategory?.code ?? fromCategoryCode,
          toCategoryCode: resultToCategory?.code ?? toCategoryCode,
        };
      }

      return annotationWithCodes;
    })
    .filter(R.isNotNil);
};
