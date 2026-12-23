import * as R from 'ramda';

import { renderAxisMarkers } from './utils/renderAxisMarkers';
import { renderCategoryGroupOutline } from './utils/renderCategoryGroupOutline';
import { renderHighlightInsets } from './utils/renderHighlightInsets';
import { renderHighlightOutlines } from './utils/renderHighlightOutlines';

export const renderBarAndColumn = ({ chart, disableAnimation }) => {
  const customChartOptions = chart.options.custom;
  if (!customChartOptions) {
    return;
  }

  // Render highlight shapes for all active series. Aggregate the shapes in a Set.
  const elements = R.reduce(
    R.concat,
    [],
    [
      renderAxisMarkers(chart, disableAnimation),
      renderHighlightOutlines(chart, disableAnimation),
      renderCategoryGroupOutline(chart, disableAnimation),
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
