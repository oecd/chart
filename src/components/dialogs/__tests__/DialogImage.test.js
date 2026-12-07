import { fireEvent, render, screen } from '@testing-library/react';

import DialogImage from '../DialogImage';

const props = {
  isOpened: true,
  lang: 'en',
  imagePreviewUrl: 'https://example.com/preview.png',
};

test('shows a spinner until the preview loads', () => {
  render(<DialogImage {...props} />);
  const image = screen.getByRole('img', { hidden: true });

  expect(screen.getByTestId('spinner')).toBeInTheDocument();
  expect(image).not.toBeVisible();

  fireEvent.load(image);

  expect(screen.queryByTestId('spinner')).not.toBeInTheDocument();
  expect(image).toBeVisible();
});

test('stops loading and exposes the alternative text when the preview fails', () => {
  render(<DialogImage {...props} />);
  const image = screen.getByRole('img', { hidden: true });

  fireEvent.error(image);

  expect(screen.queryByTestId('spinner')).not.toBeInTheDocument();
  expect(image).toBeVisible();
  expect(image).toHaveAttribute('alt', expect.any(String));
});

test('restarts loading when the preview URL changes or the dialog reopens', () => {
  const { rerender } = render(<DialogImage {...props} />);
  fireEvent.load(screen.getByRole('img', { hidden: true }));

  const nextProps = {
    ...props,
    imagePreviewUrl: 'https://example.com/new.png',
  };
  rerender(<DialogImage {...nextProps} />);
  expect(screen.getByTestId('spinner')).toBeInTheDocument();

  fireEvent.load(screen.getByRole('img', { hidden: true }));
  rerender(<DialogImage {...nextProps} isOpened={false} />);
  expect(screen.queryByTestId('spinner')).not.toBeInTheDocument();

  rerender(<DialogImage {...nextProps} />);
  expect(screen.getByTestId('spinner')).toBeInTheDocument();
  expect(screen.getByRole('img', { hidden: true })).not.toBeVisible();
});
