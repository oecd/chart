/**
 * @import { Chart, Point, Series, SVGElement as HighchartsSVGElement } from "highcharts"
 */

import { baselineColor } from '../../constants/chart';
import { fadeIn } from './highlightAnimation';
import { getOutlineGap, getOutlineWidth } from './highlightOutline';
import { NO_ELEMENTS } from './noElements';

const OUTLINE_RECTS = new WeakMap();

const renderHighlightOutlineForPoint = ({
  chart,
  series,
  point,
  disableAnimation,
}) => {
  const customPointOptions = point.options.custom;
  if (!customPointOptions) return;

  const isCategoryHighlighted = customPointOptions.isCategoryHighlighted;

  const isCategoryBaseline = customPointOptions.isCategoryBaseline;
  const isCategoryBaselineOrHighlighted =
    isCategoryBaseline || isCategoryHighlighted;

  let outline = OUTLINE_RECTS.get(point);

  if (!isCategoryBaselineOrHighlighted) {
    if (outline) {
      OUTLINE_RECTS.delete(point);
    }
    // The potential existing outline will be destroyed automatically
    return;
  }

  const { graphic, shapeArgs } = point;
  if (!(graphic && shapeArgs)) {
    console.error('renderHighlightOutline: point.graphic not found');
    return;
  }

  const stroke = isCategoryBaseline
    ? baselineColor
    : customPointOptions.categoryHighlightColor;

  // Get the transformations from the series <g>.
  // We cannot just append the element to the series <g> since it has a clip mask.
  const seriesTransform = series.group.element.getAttribute('transform');

  if (!(outline && outline.element)) {
    outline = chart.renderer
      .rect({
        class: 'oecd-highlightOutline',
        'pointer-events': 'none',
      })
      // Append to the top-level <g> that holds all series <g>.
      // This element does not have a transform applied.
      .add(chart.seriesGroup);
    fadeIn(outline, disableAnimation);
    OUTLINE_RECTS.set(point, outline);
  }

  const outlineWidth = getOutlineWidth(chart.plotWidth);
  const outlineGap = getOutlineGap(chart.plotWidth);
  const outlineDistance = outlineGap + outlineWidth / 2;

  outline = outline.attr({
    stroke,
    'stroke-width': outlineWidth,
    x: shapeArgs.x - outlineDistance,
    y: shapeArgs.y - outlineDistance,
    width: shapeArgs.width + 2 * outlineDistance,
    height: shapeArgs.height + 2 * outlineDistance,
    transform: seriesTransform,
  });

  return outline;
};

export const renderHighlightOutlines = (chart, disableAnimation) => {
  const customChartOptions = chart.options.custom;

  const isCategoryGroupHighlighted =
    customChartOptions.isCategoryGroupHighlighted;
  // The whole category group is outline, not individual rectangles.
  if (isCategoryGroupHighlighted) return NO_ELEMENTS;

  const relevantSeries = chart.series.filter(
    ({ visible, type }) => visible && (type === 'bar' || type === 'column'),
  );

  if (relevantSeries.length === 0) return NO_ELEMENTS;

  return relevantSeries
    .map((series) =>
      series.points.map((point) =>
        renderHighlightOutlineForPoint({
          chart,
          series,
          point,
          disableAnimation,
        }),
      ),
    )
    .flat()
    .filter((element) => element !== undefined);
};
