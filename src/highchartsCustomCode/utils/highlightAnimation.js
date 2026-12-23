import { highlightAnimationDuration } from '../../constants/chart';

export const fadeIn = (element, disableAnimation) => {
  if (!disableAnimation) {
    element
      .attr('opacity', 0)
      .animate({ opacity: 1 }, { duration: highlightAnimationDuration });
  }
};
