// @ts-check
/**
 * @import { Chart, Point, Series, SVGElement as HighchartsSVGElement, SVGAttributes } from "highcharts"
 */

import { baselineColor } from '../../constants/chart';
import { AXIS_MARKER_SIZE } from './axisMarkerSize';
import {
  getBoundingRectsByCategory,
  groupPointsByCategory,
} from './getBoundingRectsByCategory';
import { fadeIn } from './highlightAnimation';
import { getOutlineGap, getOutlineWidth } from './highlightOutline';
import { NO_ELEMENTS } from './noElements';

const DISTANCE = 1.5;
const AXIS_MARKER_CLASS = 'oecd-axisMarker';

/**
 * Connects a Highcharts Series object with a Highcharts SVG element
 * without creating a strong reference to the Series.
 * Cache for reusing elements across chart renderings.
 *
 * @type {WeakMap<Series, HighchartsSVGElement>}
 */
const AXIS_MARKER_GROUPS = new WeakMap();

/**
 * Connects a Highcharts Point object with a Highcharts SVG element
 * without creating a strong reference to the Point.
 * Cache for reusing elements across chart renderings.
 *
 * @type {WeakMap<Point, HighchartsSVGElement>}
 */
const AXIS_MARKERS = new WeakMap();

/**
 * Creates and appends an SVG rect and reuses an existing element
 *
 * @param {{
 * chart: Chart;
 * referencePoint: Point;
 * parent: HighchartsSVGElement;
 * attributes: SVGAttributes;
 * disableAnimation: boolean;
 * }} options
 * @returns {HighchartsSVGElement}
 */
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
      .attr({
        ...attributes,
        class: AXIS_MARKER_CLASS,
        'pointer-events': 'none',
      })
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

/**
 * @param {{
 * seriesType: string;
 * plotWidth: number;
 * plotHeight: number;
 * x: number;
 * width: number;
 * color: string;
 * distance: number;
 * transform?: string;
 * }} options
 * @returns {SVGAttributes | undefined}
 */
const getAttributesColumnBar = ({
  seriesType,
  plotWidth,
  plotHeight,
  x,
  width,
  color,
  distance,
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
        distance,
      width: width + 2 * outlineDistance,
      height: AXIS_MARKER_SIZE,
      fill: color,
      transform,
    };
  }
  if (seriesType === 'scatter') {
    return {
      // x: x - outlineDistance,
      // y: plotHeight + outlineDistance + distance,
      // width: width + 2 * outlineDistance,
      x,
      y: plotHeight,
      width,
      height: AXIS_MARKER_SIZE,
      fill: color,
      transform,
    };
  }
};

/**
 * Bar/column chart:
 * When all points of a category are highlighted, render one marker rect
 * spanning all points instead of many small rects.
 *
 * @param {{
 * chart: Chart;
 * relevantSeries: Series[];
 * disableAnimation: boolean;
 * }} options
 * @returns {HighchartsSVGElement[]}
 */
const renderCategoryGroupAxisMarkers = ({
  chart,
  relevantSeries,
  disableAnimation,
}) => {
  const customChartOptions = chart.options.custom;

  /** @type {string[]} */
  const baselineCodes = customChartOptions.baselineCodes;
  /** @type {string[]} */
  const highlightCategoryCodes = customChartOptions.highlightCategoryCodes;

  const firstSeries = relevantSeries[0];
  if (!firstSeries) return NO_ELEMENTS;

  // Get the transforms from the series <g>
  const seriesTransform = firstSeries.group.element.getAttribute('transform');
  const seriesType = firstSeries.type;

  const pointsByCategory = groupPointsByCategory(
    relevantSeries,
    baselineCodes.concat(highlightCategoryCodes),
  );
  const boundingRectsByCategory = getBoundingRectsByCategory(pointsByCategory);

  return Array.from(pointsByCategory)
    .map(([category, points]) => {
      const boundingRect = boundingRectsByCategory.get(category);
      if (!boundingRect) return;

      const firstPoint = points[0];
      const customPointOptions = firstPoint.options.custom;
      if (!customPointOptions) return;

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
        distance: DISTANCE,
        // Apply series transformation to move the marker into the right place.
        transform: seriesTransform,
      });
      if (!attributes) return;

      return renderAxisMarkerRect({
        chart,
        referencePoint: firstPoint,
        // Append marker to the <g> containing all series, not to a particular series <g>.
        // The latter has a clip mask that would cut off the marker.
        parent: chart.seriesGroup,
        attributes,
        disableAnimation,
      });
    })
    .filter((element) => element !== undefined);
};

/**
 * @param {{
 * chart: Chart;
 * relevantSeries: Series[];
 * disableAnimation: boolean;
 * }} options
 * @returns {HighchartsSVGElement[]}
 */
const renderNormalAxisMarkers = ({ chart, relevantSeries, disableAnimation }) =>
  relevantSeries
    .map((series) => {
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

      const elements = series.points.map((point, index) => {
        const customPointOptions = point.options.custom;
        if (!customPointOptions) return;

        /** @type {boolean} */
        const isCategoryBaseline = customPointOptions.isCategoryBaseline;
        /** @type {boolean} */
        const isCategoryHighlighted = customPointOptions.isCategoryHighlighted;
        const isCategoryBaselineOrHighlighted =
          isCategoryBaseline || isCategoryHighlighted;

        // Any existing axis marker will be destroyed automatically
        if (!isCategoryBaselineOrHighlighted) return;

        const color = isCategoryBaseline
          ? baselineColor
          : customPointOptions.categoryHighlightColor;

        const xAxis = chart.xAxis[0];
        console.log('xAxis', xAxis);

        // console.log('chart', chart);
        // console.log('series', series);
        console.log('point', point);

        const x = xAxis.toPixels(index - 1);
        const width = Math.abs(
          xAxis.toPixels(1, true) - xAxis.toPixels(0, true),
        );

        // const { shapeArgs } = point;
        // const x = shapeArgs?.x ?? chart.plotWidth * (index / categoryCount);
        // const width = shapeArgs?.width ?? chart.plotWidth / categoryCount;
        console.log('x', x, 'width', width);

        const attributes = getAttributesColumnBar({
          seriesType: series.type,
          plotWidth: chart.plotWidth,
          plotHeight: chart.plotHeight,
          x,
          width,
          color,
          distance: DISTANCE,
        });
        // console.log('attributes', attributes);
        if (!attributes) return;

        return renderAxisMarkerRect({
          chart,
          referencePoint: point,
          parent: group,
          attributes,
          disableAnimation,
        });
      });

      elements.push(group);

      return elements;
    })
    .flat()
    .filter((element) => element !== undefined);

/**
 * Renders axis markers for a chart
 *
 * @param {Chart} chart
 * @param {boolean} disableAnimation
 * @returns {HighchartsSVGElement[]}
 */
export const renderAxisMarkers = (chart, disableAnimation) => {
  const relevantSeries = chart.series.filter(
    ({ type, visible }) =>
      visible && (type === 'bar' || type === 'column' || type === 'scatter'),
  );

  if (relevantSeries.length === 0) return NO_ELEMENTS;

  /** @type {boolean} */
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
