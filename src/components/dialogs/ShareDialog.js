import PropTypes from 'prop-types';
import {
  FacebookShareButton,
  XShareButton,
  LinkedinShareButton,
} from 'react-share';

import Dialog from './Dialog';
import DialogImage from './DialogImage';
import { getTranslation, translationKeys } from '../../constants/translation';
import FacebookIcon from '../Icons/FacebookIcon';
import XIcon from '../Icons/XIcon';
import LinkedinIcon from '../Icons/LinkedinIcon';

const ShareDialog = ({
  isOpened,
  closeDialog,
  lang,
  imagePreviewUrl,
  shareUrl,
}) => {
  const shareLabel = getTranslation(translationKeys.share, lang);
  const shareThisChartLabel = getTranslation(
    translationKeys.shareThisChartOption,
    lang,
  );

  return (
    <Dialog isOpened={isOpened} closeDialog={closeDialog} title={shareLabel}>
      <DialogImage
        isOpened={isOpened}
        imagePreviewUrl={imagePreviewUrl}
        lang={lang}
      />
      <div style={{ display: 'flex', gap: '8px', padding: '8px 24px' }}>
        <FacebookShareButton
          url={shareUrl}
          aria-label={`${shareThisChartLabel} Facebook`}
          className="cb-dialog-share-button"
          style={{ flex: 1, backgroundColor: '#0866ff' }}
        >
          <FacebookIcon />
        </FacebookShareButton>
        <XShareButton
          url={shareUrl}
          aria-label={`${shareThisChartLabel} X`}
          className="cb-dialog-share-button"
          style={{ flex: 1, backgroundColor: '#000000' }}
        >
          <XIcon />
        </XShareButton>
        <LinkedinShareButton
          url={shareUrl}
          aria-label={`${shareThisChartLabel} LinkedIn`}
          className="cb-dialog-share-button"
          style={{ flex: 1, backgroundColor: '#0a66c2' }}
        >
          <LinkedinIcon />
        </LinkedinShareButton>
      </div>
    </Dialog>
  );
};

ShareDialog.propTypes = {
  isOpened: PropTypes.bool,
  closeDialog: PropTypes.func.isRequired,
  lang: PropTypes.string.isRequired,
  imagePreviewUrl: PropTypes.string.isRequired,
  shareUrl: PropTypes.string.isRequired,
};

export default ShareDialog;
