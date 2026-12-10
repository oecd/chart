// @ts-check
import { TinyColor } from '@ctrl/tinycolor';
import * as R from 'ramda';
import {
  animationConfig,
  baselineColor,
  chartSpacing,
  chartSpacingFullScreenAndExport,
  chartTypes,
  nonHighlightedOpacity,
} from '../../constants/chart';
import { textElementTypes } from '../../constants/styling';
import { createDatapoint } from '../chartOptions/createDataPoint';
import {
  getBaselineOrHighlightColor,
  getListItemAtTurningIndex,
  getSeriesColor,
} from '../chartUtilCommon';
import { makeColorReadableOnBackgroundColor } from '../colorUtil';
import { mapWithIndex } from '../ramdaUtil';
import {
  calcLegendMarginDefault,
  calcMarginBottomForRadar,
  calcRadarPaneSize,
  fontStyleForTextElement,
} from '../stylingUtil';
import { createAnnotationPointsForChartType } from './createAnnotationPointsForChartType';
import { highlightSymbols } from './highlightSymbols';
import { parseCategories } from './parseCategories';
import { getReferenceLetter } from './getReferenceLetter';
import { referenceCssStyles } from './referenceSymbolStyles';

const SYMBOL_RADIUS = 3;
const HIGHLIGHTED_SYMBOL_RADIUS = 3.5;
const HIGHLIGHTED_SYMBOL_LINE_WIDTH = 1.5;

/**
 * Create a plot band for each category highlight
 * @see https://www.highcharts.com/docs/chart-concepts/plot-bands-and-plot-lines
 * @param {{
 * categories: { code: string }[];
 * baselineCodes: string[];
 * highlightCodes: string[];
 * matchingHighlightColors: string[];
 * }} options
 * @returns {import('highcharts').XAxisPlotBandsOptions[]}
 */
const getHighlightPlotBands = ({
  categories,
  baselineCodes,
  highlightCodes,
  matchingHighlightColors,
}) =>
  categories
    .map(({ code }, index) => {
      const categoryCodeLowercase = code.toLowerCase();
      const isBaseline = baselineCodes.includes(categoryCodeLowercase);

      const highlightIndex = highlightCodes.indexOf(categoryCodeLowercase);
      const isHighlighted = highlightIndex !== -1;

      if (!(isBaseline || isHighlighted)) return;
      const color = isBaseline
        ? baselineColor
        : getListItemAtTurningIndex(highlightIndex, matchingHighlightColors);

      const from = index - 0.5;
      const to = from + 1;
      // Two plot bands are needed to highlight the first segment
      // because `from: 0` is actually in the middle of the first segment,
      // on the line on which the points sit, and we cannot set `from: -0.5`
      if (index === 0) {
        const from2 = categories.length - 0.5;
        const to2 = categories.length;
        /** @type {import('highcharts').XAxisPlotBandsOptions} */
        const firstHalf = { color, from: from2, to: to2, zIndex: 2 };
        /** @type {import('highcharts').XAxisPlotBandsOptions} */
        const secondHalf = { color, from, to };
        return [firstHalf, secondHalf];
      }
      /** @type {import('highcharts').XAxisPlotBandsOptions} */
      const plotBand = { color, from, to };
      return plotBand;
    })
    .flat()
    .filter((plotBand) => plotBand !== undefined);

/**
 * @param {import("./getBaselineAndHighlightCodes").BaselineAndHighlightCodes} options
 */
export const createOptionsForRadarChart = ({
  data,
  baselineCodes,
  highlightCodes,
  highlightSeriesCodes,
  highlightCategoryCodes,
  formatters = {},
  colorPalette,
  fixedColorIndexBySeries = null,
  matchingHighlightColors,
  matchingHighlightOutlineColors,
  hideLegend = false,
  hideXAxisLabels = false,
  hideYAxisLabels = false,
  fullscreenClose = null,
  isFullScreen = false,
  height,
  categoriesAreDatesOrNumberForDataParsing,
  categoriesFrequency,
  seriesFrequency,
  disableLegendInteraction = false,
  chartSize,
  disableAnimation = false,
  positionedPointAnnotations,
}) => {
  const anySeriesHighlighted = highlightSeriesCodes.length > 0;

  const allSeries = mapWithIndex((series, seriesIndex) => {
    const seriesCodeLowercase = series.code.toLowerCase();

    const seriesColor = (() => {
      const baselineOrHighlightColor = getBaselineOrHighlightColor(
        seriesCodeLowercase,
        baselineCodes,
        highlightCodes,
        matchingHighlightColors,
      );
      if (baselineOrHighlightColor) {
        return baselineOrHighlightColor;
      }

      const colorFromPalette = getSeriesColor({
        colorPalette,
        seriesIndex,
        seriesCode: seriesCodeLowercase,
        fixedColorIndexBySeries,
      });
      // Reduce opacity of non-highlighted lines
      if (anySeriesHighlighted) {
        return new TinyColor(colorFromPalette)
          .setAlpha(nonHighlightedOpacity)
          .toRgbString();
      }
      return colorFromPalette;
    })();

    const dataLabelColor = makeColorReadableOnBackgroundColor(
      seriesColor,
      'white',
    );

    const seriesHighlightIndex = highlightCodes.indexOf(seriesCodeLowercase);
    const isSeriesBaseline = baselineCodes.includes(seriesCodeLowercase);
    const isSeriesHighlighted = seriesHighlightIndex !== -1;
    const seriesMarkerLineColor = isSeriesHighlighted
      ? getListItemAtTurningIndex(
          seriesHighlightIndex,
          matchingHighlightOutlineColors,
        )
      : null;

    const customSeriesOptions = {
      seriesCodeLowercase,
      isBaseline: isSeriesBaseline,
      isHighlighted: isSeriesHighlighted,
    };

    return {
      custom: customSeriesOptions,
      name: data.areSeriesDates
        ? seriesFrequency.tryParse(series.label).getTime()
        : series.label,
      data: mapWithIndex((pointData, pointIndex) => {
        const category = R.nth(pointIndex, data.categories);
        const categoryCodeLowercase = category.code.toLowerCase();

        const isCategoryHighlighted = highlightCodes.includes(
          categoryCodeLowercase,
        );

        const point = createDatapoint(
          pointData,
          categoriesAreDatesOrNumberForDataParsing,
        );

        const correspondingAnnotation = positionedPointAnnotations.find(
          (annotation) => {
            return (
              annotation.categoryCode === categoryCodeLowercase &&
              annotation.seriesCode === seriesCodeLowercase
            );
          },
        );

        const hasAnnotation = R.isNotNil(correspondingAnnotation);

        const referenceLetter = correspondingAnnotation
          ? getReferenceLetter(correspondingAnnotation.referenceIndex)
          : '';

        // additional "polar" distance from the center
        const [x, y] = (() => {
          const step = 360 / data.categories.length;
          const halfstep = step / 2;
          const angle = (pointIndex * step + halfstep + 270) % 360;
          const radians = (angle * Math.PI) / 180;
          const distance = 15;
          let x = distance * Math.cos(radians);
          let y = distance * Math.sin(radians);
          return [x, y];
        })();

        return {
          ...point,
          id: `${seriesCodeLowercase}-${categoryCodeLowercase}`,
          marker: {
            radius: isSeriesHighlighted ? HIGHLIGHTED_SYMBOL_RADIUS : null,
            lineWidth: isCategoryHighlighted
              ? HIGHLIGHTED_SYMBOL_LINE_WIDTH
              : null,
          },
          dataLabels: hasAnnotation
            ? {
                enabled: true,
                useHTML: true,
                align: 'center',
                verticalAlign: 'middle',
                x, y,
                format: `<span style="${referenceCssStyles()}">${referenceLetter}</span>`,
              }
            : null,
        };
      }, series.data),
      type: 'line',
      lineWidth: 2.5,
      animation: disableAnimation ? false : animationConfig,
      marker: {
        symbol: isSeriesHighlighted
          ? getListItemAtTurningIndex(seriesHighlightIndex, highlightSymbols)
          : 'circle',
        radius: isSeriesHighlighted ? HIGHLIGHTED_SYMBOL_RADIUS : SYMBOL_RADIUS,
        lineWidth: isSeriesHighlighted ? HIGHLIGHTED_SYMBOL_LINE_WIDTH : null,
        lineColor: seriesMarkerLineColor,
        fillColor: seriesColor,
      },
      states: {
        hover: {
          lineWidth: 2.5,
        },
      },
      color: seriesColor,
      showInLegend: true,
      dataLabels: {
        color: dataLabelColor,
        textShadow:
          '0px -1px 3px white, 1px 0px 3px white, 0px 1px 3px white, -1px 0px 3px white, -1px -1px 3px white, 1px -1px 3px white, 1px 1px 3px white, -1px 1px 3px white',
        textOutline: 'none',
      },
      ...(isSeriesHighlighted ? { zIndex: 1 } : null),
    };
  }, data.series);

  const plotBands = getHighlightPlotBands({
    categories: data.categories,
    baselineCodes,
    highlightCodes,
    matchingHighlightColors,
  });

  const parsedCategories = parseCategories(
    data.categories,
    data.areCategoriesDates,
    categoriesFrequency,
  );
  const xAxisCategories = R.map(R.prop('parsedLabel'), parsedCategories);

  const customChartOptions = {
    baselineCodes,
    highlightCategoryCodes,
    parsedCategories,
    areCategoriesDates: data.areCategoriesDates,
  };

  return {
    custom: customChartOptions,
    chart: {
      polar: true,
      type: 'line',
      height,
      animation: disableAnimation ? false : animationConfig,
      margin: hideLegend ? 40 : undefined,
      marginBottom: !hideLegend
        ? calcMarginBottomForRadar(chartSize)
        : undefined,
      spacing: isFullScreen ? chartSpacingFullScreenAndExport : chartSpacing,
      events: { fullscreenClose },
      className: disableLegendInteraction
        ? 'cb-disable-legend-pointer-events'
        : undefined,
    },

    colors: colorPalette,

    pane: {
      startAngle: 0,
      endAngle: 360,
      size: hideXAxisLabels ? '100%' : calcRadarPaneSize(chartSize),
    },

    xAxis: {
      custom: { isXAxis: true },
      plotBands,
      categories: xAxisCategories,
      labels: {
        style: R.omit(
          ['lineHeight'],
          fontStyleForTextElement(textElementTypes.legend, chartSize),
        ),
        ...R.prop('xAxisLabels', formatters),
        enabled: !hideXAxisLabels,
      },
      gridLineColor: '#c2cbd6',
      lineColor: 'transparent',
    },

    yAxis: {
      title: {
        enabled: false,
      },
      gridLineColor: '#c2cbd6',
      lineColor: '#c2cbd6',
      labels: {
        style: fontStyleForTextElement(textElementTypes.legend, chartSize),
        ...R.prop('yAxisLabels', formatters),
        enabled: !hideYAxisLabels,
      },
    },

    legend: {
      enabled: !hideLegend,
      ...R.prop('seriesLabels', formatters),
      itemDistance: 10,
      itemStyle: fontStyleForTextElement(textElementTypes.legend, chartSize),
      align: 'left',
      symbolWidth: 18,
      x: -7,
      verticalAlign: 'top',
      margin: calcLegendMarginDefault(chartSize),
    },

    plotOptions: {
      series: {
        animation: disableAnimation ? false : animationConfig,
        pointPadding: 0,
        groupPadding: 0,
        dataLabels: {
          ...R.prop('dataLabels', formatters),
        },
        events: {
          mouseOver: (e) => {
            e.target.update({ dataLabels: { enabled: true } }, true);
          },
          mouseOut: (e) => {
            e.target.update({ dataLabels: { enabled: false } }, true);
          },
        },
      },
    },

    series: allSeries,
  };
};
