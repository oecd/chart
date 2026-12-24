import * as chartConstant from './constants/chart';
import * as paletteConstant from './constants/palette';
import * as chartErrorMessages from './constants/chartErrorMessages';
import * as configUtil from './utils/configUtil';
import * as csvUtil from './utils/csvUtil';
import * as sdmxJsonUtil from './utils/sdmxJsonUtil';
import * as chartUtil from './utils/chartUtil';
import * as dateUtil from './utils/dateUtil';
import * as paletteUtil from './utils/paletteUtil';
import * as stylingUtil from './utils/stylingUtil';
import * as stylingConstant from './constants/styling';
import {
  processAnnotations,
  createAnnotationsText,
} from './utils/chartOptions/annotationUtil';
import { getCreateOptionsFuncForChartType } from './utils/chartOptions/getCreateOptionsFuncForChartType';
import { deepMergeUserOptionsWithDefaultOptions } from './utils/chartOptions/deepMergeUserOptionsWithDefaultOptions';

const chartOptionsUtil = {
  getCreateOptionsFuncForChartType,
  deepMergeUserOptionsWithDefaultOptions,
  processAnnotations,
  createAnnotationsText,
};

export { default as Spinner } from './components/Spinner';
export {
  chartConstant,
  paletteConstant,
  configUtil,
  csvUtil,
  sdmxJsonUtil,
  chartUtil,
  dateUtil,
  chartErrorMessages,
  paletteUtil,
  chartOptionsUtil,
  stylingUtil,
  stylingConstant,
};
