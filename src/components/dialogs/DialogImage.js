import { useState } from 'react';
import PropTypes from 'prop-types';

import Spinner from '../Spinner';
import { getTranslation, translationKeys } from '../../constants/translation';

const ImagePreview = ({ imagePreviewUrl, lang }) => {
  const [isPreviewLoading, setIsPreviewLoading] = useState(true);
  const chartPreviewLabel = getTranslation(translationKeys.chartPreview, lang);

  return (
    <div style={{ position: 'relative' }} aria-busy={isPreviewLoading}>
      {isPreviewLoading && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Spinner />
        </div>
      )}
      <img
        src={imagePreviewUrl}
        alt={chartPreviewLabel}
        width="720"
        height="270"
        onLoad={() => setIsPreviewLoading(false)}
        onError={() => setIsPreviewLoading(false)}
        style={{
          display: 'block',
          width: '360px',
          maxWidth: '100%',
          height: '180px',
          visibility: isPreviewLoading ? 'hidden' : 'visible',
        }}
      />
    </div>
  );
};

ImagePreview.propTypes = {
  imagePreviewUrl: PropTypes.string.isRequired,
  lang: PropTypes.string.isRequired,
};

const DialogImage = ({ isOpened, imagePreviewUrl, lang }) => (
  <div className="cb-dialog-image">
    {isOpened && (
      <ImagePreview
        key={imagePreviewUrl}
        imagePreviewUrl={imagePreviewUrl}
        lang={lang}
      />
    )}
  </div>
);

DialogImage.propTypes = {
  isOpened: PropTypes.bool,
  imagePreviewUrl: PropTypes.string.isRequired,
  lang: PropTypes.string.isRequired,
};

export default DialogImage;
