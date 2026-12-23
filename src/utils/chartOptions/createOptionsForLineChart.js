import { TinyColor } from '@ctrl/tinycolor';
import * as R from 'ramda';

import {
  animationConfig,
  baselineColor,
  chartSpacing,
  chartSpacingFullScreenAndExport,
  nonHighlightedOpacity,
} from '../../constants/chart';
import { textElementTypes } from '../../constants/styling';
import {
  getBaselineOrHighlightColor,
  getListItemAtTurningIndex,
  getSeriesColor,
} from '../chartUtilCommon';
import { makeColorReadableOnBackgroundColor } from '../colorUtil';
import { isNilOrEmpty, mapWithIndex } from '../ramdaUtil';
import {
  calcLegendMarginDefault,
  calcLegendMarginInlineLabels,
  calcMarginTopDefault,
  fontStyleForTextElement,
} from '../stylingUtil';
import { createDatapoint } from './createDataPoint';
import { highlightSymbols } from './highlightSymbols';
import { parseCategories } from './parseCategories';
import {
  createAnnotationPlotBands,
  referenceSymbolFor,
} from './annotationUtil';

const SYMBOL_RADIUS = 3;
const HIGHLIGHTED_SYMBOL_RADIUS = 3.5;
const HIGHLIGHTED_SYMBOL_LINE_WIDTH = 1.5;

export const createOptionsForLineChart = ({
  data,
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
  inlineLabels = false,
  disableLegendInteraction = false,
  hideLineSymbols = false,
  chartSize,
  disableAnimation = false,
  positionedBandAnnotations,
  positionedPointAnnotations,
}) => {
  const anySeriesHighlighted = highlightSeriesCodes.length > 0;

  const showAnnotationLabelsInline = R.any(
    R.prop('showLabelInline'),
    positionedBandAnnotations,
  );

  const allSeries = mapWithIndex((series, seriesIndex) => {
    const seriesCodeLowercase = R.toLower(series.code);
    const isSeriesBaseline = R.includes(seriesCodeLowercase, baselineCodes);
    const seriesHighlightIndex = R.indexOf(seriesCodeLowercase, highlightCodes);
    const isSeriesHighlighted = seriesHighlightIndex !== -1;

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

    const seriesMarkerLineColor = isSeriesHighlighted
      ? getListItemAtTurningIndex(
          seriesHighlightIndex,
          matchingHighlightOutlineColors,
        )
      : null;

    const dataLabelColor = makeColorReadableOnBackgroundColor(
      seriesColor,
      'white',
    );

    const lastDataPointWithDataIndex = R.findLastIndex(
      (d) => !isNilOrEmpty(d.value),
      series.data,
    );

    const customSeriesOptions = {
      seriesCodeLowercase,
      isBaseline: isSeriesBaseline,
      isHighlighted: isSeriesHighlighted,
    };

    return R.when(R.always(isSeriesHighlighted), R.assoc('zIndex', 1), {
      custom: customSeriesOptions,
      name: data.areSeriesDates
        ? seriesFrequency.tryParse(series.label).getTime()
        : series.label,
      data: mapWithIndex((pointData, pointIndex) => {
        const category = R.nth(pointIndex, data.categories);
        const categoryCodeLowercase = R.toLower(category.code);

        const dataPoint = createDatapoint(
          pointData,
          categoriesAreDatesOrNumberForDataParsing,
        );

        const isCategoryBaseline = R.includes(
          categoryCodeLowercase,
          baselineCodes,
        );

        const categoryHighlightIndex = R.indexOf(
          categoryCodeLowercase,
          highlightCodes,
        );
        const isCategoryHighlighted = categoryHighlightIndex !== -1;

        // The category highlight prevails for the marker point styling
        const finalHighlightIndex = isCategoryHighlighted
          ? categoryHighlightIndex
          : isSeriesHighlighted
            ? seriesHighlightIndex
            : -1;

        const finalIsHighlighted = isSeriesHighlighted || isCategoryHighlighted;

        const highlightColor = isCategoryBaseline
          ? baselineColor
          : finalIsHighlighted
            ? getListItemAtTurningIndex(
                finalHighlightIndex,
                matchingHighlightColors,
              )
            : null;

        const lineColor = isCategoryBaseline
          ? baselineColor
          : finalIsHighlighted
            ? getListItemAtTurningIndex(
                finalHighlightIndex,
                matchingHighlightOutlineColors,
              )
            : null;

        const correspondingAnnotation = R.find((annotation) => {
          return (
            annotation.categoryCode === categoryCodeLowercase &&
            annotation.seriesCode === seriesCodeLowercase
          );
        }, positionedPointAnnotations);

        const hasAnnotation = R.isNotNil(correspondingAnnotation);

        const customPointOptions = R.mergeRight(dataPoint.custom, {
          // For time scales, `point.category` contains timestamps,
          // so we pass the original code here.
          categoryCodeLowercase,
          isCategoryBaseline,
          // Highlight
          isHighlighted: finalIsHighlighted,
          isBaseline: isSeriesBaseline,
          isSeriesHighlighted,
          isCategoryHighlighted,
          highlightColor,
        });

        return R.mergeRight(dataPoint, {
          /** Custom options used by the highlight render callbacks */
          custom: customPointOptions,
          color: highlightColor,
          dataLabels: [
            inlineLabels &&
            pointIndex === lastDataPointWithDataIndex &&
            lastDataPointWithDataIndex !== -1
              ? // Show inline label on last data point
                R.mergeRight(
                  R.mergeRight(
                    {
                      enabled: true,
                      align: 'left',
                      verticalAlign: 'middle',
                      x: 10,
                      y: 5,
                      crop: false,
                      overflow: 'allow',
                      allowOverlap: true,
                    },
                    R.prop('dataLabelForInlineLabels', formatters) || {},
                  ),
                  {
                    style: fontStyleForTextElement(
                      textElementTypes.legend,
                      chartSize,
                    ),
                  },
                )
              : null,
            hasAnnotation
              ? {
                  enabled: true,
                  useHTML: true,
                  allowOverlap: true,
                  verticalAlign: 'bottom',
                  align: 'middle',
                  y: -10,
                  format: referenceSymbolFor(
                    correspondingAnnotation.referenceIndex,
                  ),
                }
              : { enabled: false },
          ],
          marker: {
            radius: isCategoryHighlighted ? HIGHLIGHTED_SYMBOL_RADIUS : null,
            lineWidth: isCategoryHighlighted
              ? HIGHLIGHTED_SYMBOL_LINE_WIDTH
              : null,
            lineColor,
            fillColor: highlightColor,
          },
        });
      }, series.data),
      type: 'spline',
      lineWidth: 2.5,
      marker: {
        enabled: !hideLineSymbols,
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

      dataLabels: R.mergeRight(
        R.mergeRight(R.prop('dataLabels', formatters) || {}, {
          enabled: false,
        }),
        {
          style: R.mergeRight(
            fontStyleForTextElement(textElementTypes.legend, chartSize),
            {
              color: dataLabelColor,
              textShadow:
                '0px -1px 3px white, 1px 0px 3px white, 0px 1px 3px white, -1px 0px 3px white, -1px -1px 3px white, 1px -1px 3px white, 1px 1px 3px white, -1px 1px 3px white',
              textOutline: 'none',
            },
          ),
        },
      ),
    });
  }, data.series);

  const legend = R.ifElse(
    () => inlineLabels,
    // legend is enabled but hidden so that Highcharts reserves the space needed for last data points data label (hack)
    () =>
      R.mergeRight(
        R.mergeRight(
          { enabled: true },
          R.prop('seriesLabels', formatters) || {},
        ),
        {
          margin: calcLegendMarginInlineLabels(chartSize),
          symbolWidth: 0,
          layout: 'vertical',
          align: 'right',
          verticalAlign: 'middle',
          itemStyle: R.mergeRight(
            { visibility: 'hidden' },
            fontStyleForTextElement(textElementTypes.legend, chartSize),
          ),
        },
      ),
    () =>
      R.mergeRight(
        R.mergeRight(
          { enabled: !hideLegend },
          R.prop('seriesLabels', formatters) || {},
        ),
        {
          itemDistance: 10,
          itemStyle: fontStyleForTextElement(
            textElementTypes.legend,
            chartSize,
          ),
          align: 'left',
          symbolWidth: 18,
          x: -7,
          verticalAlign: 'top',
          margin:
            calcLegendMarginDefault(chartSize) +
            (showAnnotationLabelsInline ? 15 : 0),
        },
      ),
  )();

  const calcXAxisLayout = () => {
    if (hideYAxisLabels) {
      return categoriesAreDatesOrNumberForDataParsing
        ? { left: '5%', width: '90%' }
        : { left: '3%', width: '98%' };
    }

    return categoriesAreDatesOrNumberForDataParsing
      ? { left: '10%', width: '85%' }
      : { left: '5%', width: '95%' };
  };

  const parsedCategories = parseCategories(
    data.categories,
    data.areCategoriesDates,
    categoriesFrequency,
  );

  /** Custom chart options used by the baseline/highlight render callbacks */
  const customChartOptions = {
    highlightCodes,
    baselineCodes,
    highlightCategoryCodes,
    categories: R.map((category) => R.toLower(category.code), data.categories),
    parsedCategories,
    areCategoriesDates: data.areCategoriesDates,
  };

  const xAxisCategories = categoriesAreDatesOrNumberForDataParsing
    ? null
    : R.map(R.prop('parsedLabel'), parsedCategories);

  const plotBands = createAnnotationPlotBands({
    positionedBandAnnotations,
    chartSize,
    showLabelsInline: showAnnotationLabelsInline,
    position: 'top',
  });

  const labelStyle = fontStyleForTextElement(
    textElementTypes.legend,
    chartSize,
  );

  const marginTop = (() => {
    let marginTop;
    if (hideLegend || inlineLabels) {
      marginTop = calcMarginTopDefault(title, subtitle, chartSize);
    }
    if (typeof marginTop === 'number' && showAnnotationLabelsInline) {
      marginTop += parseFloat(labelStyle.fontSize);
    }
    return marginTop;
  })();

  return {
    custom: customChartOptions,

    chart: {
      marginTop,
      height,
      animation: disableAnimation ? false : animationConfig,
      spacing: isFullScreen ? chartSpacingFullScreenAndExport : chartSpacing,
      events: {
        fullscreenClose,
      },
      className:
        inlineLabels || disableLegendInteraction
          ? 'cb-disable-legend-pointer-events'
          : undefined,
    },

    colors: [R.head(colorPalette)],

    xAxis: R.mergeRight(
      {
        custom: { isXAxis: true },
        categories: xAxisCategories,
        labels: R.mergeRight(
          R.mergeRight(
            {
              style: R.dissoc('lineHeight', labelStyle),
              autoRotation: [-90, -45, 0],
            },
            R.prop('xAxisLabels', formatters) || {},
          ),
          hideXAxisLabels ? { enabled: false } : {},
        ),
        gridLineColor: '#c2cbd6',
        lineColor: 'transparent',
        tickWidth: 0,
        plotBands,
      },
      R.mergeRight(
        categoriesAreDatesOrNumberForDataParsing && data.areCategoriesDates
          ? { type: 'datetime' }
          : {},
        calcXAxisLayout(),
      ),
    ),

    yAxis: {
      title: {
        enabled: false,
      },
      startOnTick: false,
      gridLineColor: '#c2cbd6',
      lineColor: '#c2cbd6',
      labels: R.mergeRight(
        R.mergeRight(
          {
            style: fontStyleForTextElement(textElementTypes.legend, chartSize),
          },
          R.prop('yAxisLabels', formatters) || {},
        ),
        {
          enabled: !hideYAxisLabels,
          align: 'left',
          x: 0,
          y: -4,
        },
      ),
    },

    legend,

    plotOptions: {
      series: {
        animation: disableAnimation ? false : animationConfig,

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
