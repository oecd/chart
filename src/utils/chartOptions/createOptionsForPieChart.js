import { TinyColor } from '@ctrl/tinycolor';
import * as R from 'ramda';

import {
  animationConfig,
  chartSizes,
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
import { referenceSymbolFor } from './annotationUtil';

export const createOptionsForPieChart = ({
  data,
  baselineCodes,
  highlightCodes,
  highlightCategoryCodes,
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
  positionedPointAnnotations,
}) => {
  const anyCategoryHighlighted = highlightCategoryCodes.length > 0;

  const allSeries = R.map(
    (series) => ({
      name: data.areSeriesDates
        ? seriesFrequency.tryParse(series.label).getTime()
        : series.label,
      data: mapWithIndex((pointData, pointIndex) => {
        const category = R.nth(pointIndex, data.categories);
        const categoryCodeLowercase = R.toLower(category.code);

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

          if (!anyCategoryHighlighted && !baselineOrHighLightColor) {
            return seriesColor;
          }

          const mutedColor = new TinyColor(seriesColor)
            .setAlpha(nonHighlightedOpacity)
            .toRgbString();

          return baselineOrHighLightColor || mutedColor;
        })();

        const dataPoint = createDatapoint(
          pointData,
          categoriesAreDatesOrNumberForDataParsing,
        );

        const correspondingAnnotation = R.find((annotation) => {
          return annotation.categoryCode === categoryCodeLowercase;
        }, positionedPointAnnotations);

        const hasAnnotation = R.isNotNil(correspondingAnnotation);

        const customPointOptions = R.mergeRight(dataPoint.custom, {
          categoryCodeLowercase,
          isHighlighted: R.includes(categoryCodeLowercase, highlightCodes),
          isBaseline: R.includes(categoryCodeLowercase, baselineCodes),
          hasAnnotation: R.isNotNil(correspondingAnnotation),
        });

        return R.mergeRight(
          R.mergeRight(
            {
              name: data.areCategoriesDates
                ? categoriesFrequency.tryParse(category.label).getTime()
                : category.label,
            },
            dataPoint,
          ),
          {
            color: pointColor,
            custom: customPointOptions,
            dataLabels: [
              R.mergeRight(
                R.mergeRight(
                  { enabled: !hideXAxisLabels },
                  R.prop('xAxisLabels', formatters) || {},
                ),
                {
                  style: R.dissoc(
                    'lineHeight',
                    fontStyleForTextElement(textElementTypes.legend, chartSize),
                  ),
                },
              ),
              hasAnnotation && chartSize !== chartSizes.small
                ? {
                    enabled: true,
                    useHTML: true,
                    distance: '-50%',
                    allowOverlap: true,
                    verticalAlign: 'middle',
                    align: 'left',
                    format: referenceSymbolFor(
                      correspondingAnnotation.referenceIndex,
                    ),
                  }
                : null,
            ],
          },
        );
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

    legend: R.mergeRight(R.prop('seriesLabels', formatters) || {}, {
      itemDistance: 10,
      itemStyle: fontStyleForTextElement(textElementTypes.legend, chartSize),
      align: 'left',
      symbolWidth: 18,
      x: -7,
      verticalAlign: 'top',
      margin: calcLegendMarginDefault(chartSize),
    }),

    plotOptions: {
      series: {
        animation: disableAnimation ? false : animationConfig,
        borderWidth: 0.3,
        borderColor: '#ffffff',
        borderRadius: 0,
      },
      pie: {
        showInLegend: !hideLegend,
      },
    },

    series: allSeries,
  };
};
