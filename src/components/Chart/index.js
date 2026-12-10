import { useMemo } from 'react';
import PropTypes from 'prop-types';
import { LazyLoadComponent } from 'react-lazy-load-image-component';
import * as R from 'ramda';

import Component from './Component';
import { possibleVariables, isCastableToNumber } from '../../utils/configUtil';
import CenteredContainer from '../CenteredContainer';
import ChartErrorBoundary from '../ChartErrorBoundary';
import { errorMessages } from '../../constants/chartErrorMessages';
import { fontColors, fontFamilies } from '../../constants/styling';

const textPropIsEqualToTrue = (textProp) =>
  textProp === true || textProp === 'true' || textProp === '';

const getFallbackErrorMessage = (hideBorder) => (
  <CenteredContainer
    className={`cb-container ${hideBorder ? 'cb-hide-border' : ''}`}
  >
    <div
      className="cb-chart"
      style={{
        fontFamily: fontFamilies.normal,
        color: fontColors.normal,
      }}
    >
      {errorMessages.generic.getLabel()}
    </div>
  </CenteredContainer>
);

const Chart = ({
  width = null,
  height = null,
  lazyLoad = true,
  displayActionButton = false,
  hideTitle = false,
  hideSubtitle = false,
  hideNote = false,
  hideSource = false,
  hideToolbox = false,
  hideXAxisLabels = false,
  hideYAxisLabels = false,
  hideLegend = false,
  hideBorder = false,
  ...otherProps
}) => {
  const finalWidth = useMemo(
    () => (isCastableToNumber(width) ? Number(width) : width),
    [width],
  );

  const finalHeight = useMemo(
    () => (isCastableToNumber(height) ? Number(height) : null),
    [height],
  );

  const finalDisplayActionButton = useMemo(
    () =>
      displayActionButton === true ||
      displayActionButton === 'true' ||
      displayActionButton === '',
    [displayActionButton],
  );

  const finalHideTitle = useMemo(
    () => textPropIsEqualToTrue(hideTitle),
    [hideTitle],
  );

  const finalHideSubtitle = useMemo(
    () => textPropIsEqualToTrue(hideSubtitle),
    [hideSubtitle],
  );

  const finalHideNote = useMemo(
    () => textPropIsEqualToTrue(hideNote),
    [hideNote],
  );

  const finalHideSource = useMemo(
    () => textPropIsEqualToTrue(hideSource),
    [hideSource],
  );

  const finalHideToolbox = useMemo(
    () => textPropIsEqualToTrue(hideToolbox),
    [hideToolbox],
  );

  const finalHideXAxisLabels = useMemo(
    () => textPropIsEqualToTrue(hideXAxisLabels),
    [hideXAxisLabels],
  );

  const finalHideYAxisLabels = useMemo(
    () => textPropIsEqualToTrue(hideYAxisLabels),
    [hideYAxisLabels],
  );

  const finalHideLegend = useMemo(
    () => textPropIsEqualToTrue(hideLegend),
    [hideLegend],
  );

  const finalHideBorder = useMemo(
    () => textPropIsEqualToTrue(hideBorder),
    [hideBorder],
  );

  if (lazyLoad === false || lazyLoad === 'false') {
    return (
      <ChartErrorBoundary fallback={getFallbackErrorMessage(finalHideBorder)}>
        <Component
          {...otherProps}
          width={finalWidth}
          height={finalHeight}
          displayActionButton={finalDisplayActionButton}
          hideTitle={finalHideTitle}
          hideSubtitle={finalHideSubtitle}
          hideNote={finalHideNote}
          hideSource={finalHideSource}
          hideToolbox={finalHideToolbox}
          hideBorder={finalHideBorder}
          // these props can also be part of the chart config
          // so we don't want to override them unless explicitly set to true
          {...(finalHideXAxisLabels ? { hideXAxisLabels: true } : {})}
          {...(finalHideYAxisLabels ? { hideYAxisLabels: true } : {})}
          {...(finalHideLegend ? { hideLegend: true } : {})}
        />
      </ChartErrorBoundary>
    );
  }

  return (
    <ChartErrorBoundary fallback={getFallbackErrorMessage(finalHideBorder)}>
      <LazyLoadComponent
        placeholder={
          <div
            style={
              finalHeight ? { minHeight: finalHeight } : { height: '100%' }
            }
          />
        }
      >
        <Component
          {...otherProps}
          width={finalWidth}
          height={finalHeight}
          displayActionButton={finalDisplayActionButton}
          hideTitle={finalHideTitle}
          hideSubtitle={finalHideSubtitle}
          hideNote={finalHideNote}
          hideSource={finalHideSource}
          hideToolbox={finalHideToolbox}
          hideBorder={finalHideBorder}
          // these props can also be part of the chart config
          // so we don't want to override them unless explicitly set to true
          {...(finalHideXAxisLabels ? { hideXAxisLabels: true } : {})}
          {...(finalHideYAxisLabels ? { hideYAxisLabels: true } : {})}
          {...(finalHideLegend ? { hideLegend: true } : {})}
        />
      </LazyLoadComponent>
    </ChartErrorBoundary>
  );
};

Chart.propTypes = {
  chartId: PropTypes.string.isRequired,
  ...R.fromPairs(
    R.map((varName) => [varName, PropTypes.string], possibleVariables),
  ),
  width: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  height: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  lazyLoad: PropTypes.oneOfType([PropTypes.bool, PropTypes.string]),
  language: PropTypes.string,
  displayActionButton: PropTypes.oneOfType([PropTypes.bool, PropTypes.string]),
  actionButtonLabel: PropTypes.string,
  hideTitle: PropTypes.bool,
  hideSubtitle: PropTypes.bool,
  hideNote: PropTypes.bool,
  hideSource: PropTypes.bool,
  hideToolbox: PropTypes.bool,
  hideXAxisLabels: PropTypes.bool,
  hideYAxisLabels: PropTypes.bool,
  hideLegend: PropTypes.bool,
  hideBorder: PropTypes.bool,
  tooltipContainerId: PropTypes.string,
};

export default Chart;
