import * as R from 'ramda';

import { codeOrLabelEquals } from '../configUtil';
import { getIdentifyCodeOrLabel } from './getIdentifyCodeOrLabel';

export const getBaselineAndHighlightCodes = (data, baseline, highlight) => {
  const seriesAndCategories = R.concat(data.series, data.categories);
  const baselineEntities = R.filter(
    (series) => R.any(codeOrLabelEquals(series), baseline),
    seriesAndCategories,
  );
  const getLowercaseCode = R.compose(R.toLower, R.prop('code'));
  const baselineCodes = R.map(getLowercaseCode, baselineEntities);

  // Determine series and category codes while preserving the original order
  const seriesCodes = new Set(R.map(getLowercaseCode, data.series));
  const categoryCodes = new Set(R.map(getLowercaseCode, data.categories));

  const identify = getIdentifyCodeOrLabel(data.series, data.categories);

  // List of highlight codes.
  // This is different from `highlight` which might contain codes *or* labels
  // whether or not they are in the data.

  const { highlightCodes, highlightSeriesCodes, highlightCategoryCodes } =
    R.reduce(
      (acc, codeOrLabel) => {
        const result = identify(codeOrLabel);

        if (!result) {
          return acc;
        }
        const { type, code } = result;

        if (type === 'series') {
          return R.evolve(
            {
              highlightCodes: R.append(code),
              highlightSeriesCodes: R.append(code),
            },
            acc,
          );
        }

        if (type === 'category') {
          return R.evolve(
            {
              highlightCodes: R.append(code),
              highlightCategoryCodes: R.append(code),
            },
            acc,
          );
        }
        return acc;
      },
      {
        highlightCodes: [],
        highlightSeriesCodes: [],
        highlightCategoryCodes: [],
      },
      highlight,
    );

  return {
    seriesCodes,
    categoryCodes,
    baselineCodes,
    highlightCodes,
    highlightSeriesCodes,
    highlightCategoryCodes,
  };
};
