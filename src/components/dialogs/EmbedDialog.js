import PropTypes from 'prop-types';
import * as R from 'ramda';

import Dialog from './Dialog';
import DialogImage from './DialogImage';
import { getTranslation, translationKeys } from '../../constants/translation';
import toast from '../../utils/toast';

const EmbedDialog = ({
  isOpened,
  closeDialog,
  lang,
  imagePreviewUrl,
  shareUrl,
}) => {
  const embedLabel = getTranslation(translationKeys.embed, lang);
  const copyLabel = getTranslation(translationKeys.copy, lang);
  const codeCopiedLabel = getTranslation(translationKeys.codeCopied, lang);

  const code = `
      <iframe
        src="${shareUrl}"
        width="800"
        height="600"
        frameborder="0"
        allowfullscreen
        scrolling="no"
        allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share;"
        referrerpolicy="strict-origin"
      ></iframe>
  `;

  return (
    <Dialog isOpened={isOpened} closeDialog={closeDialog} title={embedLabel}>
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
        <div className="cb-input" style={{ wordBreak: 'break-all' }}>
          {R.take(170, code)}...
        </div>
      </div>
      <div className="cb-dialog-footer">
        <button
          className="cb-dialog-button"
          onClick={() => {
            navigator.clipboard.writeText(code);
            toast(codeCopiedLabel);
            closeDialog();
          }}
        >
          {copyLabel}
        </button>
      </div>
    </Dialog>
  );
};

EmbedDialog.propTypes = {
  isOpened: PropTypes.bool,
  closeDialog: PropTypes.func.isRequired,
  lang: PropTypes.string.isRequired,
  imagePreviewUrl: PropTypes.string.isRequired,
  shareUrl: PropTypes.string.isRequired,
};

export default EmbedDialog;
