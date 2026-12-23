// @ts-check
import * as R from 'ramda';

import { mapWithIndex } from '../ramdaUtil';
import { footerReferenceSymbolFor } from './referenceSymbolStyles';
import { chartTypes } from '../../constants/chart';

/**
 * Generates an HTML string for the chart footer containing
 * numerically-referenced annotations.
 *
 * @param {import('./annotation').Annotation[]} annotations
 * @param {import('./annotation').ChartType}
 */
export const createAnnotationFooter = (annotations, chartType) =>
  R.compose(
    R.join('\n'),
    mapWithIndex((annotation, index) => {
      return `<p>${footerReferenceSymbolFor(index)} ${annotation.label}</p>`;
    }),
    R.filter((annotation) => {
      return (
        !annotation.showLabelInline ||
        chartType === chartTypes.row ||
        chartType === chartTypes.stackedRow
      );
    }),
  )(annotations);
