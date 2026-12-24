import { use, useState } from 'react';
import PropTypes from 'prop-types';

import ShareIcon from '../Icons/ShareIcon';
import EmbedIcon from '../Icons/EmbedIcon';
import DownloadIcon from '../Icons/DownloadIcon';
import FiltersIcon from '../Icons/FiltersIcon';
import {
  fontStyleForTextElement,
  getSizeCssClass,
} from '../../utils/stylingUtil';
import { textElementTypes } from '../../constants/styling';
import ChartSizeContext from '../../contexts/ChartSizeContext';
import ArrowDownIcon from '../Icons/ArrowDownIcon';
import { chartSizes } from '../../constants/chart';
import { getTranslation, translationKeys } from '../../constants/translation';
import ExportDialog from '../dialogs/ExportDialog';
import ShareDialog from '../dialogs/ShareDialog';
import EmbedDialog from '../dialogs/EmbedDialog';

const FooterToolbox = ({
  isFixedChartHeight,
  isThereControlsToDisplay,
  isControlPanelOpened,
  setIsControlPanelOpened,
  exportDisabled,
  lang,
  chartRef,
  onDownloadData,
  chartType,
  inlineLabels,
  displayNoteAsTooltip,
  note,
  annotations,
  parsedSubtitle,
  parsedTitle,
  source,
  imagePreviewUrl,
  shareUrl,
}) => {
  const chartSize = use(ChartSizeContext);
  const [isExportDialogOpened, setIsExportDialogOpened] = useState(false);
  const [isShareDialogOpened, setIsShareDialogOpened] = useState(false);
  const [isEmbedDialogOpened, setIsEmbedDialogOpened] = useState(false);

  const downloadLabel = getTranslation(translationKeys.download, lang);
  const shareLabel = getTranslation(translationKeys.share, lang);
  const embedLabel = getTranslation(translationKeys.embed, lang);
  const filtersLabel = getTranslation(translationKeys.filters, lang);

  return (
    <div
      className={`cb-footer-toolbox ${getSizeCssClass(chartSize)}`}
      style={{
        justifyContent: 'space-between',
        ...fontStyleForTextElement(textElementTypes.source, chartSize),
        ...(isThereControlsToDisplay && isControlPanelOpened
          ? {
              borderBottomLeftRadius: 0,
              borderBottomRightRadius: 0,
            }
          : {}),
      }}
    >
      {chartSize !== chartSizes.small && (
        <div style={{ display: 'flex' }}>
          <ExportDialog
            isOpened={isExportDialogOpened}
            closeDialog={() => setIsExportDialogOpened(false)}
            lang={lang}
            chartRef={chartRef}
            onDownloadData={onDownloadData}
            chartType={chartType}
            inlineLabels={inlineLabels}
            displayNoteAsTooltip={displayNoteAsTooltip}
            note={note}
            annotations={annotations}
            parsedSubtitle={parsedSubtitle}
            parsedTitle={parsedTitle}
            source={source}
            imagePreviewUrl={imagePreviewUrl}
          />
          <button
            className={`cb-tool-item ${exportDisabled ? 'cb-disabled' : ''}`}
            style={{
              borderBottomLeftRadius:
                !isThereControlsToDisplay || !isControlPanelOpened ? 8 : 0,
              ...fontStyleForTextElement(textElementTypes.source, chartSize),
            }}
            aria-label={downloadLabel}
            onClick={
              exportDisabled ? undefined : () => setIsExportDialogOpened(true)
            }
          >
            <DownloadIcon />
            {downloadLabel}
          </button>

          <ShareDialog
            isOpened={isShareDialogOpened}
            closeDialog={() => setIsShareDialogOpened(false)}
            lang={lang}
            imagePreviewUrl={imagePreviewUrl}
            shareUrl={shareUrl}
          />
          <button
            className={`cb-tool-item ${exportDisabled ? 'cb-disabled' : ''}`}
            style={fontStyleForTextElement(textElementTypes.source, chartSize)}
            aria-label={shareLabel}
            onClick={
              exportDisabled ? undefined : () => setIsShareDialogOpened(true)
            }
          >
            <ShareIcon />
            {shareLabel}
          </button>

          <EmbedDialog
            isOpened={isEmbedDialogOpened}
            closeDialog={() => setIsEmbedDialogOpened(false)}
            lang={lang}
            imagePreviewUrl={imagePreviewUrl}
            shareUrl={shareUrl}
          />
          <button
            className={`cb-tool-item ${exportDisabled ? 'cb-disabled' : ''}`}
            style={fontStyleForTextElement(textElementTypes.source, chartSize)}
            aria-label={embedLabel}
            onClick={
              exportDisabled ? undefined : () => setIsEmbedDialogOpened(true)
            }
          >
            <EmbedIcon />
            {embedLabel}
          </button>
        </div>
      )}
      {isThereControlsToDisplay && isFixedChartHeight && (
        <button
          className="cb-tool-item cb-tool-filters"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent:
              chartSize === chartSizes.small ? 'space-between' : 'flex-start',
            flex: chartSize === chartSizes.small ? 1 : 'initial',
            borderBottomRightRadius: isControlPanelOpened ? '0px' : '8px',
            ...fontStyleForTextElement(textElementTypes.source, chartSize),
            ...(chartSize === chartSizes.small
              ? {
                  borderBottomLeftRadius: isControlPanelOpened ? 0 : 8,
                  borderLeft: 'none',
                }
              : {}),
          }}
          onClick={() => setIsControlPanelOpened(!isControlPanelOpened)}
          aria-label={filtersLabel}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <FiltersIcon />
            {filtersLabel}
          </div>
          <div
            style={{
              display: 'flex',
              marginLeft: '8px',
              transform: isControlPanelOpened
                ? 'rotate(180deg)'
                : 'rotate(0deg)',
              transition: 'all 250ms',
            }}
          >
            <ArrowDownIcon />
          </div>
        </button>
      )}
    </div>
  );
};

FooterToolbox.propTypes = {
  isFixedChartHeight: PropTypes.bool.isRequired,
  isThereControlsToDisplay: PropTypes.bool.isRequired,
  isControlPanelOpened: PropTypes.bool.isRequired,
  setIsControlPanelOpened: PropTypes.func.isRequired,
  exportDisabled: PropTypes.bool.isRequired,
  lang: PropTypes.string.isRequired,
  chartRef: PropTypes.object.isRequired,
  onDownloadData: PropTypes.func,
  chartType: PropTypes.string.isRequired,
  inlineLabels: PropTypes.bool.isRequired,
  displayNoteAsTooltip: PropTypes.bool.isRequired,
  note: PropTypes.string,
  annotations: PropTypes.string,
  parsedSubtitle: PropTypes.string,
  parsedTitle: PropTypes.string,
  source: PropTypes.string,
  imagePreviewUrl: PropTypes.string.isRequired,
  shareUrl: PropTypes.string.isRequired,
};

export default FooterToolbox;
