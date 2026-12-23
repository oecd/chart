import * as R from 'ramda';

import { renderAxisMarkers } from './utils/renderAxisMarkers';
import { renderCategoryGroupOutline } from './utils/renderCategoryGroupOutline';
import { renderHighlightInsets } from './utils/renderHighlightInsets';

export const renderStackedBarAndColumn = ({ chart, disableAnimation }) => {
  const customChartOptions = chart.options.custom;
  if (!customChartOptions) {
    return;
  }

  const elements = R.reduce(
    R.concat,
    [],
    [
      renderCategoryGroupOutline(chart, disableAnimation),
      renderAxisMarkers(chart, disableAnimation),
      renderHighlightInsets(chart, disableAnimation),
    ],
  );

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

export default renderStackedBarAndColumn;
