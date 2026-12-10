// @ts-check
import * as R from 'ramda';
import { mapWithIndex } from '../ramdaUtil';
import { footerReferenceSymbolFor } from './referenceSymbolStyles';

/**
 * Generates an HTML string for the chart footer containing
 * numerically-referenced annotations.
 *
 * @param {import('./annotation').Annotation[]} annotations
 */
export const createAnnotationFooter = (annotations) =>
  R.compose(
    R.join('\n'),
    mapWithIndex((annotation, index) => {
      return `<p>${footerReferenceSymbolFor(index)} ${annotation.label}</p>`;
    }),
    R.filter((annotation) => !annotation.showLabelInline),
  )(annotations);
