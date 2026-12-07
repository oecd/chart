import Highcharts from 'highcharts/es-modules/masters/highcharts.src';
import PropTypes from 'prop-types';
import * as R from 'ramda';
import {
  lazy,
  memo,
  Suspense,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import striptags from 'striptags';
import {
  animationConfig,
  apiUrl,
  chartSizes,
  chartTypes,
  dataSourceTypes,
  debugInfoTypes,
  decimalPointTypes,
  mapTypes,
  maxSupprortedNumberOfDataPoint,
  sortByOptions,
  sortOrderOptions,
  stackingOptions,
} from '../../constants/chart';
import { errorMessages } from '../../constants/chartErrorMessages';
import { textElementTypes } from '../../constants/styling';
import ChartSizeContext from '../../contexts/ChartSizeContext';
import customizeHighcharts from '../../highchartsCustomCode/customizeHighcharts';
import useMemoForArrayOrObject from '../../hook/useMemoForArrayOrObject';
import { createAnnotationFooter } from '../../utils/chartOptions/createAnnotationFooter';
import { deepMergeUserOptionsWithDefaultOptions } from '../../utils/chartOptions/deepMergeUserOptionsWithDefaultOptions';
import { exampleAnnotations } from '../../utils/chartOptions/exampleAnnotations';
import { filterAndSortAnnotations } from '../../utils/chartOptions/filterAndSortAnnotations';
import { getCreateOptionsFuncForChartType } from '../../utils/chartOptions/getCreateOptionsFuncForChartType';
import { normalizeAnnotationCodes } from '../../utils/chartOptions/normalizeAnnotationCodes';
import { translateAnnotations } from '../../utils/chartOptions/translateAnnotations';
import {
  createFooter,
  doesStringContainVar,
  isParsedDataEmpty,
  replaceAllVarsNameByVarsValue,
} from '../../utils/chartUtil';
import {
  createCodeLabelMapping,
  createDataFromCSV,
  emptyData,
} from '../../utils/csvUtil';
import { fetchJson } from '../../utils/fetchUtil';
import { isNilOrEmpty } from '../../utils/ramdaUtil';
import {
  createDataFromSdmxJson,
  createDotStatUrl,
  fetchDotStatData,
  isSdmxJsonEmpty,
} from '../../utils/sdmxJsonUtil';
import {
  fontStyleForTextElement,
  getSizeCssClass,
} from '../../utils/stylingUtil';
import { trackChartError } from '../../utils/trackingUtil';
import CenteredContainer from '../CenteredContainer';
import NullComponent from '../NullComponent';
import Spinner from '../Spinner';
import FooterToolbox from './FooterToolbox';
import GenericChart from './GenericChart';
import Header from './Header';

// dynamic import for code splitting
const MapChart = lazy(() => import('./MapChart'));

const minChartHeightForFooterDisplay = 280;

const chartByType = {
  [chartTypes.line]: GenericChart,
  [chartTypes.bar]: GenericChart,
  [chartTypes.row]: GenericChart,
  [chartTypes.stackedBar]: GenericChart,
  [chartTypes.stackedRow]: GenericChart,
  [chartTypes.stackedArea]: GenericChart,
  [chartTypes.map]: MapChart,
  [chartTypes.symbol]: GenericChart,
  [chartTypes.symbolMinMax]: GenericChart,
  [chartTypes.scatter]: GenericChart,
  [chartTypes.radar]: GenericChart,
  [chartTypes.pie]: GenericChart,
  [chartTypes.sankey]: GenericChart,
};

const getChartForType = R.propOr(NullComponent, R.__, chartByType);

const sendDebugInfo = ({ type, data }) => {
  document.dispatchEvent(
    new CustomEvent('cbDebugInfoSent', {
      detail: { type, data },
    }),
  );
};

customizeHighcharts(Highcharts);

const getAnyVarEmpty = (varNames, vars) =>
  R.compose(R.any(R.isEmpty), R.values, R.pick(R.__, vars))(varNames || []);

const createVarsParam = R.compose(
  R.join('/'),
  R.map(encodeURIComponent),
  R.dropLastWhile((v) => v === '-'),
  R.map((v) => (R.isEmpty(v) ? '-' : v)),
  R.values,
);

const HighchartsChart = ({
  id = 'temp-id',
  dataSourceType = dataSourceTypes.csv.value,
  dotStatUrl = '',
  dotStatLang = 'en',
  dotStatXAxisDimension,
  dotStatYAxisDimension,
  dotStatStructure,
  dotStatToken = null,
  staticCsvData = '',
  forceXAxisToBeTreatedAsCategories = false,
  csvCodeLabelMappingProjectLevel = null,
  csvCodeLabelMapping = null,
  dotStatCodeLabelMapping = null,
  dimensionCodeUsedWhenOnlyOneDimensionHasMoreThanOneMember = null,
  decimalPoint = decimalPointTypes.point.value,
  preParsedData = null,
  pivotData = false,
  chartType,
  width,
  height,
  title = null,
  subtitle = null,
  definition = null,
  note = null,
  source = null,
  controlConnectedDotStatDimensionIds,
  setControls,
  getControlsWithAvailability,
  highlight = '',
  baseline = '',
  hideLegend = false,
  hideXAxisLabels = false,
  hideYAxisLabels = false,
  pivotValue = 0,
  mapType = mapTypes.normal.value,
  mapAutoShade = true,
  mapDisplayCountriesName = false,
  mapColorValueSteps = null,
  stacking = stackingOptions.percent.value,
  colorPalette,
  smallerColorPalettes = null,
  fixedColorIndexBySeries = null,
  paletteStartingColor = null,
  highlightColors,
  smallerHighlightColors,
  highlightOutlineColors,
  smallerHighlightOutlineColors,
  sortBy = sortByOptions.none.value,
  sortOrder = sortOrderOptions.asc.value,
  sortSeries = '',
  yAxisOrderOverride = '',
  maxNumberOfDecimals = '',
  maxNumberOfDecimalsXAxis = null,
  numberPrefix = null,
  numberPrefixXAxis = null,
  numberSuffix = null,
  numberSuffixXAxis = null,
  customTooltip = '',
  mapCountryDimension = '',
  displayNoteAsTooltip = false,
  displaySourceAsTooltip = false,
  displayAnnotationsAsTooltip = false,
  displayActionButton = false,
  actionButtonLabel = '',
  onExpandChart = null,
  onDownloadData = null,
  onDataReady = null,
  vars,
  requiredVariablesName = null,
  lang,
  hideTitle = false,
  hideSubtitle = false,
  hideNote = false,
  hideSource = false,
  hideToolbox = false,
  hideLineSymbols = false,
  inlineLabels = false,
  disableLegendInteraction = false,
  tooltipContainerId,
  optionsOverride = null,
  debug = false,
  varForDotStatSymbolMinMax = null,
  calcAvgValue = null,
  referenceValueCode = null,
  dataLastUpdateDate = null,
  disableAnimation = false,
  isFixedChartHeight,
  isThereControlsToDisplay,
  isControlPanelOpened = null,
  setIsControlPanelOpened = null,
  hideBorder,
  annotations,
}) => {
  // eslint-disable-next-line @eslint-react/static-components -- Registry returns module-scope components.
  // TESTING
  const usedAnnotations = useMemo(() => {
    return !annotations || annotations.length === 0
      ? exampleAnnotations
      : annotations;
  }, [annotations]);

  const ChartForType = getChartForType(chartType);

  const chartRef = useRef(null);
  const lastRequestedDataKeyRef = useRef(null);
  const newControlWillCauseVarChangeRef = useRef(false);

  const [createOptionsFuncForChartType, setCreateOptionsFuncForChartType] =
    useState(null);
  // Chart type for which createOptionsFuncForChartType was created
  const [createOptionsFuncChartType, setCreateOptionsFuncChartType] =
    useState(null);
  const [sdmxJson, setSdmxJson] = useState(null);
  const [isFetching, setIsFetching] = useState(
    () =>
      dataSourceType === dataSourceTypes.dotStat.value &&
      !isNilOrEmpty(dotStatUrl),
  );
  const [errorMessage, setErrorMessage] = useState(null);
  const [mergedOptions, setMergedOptions] = useState(null);
  const [finalDotStatUrl, setFinalDotStatUrl] = useState(null);
  const [
    dotStatUrlHasLastNObservationsEqOne,
    setDotStatUrlHasLastNObservationsEqOne,
  ] = useState(false);

  const [parsedData, setParsedData] = useState(() => {
    if (!R.isNil(preParsedData)) {
      return preParsedData;
    }

    if (dataSourceType === dataSourceTypes.csv.value) {
      try {
        return createDataFromCSV({
          staticCsvData,
          chartType,
          dataSourceType,
          pivotData,
          csvCodeLabelMappingProjectLevel,
          csvCodeLabelMapping,
          sortBy,
          sortOrder,
          sortSeries,
          yAxisOrderOverride,
          forceXAxisToBeTreatedAsCategories,
          calcAvgValue,
          referenceValueCode,
          vars,
          lang,
        });
      } catch {
        return emptyData;
      }
    }

    return null;
  });
  const [prevLang, setPrevLang] = useState(lang);
  const [firstSnapshotHasBeenFetched, setFirstSnapshotHasBeenFetched] =
    useState(false);
  const [headerHeight, setHeaderHeight] = useState(null);
  const [footerHeight, setFooterHeight] = useState(null);
  const [chartHeight, setChartHeight] = useState(height);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [finalDataLastUpdateDate, setFinalDataLastUpdateDate] = useState(() => {
    if (
      dataSourceType === dataSourceTypes.dotStatSnapshot.value &&
      !R.isNil(preParsedData)
    ) {
      return R.pathOr(
        '',
        ['dotStatInfo', 'dataflowLastUpdateDate'],
        preParsedData,
      );
    }

    return dataLastUpdateDate;
  });

  if (lang !== prevLang) {
    setPrevLang(lang);
  }

  // get pre-parsed data:
  // only fetch method used for public charts after vars change
  // (public charts already has preParsedData generated by the server for first render)
  // also used for .Stat snapshot charts (when displayed in backoffice)
  useEffect(() => {
    if (
      !R.isNil(preParsedData) ||
      (dataSourceType === dataSourceTypes.dotStatSnapshot.value &&
        firstSnapshotHasBeenFetched)
    ) {
      newControlWillCauseVarChangeRef.current = false;

      const varsThatCauseNewPreParsedDataFetch = R.propOr(
        {},
        'varsThatCauseNewPreParsedDataFetch',
        parsedData,
      );

      const varsThatHaveChanged = R.reduce(
        (acc, varName) => {
          if (
            R.toUpper(varsThatCauseNewPreParsedDataFetch[varName] ?? '') !==
            R.replace(/\+/g, '|', R.toUpper(vars[varName] ?? ''))
          ) {
            return R.append(varName, acc);
          }

          return acc;
        },
        [],
        R.keys(varsThatCauseNewPreParsedDataFetch || {}),
      );

      const anyVarHasChanged = !R.isEmpty(varsThatHaveChanged);

      const anyRequiredVarIsEmpty = anyVarHasChanged
        ? getAnyVarEmpty(varsThatHaveChanged, vars)
        : false;

      if (anyRequiredVarIsEmpty) {
        // eslint-disable-next-line @eslint-react/set-state-in-effect
        setErrorMessage(errorMessages.noData.getLabel());

        const newVarsThatCauseNewPreParsedDataFetch = R.compose(
          R.fromPairs,
          R.map((k) => [k, R.prop(k, vars)]),
          R.keys,
        )(varsThatCauseNewPreParsedDataFetch);

        // eslint-disable-next-line @eslint-react/set-state-in-effect
        setParsedData(
          R.assoc(
            'varsThatCauseNewPreParsedDataFetch',
            newVarsThatCauseNewPreParsedDataFetch,
          ),
        );

        return;
      }

      const varsParam = createVarsParam(vars);

      const configParams = `${id}${
        R.isEmpty(varsParam) ? '' : `/${varsParam}`
      }`;

      if (anyVarHasChanged || lang !== prevLang) {
        // eslint-disable-next-line @eslint-react/set-state-in-effect
        setIsFetching(true);
        // eslint-disable-next-line @eslint-react/set-state-in-effect
        setMergedOptions(null);
        // eslint-disable-next-line @eslint-react/set-state-in-effect
        setErrorMessage(null);

        const getNewPreParsedData = async () => {
          try {
            lastRequestedDataKeyRef.current = configParams;

            if (debug) {
              sendDebugInfo({
                type: debugInfoTypes.empty,
                data: {},
              });
            }

            const urlPath =
              debug && dataSourceType === dataSourceTypes.dotStatSnapshot.value
                ? 'api/backend/chartConfig/asPublic'
                : 'api/public/chartConfig';

            const newPreParsedData = await fetchJson(
              `${apiUrl}/${urlPath}/${configParams}?preParsedDataOnly&lang=${R.toLower(
                lang,
              )}`,
            );

            if (lastRequestedDataKeyRef.current !== configParams) {
              // discard result from outdated request(s)
              return;
            }

            if (R.has('controls', newPreParsedData)) {
              newControlWillCauseVarChangeRef.current = setControls(
                R.prop('controls', newPreParsedData),
              );
              if (newControlWillCauseVarChangeRef.current) {
                return;
              }
            }

            setParsedData(R.prop('preParsedData', newPreParsedData));
            setIsFetching(false);
          } catch {
            setErrorMessage(errorMessages.generic.getLabel());
            setIsFetching(false);
          }
        };
        getNewPreParsedData();
      } else {
        // onDataReady will implicitly re-enable any controls that would be disabled
        onDataReady?.(parsedData);
      }
    }
  }, [
    id,
    vars,
    lang,
    prevLang,
    preParsedData,
    setControls,
    parsedData,
    dataSourceType,
    firstSnapshotHasBeenFetched,
    onDataReady,
    debug,
  ]);

  const chartUrls = useMemo(() => {
    const varsParam = createVarsParam(vars);
    return {
      imagePreviewUrl: `${apiUrl}/api/public/chartConfig/export/${id}${R.isEmpty(varsParam) ? '' : `/${varsParam}`}?format=svg&hideSource&hideNote&width=720&height=360&&lang=${R.toLower(lang)}`,
      shareUrl: `${apiUrl}/${id}${R.isEmpty(varsParam) ? '' : `/${varsParam}`}?lang=${R.toLower(lang)}`,
    };
  }, [vars, id, lang]);

  // onDataReady
  useEffect(() => {
    if (isFetching) {
      return;
    }

    if (onDataReady) {
      onDataReady(parsedData);
    }

    if (isNilOrEmpty(parsedData)) {
      return;
    }

    const numberOfCategory = R.length(parsedData.categories);
    const numberOfSeries = R.length(parsedData.series);
    if (numberOfCategory * numberOfSeries > maxSupprortedNumberOfDataPoint) {
      // eslint-disable-next-line @eslint-react/set-state-in-effect
      setErrorMessage(errorMessages.generic.getLabel());
      if (debug) {
        sendDebugInfo({
          type: debugInfoTypes.tooManyDataPoint,
          data: { numberOfCategory, numberOfSeries },
        });
      }

      return;
    }

    if (!debug) {
      return;
    }

    if (isNilOrEmpty(parsedData?.dotStatInfo)) {
      sendDebugInfo({
        type: debugInfoTypes.empty,
        data: {},
      });

      return;
    }

    sendDebugInfo({
      type: debugInfoTypes.dotStatInfo,
      data: parsedData.dotStatInfo,
    });
  }, [parsedData, onDataReady, debug, isFetching]);

  // build .Stat url (only useful when displayed in backoffice where .Stat data is fetch from the SDMX-JSON API)
  // + set dotStatUrlHasLastNObservationsEqOne
  useEffect(() => {
    if (
      !isNilOrEmpty(dotStatUrl) &&
      dataSourceType === dataSourceTypes.dotStat.value
    ) {
      const getDotStatUrl = async () => {
        try {
          const { url } = await createDotStatUrl(dotStatUrl, vars);
          setFinalDotStatUrl(url);

          if (isNilOrEmpty(url)) {
            setDotStatUrlHasLastNObservationsEqOne(false);
          } else {
            const parsedUrl = new URL(url);
            setDotStatUrlHasLastNObservationsEqOne(
              parsedUrl.searchParams.get('lastNObservations') === '1',
            );
          }
        } catch (e) {
          if (debug) {
            sendDebugInfo({
              type: debugInfoTypes.dotStatInfo,
              data: { error: e.message },
            });
          }
        }
      };

      getDotStatUrl();
    }
  }, [dataSourceType, debug, dotStatUrl, vars]);

  const requiredVariablesNameInternal = useMemoForArrayOrObject(
    requiredVariablesName,
  );

  // fetch .Stat data from the SDMX-JSON API
  // (only useful when displayed in backoffice)
  useEffect(() => {
    if (
      R.isNil(preParsedData) &&
      !isNilOrEmpty(finalDotStatUrl) &&
      dataSourceType === dataSourceTypes.dotStat.value
    ) {
      const anyRequiredVarIsEmpty = getAnyVarEmpty(
        requiredVariablesNameInternal,
        vars,
      );
      if (anyRequiredVarIsEmpty) {
        // eslint-disable-next-line @eslint-react/set-state-in-effect
        setErrorMessage(errorMessages.noData.getLabel());
        return;
      }

      newControlWillCauseVarChangeRef.current = false;

      // eslint-disable-next-line @eslint-react/set-state-in-effect
      setIsFetching(true);
      // eslint-disable-next-line @eslint-react/set-state-in-effect
      setSdmxJson(null);
      // eslint-disable-next-line @eslint-react/set-state-in-effect
      setParsedData(null);
      // eslint-disable-next-line @eslint-react/set-state-in-effect
      setErrorMessage(null);

      const getDotStatData = async () => {
        try {
          lastRequestedDataKeyRef.current = `${finalDotStatUrl}|${dotStatLang}`;

          if (debug) {
            sendDebugInfo({
              type: debugInfoTypes.empty,
              data: {},
            });
          }

          const controlsWithAvailabilityRequest = getControlsWithAvailability
            ? getControlsWithAvailability(finalDotStatUrl, vars)
            : null;

          const newSdmxJsonRequest = fetchDotStatData(
            finalDotStatUrl,
            dotStatLang,
            dotStatToken
              ? { headers: { Authorization: `Bearer ${dotStatToken}` } }
              : {},
          );

          if (getControlsWithAvailability) {
            try {
              const controlsWithAvailabilityResponse =
                await controlsWithAvailabilityRequest;

              if (
                lastRequestedDataKeyRef.current !==
                `${finalDotStatUrl}|${dotStatLang}`
              ) {
                // discard result from outdated request(s)
                return;
              }
              if (
                controlsWithAvailabilityResponse.newControls &&
                !controlsWithAvailabilityResponse.error
              ) {
                newControlWillCauseVarChangeRef.current = setControls(
                  controlsWithAvailabilityResponse.newControls,
                );

                if (newControlWillCauseVarChangeRef.current) {
                  return;
                }
              }
            } catch {
              // too bad; no availability check can be done
            }
          }

          const newSdmxJson = await newSdmxJsonRequest;

          if (
            lastRequestedDataKeyRef.current !==
            `${finalDotStatUrl}|${dotStatLang}`
          ) {
            // discard result from outdated request(s)
            return;
          }

          setSdmxJson(newSdmxJson);
          setIsFetching(false);
        } catch (e) {
          if (
            lastRequestedDataKeyRef.current !==
            `${finalDotStatUrl}|${dotStatLang}`
          ) {
            return;
          }
          setIsFetching(false);
          setErrorMessage(errorMessages.generic.getLabel());
          setSdmxJson(null);

          if (debug) {
            sendDebugInfo({
              type: debugInfoTypes.dotStatInfo,
              data: { error: e.message },
            });
          }
        }
      };
      getDotStatData();
    }
  }, [
    dataSourceType,
    finalDotStatUrl,
    dotStatLang,
    dotStatToken,
    preParsedData,
    id,
    lang,
    debug,
    setControls,
    getControlsWithAvailability,
    vars,
    requiredVariablesNameInternal,
  ]);

  // fetch .Stat snapshot data
  // (only useful for first render when displayed in backoffice)
  useEffect(() => {
    if (
      R.isNil(preParsedData) &&
      dataSourceType === dataSourceTypes.dotStatSnapshot.value &&
      !firstSnapshotHasBeenFetched
    ) {
      const getSnapshotData = async () => {
        try {
          const newPreParsedData = await fetchJson(
            `${apiUrl}/api/backend/chartConfig/asPublic/${id}?preParsedDataOnly&lang=${R.toLower(
              lang,
            )}`,
          );
          setParsedData(R.prop('preParsedData', newPreParsedData));
          setFinalDataLastUpdateDate(
            R.pathOr(
              '',
              ['preParsedData', 'dotStatInfo', 'dataflowLastUpdateDate'],
              newPreParsedData,
            ),
          );
          setIsFetching(false);
        } catch {
          setIsFetching(false);
          setErrorMessage(errorMessages.generic.getLabel());
          setParsedData(null);
        }

        setFirstSnapshotHasBeenFetched(true);
      };
      getSnapshotData();
    }
  }, [dataSourceType, firstSnapshotHasBeenFetched, id, lang, preParsedData]);

  // parse SDMX-JSON data
  // (only useful when displayed in backoffice)
  useEffect(() => {
    if (dataSourceType !== dataSourceTypes.dotStat.value || R.isNil(sdmxJson)) {
      return;
    }

    try {
      if (isSdmxJsonEmpty(sdmxJson)) {
        // eslint-disable-next-line @eslint-react/set-state-in-effect
        setErrorMessage(errorMessages.noData.getLabel());

        const codeLabelMapping = createCodeLabelMapping({
          csvCodeLabelMappingProjectLevel,
          codeLabelMappingChartLevel: dotStatCodeLabelMapping,
          dotStatDimensions: dotStatStructure?.dimensions,
          lang: dotStatLang,
        });

        // eslint-disable-next-line @eslint-react/set-state-in-effect
        setParsedData({
          ...emptyData,
          codeLabelMapping,
        });

        return;
      }

      // eslint-disable-next-line @eslint-react/set-state-in-effect
      setErrorMessage(null);

      // eslint-disable-next-line @eslint-react/set-state-in-effect
      setParsedData(
        createDataFromSdmxJson({
          sdmxJson,
          lang: dotStatLang,
          dotStatStructure,
          dotStatCodeLabelMapping,
          csvCodeLabelMappingProjectLevel,
          dimensionCodeUsedWhenOnlyOneDimensionHasMoreThanOneMember,
          dotStatUrlHasLastNObservationsEqOne,
          mapCountryDimension,
          pivotData,
          chartType,
          dataSourceType,
          sortBy,
          sortOrder,
          sortSeries,
          yAxisOrderOverride,
          forceXAxisToBeTreatedAsCategories,
          dotStatXAxisDimension,
          dotStatYAxisDimension,
          controlConnectedDotStatDimensionIds,
          varForDotStatSymbolMinMax,
          calcAvgValue,
          referenceValueCode,
          vars,
        }),
      );
    } catch {
      // eslint-disable-next-line @eslint-react/set-state-in-effect
      setErrorMessage(errorMessages.generic.getLabel());
      // eslint-disable-next-line @eslint-react/set-state-in-effect
      setParsedData(emptyData);
    }
  }, [
    chartType,
    csvCodeLabelMappingProjectLevel,
    dataSourceType,
    dimensionCodeUsedWhenOnlyOneDimensionHasMoreThanOneMember,
    dotStatCodeLabelMapping,
    dotStatLang,
    dotStatStructure,
    dotStatUrlHasLastNObservationsEqOne,
    dotStatXAxisDimension,
    dotStatYAxisDimension,
    controlConnectedDotStatDimensionIds,
    forceXAxisToBeTreatedAsCategories,
    mapCountryDimension,
    pivotData,
    preParsedData,
    sdmxJson,
    sortBy,
    sortOrder,
    sortSeries,
    yAxisOrderOverride,
    varForDotStatSymbolMinMax,
    calcAvgValue,
    referenceValueCode,
    vars,
  ]);

  // parse CSV data
  // (only useful when displayed in backoffice)
  useEffect(() => {
    if (
      dataSourceType === dataSourceTypes.csv.value &&
      R.isNil(preParsedData)
    ) {
      try {
        // eslint-disable-next-line @eslint-react/set-state-in-effect
        setParsedData(
          createDataFromCSV({
            staticCsvData,
            chartType,
            dataSourceType,
            pivotData,
            csvCodeLabelMappingProjectLevel,
            csvCodeLabelMapping,
            sortBy,
            sortOrder,
            sortSeries,
            yAxisOrderOverride,
            forceXAxisToBeTreatedAsCategories,
            calcAvgValue,
            referenceValueCode,
            vars,
            lang,
          }),
        );

        // eslint-disable-next-line @eslint-react/set-state-in-effect
        setErrorMessage(null);
      } catch {
        // eslint-disable-next-line @eslint-react/set-state-in-effect
        setErrorMessage(errorMessages.generic.getLabel());
        // eslint-disable-next-line @eslint-react/set-state-in-effect
        setParsedData(emptyData);
      }
    }
  }, [
    chartType,
    csvCodeLabelMapping,
    csvCodeLabelMappingProjectLevel,
    dataSourceType,
    forceXAxisToBeTreatedAsCategories,
    lang,
    pivotData,
    preParsedData,
    sortBy,
    sortOrder,
    sortSeries,
    staticCsvData,
    calcAvgValue,
    referenceValueCode,
    vars,
    yAxisOrderOverride,
  ]);

  const parsedNote = useMemo(() => {
    const parsed = hideNote
      ? ''
      : replaceAllVarsNameByVarsValue({
          string: note,
          vars,
          latestMin: parsedData?.latestYMin,
          latestMax: parsedData?.latestYMax,
          dataLastUpdateDate: finalDataLastUpdateDate,
          mapping: parsedData?.codeLabelMapping,
          lang,
        });
    return R.either(R.equals('<p></p>'), isNilOrEmpty)(parsed) ? null : parsed;
  }, [
    hideNote,
    note,
    vars,
    parsedData?.latestYMin,
    parsedData?.latestYMax,
    finalDataLastUpdateDate,
    parsedData?.codeLabelMapping,
    lang,
  ]);

  const parsedSource = useMemo(() => {
    const parsed = hideSource
      ? ''
      : replaceAllVarsNameByVarsValue({
          string: source,
          vars,
          latestMin: parsedData?.latestYMin,
          latestMax: parsedData?.latestYMax,
          dataLastUpdateDate: finalDataLastUpdateDate,
          mapping: parsedData?.codeLabelMapping,
          lang,
        });

    return R.either(R.equals('<p></p>'), isNilOrEmpty)(parsed) ? null : parsed;
  }, [
    hideSource,
    source,
    vars,
    parsedData?.latestYMin,
    parsedData?.latestYMax,
    finalDataLastUpdateDate,
    parsedData?.codeLabelMapping,
    lang,
  ]);

  const parsedDefinition = useMemo(() => {
    const parsed = replaceAllVarsNameByVarsValue({
      string: definition,
      vars,
      latestMin: parsedData?.latestYMin,
      latestMax: parsedData?.latestYMax,
      dataLastUpdateDate: finalDataLastUpdateDate,
      mapping: parsedData?.codeLabelMapping,
      lang,
    });

    return R.either(R.equals('<p></p>'), isNilOrEmpty)(parsed) ? null : parsed;
  }, [
    definition,
    vars,
    parsedData?.latestYMin,
    parsedData?.latestYMax,
    finalDataLastUpdateDate,
    parsedData?.codeLabelMapping,
    lang,
  ]);

  const headerRef = useRef(null);
  const chartContainerRef = useRef(null);
  const footerRef = useRef(null);
  const footerToolboxRef = useRef(null);

  const parsedTitle = useMemo(
    () =>
      hideTitle
        ? ''
        : replaceAllVarsNameByVarsValue({
            string: title,
            vars,
            latestMin: parsedData?.latestYMin,
            latestMax: parsedData?.latestYMax,
            dataLastUpdateDate: finalDataLastUpdateDate,
            mapping: parsedData?.codeLabelMapping,
            replaceMissingVarByBlank: true,
            lang,
          }),
    [
      title,
      vars,
      parsedData?.latestYMin,
      parsedData?.latestYMax,
      finalDataLastUpdateDate,
      parsedData?.codeLabelMapping,
      hideTitle,
      lang,
    ],
  );

  const parsedSubtitle = useMemo(
    () =>
      hideSubtitle
        ? ''
        : replaceAllVarsNameByVarsValue({
            string: subtitle,
            vars,
            latestMin: parsedData?.latestYMin,
            latestMax: parsedData?.latestYMax,
            dataLastUpdateDate: finalDataLastUpdateDate,
            mapping: parsedData?.codeLabelMapping,
            replaceMissingVarByBlank: true,
            lang,
          }),
    [
      subtitle,
      vars,
      parsedData?.latestYMin,
      parsedData?.latestYMax,
      finalDataLastUpdateDate,
      parsedData?.codeLabelMapping,
      hideSubtitle,
      lang,
    ],
  );

  const doesTitleOrSubtitleContainVar = useMemo(
    () => doesStringContainVar(title) || doesStringContainVar(subtitle),
    [title, subtitle],
  );

  const canTitleAndSubtitleBeDisplayed = !(
    doesTitleOrSubtitleContainVar && isFetching
  );

  const chartSize = use(ChartSizeContext);

  const [
    allHeightCalculationsHaveBeenDone,
    setAllHeightCalculationsHaveBeenDone,
  ] = useState(false);

  const processedAnnotations = useMemo(() => {
    if (!parsedData) return [];
    const normalizedAnnotations = normalizeAnnotationCodes(
      parsedData,
      usedAnnotations,
    );
    const filteredAnnotations = filterAndSortAnnotations(
      chartType,
      parsedData,
      normalizedAnnotations,
    );
    const translatedAnnotations = translateAnnotations(
      filteredAnnotations,
      parsedData.codeLabelMapping,
    );
    return translatedAnnotations;
  }, [chartType, parsedData, usedAnnotations]);

  const annotationsForFooter = useMemo(() => {
    return createAnnotationFooter(processedAnnotations);
  }, [processedAnnotations]);

  const annotationsShouldBeDisplayedInTooltip =
    annotationsForFooter && (footerHeight === 0 || displayAnnotationsAsTooltip);

  // height calculations
  useEffect(() => {
    const chartContainerStyle = getComputedStyle(chartContainerRef.current);
    const chartContainerPaddingTop = parseFloat(chartContainerStyle.paddingTop);
    const chartContainerPaddingBottom = parseFloat(
      chartContainerStyle.paddingBottom,
    );
    const chartContainerVerticalPadding =
      chartContainerPaddingTop + chartContainerPaddingBottom;

    const innerHeight = height - chartContainerVerticalPadding;

    const isThereEnoughSpaceForFooter =
      displayNoteAsTooltip &&
      displaySourceAsTooltip &&
      displayAnnotationsAsTooltip
        ? false
        : innerHeight -
            footerRef.current.getBoundingClientRect().height -
            (hideToolbox
              ? 0
              : footerToolboxRef.current.getBoundingClientRect().height) >=
          minChartHeightForFooterDisplay;

    setHeaderHeight(headerRef.current.getBoundingClientRect().height);

    setFooterHeight(
      isThereEnoughSpaceForFooter
        ? footerRef.current.getBoundingClientRect().height
        : 0,
    );

    setChartHeight(
      innerHeight -
        headerRef.current.getBoundingClientRect().height -
        (hideToolbox
          ? 0
          : footerToolboxRef.current.getBoundingClientRect().height) -
        (isThereEnoughSpaceForFooter
          ? footerRef.current.getBoundingClientRect().height
          : 0),
    );

    // eslint-disable-next-line @eslint-react/set-state-in-effect
    setAllHeightCalculationsHaveBeenDone(true);
  }, [
    width,
    height,
    parsedTitle,
    parsedSubtitle,
    annotationsForFooter,
    note,
    source,
    displayNoteAsTooltip,
    displaySourceAsTooltip,
    hideToolbox,
    displayAnnotationsAsTooltip,
  ]);

  const chartCanBedisplayed =
    !isFetching &&
    R.isNil(errorMessage) &&
    !R.isNil(parsedData) &&
    allHeightCalculationsHaveBeenDone;

  const screenHeight = useMemo(() => window.screen.height, []);

  const openChartFullScreen = () => {
    setIsFullScreen(true);
    chartRef.current?.chart.fullscreen.open();
  };
  const fullscreenClose = useCallback(() => {
    setIsFullScreen(false);
  }, []);

  const noteShouldBeDisplayedInTooltip =
    !R.isNil(parsedNote) && (footerHeight === 0 || displayNoteAsTooltip);

  const sourceShouldBeDisplayedInTooltip =
    !R.isNil(parsedSource) && (footerHeight === 0 || displaySourceAsTooltip);

  const csvExportColumnHeaderFormatter = useMemo(() => {
    if (isNilOrEmpty(parsedTitle) && isNilOrEmpty(parsedSubtitle)) {
      return () => false;
    }

    return (item) => {
      if (item?.coll === 'xAxis' || (chartType === chartTypes.pie && !item)) {
        if (isNilOrEmpty(parsedSubtitle)) {
          return `${striptags(parsedTitle)}"\n"Category`;
        }
        if (isNilOrEmpty(parsedTitle)) {
          return `${striptags(parsedSubtitle)}"\n"Category`;
        }
        return `${striptags(parsedTitle)}"\n"${striptags(
          parsedSubtitle,
        )}"\n"Category`;
      }
      return false;
    };
  }, [parsedTitle, parsedSubtitle, chartType]);

  const actionButtonClick = useCallback(() => {
    document.dispatchEvent(
      new CustomEvent('cbChartActionButtonClicked', {
        detail: {
          chartId: id || '',
        },
      }),
    );
  }, [id]);

  const tooltipOutside = !(isFullScreen || !isNilOrEmpty(tooltipContainerId));

  const finalCustomTooltip = useMemo(
    () => R.replace(/\r\n/gm, '', customTooltip || ''),
    [customTooltip],
  );

  const animationRenderedRef = useRef(false);

  // get create option func inside effect because of lazy loading
  useEffect(() => {
    const getCreateOptionsFunc = async () => {
      const func = await getCreateOptionsFuncForChartType(chartType);
      setCreateOptionsFuncChartType(chartType);
      setCreateOptionsFuncForChartType(() => func);
    };

    getCreateOptionsFunc();
  }, [chartType]);

  // optimization: all arrays, objects should be memoized to avoid useless/costly re-renders
  // caused by effect that call setMergedOptions
  // (arrays and objects cannot be correctly memoized by React.memo)
  const colorPaletteInternal = useMemoForArrayOrObject(colorPalette);
  const smallerColorPalettesInternal =
    useMemoForArrayOrObject(smallerColorPalettes);
  const highlightColorsInternal = useMemoForArrayOrObject(highlightColors);
  const smallerHighlightColorsInternal = useMemoForArrayOrObject(
    smallerHighlightColors,
  );
  const highlightOutlineColorsInternal = useMemoForArrayOrObject(
    highlightOutlineColors,
  );
  const smallerHighlightOutlineColorsInternal = useMemoForArrayOrObject(
    smallerHighlightOutlineColors,
  );
  const mapColorValueStepsInternal =
    useMemoForArrayOrObject(mapColorValueSteps);
  const optionsOverrideInternal = useMemoForArrayOrObject(optionsOverride);

  // create merged chart options (default + optionsOverride)
  // this must be done a minimum amount of time because it causes Highcharts chart rerender which is costly
  useEffect(() => {
    if (
      !isFetching &&
      R.isNil(errorMessage) &&
      !R.isNil(createOptionsFuncForChartType) &&
      // Make sure whe create options function is up-to-date for the desired chart type
      createOptionsFuncChartType === chartType &&
      !R.isNil(parsedData) &&
      allHeightCalculationsHaveBeenDone
    ) {
      if (parsedData?.dotStatServerFetchFailed) {
        // eslint-disable-next-line @eslint-react/set-state-in-effect
        setErrorMessage(errorMessages.generic.getLabel());

        trackChartError(
          id,
          R.pathOr('', ['preParsedData', 'dotStatInfo', 'error'], parsedData),
        );

        return;
      }

      if (
        parsedData?.dotStatResponseWasEmpty === true ||
        isParsedDataEmpty(parsedData)
      ) {
        // eslint-disable-next-line @eslint-react/set-state-in-effect
        setErrorMessage(errorMessages.noData.getLabel());
        return;
      }

      const defaultOptions = createOptionsFuncForChartType({
        chartType,
        data: parsedData,
        vars,
        title: isFullScreen ? parsedTitle : '',
        subtitle: isFullScreen ? parsedSubtitle : '',
        footer: isFullScreen
          ? createFooter({
              source: parsedSource,
              note: parsedNote,
              annotations: annotationsForFooter,
            })
          : '',
        colorPalette: colorPaletteInternal,
        smallerColorPalettes: smallerColorPalettesInternal,
        fixedColorIndexBySeries,
        paletteStartingColor,
        highlight,
        baseline,
        highlightColors: highlightColorsInternal,
        smallerHighlightColors: smallerHighlightColorsInternal,
        highlightOutlineColors: highlightOutlineColorsInternal,
        smallerHighlightOutlineColors: smallerHighlightOutlineColorsInternal,
        pivotValue,
        mapType,
        mapAutoShade,
        mapDisplayCountriesName,
        mapColorValueSteps: mapColorValueStepsInternal,
        stacking,
        maxNumberOfDecimals,
        maxNumberOfDecimalsXAxis,
        numberPrefix,
        numberPrefixXAxis,
        numberSuffix,
        numberSuffixXAxis,
        decimalPoint,
        customTooltip: finalCustomTooltip,
        height: isFullScreen ? screenHeight : chartHeight,
        chartSize,
        hideLegend,
        hideXAxisLabels,
        hideYAxisLabels,
        hideLineSymbols,
        fullscreenClose,
        tooltipOutside,
        csvExportcolumnHeaderFormatter: csvExportColumnHeaderFormatter,
        isFullScreen,
        forceXAxisToBeTreatedAsCategories,
        lang,
        inlineLabels,
        disableLegendInteraction,
        sortOrder,
        disableAnimation: disableAnimation || animationRenderedRef.current,
        annotations: processedAnnotations,
      });

      setMergedOptions(
        deepMergeUserOptionsWithDefaultOptions(
          defaultOptions,
          optionsOverrideInternal || {},
        ),
      );

      const timer = setTimeout(() => {
        animationRenderedRef.current = true;
      }, animationConfig.duration);

      return () => clearTimeout(timer);
    } else {
      // eslint-disable-next-line @eslint-react/set-state-in-effect
      setMergedOptions(null);
    }
  }, [
    baseline,
    chartHeight,
    chartType,
    colorPaletteInternal,
    csvExportColumnHeaderFormatter,
    decimalPoint,
    fullscreenClose,
    hideLegend,
    hideXAxisLabels,
    hideYAxisLabels,
    hideLineSymbols,
    highlight,
    isFullScreen,
    chartSize,
    pivotValue,
    mapType,
    mapAutoShade,
    mapDisplayCountriesName,
    mapColorValueStepsInternal,
    stacking,
    maxNumberOfDecimals,
    maxNumberOfDecimalsXAxis,
    numberPrefix,
    numberPrefixXAxis,
    numberSuffix,
    numberSuffixXAxis,
    finalCustomTooltip,
    paletteStartingColor,
    parsedData,
    parsedSubtitle,
    parsedTitle,
    screenHeight,
    smallerColorPalettesInternal,
    highlightColorsInternal,
    smallerHighlightColorsInternal,
    highlightOutlineColorsInternal,
    smallerHighlightOutlineColorsInternal,
    fixedColorIndexBySeries,
    tooltipOutside,
    vars,
    optionsOverrideInternal,
    parsedDefinition,
    parsedSource,
    parsedNote,
    lang,
    forceXAxisToBeTreatedAsCategories,
    isFetching,
    errorMessage,
    allHeightCalculationsHaveBeenDone,
    createOptionsFuncChartType,
    createOptionsFuncForChartType,
    inlineLabels,
    disableLegendInteraction,
    id,
    sortOrder,
    processedAnnotations,
    annotationsForFooter,
    disableAnimation,
  ]);

  useEffect(() => {
    const handleExitFullScreen = () => {
      if (!document.fullscreen) {
        setIsFullScreen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleExitFullScreen);

    return () => {
      document.removeEventListener('fullscreenchange', handleExitFullScreen);
    };
  }, [isFullScreen]);

  useEffect(() => {
    if (
      R.includes(dataSourceType, [
        dataSourceTypes.dotStat.value,
        dataSourceTypes.csv.value,
      ])
    ) {
      // eslint-disable-next-line @eslint-react/set-state-in-effect
      setFinalDataLastUpdateDate(dataLastUpdateDate);
    }
  }, [dataSourceType, dataLastUpdateDate]);

  const shouldDisplayFooterToolbox = useMemo(() => {
    if (hideToolbox || hideBorder) {
      return false;
    }
    if (!isThereControlsToDisplay && chartSize === chartSizes.small) {
      return false;
    }
    if (isThereControlsToDisplay && chartSize === chartSizes.small) {
      return isFixedChartHeight;
    }

    return true;
  }, [
    hideToolbox,
    isThereControlsToDisplay,
    chartSize,
    isFixedChartHeight,
    hideBorder,
  ]);

  return (
    <>
      <div
        ref={chartContainerRef}
        className={`cb-chart ${getSizeCssClass(chartSize)}`}
        style={{
          ...(isThereControlsToDisplay || shouldDisplayFooterToolbox
            ? { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }
            : {}),
        }}
      >
        <div
          ref={headerRef}
          className={`cb-header-container ${R.isNil(headerHeight) ? 'cb-hidden' : ''}`}
          style={
            R.isNil(headerHeight)
              ? {
                  width,
                  position: 'fixed',
                  visibility: 'hidden',
                  boxSizing: 'border-box',
                }
              : {}
          }
        >
          {!(
            isNilOrEmpty(parsedTitle) &&
            isNilOrEmpty(parsedSubtitle) &&
            hideToolbox
          ) && (
            <Header
              chartType={chartType}
              inlineLabels={inlineLabels || false}
              title={parsedTitle}
              subtitle={parsedSubtitle}
              definition={parsedDefinition}
              lang={lang}
              note={parsedNote}
              source={parsedSource}
              annotationsForFooter={annotationsForFooter}
              canTitleAndSubtitleBeDisplayed={canTitleAndSubtitleBeDisplayed}
              displayNoteAsTooltip={displayNoteAsTooltip}
              noteShouldBeDisplayedInTooltip={noteShouldBeDisplayedInTooltip}
              sourceShouldBeDisplayedInTooltip={
                sourceShouldBeDisplayedInTooltip
              }
              hideToolbox={hideToolbox}
              exportDisabled={!chartCanBedisplayed}
              onDownloadData={onDownloadData}
              onExpandChart={onExpandChart}
              openChartFullScreen={openChartFullScreen}
              displayActionButton={displayActionButton}
              actionButtonLabel={actionButtonLabel}
              onActionButtonClick={actionButtonClick}
              tooltipContainerId={tooltipContainerId}
              chartRef={chartRef}
              imagePreviewUrl={chartUrls.imagePreviewUrl}
              shareUrl={chartUrls.shareUrl}
              hideBorder={hideBorder}
            />
          )}
        </div>

        {chartCanBedisplayed && !R.isNil(mergedOptions) ? (
          <Suspense
            fallback={
              <CenteredContainer height={chartHeight}>
                <Spinner />
              </CenteredContainer>
            }
          >
            {/* eslint-disable-next-line @eslint-react/static-components -- Registry returns module-scope components. */}
            <ChartForType ref={chartRef} options={mergedOptions} />
          </Suspense>
        ) : (
          <CenteredContainer height={chartHeight}>
            {!R.isNil(errorMessage) ? errorMessage : <Spinner />}
          </CenteredContainer>
        )}

        <div
          ref={footerRef}
          className={`cb-footer ${R.isNil(footerHeight) || footerHeight === 0 ? 'cb-hidden' : ''}`}
          style={
            R.isNil(footerHeight) || footerHeight === 0
              ? {
                  width,
                  position: 'fixed',
                  visibility: 'hidden',
                  boxSizing: 'border-box',
                  ...fontStyleForTextElement(
                    textElementTypes.source,
                    chartSize,
                  ),
                }
              : fontStyleForTextElement(textElementTypes.source, chartSize)
          }
        >
          <div
            // eslint-disable-next-line @eslint-react/dom-no-dangerously-set-innerhtml
            dangerouslySetInnerHTML={{
              __html: R.compose(
                R.join(''),
                R.when(
                  () => !displayAnnotationsAsTooltip,
                  R.append(annotationsForFooter),
                ),
                R.when(() => !displaySourceAsTooltip, R.append(parsedSource)),
                R.when(() => !displayNoteAsTooltip, R.append(parsedNote)),
              )([]),
            }}
          />
        </div>
      </div>
      <div ref={footerToolboxRef}>
        {shouldDisplayFooterToolbox && (
          <FooterToolbox
            id={id}
            isFixedChartHeight={isFixedChartHeight}
            isThereControlsToDisplay={isThereControlsToDisplay}
            isControlPanelOpened={isControlPanelOpened}
            setIsControlPanelOpened={setIsControlPanelOpened}
            exportDisabled={!chartCanBedisplayed}
            lang={lang}
            chartRef={chartRef}
            onDownloadData={onDownloadData}
            chartType={chartType}
            inlineLabels={inlineLabels}
            displayNoteAsTooltip={displayNoteAsTooltip}
            note={note}
            parsedSubtitle={parsedSubtitle}
            parsedTitle={parsedTitle}
            source={source}
            imagePreviewUrl={chartUrls.imagePreviewUrl}
            shareUrl={chartUrls.shareUrl}
          />
        )}
      </div>
    </>
  );
};

HighchartsChart.propTypes = {
  id: PropTypes.string,
  dataSourceType: PropTypes.string,
  dotStatUrl: PropTypes.string,
  dotStatLang: PropTypes.string,
  dotStatXAxisDimension: PropTypes.string,
  dotStatYAxisDimension: PropTypes.string,
  dotStatStructure: PropTypes.object,
  dotStatToken: PropTypes.string,
  staticCsvData: PropTypes.string,
  forceXAxisToBeTreatedAsCategories: PropTypes.bool,
  csvCodeLabelMappingProjectLevel: PropTypes.string,
  csvCodeLabelMapping: PropTypes.string,
  dotStatCodeLabelMapping: PropTypes.string,
  dimensionCodeUsedWhenOnlyOneDimensionHasMoreThanOneMember: PropTypes.string,
  decimalPoint: PropTypes.string,
  preParsedData: PropTypes.object,
  pivotData: PropTypes.bool,
  chartType: PropTypes.oneOf(R.values(chartTypes)).isRequired,
  width: PropTypes.number.isRequired,
  height: PropTypes.number.isRequired,
  title: PropTypes.string,
  subtitle: PropTypes.string,
  definition: PropTypes.string,
  note: PropTypes.string,
  source: PropTypes.string,
  controlConnectedDotStatDimensionIds: PropTypes.array,
  setControls: PropTypes.func.isRequired,
  getControlsWithAvailability: PropTypes.func.isRequired,
  highlight: PropTypes.string,
  baseline: PropTypes.string,
  hideLegend: PropTypes.bool,
  hideXAxisLabels: PropTypes.bool,
  hideYAxisLabels: PropTypes.bool,
  pivotValue: PropTypes.string,
  mapType: PropTypes.string,
  mapAutoShade: PropTypes.bool,
  mapDisplayCountriesName: PropTypes.bool,
  mapColorValueSteps: PropTypes.array,
  stacking: PropTypes.string,
  colorPalette: PropTypes.array.isRequired,
  smallerColorPalettes: PropTypes.array,
  fixedColorIndexBySeries: PropTypes.string,
  paletteStartingColor: PropTypes.string,
  highlightColors: PropTypes.array.isRequired,
  smallerHighlightColors: PropTypes.arrayOf(
    PropTypes.arrayOf(PropTypes.string),
  ),
  highlightOutlineColors: PropTypes.arrayOf(
    PropTypes.arrayOf(PropTypes.string),
  ),
  smallerHighlightOutlineColors: PropTypes.arrayOf(
    PropTypes.arrayOf(PropTypes.string),
  ),
  sortBy: PropTypes.string,
  sortOrder: PropTypes.string,
  sortSeries: PropTypes.string,
  yAxisOrderOverride: PropTypes.string,
  maxNumberOfDecimals: PropTypes.string,
  maxNumberOfDecimalsXAxis: PropTypes.string,
  numberPrefix: PropTypes.string,
  numberPrefixXAxis: PropTypes.string,
  numberSuffix: PropTypes.string,
  numberSuffixXAxis: PropTypes.string,
  customTooltip: PropTypes.string,
  mapCountryDimension: PropTypes.string,
  displayNoteAsTooltip: PropTypes.bool,
  displaySourceAsTooltip: PropTypes.bool,
  displayAnnotationsAsTooltip: PropTypes.bool,
  displayActionButton: PropTypes.bool,
  actionButtonLabel: PropTypes.string,
  onExpandChart: PropTypes.func,
  onDownloadData: PropTypes.func,
  onDataReady: PropTypes.func,
  vars: PropTypes.object.isRequired,
  requiredVariablesName: PropTypes.array,
  lang: PropTypes.string.isRequired,
  hideTitle: PropTypes.bool,
  hideSubtitle: PropTypes.bool,
  hideNote: PropTypes.bool,
  hideSource: PropTypes.bool,
  hideToolbox: PropTypes.bool,
  hideLineSymbols: PropTypes.bool,
  inlineLabels: PropTypes.bool,
  disableLegendInteraction: PropTypes.bool,
  tooltipContainerId: PropTypes.string,
  debug: PropTypes.bool,
  optionsOverride: PropTypes.object,
  varForDotStatSymbolMinMax: PropTypes.string,
  calcAvgValue: PropTypes.bool,
  referenceValueCode: PropTypes.string,
  dataLastUpdateDate: PropTypes.string,
  disableAnimation: PropTypes.bool,
  isFixedChartHeight: PropTypes.bool.isRequired,
  isThereControlsToDisplay: PropTypes.bool.isRequired,
  isControlPanelOpened: PropTypes.bool,
  setIsControlPanelOpened: PropTypes.func,
  hideBorder: PropTypes.bool.isRequired,
  annotations: PropTypes.arrayOf(PropTypes.object),
};

export default memo(HighchartsChart);
