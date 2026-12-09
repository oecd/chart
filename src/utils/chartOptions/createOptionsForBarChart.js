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
import { parseCategories } from './parseCategories';
import { getReferenceLetter } from './getReferenceLetter';
import { referenceCssStyles } from './referenceSymbolStyles';

/**
 * @param {import("./getBaselineAndHighlightCodes").BaselineAndHighlightCodes} options
 */
export const createOptionsForBarChart = ({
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
  pivotValue = 0,
  fullscreenClose = null,
  isFullScreen = false,
  height,
  categoriesAreDatesOrNumberForDataParsing,
  categoriesFrequency,
  seriesFrequency,
  disableLegendInteraction = false,
  chartSize,
  disableAnimation = false,
  positionedBandAnnotations,
  positionedPointAnnotations,
}) => {
  const horizontal = chartType === chartTypes.row;

  const calcXAxisLayout = () => {
    if (horizontal) {
      if (hideXAxisLabels) {
        return categoriesAreDatesOrNumberForDataParsing
          ? { top: '5.5%', height: '91%' }
          : { top: '6%', height: '90%' };
      }

      return categoriesAreDatesOrNumberForDataParsing
        ? { top: '7.5%', height: '88.9%' }
        : { top: '8%', height: '88%' };
    }

    if (hideYAxisLabels) {
      return categoriesAreDatesOrNumberForDataParsing
        ? { left: '6%', width: '91%' }
        : { left: '7%', width: '89%' };
    }

    return categoriesAreDatesOrNumberForDataParsing
      ? { left: '8%', width: '89%' }
      : { left: '9%', width: '87%' };
  };

  const isBaselineACategory = !R.isEmpty(
    R.intersection(Array.from(categoryCodes), baselineCodes),
  );

  const anySeriesHighlighted = highlightSeriesCodes.length > 0;
  const anyCategoryHighlighted = highlightCategoryCodes.length > 0;

  /** Whether there are multiple series */
  const isGroupedChart = data.series.length > 1;

  /**
   * Whether a category is baseline/highlighted that contains several points
   * and can be highlighted as a visual group, not as individual points.
   */
  const isCategoryGroupHighlighted =
    isGroupedChart && (isBaselineACategory || anyCategoryHighlighted);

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

  const xAxisCategories = categoriesAreDatesOrNumberForDataParsing
    ? null
    : R.map(R.prop('parsedLabel'), parsedCategories);

  const showAnnotationLabelsInline =
    !horizontal && R.any(R.prop('showLabelInline'), positionedBandAnnotations);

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
      type: horizontal ? 'bar' : 'column',
      marginTop,
      marginRight,
      height,
      animation: disableAnimation ? false : animationConfig,
      spacing: isFullScreen ? chartSpacingFullScreenAndExport : chartSpacing,
      events: { fullscreenClose },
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
        style: R.dissoc('lineHeight', legendStyle),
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
        text: '',
      },
      gridLineColor: '#c2cbd6',
      lineColor: '#c2cbd6',
      labels: {
        style: legendStyle,
        ...R.prop('yAxisLabels', formatters),
        enabled:
          (!horizontal && !hideYAxisLabels) || (horizontal && !hideXAxisLabels),
        align: 'left',
        ...calcYAxisCoordinatesForBarAndStacked(horizontal, chartSize),
      },
      opposite: horizontal,
    },

    legend: {
      enabled: !hideLegend,
      ...R.prop('seriesLabels', formatters),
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
        pointPadding: 0.1,
        groupPadding: 0.1,
        borderWidth: 0.3,
        borderColor: '#ffffff',
        borderRadius: 0,
        threshold: parseFloat(pivotValue) || 0,
        dataLabels: {
          ...R.prop('dataLabels', formatters),
        },
      },
    },

    series: mapWithIndex((series, seriesIndex) => {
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
        showInLegend: true,
        data: mapWithIndex((pointData, pointIndex) => {
          const category = R.nth(pointIndex, data.categories);
          const categoryCodeLowercase = category.code.toLowerCase();

          const dataPoint = createDatapoint(
            pointData,
            categoriesAreDatesOrNumberForDataParsing,
          );

          // Baseline
          const isCategoryBaseline = baselineCodes.includes(
            categoryCodeLowercase,
          );
          const finalIsBaseline = isSeriesBaseline || isCategoryBaseline;

          // Highlight
          const categoryHighlightIndex = highlightCodes.indexOf(
            categoryCodeLowercase,
          );
          const isCategoryHighlighted = categoryHighlightIndex !== -1;

          const finalIsHighlighted =
            isSeriesHighlighted || isCategoryHighlighted;
          const finalHighlightIndex = isSeriesHighlighted
            ? seriesHighlightIndex
            : isCategoryHighlighted
              ? categoryHighlightIndex
              : -1;

          // Highlight colors

          const highlightColor = finalIsHighlighted
            ? getListItemAtTurningIndex(
                finalHighlightIndex,
                matchingHighlightColors,
              )
            : null;

          // Category highlight colors

          const categoryHighlightColor = isCategoryHighlighted
            ? getListItemAtTurningIndex(
                categoryHighlightIndex,
                matchingHighlightColors,
              )
            : null;

          // Only color the bar in a grouped bar chart since we draw an outline
          // around baseline/highlight bar groups then.
          const pointColor = (() => {
            if (!isGroupedChart) {
              return null;
            }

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
          })();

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

          const annotationPositioningOptions =
            chartType === chartTypes.bar
              ? {
                  verticalAlign: 'top',
                  align: 'center',
                  y: 10,
                }
              : {
                  verticalAlign: 'middle',
                  align: 'right',
                  y: 0,
                };

          const customPointOptions = {
            ...dataPoint.custom,
            categoryCodeLowercase,
            // Baseline
            isBaseline: finalIsBaseline,
            isSeriesBaseline,
            isCategoryBaseline,
            // Highlight
            isHighlighted: finalIsHighlighted,
            isSeriesHighlighted,
            isCategoryHighlighted,
            highlightColor,
            categoryHighlightColor,
          };

          return {
            ...dataPoint,
            custom: customPointOptions,
            dataLabels: hasAnnotation
              ? {
                  enabled: true,
                  useHTML: true,
                  inside: true,
                  ...annotationPositioningOptions,
                  format: `<span style="${referenceCssStyles()}">${referenceLetter}</span>`,
                }
              : null,
            name: category.label,
            color: pointColor,
          };
        }, series.data),
      };
    }, data.series),
  };
};
