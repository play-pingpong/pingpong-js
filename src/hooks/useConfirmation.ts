import { useState } from 'react';

interface ConfirmationOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
}

interface ConfirmationState {
  isOpen: boolean;
  options: ConfirmationOptions | null;
  onConfirm: (() => void) | null;
}

export const useConfirmation = () => {
  const [state, setState] = useState<ConfirmationState>({
    isOpen: false,
    options: null,
    onConfirm: null
  });

  const showConfirmation = (
    options: ConfirmationOptions,
    onConfirm: () => void
  ) => {
    setState({
      isOpen: true,
      options,
      onConfirm
    });
  };

  const hideConfirmation = () => {
    setState({
      isOpen: false,
      options: null,
      onConfirm: null
    });
  };

  const handleConfirm = () => {
    if (state.onConfirm) {
      state.onConfirm();
    }
    hideConfirmation();
  };

  return {
    isOpen: state.isOpen,
    options: state.options,
    showConfirmation,
    hideConfirmation,
    handleConfirm
  };
};
