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
  stackingOptions,
} from '../../constants/chart';
import { textElementTypes } from '../../constants/styling';
import { getListItemAtTurningIndex, getSeriesColor } from '../chartUtilCommon';
import { mapWithIndex } from '../ramdaUtil';
import {
  calcLegendMarginForBarAndStacked,
  calcMarginTopForBarAndStacked,
  calcYAxisCoordinatesForBarAndStacked,
  fontStyleForTextElement,
} from '../stylingUtil';
import {
  createAnnotationPlotBands,
  referenceGap,
  referenceOuterSize,
} from './createAnnotationPlotBands';
import { createDatapoint } from './createDataPoint';
import { parseCategories } from './parseCategories';
import { getReferenceLetter } from './getReferenceLetter';
import { referenceCssStyles } from './referenceSymbolStyles';

/**
 * @param {{
 * data: {
 *   code: string;
 *   label: string;
 *   data: { value: number }[];
 * };
 * chartType: import('./annotation').ChartType;
 * colorPalette: string[];
 * fixedColorIndexBySeries?: { [series: string]: number };
 * matchingHighlightColors: string[];
 * categoriesAreDatesOrNumberForDataParsing: boolean;
 * seriesFrequency: unknown;
 * baselineCodes: string[];
 * highlightCodes: string[];
 * highlightSeriesCodes: string[];
 * highlightCategoryCodes: string[];
 * positionedPointAnnotations: import('./annotation').PositionedAnnotation[];
 * }} options
 */
const createStackedDatapoints = ({
  data,
  chartType,
  colorPalette,
  fixedColorIndexBySeries,
  matchingHighlightColors,
  categoriesAreDatesOrNumberForDataParsing,
  seriesFrequency,
  baselineCodes,
  highlightCodes,
  highlightSeriesCodes,
  highlightCategoryCodes,
  positionedPointAnnotations,
}) => {
  const anySeriesHighlighted = highlightSeriesCodes.length > 0;
  const anyCategoryHighlighted = highlightCategoryCodes.length > 0;

  return mapWithIndex((series, seriesIndex) => {
    const seriesCodeLowercase = series.code.toLowerCase();

    const isSeriesBaseline = baselineCodes.includes(seriesCodeLowercase);

    const seriesHighlightIndex = highlightCodes.indexOf(seriesCodeLowercase);
    const isSeriesHighlighted = seriesHighlightIndex !== -1;

    const seriesColor = (() => {
      if (isSeriesBaseline) return baselineColor;
      if (isSeriesHighlighted) {
        return getListItemAtTurningIndex(
          seriesHighlightIndex,
          matchingHighlightColors,
        );
      }
      const colorFromPalette = getSeriesColor({
        colorPalette,
        seriesIndex,
        seriesCode: seriesCodeLowercase,
        fixedColorIndexBySeries,
      });
      if (anySeriesHighlighted) {
        return new TinyColor(colorFromPalette)
          .setAlpha(nonHighlightedOpacity)
          .toRgbString();
      }
      return colorFromPalette;
    })();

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
      color: seriesColor,
      marker: {
        enabled: false,
        symbol: 'circle',
        radius: 3,
        lineWidth: 2,
        states: {
          hover: {
            enabled: true,
          },
        },
      },
      showInLegend: true,
      data: mapWithIndex((pointData, pointIndex) => {
        const category = R.nth(pointIndex, data.categories);
        const categoryCodeLowercase = category.code.toLowerCase();

        const dataPoint = createDatapoint(
          pointData,
          categoriesAreDatesOrNumberForDataParsing,
        );

        // Same baseline/highlight code as in `createOptionsForBarChart`

        // Baseline

        const isCategoryBaseline = baselineCodes.includes(
          categoryCodeLowercase,
        );
        const isBaseline = isSeriesBaseline || isCategoryBaseline;

        // Highlight

        const categoryHighlightIndex = highlightCodes.indexOf(
          categoryCodeLowercase,
        );
        const isCategoryHighlighted = categoryHighlightIndex !== -1;

        const finalIsHighlighted = isSeriesHighlighted || isCategoryHighlighted;
        const finalHighlightIndex = isSeriesHighlighted
          ? seriesHighlightIndex
          : isCategoryHighlighted
            ? categoryHighlightIndex
            : -1;

        // Highlight color

        const highlightColor = finalIsHighlighted
          ? getListItemAtTurningIndex(
              finalHighlightIndex,
              matchingHighlightColors,
            )
          : null;

        // Category highlight color

        const categoryHighlightColor = isCategoryHighlighted
          ? getListItemAtTurningIndex(
              categoryHighlightIndex,
              matchingHighlightColors,
            )
          : null;

        // Point color

        const getPointColor = () => {
          // Only color the bar segment if the series is baseline or highlighted.
          // If the category is highlighted, we draw an outline around all segments.

          if (isSeriesBaseline) {
            return baselineColor;
          }
          if (isSeriesHighlighted) {
            return getListItemAtTurningIndex(
              seriesHighlightIndex,
              matchingHighlightColors,
            );
          }
          // Reduce opacity for non-baseline/non-highlighted background categories
          if (
            !isCategoryBaseline &&
            !isCategoryHighlighted &&
            anyCategoryHighlighted
          ) {
            return new TinyColor(seriesColor)
              .setAlpha(nonHighlightedOpacity)
              .toRgbString();
          }
          return null;
        };
        const pointColor = getPointColor();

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

        const customPointOptions = {
          ...dataPoint.custom,
          categoryCodeLowercase,
          // Baseline
          isBaseline,
          isSeriesBaseline,
          isCategoryBaseline,
          // Highlight
          isHighlighted: finalIsHighlighted,
          isSeriesHighlighted,
          isCategoryHighlighted,
          highlightColor,
          categoryHighlightColor,
        };

        const dataLabelForAnnotation = hasAnnotation
          ? {
              enabled: true,
              useHTML: true,
              align: 'center',
              verticalAlign:
                chartType === chartTypes.stackedBar ? 'bottom' : 'middle',
              format: `<span style="${referenceCssStyles()}">${referenceLetter}</span>`,
            }
          : null;

        return {
          ...dataPoint,
          custom: customPointOptions,
          name: category.label,
          color: pointColor,
          dataLabels: dataLabelForAnnotation,
        };
      }, series.data),
    };
  }, data.series);
};

/**
 * @param {import("./getBaselineAndHighlightCodes").BaselineAndHighlightCodes} options
 */
export const createOptionsForStackedChart = ({
  chartType,
  data,
  categoryCodes,
  baselineCodes,
  highlightCodes,
  highlightSeriesCodes,
  highlightCategoryCodes,
  formatters = {},
  title = '',
  subtitle = '',
  colorPalette,
  fixedColorIndexBySeries = null,
  matchingHighlightColors,
  hideLegend = false,
  hideXAxisLabels = false,
  hideYAxisLabels = false,
  fullscreenClose = null,
  isFullScreen = false,
  height,
  stacking = stackingOptions.percent.value,
  categoriesAreDatesOrNumberForDataParsing,
  categoriesFrequency,
  seriesFrequency,
  disableLegendInteraction = false,
  chartSize,
  disableAnimation = false,
  positionedBandAnnotations,
  positionedPointAnnotations,
}) => {
  const horizontal = chartType === chartTypes.stackedRow;
  const area = chartType === chartTypes.stackedArea;

  const highChartsChartType = R.cond([
    [R.always(area), R.always('areaspline')],
    [R.always(horizontal), R.always('bar')],
    [R.T, R.always('column')],
  ])();

  const calcXAxisLayout = () => {
    if (area) {
      if (hideYAxisLabels) {
        return categoriesAreDatesOrNumberForDataParsing
          ? { left: '5%', width: '90%' }
          : { left: '2%', width: '98%' };
      }

      return categoriesAreDatesOrNumberForDataParsing
        ? { left: '10%', width: '85%' }
        : { left: '5%', width: '95%' };
    }

    if (horizontal) {
      return hideXAxisLabels
        ? { top: '5%', height: '91%' }
        : { top: '8%', height: '88%' };
    }

    return hideYAxisLabels
      ? { left: '6%', width: '90%' }
      : { left: '9%', width: '87%' };
  };

  const isBaselineACategory = !R.isEmpty(
    R.intersection(Array.from(categoryCodes), baselineCodes),
  );

  const anyCategoryHighlighted = highlightCategoryCodes.length > 0;
  const isCategoryGroupHighlighted =
    isBaselineACategory || anyCategoryHighlighted;

  const allSeries = createStackedDatapoints({
    data,
    chartType,
    colorPalette,
    fixedColorIndexBySeries,
    matchingHighlightColors,
    categoriesAreDatesOrNumberForDataParsing,
    seriesFrequency,
    baselineCodes,
    highlightCodes,
    highlightSeriesCodes,
    highlightCategoryCodes,
    positionedPointAnnotations,
  });

  const parsedCategories = parseCategories(
    data.categories,
    data.areCategoriesDates,
    categoriesFrequency,
  );

  /** Custom chart options used by the baseline/highlight render callbacks */
  const customChartOptions = {
    baselineCodes,
    highlightCodes,
    highlightCategoryCodes,
    highlightColors: matchingHighlightColors,
    isCategoryGroupHighlighted,
    parsedCategories,
    areCategoriesDates: data.areCategoriesDates,
  };

  const xAxisCategories =
    area && categoriesAreDatesOrNumberForDataParsing
      ? null
      : R.map(R.prop('parsedLabel'), parsedCategories);

  const showAnnotationLabelsInline =
    !horizontal &&
    (positionedBandAnnotations
      ? R.any(R.prop('showLabelInline'), positionedBandAnnotations)
      : false);

  const legendMargin =
    calcLegendMarginForBarAndStacked(chartSize, horizontal) +
    (showAnnotationLabelsInline ? 10 : 0);

  const legendStyle = fontStyleForTextElement(
    textElementTypes.legend,
    chartSize,
  );

  const plotBands = createAnnotationPlotBands({
    positionedBandAnnotations,
    chartSize,
    showLabelsInline: showAnnotationLabelsInline,
    position: horizontal ? 'right' : 'top',
  });

  const marginTop = (() => {
    /** @type {number | undefined} */
    let marginTop;
    if (hideLegend) {
      marginTop = calcMarginTopForBarAndStacked(
        title,
        subtitle,
        horizontal,
        chartSize,
      );
    }
    if (typeof marginTop === 'number' && showAnnotationLabelsInline) {
      marginTop += parseFloat(legendStyle.fontSize);
    }
    return marginTop;
  })();

  const marginRight =
    horizontal &&
    plotBands &&
    plotBands.length > 0 &&
    !showAnnotationLabelsInline
      ? referenceOuterSize + referenceGap
      : 0;

  return {
    custom: customChartOptions,

    chart: {
      type: highChartsChartType,
      marginTop,
      marginRight,
      height,
      animation: disableAnimation ? false : animationConfig,
      spacing: isFullScreen ? chartSpacingFullScreenAndExport : chartSpacing,
      events: {
        fullscreenClose,
      },
      className: disableLegendInteraction
        ? 'cb-disable-legend-pointer-events'
        : undefined,
    },

    colors: colorPalette,

    xAxis: {
      custom: { isXAxis: true },
      categories: xAxisCategories,
      ...(data.areCategoriesDates ? { type: 'datetime' } : null),
      labels: {
        style: R.dissoc(
          'lineHeight',
          fontStyleForTextElement(textElementTypes.legend, chartSize),
        ),
        autoRotation: [-90, -45, 0],
        ...R.prop('xAxisLabels', formatters),
        ...((hideXAxisLabels && !horizontal) || (hideYAxisLabels && horizontal)
          ? { enabled: false }
          : null),
      },
      gridLineColor: '#c2cbd6',
      lineColor: 'transparent',
      ...calcXAxisLayout(),
      tickWidth: 0,
      plotBands,
    },

    yAxis: {
      title: {
        enabled: false,
      },
      startOnTick: false,
      gridLineColor: '#c2cbd6',
      lineColor: '#c2cbd6',
      labels: {
        style: fontStyleForTextElement(textElementTypes.legend, chartSize),
        ...R.prop('yAxisLabels', formatters),
        enabled:
          (!horizontal && !hideYAxisLabels) || (horizontal && !hideXAxisLabels),
        align: 'left',
        ...calcYAxisCoordinatesForBarAndStacked(horizontal, chartSize),
      },
      opposite: horizontal,
      reversedStacks: false,
    },

    legend: {
      enabled: !hideLegend,
      ...R.prop('seriesLabels', formatters),
      reversed: false,
      itemDistance: 10,
      itemStyle: fontStyleForTextElement(textElementTypes.legend, chartSize),
      align: 'left',
      squareSymbol: false,
      symbolRadius: 0,
      symbolWidth: 18,
      x: -7,
      verticalAlign: 'top',
      margin: legendMargin,
    },

    plotOptions: {
      series: {
        animation: disableAnimation ? false : animationConfig,
        stacking: stacking || stackingOptions.percent.value,
        pointPadding: 0.1,
        groupPadding: 0.1,
        borderWidth: 0.3,
        borderColor: '#ffffff',
        borderRadius: 0,
        dataLabels: {
          ...R.prop('dataLabels', formatters),
        },
      },
    },

    series: allSeries,
  };
};
