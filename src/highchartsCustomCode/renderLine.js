/**
 * @import { Chart, SVGElement as HighchartsSVGElement } from "highcharts"
 */
import * as R from 'ramda';
import { renderSplineMarkers } from './utils/renderSplineMarkers';

export const renderLine = ({ chart, disableAnimation }) => {
  const customChartOptions = chart.options.custom;
  if (!customChartOptions) return;

  const elements = renderSplineMarkers({ chart, disableAnimation });

  if (chart.oecd_highlightElements) {
    // Clean up old shapes
    const obsoleteElements = R.difference(
      chart.oecd_highlightElements,
      elements,
    );
    R.map((obsoleteElement) => obsoleteElement.destroy(), obsoleteElements);
  }

  // Save new shapes
  chart.oecd_highlightElements = elements;
};
