import * as R from 'ramda';

export const parseCategories = (
  categories,
  areCategoriesDates,
  categoriesFrequency,
) =>
  R.map(
    (category) => ({
      ...category,
      parsedLabel: areCategoriesDates
        ? categoriesFrequency.tryParse(category.label).getTime()
        : category.label,
    }),
    categories,
  );
