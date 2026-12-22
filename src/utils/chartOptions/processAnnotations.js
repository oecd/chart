import { filterAndSortAnnotations } from './filterAndSortAnnotations';
import { normalizeAnnotationCodes } from './normalizeAnnotationCodes';
import { translateAnnotations } from './translateAnnotations';

/**
 * Normalizes, filters, sorts and translates annotations.
 *
 * @param {import("./annotation").ChartType} chartType
 * @param {{
 * series: { code: string; label: string; }[];
 * categories: { code: string; label: string; }[];
 * }} data
 * @param {import('./annotation').Annotation[]} annotations
 * @returns {import('./annotation').Annotation[]}
 */
export const processAnnotations = (chartType, data, annotations) => {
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
