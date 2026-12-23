import { filterAndSortAnnotations } from './filterAndSortAnnotations';
import { normalizeAnnotationCodes } from './normalizeAnnotationCodes';
import { translateAnnotations } from './translateAnnotations';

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
