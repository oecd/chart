import * as R from 'ramda';

export const parseCategories = (
  categories,
  areCategoriesDates,
  categoriesFrequency,
) =>
  R.map(
    (category) =>
      R.assoc(
        'parsedLabel',
        areCategoriesDates
          ? categoriesFrequency.tryParse(category.label).getTime()
          : category.label,
        category,
      ),
    categories,
  );
