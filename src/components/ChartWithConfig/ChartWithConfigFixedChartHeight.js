import { useMemo, useState } from 'react';
import { useResizeDetector } from 'react-resize-detector';
import PropTypes from 'prop-types';

import HighchartsChart from '../HighchartsChart';
import { isNilOrEmpty } from '../../utils/ramdaUtil';
import Controls from '../Controls';
import { calcChartSize } from '../../utils/stylingUtil';
import ChartSizeContext from '../../contexts/ChartSizeContext';
import { fontColors, fontFamilies } from '../../constants/styling';
import useIsFontLoaded from '../../hook/useIsFontLoaded';

const ChartWithConfigFixedChartHeight = ({
  width = null,
  height,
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
    width: containerMinWidth,
    height: containerMinHeight,
    ref: containerRef,
  } = useResizeDetector();

  const chartSize = useMemo(
    () => calcChartSize(containerMinWidth, containerMinHeight),
    [containerMinWidth, containerMinHeight],
  );

  const isFontLoaded = useIsFontLoaded();

  const isThereControlsToDisplay = !isNilOrEmpty(controls) && !hideControls;

  const [isControlPanelOpened, setIsControlPanelOpened] = useState(true);

  return (
    <ChartSizeContext value={chartSize}>
      <div
        className={`cb-container ${hideBorder ? 'cb-hide-border' : ''}`}
        style={{ width: '100%', maxWidth: width || '100%', height: 'unset' }}
      >
        <div
          ref={containerRef}
          style={{
            position: 'relative',
            width: '100%',
            // subtract 2 to account for borders
            height: height - 2,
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
            {containerMinHeight && (
              <div
                className={isFontLoaded ? 'cb-font-loaded' : ''}
                style={{
                  fontFamily: fontFamilies.normal,
                  color: fontColors.normal,
                  width: containerMinWidth,
                  height: containerMinHeight,
                }}
              >
                <HighchartsChart
                  width={containerMinWidth}
                  height={containerMinHeight}
                  vars={vars}
                  lang={lang}
                  onDataReady={onDataReady}
                  getControlsWithAvailability={getControlsWithAvailability}
                  isFixedChartHeight
                  isThereControlsToDisplay={isThereControlsToDisplay}
                  isControlPanelOpened={isControlPanelOpened}
                  setIsControlPanelOpened={setIsControlPanelOpened}
                  hideBorder={hideBorder}
                  {...otherProps}
                />
              </div>
            )}
          </div>
        </div>

        {containerMinHeight &&
          !isNilOrEmpty(controls) &&
          !hideControls &&
          isControlPanelOpened && (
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
    </ChartSizeContext>
  );
};

ChartWithConfigFixedChartHeight.propTypes = {
  width: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  height: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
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

export default ChartWithConfigFixedChartHeight;
