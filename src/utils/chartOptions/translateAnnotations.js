import * as R from 'ramda';

export const translateAnnotations = (annotations, codeLabelMapping) =>
  annotations.map((annotation) => ({
    ...annotation,
    label: R.propOr(
      annotation.label,
      R.toUpper(annotation.label),
      codeLabelMapping,
    ),
  }));
