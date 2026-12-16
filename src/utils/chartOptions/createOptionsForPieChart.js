// @ts-check
import * as R from 'ramda';
import {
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
import { legendLabelFormatter } from './legendLabelFormatter';
import { parseCategories } from './parseCategories';
import { xAxisLabelFormatter } from './xAxisLabelFormatter';
import { TinyColor } from '@ctrl/tinycolor';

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

  const xAxisLabelFormatters = formatters.xAxisLabels;
  const xAxisLabelFormat = xAxisLabelFormatters?.format;

  const seriesLabelFormatters = formatters.seriesLabels;
  const seriesLabelFormat = seriesLabelFormatters?.labelFormat;

  const parsedCategories = parseCategories(
    data.categories,
    data.areCategoriesDates,
    categoriesFrequency,
  );

  return {
    chart: {
      type: 'pie',
      height,
      animation: false,
      spacing: isFullScreen ? chartSpacingFullScreenAndExport : chartSpacing,
      marginLeft: 10,
      marginRight: 10,
      events: { fullscreenClose },
      className: disableLegendInteraction
        ? 'cb-disable-legend-pointer-events'
        : undefined,
    },

    legend: {
      /**
       * @type {import('highcharts').FormatterCallbackFunction<import('highcharts').Point>}
       */
      labelFormatter: (point) =>
        point
          ? legendLabelFormatter(
              point.name,
              point.options.custom.categoryCodeLowercase,
              seriesLabelFormat,
              baselineCodes,
              highlightCodes,
            )
          : '',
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
        animation: false,
        borderWidth: 0.3,
        borderColor: '#ffffff',
        borderRadius: 0,
      },
      pie: {
        dataLabels: {
          enabled: !hideXAxisLabels,
          /**
           * This needs to be a function expression.
           * We can't use an arrow function `(context) => {}` here. For pie charts,
           * the `context` param does not carry the point value.
           * @see https://api.highcharts.com/highcharts/plotOptions.pie.dataLabels.formatter
           * @type {import('highcharts').DataLabelsFormatterCallbackFunction}
           */
          formatter: function () {
            const { name } = this;
            return xAxisLabelFormatter(
              name,
              xAxisLabelFormat,
              parsedCategories,
              baselineCodes,
              highlightCodes,
            );
          },
          style: fontStyleForTextElement(textElementTypes.legend, chartSize),
        },
        showInLegend: !hideLegend,
      },
    },

    series: allSeries,
  };
};
