import * as R from 'ramda';

const getCodeAndLabelLowercase = (s) => [R.toLower(s.label), R.toLower(s.code)];
const getLowercaseCode = R.compose(R.toLower, R.prop('code'));

export const getIdentifyCodeOrLabel = (series, categories) => {
  const seriesCodes = new Set(R.map(getLowercaseCode, series));
  const seriesCodesByLabel = new Map(R.map(getCodeAndLabelLowercase, series));
  const categoryCodes = new Set(R.map(getLowercaseCode, categories));
  const categoryCodesByLabel = new Map(
    R.map(getCodeAndLabelLowercase, categories),
  );

  return R.memoizeWith(
    (codeOrLabel, knownType) => `${codeOrLabel}/${knownType}`,

    (codeOrLabel, knownType = 'unknown') => {
      const codeOrLabelLowercase = R.compose(R.toLower, R.trim)(codeOrLabel);

      if (knownType === 'unknown' || knownType === 'series') {
        // Is it a series code?
        if (seriesCodes.has(codeOrLabelLowercase)) {
          return { type: 'series', code: codeOrLabelLowercase };
        }

        // Is it a series label?
        const seriesCode = seriesCodesByLabel.get(codeOrLabelLowercase);
        if (seriesCode) {
          return { type: 'series', code: seriesCode };
        }
      }

      if (knownType === 'unknown' || knownType === 'category') {
        // Is it a category code?
        if (categoryCodes.has(codeOrLabelLowercase)) {
          return { type: 'category', code: codeOrLabelLowercase };
        }

        // Is it a category label?
        const categoryCode = categoryCodesByLabel.get(codeOrLabelLowercase);
        if (categoryCode) {
          return { type: 'category', code: categoryCode };
        }
      }

      return undefined;
    },
  );
};
