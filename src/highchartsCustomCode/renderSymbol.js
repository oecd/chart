import { TinyColor } from '@ctrl/tinycolor';
import * as R from 'ramda';
import {
  baselineColor,
  chartTypes,
  nonHighlightedOpacity,
} from '../constants/chart';
import { getListItemAtTurningIndex } from '../utils/chartUtilCommon';
import { mapWithIndex } from '../utils/ramdaUtil';
import { fadeIn } from './utils/highlightAnimation';
import { renderAxisMarkers } from './utils/renderAxisMarkers';

export const renderSymbol = ({ chart, cbType, disableAnimation }) => {
  const categoriesMinMax = R.compose(
    (seriesData) =>
      R.compose(
        R.map((categoryData) => {
          const validData = R.reject(R.isNil, categoryData);
          return R.isEmpty(validData)
            ? []
            : [Math.min(...validData), Math.max(...validData)];
        }),
        R.map((idx) => R.map(R.nth(idx), seriesData)),
      )(R.times(R.identity, R.length(R.head(seriesData)))),
    R.map(R.compose(R.map(R.prop('y')), R.prop('data'))),
  )(R.filter(R.propEq(true, 'visible'), chart.series));

  const customChartOptions = chart.options.custom;
  if (!customChartOptions) {
    return;
  }

  const xAxis = chart.xAxis[0];
  const yAxis = chart.yAxis[0];
  if (!(xAxis && yAxis)) {
    return;
  }

  const elements = mapWithIndex((categoryMinMax, idx) => {
    const category = customChartOptions.parsedCategories[idx];
    if (!category) {
      return;
    }

    const categoryCodeLowercase = category.code.toLowerCase();

    const isCategoryBaseline = customChartOptions.baselineCodes.includes(
      categoryCodeLowercase,
    );
    const categoryHighlightIndex = customChartOptions.highlightCodes.indexOf(
      categoryCodeLowercase,
    );
    const isCategoryHighlighted = categoryHighlightIndex !== -1;

    const lineColor = (() => {
      // Category baseline
      if (isCategoryBaseline) {
        return baselineColor;
      }
      // Category highlight
      if (isCategoryHighlighted) {
        return getListItemAtTurningIndex(
          categoryHighlightIndex,
          customChartOptions.matchingHighlightColors,
        );
      }
      // Default palette
      const colorRaw = R.head(chart.options.colors);
      const color = new TinyColor(colorRaw)
        .setAlpha(nonHighlightedOpacity)
        .toRgbString();
      return color;
    })();

    if (R.isEmpty(categoryMinMax)) {
      return null;
    }

    const x = R.path([0, 'data', idx, 'x'], chart.series);
    const ax = xAxis.toPixels(x);
    const ay = yAxis.toPixels(categoryMinMax[0]);
    const bx = ax;
    const by = yAxis.toPixels(categoryMinMax[1]);

    const path = chart.renderer.path().add();
    fadeIn(path, disableAnimation);

    path.attr({
      d:
        cbType === chartTypes.symbol
          ? ['M', ax, ay, 'L', bx, by]
          : ['M', ay, ax, 'L', by, bx],
      stroke: lineColor,
      'stroke-width': 1,
      zIndex: 1,
    });

    return path;
  }, categoriesMinMax);

  if (cbType !== chartTypes.symbolMinMax) {
    elements.push(...renderAxisMarkers(chart, disableAnimation));
  }

  if (chart.oecd_highlightElements) {
    const obsoleteElements = R.difference(
      chart.oecd_highlightElements,
      elements,
    );

    R.map((obsoleteElement) => {
      obsoleteElement.destroy();
    }, obsoleteElements);
  }

  chart.oecd_highlightElements = elements;
};
