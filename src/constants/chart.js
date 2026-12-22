// @ts-check
/*global process*/

export const chartTypes = /** @type {const} */ ({
  line: 'Line',
  bar: 'Bar',
  row: 'Row',
  stackedBar: 'StackedBar',
  stackedRow: 'StackedRow',
  stackedArea: 'StackedArea',
  map: 'Map',
  symbol: 'Symbol',
  symbolMinMax: 'SymbolMinMax',
  scatter: 'Scatter',
  radar: 'Radar',
  pie: 'Pie',
  sankey: 'Sankey',
});

export const chartTypesForWhichXAxisIsAlwaysTreatedAsCategories = [
  chartTypes.map,
  chartTypes.pie,
  chartTypes.stackedBar,
  chartTypes.stackedRow,
  chartTypes.radar,
  chartTypes.sankey,
];

export const stackingOptions = /** @type {const} */ ({
  percent: { value: 'percent', label: 'Percent' },
  normal: { value: 'normal', label: 'Normal' },
});

export const dataSourceTypes = {
  csv: { value: 'csv', label: 'CSV' },
  dotStat: { value: 'dotStat', label: '.Stat' },
  dotStatSnapshot: { value: 'dotStatSnapshot', label: '.Stat snapshot' },
};

export const sortByOptions = {
  none: { value: 'none', label: 'None (data order)' },
  categoriesLabel: { value: 'categoriesLabel', label: 'Categories label' },
  categoriesCode: { value: 'categoriesCode', label: 'Categories code' },
  seriesValue: { value: 'seriesValue', label: 'Series value' },
  allSeriesValue: { value: 'allSeriesValue', label: 'Sum of all series value' },
};

export const sortOrderOptions = {
  asc: { value: 'asc', label: 'Ascending' },
  desc: { value: 'desc', label: 'Descending' },
};

export const selectControlSortByOptions = {
  none: { value: 'none', label: 'None (options order)' },
  label: { value: 'label', label: 'Label' },
};

export const mapTypes = {
  normal: { value: 'normal', label: 'Choropleth' },
  bubble: { value: 'bubble', label: 'Bubble' },
  point: { value: 'point', label: 'Point' },
};

export const controlTypes = {
  timeSlider: { value: 'timeSlider', label: 'Time slider' },
  select: { value: 'select', label: 'Variable select' },
  selectChart: { value: 'selectChart', label: 'Chart select' },
  reusableControl: { value: 'reusableControl', label: 'Reusable control' },
  missingReusableControl: {
    value: 'missingReusableControl',
    label: 'Missing reusable control',
  },
};

export const frequencyTypes = {
  quinquennial: {
    value: 'quinquennial',
    label: 'Quinquennial',
    dotStatId: 'A5',
  },
  yearly: {
    value: 'yearly',
    label: 'Yearly',
    dotStatId: 'A',
  },
  quarterly: {
    value: 'quarterly',
    label: 'Quarterly',
    dotStatId: 'Q',
  },
  monthly: {
    value: 'monthly',
    label: 'Monthly',
    dotStatId: 'M',
  },
};

export const decimalPointTypes = {
  point: { value: '.', label: 'Point' },
  comma: { value: ',', label: 'Comma' },
};

const chartBuilderApiUrlOverride =
  typeof __CHART_BUILDER_API_URL_OVERRIDE !== 'undefined'
    ? // eslint-disable-next-line no-undef
      __CHART_BUILDER_API_URL_OVERRIDE
    : null;

export const apiUrl =
  chartBuilderApiUrlOverride ||
  process.env.NEXT_PUBLIC_CHART_LIB_API_URL ||
  process.env.API_URL ||
  'https://oecdch.art';

export const debugInfoTypes = {
  dotStatInfo: 'dotStatInfo',
  tooManyDataPoint: 'tooManyDataPoint',
  empty: 'empty',
};

export const maxSupprortedNumberOfDataPoint = 15000;

export const minChartHeightForControlsDisplay = 280;

export const chartSpacing = [0, 2, 10, 2];
export const chartSpacingFullScreenAndExport = [20, 20, 40, 20];
export const chartSpacingNoCreditExport = 20;

export const baselineColor = '#156DF9';

export const defaultExportSize = { width: 1024, height: 768 };

export const chartSizes = {
  small: 'small',
  medium: 'medium',
  large: 'large',
};

/**
 * Opacity of non-highlighted chart markers in case there are any highlights
 */
export const nonHighlightedOpacity = 0.5;

export const highlightAnimationDuration = 250;

export const animationConfig = {
  duration: 800,
};

export const annotationTypes = {
  band: 'band',
  point: 'point',
};
