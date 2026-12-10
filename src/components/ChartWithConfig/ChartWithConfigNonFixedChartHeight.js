import { useMemo } from 'react';
import PropTypes from 'prop-types';
import { useResizeDetector } from 'react-resize-detector';
import * as R from 'ramda';

import HighchartsChart from '../HighchartsChart';
import { isNilOrEmpty } from '../../utils/ramdaUtil';
import Controls from '../Controls';
import { calcChartSize } from '../../utils/stylingUtil';
import { minChartHeightForControlsDisplay } from '../../constants/chart';
import ChartSizeContext from '../../contexts/ChartSizeContext';
import { fontColors, fontFamilies } from '../../constants/styling';
import useIsFontLoaded from '../../hook/useIsFontLoaded';

const ChartWithConfigNonFixedChartHeight = ({
  width = null,
  vars,
  changeVar,
  controls,
  getControlsWithAvailability,
  codeLabelMappingForControls,
  noDataForControls,
  controlIdForWhichDataLoadingIsPending,
  setControlIdForWhichDataLoadingIsPending,
  onDataReady,
  hideControls = false,
  hideBorder,
  lang,
  ...otherProps
}) => {
  const {
    width: fullContainerWidth,
    height: fullContainerHeight,
    ref: fullContainerRef,
  } = useResizeDetector();

  const { height: controlsAutoSizerHeight, ref: controlsRef } =
    useResizeDetector();

  const finalChartHeight = useMemo(() => {
    if (!fullContainerHeight) {
      return null;
    }
    if (
      fullContainerHeight - controlsAutoSizerHeight >
      minChartHeightForControlsDisplay
    ) {
      return fullContainerHeight - controlsAutoSizerHeight;
    }
    return fullContainerHeight;
  }, [fullContainerHeight, controlsAutoSizerHeight]);

  const chartSize = useMemo(
    () => calcChartSize(fullContainerWidth, fullContainerHeight),
    [fullContainerWidth, fullContainerHeight],
  );

  const isFontLoaded = useIsFontLoaded();

  const isThereControlsToDisplay = !isNilOrEmpty(controls) && !hideControls;

  const controlsAreVisible =
    finalChartHeight && fullContainerHeight !== finalChartHeight;

  return (
    <ChartSizeContext value={chartSize}>
      <div
        ref={fullContainerRef}
        className={`cb-container ${hideBorder ? 'cb-hide-border' : ''}`}
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: width || '100%',
          height: '100%',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '0px',
            height: '0px',
            overflow: 'visible',
          }}
        >
          {finalChartHeight &&
            (!isThereControlsToDisplay ||
              (isThereControlsToDisplay && controlsAutoSizerHeight > 0)) && (
              <div
                className={isFontLoaded ? 'cb-font-loaded' : ''}
                style={{
                  fontFamily: fontFamilies.normal,
                  color: fontColors.normal,
                  width: fullContainerWidth,
                  height: finalChartHeight,
                }}
              >
                <HighchartsChart
                  width={fullContainerWidth}
                  height={finalChartHeight}
                  vars={vars}
                  lang={lang}
                  onDataReady={onDataReady}
                  getControlsWithAvailability={getControlsWithAvailability}
                  isFixedChartHeight={false}
                  isThereControlsToDisplay={
                    isThereControlsToDisplay && controlsAreVisible
                  }
                  isControlPanelOpened
                  setIsControlPanelOpened={null}
                  hideBorder={hideBorder}
                  {...R.omit(['height'], otherProps)}
                />
              </div>
            )}
        </div>
        <div
          ref={controlsRef}
          style={{
            position: 'relative',
            top: controlsAreVisible ? finalChartHeight : '-1000px',
            visibility: controlsAreVisible ? 'visible' : 'hidden',
          }}
        >
          {isThereControlsToDisplay && chartSize && (
            <Controls
              controls={controls}
              vars={vars}
              changeVar={changeVar}
              codeLabelMapping={codeLabelMappingForControls}
              noData={noDataForControls}
              controlIdForWhichDataLoadingIsPending={
                controlIdForWhichDataLoadingIsPending
              }
              onControlChange={setControlIdForWhichDataLoadingIsPending}
              lang={lang}
            />
          )}
        </div>
      </div>
    </ChartSizeContext>
  );
};

ChartWithConfigNonFixedChartHeight.propTypes = {
  width: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  vars: PropTypes.object.isRequired,
  changeVar: PropTypes.func.isRequired,
  controls: PropTypes.array.isRequired,
  getControlsWithAvailability: PropTypes.func.isRequired,
  codeLabelMappingForControls: PropTypes.object.isRequired,
  noDataForControls: PropTypes.bool.isRequired,
  controlIdForWhichDataLoadingIsPending: PropTypes.string.isRequired,
  setControlIdForWhichDataLoadingIsPending: PropTypes.func.isRequired,
  onDataReady: PropTypes.func.isRequired,
  hideControls: PropTypes.bool,
  hideBorder: PropTypes.bool.isRequired,
  lang: PropTypes.string.isRequired,
};

export default ChartWithConfigNonFixedChartHeight;
