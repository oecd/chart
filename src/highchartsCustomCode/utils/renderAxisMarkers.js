import * as R from 'ramda';

import { baselineColor, NO_ELEMENTS } from '../../constants/chart';
import { AXIS_MARKER_SIZE } from './axisMarkerSize';
import {
  getBoundingRectsByCategory,
  groupPointsByCategory,
} from './getBoundingRectsByCategory';
import { fadeIn } from './highlightAnimation';
import { getOutlineGap, getOutlineWidth } from './highlightOutline';

const DISTANCE = 1.5;
const AXIS_MARKER_CLASS = 'oecd-axisMarker';
const MARKER_PERCENT_WIDTH = 0.62;
const MARKER_PERCENT_WIDTH_FOR_SCATTER = 0.4;

const AXIS_MARKER_GROUPS = new WeakMap();

const AXIS_MARKERS = new WeakMap();

const renderAxisMarkerRect = ({
  chart,
  referencePoint,
  parent,
  attributes,
  disableAnimation,
}) => {
  let axisMarker;
  if (referencePoint) {
    axisMarker = AXIS_MARKERS.get(referencePoint);
  }

  if (axisMarker && axisMarker.element) {
    axisMarker.attr(attributes);
  } else {
    axisMarker = chart.renderer
      // .rect() allows passing attributes but only supports some
      // while .attr() supports all
      .rect()
      .attr(
        R.mergeRight(attributes, {
          class: AXIS_MARKER_CLASS,
          'pointer-events': 'none',
        }),
      )
      // The marker is positioned outside of the plot area.
      // We cannot simply add the rect to the point's parent <g> since it has
      // a clip mask that would cut it off.
      .add(parent);
    fadeIn(axisMarker, disableAnimation);

    if (referencePoint) {
      AXIS_MARKERS.set(referencePoint, axisMarker);
    }
  }

  return axisMarker;
};

const getAttributesColumnBar = ({
  seriesType,
  plotWidth,
  plotHeight,
  x,
  width,
  color,
  // Needs to be a string for Highcharts; undefined would cause an exception
  transform = '',
}) => {
  const outlineWidth = getOutlineWidth(plotWidth);
  const outlineGap = getOutlineGap(plotWidth);
  const outlineDistance = outlineGap + outlineWidth;

  if (seriesType === 'bar' || seriesType === 'column') {
    return {
      x: x - outlineDistance,
      y:
        (seriesType === 'bar' ? plotWidth : plotHeight) +
        outlineDistance +
        DISTANCE,
      width: width + 2 * outlineDistance,
      height: AXIS_MARKER_SIZE,
      fill: color,
      transform,
    };
  }
  if (seriesType === 'scatter') {
    return {
      x: x,
      y: plotHeight + DISTANCE,
      width,
      height: AXIS_MARKER_SIZE,
      fill: color,
      transform,
    };
  }
};

const renderCategoryGroupAxisMarkers = ({
  chart,
  relevantSeries,
  disableAnimation,
}) => {
  const customChartOptions = chart.options.custom;

  const baselineCodes = customChartOptions.baselineCodes;

  const highlightCategoryCodes = customChartOptions.highlightCategoryCodes;

  const firstSeries = relevantSeries[0];
  if (!firstSeries) {
    return NO_ELEMENTS;
  }

  // Get the transforms from the series <g>
  const seriesTransform = firstSeries.group.element.getAttribute('transform');
  const seriesType = firstSeries.type;

  const pointsByCategory = groupPointsByCategory(
    relevantSeries,
    R.concat(baselineCodes, highlightCategoryCodes),
  );
  const boundingRectsByCategory = getBoundingRectsByCategory(pointsByCategory);

  return R.filter(
    (element) => element !== undefined,
    R.map(([category, points]) => {
      const boundingRect = boundingRectsByCategory.get(category);
      if (!boundingRect) {
        return;
      }

      const firstPoint = points[0];
      const customPointOptions = firstPoint.options.custom;
      if (!customPointOptions) {
        return;
      }

      const {
        isCategoryBaseline,
        isCategoryHighlighted,
        categoryHighlightColor,
      } = customPointOptions;

      const color = isCategoryBaseline
        ? baselineColor
        : isCategoryHighlighted
          ? categoryHighlightColor
          : null;

      const { x1, x2 } = boundingRect;

      const attributes = getAttributesColumnBar({
        seriesType,
        plotWidth: chart.plotWidth,
        plotHeight: chart.plotHeight,
        x: x1,
        width: x2 - x1,
        color,
        // Apply series transformation to move the marker into the right place.
        transform: seriesTransform,
      });
      if (!attributes) {
        return;
      }

      return renderAxisMarkerRect({
        chart,
        referencePoint: firstPoint,
        // Append marker to the <g> containing all series, not to a particular series <g>.
        // The latter has a clip mask that would cut off the marker.
        parent: chart.seriesGroup,
        attributes,
        disableAnimation,
      });
    }, Array.from(pointsByCategory)),
  );
};

const renderNormalAxisMarkers = ({
  chart,
  relevantSeries,
  disableAnimation,
}) => {
  const { plotWidth, plotHeight } = chart;

  return R.filter(
    R.isNotNil,
    R.flatten(
      R.map((series, index) => {
        const seriesType = series.type;

        // In scatter plot, only render the marker once for the first point
        // (all points have the same x position)
        if (seriesType === 'scatter' && index > 0) {
          return;
        }

        // Create <g> for the axis markers of this series
        let group = AXIS_MARKER_GROUPS.get(series);
        if (!(group && group.element)) {
          group = chart.renderer
            .g()
            .attr({ class: 'oecd-axisMarkerGroup' })
            // Append to the top-level <g> that holds all series <g>.
            // This element does not have a transform applied.
            .add(chart.seriesGroup);
          AXIS_MARKER_GROUPS.set(series, group);
        }

        // Get the transformations from the series <g>.
        // We cannot just append the element to the series <g> since it has a clip mask.
        const seriesTransform = series.group.element.getAttribute('transform');
        group.attr({ transform: seriesTransform });

        const categoryCount = series.points.length;

        let elements = R.map((point) => {
          const customPointOptions = point.options.custom;
          if (!customPointOptions) {
            return;
          }

          const isCategoryBaseline = customPointOptions.isCategoryBaseline;

          const isCategoryHighlighted =
            customPointOptions.isCategoryHighlighted;
          const isCategoryBaselineOrHighlighted =
            isCategoryBaseline || isCategoryHighlighted;

          // Any existing axis marker will be destroyed automatically
          if (!isCategoryBaselineOrHighlighted) {
            return;
          }

          const color = isCategoryBaseline
            ? baselineColor
            : customPointOptions.categoryHighlightColor;

          const { shapeArgs } = point;

          const finalMarkerPercentWidth =
            seriesType === 'scatter'
              ? MARKER_PERCENT_WIDTH_FOR_SCATTER
              : MARKER_PERCENT_WIDTH;
          // Width
          const width =
            shapeArgs?.width ??
            (plotWidth / categoryCount) * finalMarkerPercentWidth;

          // X position
          // use shape x (left edge of the SVG shape, e.g. bar) or plot x (middle point)
          const shapeX = shapeArgs?.x;
          const x = shapeX ?? (point.plotX ?? 0) - width / 2;

          const attributes = getAttributesColumnBar({
            seriesType,
            plotWidth,
            plotHeight,
            x,
            width,
            color,
          });
          if (!attributes) {
            return;
          }

          return renderAxisMarkerRect({
            chart,
            referencePoint: point,
            parent: group,
            attributes,
            disableAnimation,
          });
        }, series.points);

        elements = R.append(group, elements);

        return elements;
      }, relevantSeries),
    ),
  );
};

export const renderAxisMarkers = (chart, disableAnimation) => {
  const relevantSeries = R.filter(
    ({ type, visible }) =>
      visible && (type === 'bar' || type === 'column' || type === 'scatter'),
    chart.series,
  );

  if (relevantSeries.length === 0) {
    return NO_ELEMENTS;
  }

  const isCategoryGroupHighlighted =
    chart.options.custom.isCategoryGroupHighlighted;
  if (isCategoryGroupHighlighted) {
    return renderCategoryGroupAxisMarkers({
      chart,
      relevantSeries,
      disableAnimation,
    });
  }

  return renderNormalAxisMarkers({
    chart,
    relevantSeries,
    disableAnimation,
  });
};
