export const groupPointsByCategory = (series, categories) => {
  const categoryCodes = new Set(categories);

  const pointsByCategory = new Map();

  // Gather the bounding boxes of points for highlighted categories
  series.forEach((singleSeries) => {
    singleSeries.points.forEach((point) => {
      const customPointOptions = point.options.custom;
      const code = customPointOptions.categoryCodeLowercase;
      if (!categoryCodes.has(code)) {
        return;
      }

      let points = pointsByCategory.get(code);

      if (!points) {
        points = [];
        pointsByCategory.set(code, points);
      }

      points.push(point);
    });
  });

  return pointsByCategory;
};

export const getBoundingRectsByCategory = (pointsByCategory) => {
  const boundingRectsByCategory = new Map();

  // Determine bounding box
  pointsByCategory.forEach((points, category) => {
    let x1 = Infinity;
    let x2 = 0;
    let y1 = Infinity;
    let y2 = 0;

    points.forEach((point) => {
      if (!point.shapeArgs) {
        return;
      }

      const { x, y, width, height } = point.shapeArgs;
      const rightmost = x + width;
      const bottommost = y + height;
      if (x < x1) {
        x1 = x;
      }
      if (rightmost > x2) {
        x2 = rightmost;
      }
      if (y < y1) {
        y1 = y;
      }
      if (bottommost > y2) {
        y2 = bottommost;
      }
    });

    boundingRectsByCategory.set(category, { x1, x2, y1, y2 });
  });

  return boundingRectsByCategory;
};
