import * as R from 'ramda';

export const getSmallerPalette = (list, fullPalette, smallerPalettes) => {
  if (!smallerPalettes) {
    return fullPalette;
  }

  return (
    R.find(R.propEq(list.length, 'length'), smallerPalettes) || fullPalette
  );
};
