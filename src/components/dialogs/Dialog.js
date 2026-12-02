import { useRef, useEffect } from 'react';
import PropTypes from 'prop-types';

import CloseIcon from '../Icons/CloseIcon';
import { fontColors } from '../../constants/styling';

const Dialog = ({ isOpened, closeDialog, title, children }) => {
  const ref = useRef();

  useEffect(() => {
    if (isOpened) {
      ref.current?.showModal();
    } else {
      ref.current?.close();
    }
  }, [isOpened]);

  return (
    <dialog
      ref={ref}
      onCancel={closeDialog}
      closedby="any"
      className="cb-dialog"
      style={{ color: fontColors.dark }}
    >
      <div className="cb-dialog-header">
        <div style={{ padding: '23px' }}>{title}</div>
        <div
          className="cb-dialog-close"
          style={{
            display: 'flex',
            padding: '18px 19px',
            alignItems: 'center',
            cursor: 'pointer',
          }}
          onClick={closeDialog}
        >
          <CloseIcon />
        </div>
      </div>
      <div>{children}</div>
    </dialog>
  );
};

Dialog.propTypes = {
  isOpened: PropTypes.bool.isRequired,
  closeDialog: PropTypes.func.isRequired,
  title: PropTypes.string.isRequired,
  children: PropTypes.node,
};

export default Dialog;
