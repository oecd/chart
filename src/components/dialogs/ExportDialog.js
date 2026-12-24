import { useCallback, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import Select from 'react-select';
import * as R from 'ramda';

import Dialog from './Dialog';
import DialogImage from './DialogImage';
import { getTranslation, translationKeys } from '../../constants/translation';
import { createFooter } from '../../utils/chartUtil';
import { createExportFileName } from '../../utils/chartUtilCommon';
import { postJson } from '../../utils/fetchUtil';
import { apiUrl, defaultExportSize } from '../../constants/chart';
import getBasicStylingConfigs from '../../utils/reactSelectUtil';
import { DropdownIndicator } from '../Controls/ControlSelect/SubComponents';

const formatOptions = [
  { value: 'png', label: 'PNG' },
  { value: 'svg', label: 'SVG' },
  { value: 'csv', label: 'CSV' },
];

const isNumberValid = (value) =>
  typeof value === 'number' && !isNaN(value) && value > 0;

const ExportDialog = ({
  isOpened,
  closeDialog,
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
}) => {
  const [selectedFormat, setSelectedFormat] = useState(R.head(formatOptions));
  const [selectedWidth, setSelectedWidth] = useState(defaultExportSize.width);
  const [selectedHeight, setSelectedHeight] = useState(
    defaultExportSize.height,
  );

  const downloadLabel = getTranslation(translationKeys.download, lang);
  const formatLabel = getTranslation(translationKeys.format, lang);
  const sizeLabel = getTranslation(translationKeys.size, lang);

  const downloadCSV = useCallback(() => {
    if (chartRef.current?.chart.downloadCSV) {
      chartRef.current?.chart.downloadCSV();
      if (onDownloadData) {
        onDownloadData();
      }
    }
  }, [chartRef, onDownloadData]);

  const exportImage = useCallback(
    async (format) => {
      const chartOptions = chartRef.current?.chart.options;
      if (!chartOptions) {
        return;
      }

      const options = R.compose(
        R.assocPath(
          ['exporting', 'sourceWidth'],
          isNumberValid(selectedWidth)
            ? selectedWidth
            : defaultExportSize.width,
        ),
        R.assocPath(
          ['exporting', 'sourceHeight'],
          isNumberValid(selectedHeight)
            ? selectedHeight
            : defaultExportSize.height,
        ),
        R.when((o) => !R.has('map', o.chart), R.omit(['colorAxis'])),
        R.assocPath(
          ['caption', 'text'],
          createFooter({
            source,
            note: displayNoteAsTooltip ? '' : note,
            annotations,
            stripLinks: true,
          }),
        ),
        R.assocPath(['subtitle', 'text'], parsedSubtitle),
        R.assocPath(['title', 'text'], parsedTitle),
      )(chartOptions);

      try {
        const { exportId } = await postJson(`${apiUrl}/api/public/export`, {
          chartOptions: options,
          format,
          fileName: createExportFileName(),
          chartType,
          inlineLabels,
        });

        window.location.href = `${apiUrl}/api/public/export/${exportId}`;

        if (onDownloadData) {
          onDownloadData();
        }
      } catch {
        // too bad, the export has failed but there is no elegant way to notify the user
      }
    },
    [
      chartRef,
      selectedWidth,
      selectedHeight,
      source,
      displayNoteAsTooltip,
      note,
      annotations,
      parsedSubtitle,
      parsedTitle,
      chartType,
      inlineLabels,
      onDownloadData,
    ],
  );

  const { customSelectTheme, customSelectStyles } = useMemo(
    () => getBasicStylingConfigs(false),
    [],
  );

  const selectComponents = useMemo(
    () => ({
      IndicatorSeparator: null,
      DropdownIndicator,
    }),
    [],
  );

  return (
    <Dialog isOpened={isOpened} closeDialog={closeDialog} title={downloadLabel}>
      <DialogImage
        isOpened={isOpened}
        imagePreviewUrl={imagePreviewUrl}
        lang={lang}
      />
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          padding: '20px 23px 40px 23px',
        }}
      >
        <div style={{ margin: '3px 20px 0px 0px' }}>
          <div style={{ marginBottom: '2px' }}>{formatLabel}</div>
          <div className="cb-dialog-select" style={{ width: '80px' }}>
            <Select
              value={selectedFormat}
              options={formatOptions}
              onChange={setSelectedFormat}
              components={selectComponents}
              isSearchable={false}
              theme={customSelectTheme}
              styles={customSelectStyles}
              aria-label={formatLabel}
            />
          </div>
        </div>
        {selectedFormat.value !== 'csv' && (
          <div style={{ marginTop: '3px' }}>
            <div style={{ marginBottom: '2px' }}>{sizeLabel}</div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'nowrap',
                alignItems: 'center',
              }}
            >
              <input
                type="number"
                className="cb-input"
                value={selectedWidth}
                onChange={(e) => setSelectedWidth(Number(e.target.value))}
                style={{ width: '80px', marginRight: '5px' }}
              />
              x
              <input
                type="number"
                className="cb-input"
                value={selectedHeight}
                onChange={(e) => setSelectedHeight(Number(e.target.value))}
                style={{ width: '80px', marginLeft: '5px' }}
              />
            </div>
          </div>
        )}
      </div>
      <div className="cb-dialog-footer">
        <button
          className="cb-dialog-button"
          onClick={() => {
            if (selectedFormat.value === 'csv') {
              downloadCSV();
            } else {
              exportImage(selectedFormat.value);
            }

            closeDialog();
          }}
        >
          {downloadLabel}
        </button>
      </div>
    </Dialog>
  );
};

ExportDialog.propTypes = {
  isOpened: PropTypes.bool,
  closeDialog: PropTypes.func.isRequired,
  lang: PropTypes.string.isRequired,
  chartRef: PropTypes.object.isRequired,
  onDownloadData: PropTypes.func,
  chartType: PropTypes.string.isRequired,
  inlineLabels: PropTypes.bool.isRequired,
  displayNoteAsTooltip: PropTypes.bool.isRequired,
  note: PropTypes.string,
  annotations: PropTypes.string,
  parsedSubtitle: PropTypes.string.isRequired,
  parsedTitle: PropTypes.string.isRequired,
  source: PropTypes.string,
  imagePreviewUrl: PropTypes.string.isRequired,
};

export default ExportDialog;
