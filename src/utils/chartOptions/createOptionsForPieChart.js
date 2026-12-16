// @ts-check
import { TinyColor } from '@ctrl/tinycolor';
import * as R from 'ramda';
import {
  animationConfig,
  chartSpacing,
  chartSpacingFullScreenAndExport,
  nonHighlightedOpacity,
} from '../../constants/chart';
import { textElementTypes } from '../../constants/styling';
import { createDatapoint } from '../chartOptions/createDataPoint';
import {
  getBaselineOrHighlightColor,
  getSeriesColor,
} from '../chartUtilCommon';
import { mapWithIndex } from '../ramdaUtil';
import {
  calcLegendMarginDefault,
  fontStyleForTextElement,
} from '../stylingUtil';

/**
 * @param {import("./getBaselineAndHighlightCodes").BaselineAndHighlightCodes} options
 */
export const createOptionsForPieChart = ({
  data,
  baselineCodes,
  highlightCodes,
  formatters = {},
  colorPalette,
  fixedColorIndexBySeries = null,
  matchingHighlightColors,
  hideLegend = false,
  hideXAxisLabels = false,
  fullscreenClose = null,
  isFullScreen = false,
  height,
  categoriesAreDatesOrNumberForDataParsing,
  categoriesFrequency,
  seriesFrequency,
  disableLegendInteraction = false,
  chartSize,
  disableAnimation = false,
}) => {
  /** @type {string[]} */
  const categoryCodes = R.pluck('code', data.categories);
  const categoryCodesLowercase = R.map(R.toLower, categoryCodes);
  const anyCategoryHighlighted =
    R.intersection(categoryCodesLowercase, highlightCodes).length > 0;

  const allSeries = R.map(
    (series) => ({
      name: data.areSeriesDates
        ? seriesFrequency.tryParse(series.label).getTime()
        : series.label,
      data: mapWithIndex((pointData, pointIndex) => {
        const category = R.nth(pointIndex, data.categories);
        const categoryCodeLowercase = category.code.toLowerCase();

        const pointColor = (() => {
          const baselineOrHighLightColor = getBaselineOrHighlightColor(
            categoryCodeLowercase,
            baselineCodes,
            highlightCodes,
            matchingHighlightColors,
          );

          const seriesColor = getSeriesColor({
            colorPalette,
            seriesIndex: pointIndex,
            seriesCode: categoryCodeLowercase,
            fixedColorIndexBySeries,
          });

          if (!anyCategoryHighlighted && !baselineOrHighLightColor)
            return seriesColor;

          const mutedColor = new TinyColor(seriesColor)
            .setAlpha(nonHighlightedOpacity)
            .toRgbString();

          return baselineOrHighLightColor || mutedColor;
        })();

        const dataPoint = createDatapoint(
          pointData,
          categoriesAreDatesOrNumberForDataParsing,
        );

        const customPointOptions = {
          ...dataPoint.custom,
          categoryCodeLowercase,
          isHighlighted: highlightCodes.includes(categoryCodeLowercase),
          isBaseline: baselineCodes.includes(categoryCodeLowercase),
        };

        return {
          name: data.areCategoriesDates
            ? categoriesFrequency.tryParse(category.label).getTime()
            : category.label,
          ...dataPoint,
          color: pointColor,
          custom: customPointOptions,
        };
      }, series.data),
    }),
    R.isEmpty(data.series) ? [] : [R.head(data.series)],
  );

  return {
    chart: {
      type: 'pie',
      height,
      animation: disableAnimation ? false : animationConfig,
      spacing: isFullScreen ? chartSpacingFullScreenAndExport : chartSpacing,
      marginLeft: 10,
      marginRight: 10,
      events: { fullscreenClose },
      className: disableLegendInteraction
        ? 'cb-disable-legend-pointer-events'
        : undefined,
    },

    legend: {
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
        borderWidth: 0.3,
        borderColor: '#ffffff',
        borderRadius: 0,
      },
      pie: {
        dataLabels: {
          enabled: !hideXAxisLabels,
          ...R.prop('xAxisLabels', formatters),
          style: R.dissoc(
            'lineHeight',
            fontStyleForTextElement(textElementTypes.legend, chartSize),
          ),
        },
        showInLegend: !hideLegend,
      },
    },

    series: allSeries,
  };
};
