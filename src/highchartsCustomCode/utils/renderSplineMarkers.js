import { TinyColor } from '@ctrl/tinycolor';
import * as R from 'ramda';

import { AXIS_MARKER_SIZE } from './axisMarkerSize';
import { fadeIn } from './highlightAnimation';
import {
  getOutlineGap,
  getOutlineWidth,
  OUTLINE_FILL_OPACITY,
} from './highlightOutline';
import { NO_ELEMENTS } from '../../constants/chart';

/** The marker width starts at this percent value of the category width */
const MARKER_PERCENT_WIDTH = 0.62;
/** Cap marker width at this value in pixels */
const MARKER_MAX_WIDTH = 100;

const PLOT_AREA_MARKER_CLASS = 'oecd-plotAreaMarker';
const AXIS_MARKER_CLASS = 'oecd-axisMarker';

const PLOT_AREA_MARKERS = new WeakMap();

const AXIS_MARKERS = new WeakMap();

const renderSplineMarker = ({
  chart,
  cache,
  referencePoint,
  attributes,
  style,
  disableAnimation,
}) => {
  let marker = cache.get(referencePoint);

  if (marker && marker.element) {
    marker.attr(attributes);
  } else {
    marker = chart.renderer
      // .rect() allows passing attributes but only supports some
      // while .attr() supports all
      .rect()
      .attr(attributes)
      .css(style)
      // Append to the top-level <g> that holds all series <g>.
      // This element does not have a transform applied.
      .add(chart.seriesGroup);
    fadeIn(marker, disableAnimation);

    if (referencePoint) {
      cache.set(referencePoint, marker);
    }
  }

  return marker;
};

export const renderSplineMarkers = ({ chart, disableAnimation }) => {
  const relevantSeries = R.filter(
    ({ type, visible }) => visible && type === 'spline',
    chart.series,
  );

  if (relevantSeries.length === 0) {
    return NO_ELEMENTS;
  }

  const customChartOptions = chart.options.custom;

  const baselineCodes = customChartOptions.baselineCodes;

  const highlightCategoryCodes = customChartOptions.highlightCategoryCodes;

  const baselineAndHighlightCodes = R.concat(
    baselineCodes,
    highlightCategoryCodes,
  );

  if (!(baselineAndHighlightCodes.length > 0)) {
    return NO_ELEMENTS;
  }

  const xAxis = chart.xAxis[0];
  if (!xAxis) {
    return NO_ELEMENTS;
  }

  const isDatetimeAxis = xAxis.type === 'datetime';

  // `xAxis.categories` is not present for datetime scales,
  // use the Set from the custom chart options in this case.
  // https://api.highcharts.com/highcharts/xAxis.categories
  let categories = xAxis.categories || customChartOptions.categories;
  if (!(categories && categories.length > 0)) {
    return NO_ELEMENTS;
  }

  const axisLeft = xAxis.left;

  const axisRight = xAxis.right;

  const outlineWidth = getOutlineWidth(chart.plotWidth);
  const outlineGap = getOutlineGap(chart.plotWidth);
  const outlineDistance = outlineGap + outlineWidth / 2;

  const categoryWidth =
    xAxis.width /
    // For a datetime axis, xAxis.width measures the inner width:
    // |----¤----|----¤----|----¤----|
    //      ^-------------------^
    // For other axis types, xAxis.width measures the outer width:
    // |----¤----|----¤----|----¤----|
    // ^-----------------------------^
    // Therefore add a category band for datetime.
    (isDatetimeAxis ? Math.max(1, categories.length - 1) : categories.length);
  let markerWidth = categoryWidth * MARKER_PERCENT_WIDTH;
  // Cap marker at a max width
  markerWidth = Math.min(markerWidth, MARKER_MAX_WIDTH);
  if (isDatetimeAxis) {
    // Make sure the marker for the outmost left or right point
    // is not painted outside of the SVG.
    markerWidth = Math.min(markerWidth, Math.min(2 * axisLeft, 2 * axisRight));
  }

  // Find a point for each category so we can
  // associate the marker with a point for caching

  const referencePointByHighlightedCategory = new Map();
  R.forEach((series) => {
    R.forEach((point) => {
      // Ignore points without value. They are rendered with an accessibility
      // placeholder.
      if (point.y === null) {
        return;
      }
      const customPointOptions = point.options.custom;
      if (!customPointOptions) {
        return;
      }

      const categoryCode = customPointOptions.categoryCodeLowercase;
      if (!categoryCode) {
        return;
      }
      if (
        (customPointOptions.isCategoryBaseline ||
          customPointOptions.isCategoryHighlighted) &&
        !referencePointByHighlightedCategory.has(categoryCode)
      ) {
        referencePointByHighlightedCategory.set(categoryCode, point);
      }
    }, series.points);
  }, relevantSeries);

  // Enable mix-blend-mode, ignore white background
  chart.seriesGroup.css({ isolation: 'isolate' });

  return R.filter(
    (element) => element !== undefined,
    R.flatten(
      R.map((code) => {
        const referencePoint = referencePointByHighlightedCategory.get(code);
        if (!(referencePoint && typeof referencePoint.plotX === 'number')) {
          return;
        }
        const customPointOptions = referencePoint.options.custom;
        if (!customPointOptions) {
          return;
        }

        const x = axisLeft + referencePoint.plotX - markerWidth / 2;

        const { highlightColor } = customPointOptions;

        return [
          // Top semi-transparent rect behind the lines and points
          // spanning the whole plot height
          renderSplineMarker({
            chart,
            cache: PLOT_AREA_MARKERS,
            referencePoint,
            attributes: {
              class: PLOT_AREA_MARKER_CLASS,
              x,
              y: chart.plotTop,
              width: markerWidth,
              height: chart.plotHeight,
              stroke: highlightColor,
              'stroke-width': outlineWidth,
              fill: new TinyColor(highlightColor)
                .setAlpha(OUTLINE_FILL_OPACITY)
                .toRgbString(),
              'pointer-events': 'none',
              // Move on top of lines and point dots
              zIndex: 1,
            },
            style: { 'mix-blend-mode': 'color' },
            disableAnimation,
          }),
          // Bottom rect below the x axis line (axis marker)
          renderSplineMarker({
            chart,
            cache: AXIS_MARKERS,
            referencePoint,
            attributes: {
              class: AXIS_MARKER_CLASS,
              x: x - outlineWidth / 2,
              y: chart.plotTop + chart.plotHeight + outlineDistance,
              width: markerWidth + outlineWidth,
              height: AXIS_MARKER_SIZE,
              fill: highlightColor,
              'pointer-events': 'none',
              // Move below lines and point dots
              zIndex: -1,
            },
            disableAnimation,
          }),
        ];
      }, baselineAndHighlightCodes),
    ),
  );
};
