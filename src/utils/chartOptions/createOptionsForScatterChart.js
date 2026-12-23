import { TinyColor } from '@ctrl/tinycolor';
import * as R from 'ramda';

import {
  animationConfig,
  baselineColor,
  chartSpacing,
  chartSpacingFullScreenAndExport,
  chartTypes,
  nonHighlightedOpacity,
  sortOrderOptions,
} from '../../constants/chart';
import { textElementTypes } from '../../constants/styling';
import { createDatapoint } from '../chartOptions/createDataPoint';
import { getListItemAtTurningIndex, getSeriesColor } from '../chartUtilCommon';
import { isNilOrEmpty, mapWithIndex } from '../ramdaUtil';
import {
  calcLegendMarginDefault,
  calcMarginTopDefault,
  fontStyleForTextElement,
} from '../stylingUtil';
import { parseCategories } from './parseCategories';
import {
  createAnnotationPlotBands,
  referenceSymbolFor,
} from './annotationUtil';

// Symbol sizes
const RADIUS = 6;
const RADIUS_MIN_MAX = 9;
const DEFAULT_LINE_WIDTH = 0.5;
const HIGHLIGHTED_LINE_WIDTH = 1.5;
const CROSS_LINE_WIDTH = 2;

const symbols = [
  'circle',
  'diamond',
  'cross',
  'square',
  'triangle',
  'triangle-down',
];

export const createOptionsForScatterChart = ({
  chartType,
  data,
  baselineCodes,
  highlightCodes,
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
  sortOrder,
  disableLegendInteraction = false,
  chartSize,
  disableAnimation = false,
  positionedBandAnnotations,
  positionedPointAnnotations,
}) => {
  const symbolMinMaxLayout = chartType === chartTypes.symbolMinMax;

  const getIsMinAvgOrMax =
    chartType !== chartTypes.symbolMinMax
      ? R.always(false)
      : (s) => {
          const firstDatumCustom = R.path(['data', 0, 'custom'], s);
          return (
            R.has('isMin', firstDatumCustom) ||
            R.has('isMax', firstDatumCustom) ||
            R.has('isAvg', firstDatumCustom)
          );
        };

  const anyHighlighted = highlightCodes.length > 0;

  const allSeries = mapWithIndex((series, seriesIndex) => {
    const seriesCodeLowercase = R.toLower(series.code);

    const isMinAvgOrMax = getIsMinAvgOrMax(series);
    const symbol = isMinAvgOrMax
      ? R.head(symbols)
      : getListItemAtTurningIndex(seriesIndex, symbols);

    const isSeriesBaseline = R.includes(seriesCodeLowercase, baselineCodes);

    const seriesHighlightIndex = R.indexOf(seriesCodeLowercase, highlightCodes);
    const isSeriesHighlighted = seriesHighlightIndex !== -1;

    const seriesColor = (() => {
      if (isSeriesBaseline) {
        return baselineColor;
      }
      if (isSeriesHighlighted) {
        return getListItemAtTurningIndex(
          seriesHighlightIndex,
          matchingHighlightColors,
        );
      }

      if (!isNilOrEmpty(fixedColorIndexBySeries)) {
        return getSeriesColor({
          colorPalette,
          seriesIndex,
          seriesCode: seriesCodeLowercase,
          fixedColorIndexBySeries,
        });
      }

      const color = isMinAvgOrMax
        ? R.head(colorPalette)
        : getListItemAtTurningIndex(seriesIndex, colorPalette);

      // Reduce opacity of non-highlighted
      return anyHighlighted
        ? new TinyColor(color).setAlpha(nonHighlightedOpacity).toRgbString()
        : color;
    })();

    const isCross = symbol === 'cross';
    const lineColor = isCross
      ? null
      : isSeriesBaseline
        ? baselineColor
        : isSeriesHighlighted
          ? // Highlighted points get a outline in the darkened highlight color
            getListItemAtTurningIndex(
              seriesHighlightIndex,
              matchingHighlightOutlineColors,
            )
          : 'white';

    const seriesLineWidth = isCross
      ? CROSS_LINE_WIDTH
      : isSeriesHighlighted
        ? HIGHLIGHTED_LINE_WIDTH
        : DEFAULT_LINE_WIDTH;
    const seriesHoverLineWidth = isCross
      ? CROSS_LINE_WIDTH
      : isSeriesHighlighted
        ? HIGHLIGHTED_LINE_WIDTH * 1.5
        : DEFAULT_LINE_WIDTH * 1.5;

    const symbolRadius = symbolMinMaxLayout ? RADIUS_MIN_MAX : RADIUS;
    const finalRadius = isCross ? symbolRadius - 1 : symbolRadius;

    const customSeriesOptions = {
      seriesCodeLowercase,
      isBaseline: isSeriesBaseline,
      isHighlighted: isSeriesHighlighted,
    };

    return R.when(
      R.always(symbolMinMaxLayout),
      R.assoc('dataLabels', {
        y: isMinAvgOrMax ? 45 : -20,
        style: fontStyleForTextElement(textElementTypes.legend, chartSize),
      }),
      {
        custom: customSeriesOptions,
        name: data.areSeriesDates
          ? seriesFrequency.tryParse(series.label).getTime()
          : series.label,
        data: mapWithIndex((pointData, pointIndex) => {
          const category = R.nth(pointIndex, data.categories);
          const categoryCodeLowercase = R.toLower(category.code);

          const isCategoryBaseline = R.includes(
            categoryCodeLowercase,
            baselineCodes,
          );
          const categoryHighlightIndex = R.indexOf(
            categoryCodeLowercase,
            highlightCodes,
          );
          const isCategoryHighlighted = categoryHighlightIndex !== -1;

          const categoryHighlightColor = isCategoryHighlighted
            ? getListItemAtTurningIndex(
                categoryHighlightIndex,
                matchingHighlightColors,
              )
            : null;

          const color = (() => {
            // Series baseline overrides category highlight
            if (isSeriesBaseline) {
              return null;
            }
            if (isCategoryBaseline) {
              return baselineColor;
            }
            if (categoryHighlightColor) {
              return categoryHighlightColor;
            }
            return null;
          })();

          const outlineColor = (() => {
            // Series baseline overrides category highlight
            if (isSeriesBaseline) {
              return null;
            }
            if (isCategoryBaseline) {
              return baselineColor;
            }
            if (isCategoryHighlighted) {
              return getListItemAtTurningIndex(
                categoryHighlightIndex,
                matchingHighlightOutlineColors,
              );
            }
            return null;
          })();

          const pointLineWidth = isCross
            ? null
            : color
              ? HIGHLIGHTED_LINE_WIDTH
              : null;
          const correspondingAnnotation = R.find(
            (annotation) =>
              annotation.categoryCode === categoryCodeLowercase &&
              annotation.seriesCode === seriesCodeLowercase,
            positionedPointAnnotations,
          );

          const hasAnnotation = R.isNotNil(correspondingAnnotation);

          const dataPoint = createDatapoint(
            pointData,
            categoriesAreDatesOrNumberForDataParsing,
          );

          const customPointOptions = R.mergeRight(dataPoint.custom, {
            isCategoryBaseline,
            isCategoryHighlighted,
            categoryHighlightColor,
          });

          const annotationPositioningOptions =
            data.series.length === 1
              ? {
                  verticalAlign: 'bottom',
                  align: 'center',
                  x: 0,
                  y: -10,
                }
              : {
                  verticalAlign: 'middle',
                  align: 'left',
                  x: 10,
                  y: 0,
                };

          return R.mergeRight(dataPoint, {
            name: category.label,
            custom: customPointOptions,
            color,
            marker: {
              lineColor: outlineColor,
              lineWidth: pointLineWidth,
              fillColor: color,
            },
            dataLabels: hasAnnotation
              ? R.mergeRight(
                  {
                    enabled: true,
                    useHTML: true,
                    allowOverlap: true,
                    format: referenceSymbolFor(
                      correspondingAnnotation.referenceIndex,
                    ),
                    distance: 0,
                  },
                  annotationPositioningOptions,
                )
              : null,
          });
        }, series.data),
        color: seriesColor,
        showInLegend: true,
        marker: {
          symbol,
          radius: finalRadius,
          lineColor,
          lineWidth: seriesLineWidth,
          fillColor: seriesColor,
          states: {
            hover: {
              lineWidth: seriesHoverLineWidth,
              radius: finalRadius,
            },
          },
        },
      },
    );
  }, data.series);

  const symbolMinMaxData = symbolMinMaxLayout
    ? R.compose(
        (allSeriesFirstDatum) => {
          const min = R.find(
            R.pathEq(true, ['custom', 'isMin']),
            allSeriesFirstDatum,
          )?.value;
          const max = R.find(
            R.pathEq(true, ['custom', 'isMax']),
            allSeriesFirstDatum,
          )?.value;
          return { min, max };
        },
        R.reject(R.isNil),
        R.map(R.path(['data', 0])),
      )(data.series)
    : null;

  const calcXAxisLayout = () => {
    if (hideYAxisLabels) {
      return categoriesAreDatesOrNumberForDataParsing
        ? { left: '5%', width: '90%' }
        : { left: '3%', width: '97%' };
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
  const xAxisCategories = categoriesAreDatesOrNumberForDataParsing
    ? null
    : R.map(R.prop('parsedLabel'), parsedCategories);

  const customChartOptions = {
    baselineCodes,
    highlightCodes,
    highlightCategoryCodes,
    parsedCategories,
    areCategoriesDates: data.areCategoriesDates,
    matchingHighlightColors,
  };

  const showAnnotationLabelsInline = positionedBandAnnotations
    ? R.any(R.prop('showLabelInline'), positionedBandAnnotations)
    : false;

  const plotBands = positionedBandAnnotations
    ? createAnnotationPlotBands({
        positionedBandAnnotations,
        chartSize,
        showLabelsInline: showAnnotationLabelsInline,
        position: 'top',
      })
    : null;

  return {
    custom: customChartOptions,

    chart: R.mergeRight(
      {
        type: 'scatter',
        marginTop:
          hideLegend && chartType !== chartTypes.symbolMinMax
            ? calcMarginTopDefault(title, subtitle, chartSize)
            : undefined,
        height,
        animation: disableAnimation ? false : animationConfig,
        spacing: isFullScreen ? chartSpacingFullScreenAndExport : chartSpacing,
        events: {
          fullscreenClose,
        },
        inverted: symbolMinMaxLayout,
        className: disableLegendInteraction
          ? 'cb-disable-legend-pointer-events'
          : undefined,
      },
      symbolMinMaxLayout ? { marginLeft: 12, marginRight: 12 } : {},
    ),

    colors: colorPalette,

    xAxis: R.mergeRight(
      {
        custom: { isXAxis: true },
        categories: xAxisCategories,
        labels: R.mergeRight(
          R.mergeRight(
            {
              style: R.dissoc(
                'lineHeight',
                fontStyleForTextElement(textElementTypes.legend, chartSize),
              ),
              autoRotation: [-90, -45, 0],
            },
            R.prop('xAxisLabels', formatters) || {},
          ),
          hideXAxisLabels || symbolMinMaxLayout ? { enabled: false } : {},
        ),
        gridLineColor: '#c2cbd6',
        lineColor: 'transparent',
        tickWidth: 0,
        plotBands,
      },
      R.mergeRight(
        data.areCategoriesDates ? { type: 'datetime' } : {},
        calcXAxisLayout(),
      ),
    ),

    yAxis: R.mergeRight(
      {
        title: {
          enabled: false,
        },
        gridLineWidth: symbolMinMaxLayout ? 0 : 1,
        gridLineColor: '#c2cbd6',
        lineColor: '#c2cbd6',
        labels: R.mergeRight(
          R.mergeRight(
            {
              style: fontStyleForTextElement(
                textElementTypes.legend,
                chartSize,
              ),
            },
            R.prop('yAxisLabels', formatters) || {},
          ),
          {
            enabled: !hideYAxisLabels && !symbolMinMaxLayout,
            align: 'left',
            x: 0,
            y: -4,
          },
        ),
        reversed:
          symbolMinMaxLayout && sortOrder === sortOrderOptions.desc.value,
      },
      !R.isNil(symbolMinMaxData?.min) && !R.isNil(symbolMinMaxData?.max)
        ? {
            tickPositions: [
              symbolMinMaxData.min,
              //avoids a bug in Hightcharts that do not always display the max value
              symbolMinMaxData.max + Math.abs(symbolMinMaxData.max * 0.001),
            ],
          }
        : {},
    ),

    legend: R.mergeRight(
      R.mergeRight(
        { enabled: !hideLegend && !symbolMinMaxLayout },
        R.prop('seriesLabels', formatters) || {},
      ),
      {
        itemDistance: 10,
        itemStyle: fontStyleForTextElement(textElementTypes.legend, chartSize),
        align: 'left',
        squareSymbol: false,
        symbolRadius: 0,
        symbolWidth: 18,
        x: -7,
        verticalAlign: 'top',
        margin:
          calcLegendMarginDefault(chartSize) +
          (showAnnotationLabelsInline ? 15 : 0),
      },
    ),

    plotOptions: {
      series: {
        animation: disableAnimation ? false : animationConfig,
        dataLabels: [
          R.mergeRight(
            symbolMinMaxLayout ? { enabled: true, y: -5 } : {},
            R.prop('dataLabels', formatters) || {},
          ),
        ],
      },
    },

    series: allSeries,
  };
};
