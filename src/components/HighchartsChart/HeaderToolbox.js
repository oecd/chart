import PropTypes from 'prop-types';
import * as R from 'ramda';
import { use, useState } from 'react';
import { chartSizes } from '../../constants/chart';
import {
  fontColors,
  fontFamilies,
  textElementTypes,
} from '../../constants/styling';
import { getTranslation, translationKeys } from '../../constants/translation';
import {
  fontStyleForTextElement,
  getSizeCssClass,
} from '../../utils/stylingUtil';
import ActionIcon from '../Icons/ActionIcon';
import DotsIcon from '../Icons/DotsIcon';
import DownloadIcon from '../Icons/DownloadIcon';
import EmbedIcon from '../Icons/EmbedIcon';
import FullScreenIcon from '../Icons/FullScreenIcon';
import InfoIcon from '../Icons/InfoIcon';
import ShareIcon from '../Icons/ShareIcon';
import EmbedDialog from '../dialogs/EmbedDialog';
import ExportDialog from '../dialogs/ExportDialog';
import ShareDialog from '../dialogs/ShareDialog';
import { Menu, MenuContext, MenuItem, PopoverContent } from '../floating/Menu';

const RootTrigger = () => {
  const { isOpen } = use(MenuContext);

  return (
    <div
      style={{
        display: 'flex',
        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
        transition: 'all 250ms',
      }}
    >
      <DotsIcon />
    </div>
  );
};

const HeaderToolbox = ({
  chartRef,
  chartType,
  inlineLabels,
  parsedTitle,
  parsedSubtitle,
  onDownloadData = null,
  onExpandChart = null,
  openChartFullScreen,
  definition,
  note,
  source,
  annotations,
  lang,
  displayNoteAsTooltip,
  noteShouldBeDisplayedInTooltip,
  sourceShouldBeDisplayedInTooltip,
  annotationsShouldBeDisplayedInTooltip,
  tooltipContainerId,
  displayActionButton,
  actionButtonLabel,
  onActionButtonClick,
  chartSize,
  exportDisabled = false,
  imagePreviewUrl,
  shareUrl,
  hideBorder,
}) => {
  const [isExportDialogOpened, setIsExportDialogOpened] = useState(false);
  const [isShareDialogOpened, setIsShareDialogOpened] = useState(false);
  const [isEmbedDialogOpened, setIsEmbedDialogOpened] = useState(false);

  const menuLabel = getTranslation(translationKeys.menu, lang);
  const infoLabel = getTranslation(translationKeys.info, lang);
  const downloadLabel = getTranslation(translationKeys.download, lang);
  const shareLabel = getTranslation(translationKeys.share, lang);
  const embedLabel = getTranslation(translationKeys.embed, lang);
  const fullScreenLabel = getTranslation(translationKeys.fullScreen, lang);

  const shouldShowOptionalMenuItems =
    chartSize === chartSizes.small || hideBorder;

  const menuItems = R.compose(
    R.when(
      () => shouldShowOptionalMenuItems,
      R.concat([
        {
          label: downloadLabel,
          icon: <DownloadIcon />,
          disabled: exportDisabled,
          onSelect: () => {
            setIsExportDialogOpened(true);
          },
        },
        {
          label: shareLabel,
          icon: <ShareIcon />,
          disabled: exportDisabled,
          onSelect: () => {
            setIsShareDialogOpened(true);
          },
        },
        {
          label: embedLabel,
          icon: <EmbedIcon />,
          disabled: exportDisabled,
          onSelect: () => {
            setIsEmbedDialogOpened(true);
          },
        },
      ]),
    ),
  )([
    {
      label: fullScreenLabel,
      icon: <FullScreenIcon />,
      disabled: exportDisabled,
      onSelect: () => {
        if (onExpandChart) {
          onExpandChart();
        } else {
          openChartFullScreen();
        }
      },
    },
  ]);

  const isLarge = chartSize === chartSizes.large;

  return (
    <>
      {displayActionButton && (
        <button
          aria-label={actionButtonLabel}
          className="cb-tool-root"
          tabIndex={0}
          onClick={onActionButtonClick}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              onActionButtonClick();
              e.stopPropagation();
            }
          }}
          style={{ marginLeft: '6px' }}
        >
          <ActionIcon />
        </button>
      )}

      {(noteShouldBeDisplayedInTooltip ||
        sourceShouldBeDisplayedInTooltip ||
        annotationsShouldBeDisplayedInTooltip ||
        !R.isNil(definition)) &&
        isLarge && (
          <Menu
            label={<InfoIcon />}
            placement="bottom-end"
            className="cb-tool-root"
            style={{ marginLeft: '6px' }}
            aria-label="Info"
            tooltipContainerId={tooltipContainerId}
            containsPopover
          >
            <PopoverContent tooltipContainerId={tooltipContainerId}>
              <div
                className="cb-floating cb-tooltip"
                style={{
                  fontFamily: fontFamilies.normal,
                  color: fontColors.normal,
                }}
                // eslint-disable-next-line @eslint-react/dom-no-dangerously-set-innerhtml
                dangerouslySetInnerHTML={{
                  __html: R.compose(
                    R.join(''),
                    R.when(
                      () => annotationsShouldBeDisplayedInTooltip,
                      R.append(annotations),
                    ),
                    R.when(
                      () => sourceShouldBeDisplayedInTooltip,
                      R.append(source),
                    ),
                    R.when(
                      () => noteShouldBeDisplayedInTooltip,
                      R.append(note),
                    ),
                  )([definition]),
                }}
              />
            </PopoverContent>
          </Menu>
        )}
      <Menu
        label={<RootTrigger />}
        className="cb-tool-root"
        tooltipContainerId={tooltipContainerId}
        style={{ marginLeft: '6px' }}
        placement="bottom-end"
        aria-label={menuLabel}
      >
        <div className={`cb-toolbox ${getSizeCssClass(chartSize)}`}>
          {(noteShouldBeDisplayedInTooltip ||
            sourceShouldBeDisplayedInTooltip ||
            annotationsShouldBeDisplayedInTooltip ||
            !R.isNil(definition)) &&
            !isLarge && (
              <Menu
                label={
                  <>
                    <InfoIcon /> {infoLabel}
                  </>
                }
                placement="left"
                className="cb-tool-item"
                style={fontStyleForTextElement(
                  textElementTypes.source,
                  chartSize,
                )}
                tooltipContainerId={tooltipContainerId}
                containsPopover
                aria-label={infoLabel}
              >
                <PopoverContent tooltipContainerId={tooltipContainerId}>
                  <div
                    className="cb-floating cb-tooltip"
                    // eslint-disable-next-line @eslint-react/dom-no-dangerously-set-innerhtml
                    dangerouslySetInnerHTML={{
                      __html: R.compose(
                        R.join(''),
                        R.when(
                          () => annotationsShouldBeDisplayedInTooltip,
                          R.append(annotations),
                        ),
                        R.when(
                          () => sourceShouldBeDisplayedInTooltip,
                          R.append(source),
                        ),
                        R.when(
                          () => noteShouldBeDisplayedInTooltip,
                          R.append(note),
                        ),
                      )([definition]),
                    }}
                  />
                </PopoverContent>
              </Menu>
            )}

          {R.map(
            (i) => (
              <MenuItem
                key={i.label}
                aria-label={i.label}
                onClick={i.onSelect}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    i.onSelect();
                  }
                }}
                className={`cb-tool-item ${i.disabled ? 'cb-disabled' : ''}`}
                style={fontStyleForTextElement(
                  textElementTypes.source,
                  chartSize,
                )}
                disabled={i.disabled}
              >
                {i.icon} {i.label}
              </MenuItem>
            ),
            menuItems,
          )}
        </div>
      </Menu>

      {shouldShowOptionalMenuItems && (
        <>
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
          <ShareDialog
            isOpened={isShareDialogOpened}
            closeDialog={() => setIsShareDialogOpened(false)}
            lang={lang}
            imagePreviewUrl={imagePreviewUrl}
            shareUrl={shareUrl}
          />
          <EmbedDialog
            isOpened={isEmbedDialogOpened}
            closeDialog={() => setIsEmbedDialogOpened(false)}
            lang={lang}
            imagePreviewUrl={imagePreviewUrl}
            shareUrl={shareUrl}
          />
        </>
      )}
    </>
  );
};

HeaderToolbox.propTypes = {
  chartRef: PropTypes.object.isRequired,
  chartType: PropTypes.string.isRequired,
  inlineLabels: PropTypes.bool.isRequired,
  parsedTitle: PropTypes.string.isRequired,
  parsedSubtitle: PropTypes.string.isRequired,
  onDownloadData: PropTypes.func,
  onExpandChart: PropTypes.func,
  openChartFullScreen: PropTypes.func.isRequired,
  definition: PropTypes.string,
  note: PropTypes.string,
  source: PropTypes.string,
  annotations: PropTypes.string,
  lang: PropTypes.string.isRequired,
  displayNoteAsTooltip: PropTypes.bool.isRequired,
  noteShouldBeDisplayedInTooltip: PropTypes.bool.isRequired,
  sourceShouldBeDisplayedInTooltip: PropTypes.bool.isRequired,
  annotationsShouldBeDisplayedInTooltip: PropTypes.bool.isRequired,
  tooltipContainerId: PropTypes.string,
  displayActionButton: PropTypes.bool.isRequired,
  actionButtonLabel: PropTypes.string.isRequired,
  onActionButtonClick: PropTypes.func.isRequired,
  chartSize: PropTypes.string.isRequired,
  exportDisabled: PropTypes.bool,
  imagePreviewUrl: PropTypes.string.isRequired,
  shareUrl: PropTypes.string.isRequired,
  hideBorder: PropTypes.bool.isRequired,
};

export default HeaderToolbox;
