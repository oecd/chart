//  @ts-check
import * as R from 'ramda';
import { chartTypes } from '../../constants/chart';
import { getReferenceLetter } from './getReferenceLetter';
import { referenceCssStyles } from './referenceSymbolStyles';

/**
 * The distance the reference symbol keeps from its data point
 */
const distance = 10;

/**
 * @typedef {typeof chartTypes[keyof typeof chartTypes] | 'default'} ChartTypesKey
 */

/**
 * @typedef {(
 *   annotation: import('./annotation').PositionedPointAnnotation,
 *   options: { onlyOneSeries: boolean; index: number; maxLength: number; }
 * ) => import('highcharts').AnnotationsLabelOptions} PositioningFunc
 */

/** @type {PositioningFunc} */
const defaultPositioningFunc = () => {
  return {
    align: 'left',
    verticalAlign: 'middle',
    x: 0,
    y: 0,
  };
};

/**
 * @type {{ [key in ChartTypesKey]?: PositioningFunc }}
 */
const positioningForChartType = {
  [chartTypes.line]: () => {
    return {
      align: 'center',
      verticalAlign: 'bottom',
      x: 0,
      y: -1 * distance,
    };
  },
  [chartTypes.bar]: () => {
    return {
      align: 'center',
      verticalAlign: 'bottom',
      x: 0,
      y: -1 * distance,
    };
  },
  [chartTypes.row]: () => {
    return {
      align: 'left',
      verticalAlign: 'middle',
      x: distance,
      y: 0,
    };
  },
  [chartTypes.stackedBar]: () => {
    return {
      align: 'center',
      verticalAlign: 'middle',
      x: 0,
      y: 0,
    };
  },
  [chartTypes.stackedRow]: () => {
    return {
      align: 'center',
      verticalAlign: 'middle',
      x: 0,
      y: 0,
    };
  },
  [chartTypes.stackedArea]: () => {
    return {
      align: 'center',
      verticalAlign: 'bottom',
      x: 0,
      y: -distance,
    };
  },
  [chartTypes.symbol]: (_, { onlyOneSeries }) => {
    return onlyOneSeries
      ? {
          align: 'center',
          verticalAlign: 'bottom',
          x: 0,
          y: -distance,
        }
      : {
          align: 'left',
          verticalAlign: 'middle',
          x: distance,
          y: 0,
        };
  },
  [chartTypes.scatter]: (_, { onlyOneSeries }) => {
    return onlyOneSeries
      ? {
          align: 'center',
          verticalAlign: 'bottom',
          x: 0,
          y: -distance,
        }
      : {
          align: 'left',
          verticalAlign: 'middle',
          x: distance,
          y: 0,
        };
  },
  [chartTypes.radar]: (annotation, { index, maxLength }) => {
    const step = 360 / maxLength;
    const halfstep = step / 2;
    const angle = (index * step + halfstep + 270) % 360; // Mathematical and Highcharts starting angle are different, hence the added 270°
    const radians = (angle * Math.PI) / 180;
    const hypothenuse = 15;
    let x = hypothenuse * Math.cos(radians);
    let y = hypothenuse * Math.sin(radians);
    return {
      align: 'center',
      verticalAlign: 'middle',
      x,
      y,
    };
  },
};

/**
 * @param {{
 * positionedPointAnnotations: import('./annotation').PositionedPointAnnotation[],
 * chartType: typeof chartTypes[keyof typeof chartTypes] | 'default',
 * data: {
 *   series: { code: string }[];
 *   categories: { code: string }[];
 * }
 * }} options
 */
export const createAnnotationPointsForChartType = ({
  positionedPointAnnotations,
  chartType,
  data,
}) => {
  console.log('data', data);
  const onlyOneSeries = data.series.length === 1;
  const positioningFunc =
    positioningForChartType[chartType] ?? defaultPositioningFunc;

  /** @type {Map<string, number>} */
  const categoryCodeToIndex = new Map(
    data.categories.map(({ code }, index) => [code.toLowerCase(), index]),
  );

  const points = positionedPointAnnotations
    .map((annotation) => {
      const referenceLetter = getReferenceLetter(annotation.referenceIndex);
      const categoryIndex = categoryCodeToIndex.get(annotation.categoryCode);
      if (categoryIndex === undefined) return;
      const point =
        chartType === chartTypes.radar
          ? annotation.point
          : {
              x: annotation.x,
              y: annotation.y,
              xAxis: 0,
              yAxis: 0,
            };
      return {
        text: `<span style="${referenceCssStyles()}">${referenceLetter}</span>`,
        point: point,
        ...positioningFunc(annotation, {
          onlyOneSeries,
          index: categoryIndex,
          maxLength: data.categories.length,
        }),
      };
    })
    .filter(R.isNotNil);

  /** @type {import("highcharts").AnnotationsOptions[]} */
  const result = [
    {
      labelOptions: {
        useHTML: true,
        shape: 'rect',
        backgroundColor: 'transparent',
        borderWidth: 0,
        padding: 0,
        distance: 0,
        allowOverlap: true,
      },
      draggable: '',
      labels: points,
    },
  ];
  return result;
};
