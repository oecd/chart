import * as R from 'ramda';

export const groupPointsByCategory = (series, categories) => {
  const pointsByCategory = new Map();

  // Gather the bounding boxes of points for highlighted categories
  R.forEach((singleSeries) => {
    R.forEach((point) => {
      const customPointOptions = point.options.custom;
      const code = customPointOptions.categoryCodeLowercase;
      if (!R.includes(code, categories)) {
        return;
      }

      pointsByCategory.set(
        code,
        R.append(point, pointsByCategory.get(code) || []),
      );
    }, singleSeries.points);
  }, series);

  return pointsByCategory;
};

export const getBoundingRectsByCategory = (pointsByCategory) => {
  const boundingRectsByCategory = new Map();

  // Determine bounding box
  R.forEach(([category, points]) => {
    const bounds = R.reduce(
      (acc, point) => {
        if (!point.shapeArgs) {
          return acc;
        }

        const { x, y, width, height } = point.shapeArgs;
        return {
          x1: x < acc.x1 ? x : acc.x1,
          x2: x + width > acc.x2 ? x + width : acc.x2,
          y1: y < acc.y1 ? y : acc.y1,
          y2: y + height > acc.y2 ? y + height : acc.y2,
        };
      },
      { x1: Infinity, x2: 0, y1: Infinity, y2: 0 },
      points,
    );
    boundingRectsByCategory.set(category, bounds);
  }, Array.from(pointsByCategory));

  return boundingRectsByCategory;
};
