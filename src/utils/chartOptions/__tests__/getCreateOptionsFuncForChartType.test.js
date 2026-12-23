// @ts-check
import { TinyColor } from '@ctrl/tinycolor';
import { describe, expect, test } from '@jest/globals';
import * as R from 'ramda';
import {
  annotationTypes,
  baselineColor,
  chartTypes,
  nonHighlightedOpacity,
} from '../../../constants/chart';
import { getCreateOptionsFuncForChartType } from '../getCreateOptionsFuncForChartType';
import { processAnnotations } from '../processAnnotations';

const data = {
  categories: R.map(
    (i) => ({ code: `category${i}`, label: `category${i}` }),
    R.times(R.identity, 5),
  ),
  series: R.map(
    (i) => ({
      code: `series${i}`,
      label: `series${i}`,
      data: R.map((v) => ({ value: v }), R.times(R.identity, 5)),
    }),
    R.times(R.identity, 5),
  ),
  otherDimensions: [],
  areCategoriesDates: false,
  areCategoriesNumbers: false,
  areSeriesDates: false,
  areSeriesNumbers: false,
  codeLabelMapping: R.concat(
    R.map((i) => [`CATEGORY${i}`, `category${i}`], R.times(R.identity, 5)),
    R.map((i) => [`SERIES${i}`, `series${i}`], R.times(R.identity, 5)),
  ),
};

const config = {
  chartType: chartTypes.line,
  data,
  baseline: '',
  highlight: '',
  colorPalette: [
    '#264042',
    '#3F5E60',
    '#587C7E',
    '#719B9C',
    '#8AB9B9',
    '#A3D7D7',
    '#9DEAE5',
  ],
  highlightColors: [
    '#E5DC89',
    '#F2C786',
    '#E5AB6E',
    '#D88F57',
    '#CB733F',
    '#BE5727',
    '#B13B10',
  ],
  highlightOutlineColors: [
    '#D1C12F',
    '#E79720',
    '#C97824',
    '#AC6127',
    '#924F27',
    '#853C1B',
    '#7B290B',
  ],
  annotations: [],
};

const smallerColorPalettes = [
  '#264042',
  '#2F5C60',
  '#719B9C',
  '#8DC2C3',
  '#9DEAE5',
];

describe('getCreateOptionsFuncForChartType', () => {
  describe('series colors', () => {
    test('should use the color palette in order', async () => {
      const createOptionsFunc = await getCreateOptionsFuncForChartType(
        chartTypes.line,
      );

      const options = createOptionsFunc(config);
      const seriesColors = R.map(R.prop('color'), options.series);

      expect(seriesColors).toEqual([
        config.colorPalette[0],
        config.colorPalette[1],
        config.colorPalette[2],
        config.colorPalette[3],
        config.colorPalette[4],
      ]);
    });

    test('should use the highlight color palette in order and baseline', async () => {
      const createOptionsFunc = await getCreateOptionsFuncForChartType(
        chartTypes.line,
      );

      const options = createOptionsFunc({
        ...config,
        baseline: 'series0|SERIES1',
        highlight: 'series2|SERIES3',
      });
      const seriesColors = R.map(R.prop('color'), options.series);

      expect(seriesColors).toEqual([
        baselineColor,
        baselineColor,
        config.highlightColors[0],
        config.highlightColors[1],
        new TinyColor(config.colorPalette[4])
          .setAlpha(nonHighlightedOpacity)
          .toString(),
      ]);
    });

    test('should use smallerColorPalettes', async () => {
      const createOptionsFunc = await getCreateOptionsFuncForChartType(
        chartTypes.line,
      );

      const options = createOptionsFunc({
        ...config,
        smallerColorPalettes: [smallerColorPalettes],
      });
      const seriesColors = R.map(R.prop('color'), options.series);

      expect(seriesColors).toEqual(smallerColorPalettes);
    });

    test('invalid indexes should be ignored for fixedColorIndexBySeries', async () => {
      const createOptionsFunc = await getCreateOptionsFuncForChartType(
        chartTypes.line,
      );

      const options = createOptionsFunc({
        ...config,
        fixedColorIndexBySeries: 'series0,0\nseries2,8\nseries3,aaa',
      });
      const seriesColors = R.map(R.prop('color'), options.series);

      expect(seriesColors).toEqual([
        config.colorPalette[0],
        config.colorPalette[1],
        config.colorPalette[2],
        config.colorPalette[3],
        config.colorPalette[4],
      ]);
    });

    test('should use fixedColorIndexBySeries and not smallerColorPalettes', async () => {
      const createOptionsFunc = await getCreateOptionsFuncForChartType(
        chartTypes.line,
      );

      const options = createOptionsFunc({
        ...config,
        smallerColorPalettes: [smallerColorPalettes],
        fixedColorIndexBySeries: 'series0,3\nseries2,5',
      });
      const seriesColors = R.map(R.prop('color'), options.series);

      expect(seriesColors).toEqual([
        config.colorPalette[2],
        config.colorPalette[1],
        config.colorPalette[4],
        config.colorPalette[5],
        config.colorPalette[6],
      ]);
    });

    test('fixedColorIndexBySeries should use categories for pie chart', async () => {
      const createOptionsFunc = await getCreateOptionsFuncForChartType(
        chartTypes.pie,
      );

      const options = createOptionsFunc({
        ...config,
        chartType: chartTypes.pie,
        fixedColorIndexBySeries: 'category0,3\ncategory2,5',
      });
      const seriesColors = R.map(R.prop('color'), options.series[0].data);

      expect(seriesColors).toEqual([
        config.colorPalette[2],
        config.colorPalette[1],
        config.colorPalette[4],
        config.colorPalette[5],
        config.colorPalette[6],
      ]);
    });
  });

  describe('point and band annotations', () => {
    /** @type {import('../annotation').PointAnnotation} */
    const pointAnnotation1 = {
      type: annotationTypes.point,
      seriesCode: 'series0',
      categoryCode: 'category0',
      label: 'Point annotation 1',
    };
    /** @type {import('../annotation').PointAnnotation} */
    const pointAnnotation2 = {
      type: annotationTypes.point,
      seriesCode: 'series1',
      categoryCode: 'category1',
      label: 'Point annotation 2',
    };

    /** @type {import('../annotation').BandAnnotation} */
    const bandAnnotationReferenced = {
      type: annotationTypes.band,
      fromCategoryCode: 'category1',
      toCategoryCode: 'category2',
      label: 'Band annotation',
      showLabelInline: false,
    };

    /** @type {import('../annotation').BandAnnotation} */
    const bandAnnotationInline = {
      type: annotationTypes.band,
      fromCategoryCode: 'category3',
      toCategoryCode: 'category4',
      label: 'Band annotation inline',
      showLabelInline: true,
    };

    test('bar chart', async () => {
      const createOptionsFunc = await getCreateOptionsFuncForChartType(
        chartTypes.bar,
      );

      /** @type {import('../annotation').Annotation[]} */
      const annotations = [
        pointAnnotation1,
        pointAnnotation2,
        bandAnnotationReferenced,
        bandAnnotationInline,
      ];

      const options = createOptionsFunc({
        ...config,
        chartType: chartTypes.bar,
        annotations,
      });

      expect(options.series[0].data[0]).toMatchObject({
        dataLabels: {
          enabled: true,
          format: expect.stringMatching(/<span[^>]+>A<\/span>/),
        },
      });

      expect(options.series[0].data[1]).toMatchObject({ dataLabels: null });

      expect(options.series[1].data[0]).toMatchObject({ dataLabels: null });

      expect(options.series[1].data[1]).toMatchObject({
        dataLabels: {
          enabled: true,
          format: expect.stringMatching(/<span[^>]+>B<\/span>/),
        },
      });

      expect(options.xAxis.plotBands).toHaveLength(2);

      expect(options.xAxis.plotBands[0]).toMatchObject({
        from: 0.5,
        to: 2.5,
        label: { text: expect.stringMatching(/<span[^>]+>C<\/span>/) },
      });

      expect(options.xAxis.plotBands[1]).toMatchObject({
        from: 2.5,
        to: 4.5,
        label: { text: expect.stringContaining(bandAnnotationInline.label) },
      });
    });

    const annotations = [
      pointAnnotation1,
      pointAnnotation2,
      bandAnnotationReferenced,
      bandAnnotationInline,
    ];
    const processChartAnnotations = (chartType) =>
      processAnnotations(chartType, data, annotations);

    const pointAnnotationExpectations = [
      {
        chartType: chartTypes.line,
        expected: {
          enabled: true,
          useHTML: true,
          allowOverlap: true,
          verticalAlign: 'bottom',
          align: 'middle',
          y: -10,
          format: expect.stringMatching(/<span[^>]+>A<\/span>/),
        },
      },
      {
        chartType: chartTypes.bar,
        expected: {
          enabled: true,
          useHTML: true,
          allowOverlap: true,
          verticalAlign: 'bottom',
          align: 'center',
          format: expect.stringMatching(/<span[^>]+>A<\/span>/),
        },
      },
      {
        chartType: chartTypes.row,
        expected: {
          enabled: true,
          useHTML: true,
          allowOverlap: true,
          verticalAlign: 'middle',
          align: 'left',
          format: expect.stringMatching(/<span[^>]+>A<\/span>/),
        },
      },
      ...R.map(
        (chartType) => ({
          chartType,
          expected: {
            enabled: true,
            useHTML: true,
            allowOverlap: true,
            inside: true,
            align: 'center',
            verticalAlign: 'middle',
            distance: 0,
            y: 5,
            format: expect.stringMatching(/<span[^>]+>A<\/span>/),
          },
        }),
        [chartTypes.stackedBar, chartTypes.stackedRow, chartTypes.stackedArea],
      ),
      ...R.map(
        (chartType) => ({
          chartType,
          expected: {
            enabled: true,
            useHTML: true,
            allowOverlap: true,
            verticalAlign: 'middle',
            align: 'left',
            x: 10,
            y: 0,
            distance: 0,
            format: expect.stringMatching(/<span[^>]+>A<\/span>/),
          },
        }),
        [chartTypes.symbol, chartTypes.symbolMinMax, chartTypes.scatter],
      ),
      {
        chartType: chartTypes.radar,
        expected: {
          enabled: true,
          useHTML: true,
          align: 'center',
          verticalAlign: 'middle',
          format: expect.stringMatching(/<span[^>]+>A<\/span>/),
        },
      },
      {
        chartType: chartTypes.pie,
        expected: {
          enabled: true,
          useHTML: true,
          distance: '-50%',
          allowOverlap: true,
          verticalAlign: 'middle',
          align: 'left',
          format: expect.stringMatching(/<span[^>]+>A<\/span>/),
        },
      },
      {
        chartType: chartTypes.sankey,
        expected: {
          allowOverlap: true,
          useHTML: true,
          distance: 0,
          verticalAlign: 'middle',
          format: expect.stringMatching(/<span[^>]+>B<\/span>/),
        },
      },
      {
        chartType: chartTypes.map,
        expected: {
          enabled: true,
          useHTML: true,
          allowOverlap: true,
          distance: 0,
          x: 0,
          y: 0,
          format: expect.stringMatching(/<span[^>]+>A<\/span>/),
        },
      },
    ];

    const getPointAnnotationOptions = (options, chartType) => {
      if (chartType === chartTypes.line || chartType === chartTypes.pie) {
        return R.nth(
          1,
          R.path(['series', 0, 'data', 0, 'dataLabels'], options),
        );
      }

      if (chartType === chartTypes.map) {
        return R.path(['series', 1, 'data', 0, 'dataLabels'], options);
      }

      if (chartType === chartTypes.sankey) {
        return R.find(
          (edge) => edge.from === 'category1' && edge.to === 'series1',
          R.path(['series', 0, 'data'], options),
        ).dataLabels;
      }

      return R.path(['series', 0, 'data', 0, 'dataLabels'], options);
    };

    test.each(pointAnnotationExpectations)(
      '$chartType point annotation configuration',
      async ({ chartType, expected }) => {
        const createOptionsFunc =
          await getCreateOptionsFuncForChartType(chartType);
        const options = createOptionsFunc({
          ...config,
          chartType,
          annotations: processChartAnnotations(chartType),
        });

        expect(getPointAnnotationOptions(options, chartType)).toMatchObject(
          expected,
        );
      },
    );

    const referencedBandLabel = expect.stringMatching(/<span[^>]+>C<\/span>/);
    const inlineBandLabel = expect.stringContaining(bandAnnotationInline.label);

    const bandAnnotationExpectations = [
      ...R.map(
        (chartType) => ({
          chartType,
          expectedBandCount: 2,
          expectedLabels: [referencedBandLabel, inlineBandLabel],
        }),
        [
          chartTypes.line,
          chartTypes.bar,
          chartTypes.stackedBar,
          chartTypes.stackedArea,
          chartTypes.symbol,
          chartTypes.symbolMinMax,
          chartTypes.scatter,
        ],
      ),
      ...R.map(
        (chartType) => ({
          chartType,
          expectedBandCount: 2,
          expectedLabels: [
            referencedBandLabel,
            expect.stringMatching(/<span[^>]+>D<\/span>/),
          ],
        }),
        [chartTypes.row, chartTypes.stackedRow],
      ),
      ...R.map(
        (chartType) => ({
          chartType,
          expectedBandCount: 0,
          expectedLabels: [],
        }),
        [chartTypes.radar, chartTypes.pie, chartTypes.sankey, chartTypes.map],
      ),
    ];

    test.each(bandAnnotationExpectations)(
      '$chartType band annotation configuration',
      async ({ chartType, expectedBandCount, expectedLabels }) => {
        const createOptionsFunc =
          await getCreateOptionsFuncForChartType(chartType);
        const processedAnnotations = processChartAnnotations(chartType);
        const options = createOptionsFunc({
          ...config,
          chartType,
          annotations: processedAnnotations,
        });
        const plotBands = R.pathOr([], ['xAxis', 'plotBands'], options);

        expect(
          R.filter(
            R.propEq(annotationTypes.band, 'type'),
            processedAnnotations,
          ),
        ).toHaveLength(expectedBandCount);
        expect(R.map(R.path(['label', 'text']), plotBands)).toEqual(
          expectedLabels,
        );
      },
    );
  });
});
