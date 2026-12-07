import { useMemo, lazy, Suspense, useCallback, use } from 'react';
import PropTypes from 'prop-types';
import * as R from 'ramda';

import { controlTypes } from '../../constants/chart';
import ControlFallback from '../ControlFallback';
import ChartSizeContext from '../../contexts/ChartSizeContext';
import { getSizeCssClass } from '../../utils/stylingUtil';

// dynamic import for code splitting
const ControlTimeSlider = lazy(() => import('./ControlTimeSlider'));
const ControlSelect = lazy(() => import('./ControlSelect'));

const controlByType = {
  [controlTypes.timeSlider.value]: ControlTimeSlider,
  [controlTypes.select.value]: ControlSelect,
};

const getControlForType = R.prop(R.__, controlByType);

const Controls = ({
  controls = [],
  vars,
  changeVar,
  codeLabelMapping = null,
  noData,
  controlIdForWhichDataLoadingIsPending,
  onControlChange,
  lang,
}) => {
  const chartSize = use(ChartSizeContext);

  const validControls = useMemo(
    () => R.filter((c) => R.has(c.type, controlTypes), controls),
    [controls],
  );

  const disabledControlIds = useMemo(() => {
    if (!controlIdForWhichDataLoadingIsPending) {
      return [];
    }

    return R.compose(
      R.map(R.prop('id')),
      R.reject(R.propEq(controlIdForWhichDataLoadingIsPending, 'id')),
      R.filter(R.propEq(true, 'connectedToDotStat')),
    )(controls);
  }, [controls, controlIdForWhichDataLoadingIsPending]);

  const isDisabled = useCallback(
    (id) => R.includes(id, disabledControlIds),
    [disabledControlIds],
  );

  const sizeCssClass = getSizeCssClass(chartSize);

  return R.isEmpty(validControls) ? null : (
    <div
      className={`cb-controls ${sizeCssClass}`}
      style={{ display: 'flex', flexWrap: 'wrap' }}
    >
      {R.map((c) => {
        // eslint-disable-next-line @eslint-react/static-components -- Registry returns module-scope components.
        const ControlComponent = getControlForType(c.type);
        return (
          <Suspense key={c.id} fallback={<ControlFallback {...c} />}>
            {/* eslint-disable-next-line @eslint-react/static-components -- Registry returns module-scope components. */}
            <ControlComponent
              key={c.id}
              vars={vars}
              changeVar={changeVar}
              codeLabelMapping={codeLabelMapping}
              noData={noData}
              onControlChange={onControlChange}
              lang={lang}
              {...R.omit(['codeLabelMapping'], c)}
              disabled={isDisabled(c.id)}
            />
          </Suspense>
        );
      }, controls)}
    </div>
  );
};

Controls.propTypes = {
  controls: PropTypes.array,
  vars: PropTypes.object.isRequired,
  changeVar: PropTypes.func.isRequired,
  codeLabelMapping: PropTypes.object,
  noData: PropTypes.bool.isRequired,
  controlIdForWhichDataLoadingIsPending: PropTypes.string,
  onControlChange: PropTypes.func.isRequired,
  lang: PropTypes.string.isRequired,
};

export default Controls;
