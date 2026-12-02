import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

const toast = (message) =>
  MySwal.fire({
    position: 'top-end',
    title: message,
    showConfirmButton: false,
    timer: 1500,
    animation: true,
    toast: true,
  });

export default toast;
