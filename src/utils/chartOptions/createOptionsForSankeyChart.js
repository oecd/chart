// @ts-check
import * as R from 'ramda';
import {
  animationConfig,
  chartSpacing,
  chartSpacingFullScreenAndExport,
} from '../../constants/chart';
import {
  fontFamilies,
  fontWeights,
  textElementTypes,
} from '../../constants/styling';
import { getBaselineOrHighlightColor } from '../chartUtilCommon';
import {
  addFromAndToColumns,
  createFromToPoints,
  rejectInvalidFromToPoints,
} from '../sankeyUtil';
import { calcMarginTopDefault, fontStyleForTextElement } from '../stylingUtil';
import { getReferenceLetter } from './getReferenceLetter';
import { referenceCssStyles } from './referenceSymbolStyles';

/**
 * @param {import("./getBaselineAndHighlightCodes").BaselineAndHighlightCodes} options
 */
export const createOptionsForSankeyChart = ({
  data,
  baselineCodes,
  highlightCodes,
  title = '',
  subtitle = '',
  colorPalette,
  matchingHighlightColors,
  fullscreenClose = null,
  isFullScreen = false,
  height,
  chartSize,
  disableAnimation = false,
  positionedPointAnnotations,
}) => {
  const series = R.compose(
    ({ data: seriesData, nodes }) => {
      const customizedSeriesData = seriesData.map((edge) => {
        const categoryCode = edge.from.toLowerCase();
        const seriesCode = edge.to.toLowerCase();

        const correspondingAnnotation = positionedPointAnnotations.find(
          (annotation) => {
            return (
              annotation.categoryCode === categoryCode &&
              annotation.seriesCode === seriesCode
            );
          },
        );

        const hasAnnotation = R.isNotNil(correspondingAnnotation);

        const referenceLetter = correspondingAnnotation
          ? getReferenceLetter(correspondingAnnotation.referenceIndex)
          : '';

        return {
          ...edge,
          dataLabels: hasAnnotation
            ? {
                useHTML: true,
                distance: 0,
                verticalAlign: 'middle',
                format: `<span style="${referenceCssStyles()}">${referenceLetter}</span>`,
              }
            : null,
        };
      });
      return { data: customizedSeriesData, nodes };
    },
    ({ data: seriesData, columnByNode }) => {
      const nodes = R.map(([code, column]) => {
        const label = R.propOr(code, R.toUpper(code), data.codeLabelMapping);
        const baselineOrHighlightColor = getBaselineOrHighlightColor(
          code,
          baselineCodes,
          highlightCodes,
          matchingHighlightColors,
        );

        const color = baselineOrHighlightColor || R.head(colorPalette);

        return {
          id: code,
          column,
          name: label,
          color,
          ...(R.isNil(baselineOrHighlightColor)
            ? {}
            : {
                dataLabels: {
                  style: {
                    fontFamily: fontFamilies.condensed,
                    fontWeight: fontWeights.extraBold,
                  },
                },
              }),
        };
      }, R.toPairs(columnByNode));
      return { data: seriesData, nodes };
    },
    R.evolve({
      data: R.compose(
        R.sortWith([
          R.ascend(R.prop('fromColumn')),
          R.ascend(R.prop('toColumn')),
        ]),
      ),
    }),
    addFromAndToColumns,
    rejectInvalidFromToPoints,
    createFromToPoints,
  )(data);

  return {
    chart: {
      marginTop: calcMarginTopDefault(title, subtitle, chartSize),
      height,
      animation: disableAnimation ? false : animationConfig,
      spacing: isFullScreen ? chartSpacingFullScreenAndExport : chartSpacing,
      events: {
        fullscreenClose,
      },
    },

    colors: [R.head(colorPalette)],

    plotOptions: {
      series: {
        animation: disableAnimation ? false : animationConfig,
      },
      sankey: {
        dataLabels: {
          style: fontStyleForTextElement(textElementTypes.legend, chartSize),
        },
      },
    },

    series: [
      {
        data: series.data,
        nodes: series.nodes,
        type: 'sankey',
      },
    ],
  };
};
