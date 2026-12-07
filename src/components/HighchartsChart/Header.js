import { use } from 'react';
import PropTypes from 'prop-types';
import * as R from 'ramda';

import HeaderToolbox from './HeaderToolbox';
import ChartSizeContext from '../../contexts/ChartSizeContext';
import { textElementTypes } from '../../constants/styling';
import { fontStyleForTextElement } from '../../utils/stylingUtil';

const Header = ({
  chartType,
  inlineLabels,
  title,
  subtitle,
  definition = null,
  note = null,
  source = null,
  lang,
  canTitleAndSubtitleBeDisplayed,
  displayNoteAsTooltip,
  noteShouldBeDisplayedInTooltip,
  sourceShouldBeDisplayedInTooltip,
  hideToolbox,
  exportDisabled,
  onDownloadData = null,
  onExpandChart = null,
  hideExpand,
  openChartFullScreen,
  tooltipContainerId,
  displayActionButton,
  actionButtonLabel,
  onActionButtonClick,
  chartRef,
  imagePreviewUrl,
  shareUrl,
}) => {
  const chartSize = use(ChartSizeContext);

  if (R.isEmpty(title) && R.isEmpty(subtitle) && hideToolbox) {
    return null;
  }

  return (
    <div className="cb-header" style={{ display: 'flex' }}>
      <div style={{ flex: '1 1 auto' }}>
        {!R.isEmpty(title) && canTitleAndSubtitleBeDisplayed && (
          <div
            className="cb-title"
            style={fontStyleForTextElement(textElementTypes.title, chartSize)}
            // eslint-disable-next-line @eslint-react/dom-no-dangerously-set-innerhtml
            dangerouslySetInnerHTML={{
              __html: title,
            }}
          />
        )}
        {!R.isEmpty(subtitle) && canTitleAndSubtitleBeDisplayed && (
          <div
            className="cb-subtitle"
            style={fontStyleForTextElement(
              textElementTypes.subtitle,
              chartSize,
            )}
            // eslint-disable-next-line @eslint-react/dom-no-dangerously-set-innerhtml
            dangerouslySetInnerHTML={{
              __html: subtitle,
            }}
          />
        )}
      </div>
      {!hideToolbox && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            flexWrap: 'nowrap',
          }}
        >
          <HeaderToolbox
            chartRef={chartRef}
            chartType={chartType}
            inlineLabels={inlineLabels}
            parsedTitle={title}
            parsedSubtitle={subtitle}
            onDownloadData={onDownloadData}
            onExpandChart={onExpandChart}
            hideExpand={hideExpand}
            openChartFullScreen={openChartFullScreen}
            definition={definition}
            note={note}
            source={source}
            lang={lang}
            displayNoteAsTooltip={displayNoteAsTooltip}
            noteShouldBeDisplayedInTooltip={noteShouldBeDisplayedInTooltip}
            sourceShouldBeDisplayedInTooltip={sourceShouldBeDisplayedInTooltip}
            tooltipContainerId={tooltipContainerId}
            displayActionButton={displayActionButton}
            actionButtonLabel={actionButtonLabel}
            onActionButtonClick={onActionButtonClick}
            chartSize={chartSize}
            exportDisabled={exportDisabled}
            imagePreviewUrl={imagePreviewUrl}
            shareUrl={shareUrl}
          />
        </div>
      )}
    </div>
  );
};

Header.propTypes = {
  chartType: PropTypes.string.isRequired,
  inlineLabels: PropTypes.bool.isRequired,
  title: PropTypes.string.isRequired,
  subtitle: PropTypes.string.isRequired,
  definition: PropTypes.string,
  note: PropTypes.string,
  source: PropTypes.string,
  lang: PropTypes.string.isRequired,
  canTitleAndSubtitleBeDisplayed: PropTypes.bool.isRequired,
  displayNoteAsTooltip: PropTypes.bool.isRequired,
  noteShouldBeDisplayedInTooltip: PropTypes.bool.isRequired,
  sourceShouldBeDisplayedInTooltip: PropTypes.bool.isRequired,
  hideToolbox: PropTypes.bool.isRequired,
  exportDisabled: PropTypes.bool.isRequired,
  onDownloadData: PropTypes.func,
  onExpandChart: PropTypes.func,
  hideExpand: PropTypes.bool.isRequired,
  openChartFullScreen: PropTypes.func.isRequired,
  tooltipContainerId: PropTypes.string,
  displayActionButton: PropTypes.bool.isRequired,
  actionButtonLabel: PropTypes.string.isRequired,
  onActionButtonClick: PropTypes.func.isRequired,
  chartRef: PropTypes.object.isRequired,
  imagePreviewUrl: PropTypes.string.isRequired,
  shareUrl: PropTypes.string.isRequired,
};

export default Header;
