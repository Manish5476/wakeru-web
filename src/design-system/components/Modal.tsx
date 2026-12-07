'use client';

import React, { useEffect, useId, useRef, type CSSProperties } from 'react';
import { AppIcon } from './AppIcon';
import { Button, type ButtonVariant } from './Button';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
  dismissible?: boolean;
  variant?: 'responsive' | 'center' | 'sheet' | 'drawer';
}

const MAX_WIDTH_CLASS: Record<NonNullable<ModalProps['size']>, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
};

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidth,
  size = 'md',
  dismissible = true,
  variant = 'responsive',
}: ModalProps) {
  const chosenSize = maxWidth || size;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (e: Event) => {
      if (!dismissible) {
        e.preventDefault();
        return;
      }
      onClose();
    };

    const handleClose = () => {
      if (isOpen) {
        onClose();
      }
    };

    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;

    const handlePointerDown = (e: PointerEvent) => {
      if (!dismissible || supportsClosedBy) return;
      pressedOutsideRef.current = isOutside(e);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!dismissible || supportsClosedBy) return;
      if (pressedOutsideRef.current && isOutside(e)) {
        dialog.close();
      }
      pressedOutsideRef.current = false;
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);

    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dismissible, isOpen, onClose]);

  const placementClass =
    variant === 'drawer'
      ? 'm-0 ml-auto mr-0 h-dvh w-full'
      : variant === 'sheet'
      ? 'mt-auto mb-0 mx-auto w-full rounded-b-none'
      : variant === 'center'
        ? 'm-auto w-full'
        : 'mt-auto mb-0 mx-auto w-full sm:m-auto';

  const dialogBorderRadius: CSSProperties =
    variant === 'drawer'
      ? {
          borderTopLeftRadius: 'var(--token-semantic-radii-modal)',
          borderTopRightRadius: 'var(--token-primitive-radius-none)',
          borderBottomLeftRadius: 'var(--token-semantic-radii-modal)',
          borderBottomRightRadius: 'var(--token-primitive-radius-none)',
        }
      : variant === 'sheet'
      ? {
          borderTopLeftRadius: 'var(--token-semantic-radii-sheet)',
          borderTopRightRadius: 'var(--token-semantic-radii-sheet)',
          borderBottomLeftRadius: 'var(--token-primitive-radius-none)',
          borderBottomRightRadius: 'var(--token-primitive-radius-none)',
        }
      : {
          borderRadius: 'var(--token-semantic-radii-modal)',
        };

  return (
    <dialog
      ref={dialogRef}
      closedby={dismissible ? 'any' : 'none'}
      aria-labelledby={title ? titleId : undefined}
      aria-label={!title ? description || 'Dialog' : undefined}
      className={`${placementClass} ${MAX_WIDTH_CLASS[chosenSize]} p-0 overflow-hidden open:flex open:flex-col`}
      style={{
        ...dialogBorderRadius,
        backgroundColor: 'var(--token-component-colors-modal-background)',
        color: 'var(--token-component-colors-modal-text)',
        borderColor: 'var(--token-component-colors-modal-border)',
        borderWidth: 'var(--token-semantic-borders-default)',
        borderStyle: 'solid',
        boxShadow: 'var(--token-component-shadows-modal)',
        maxHeight: variant === 'drawer' ? '100dvh' : '90dvh',
        ...(variant === 'drawer'
          ? {
              height: '100dvh',
              marginTop: 0,
              marginBottom: 0,
              marginLeft: 'auto',
              marginRight: 0,
            }
          : {}),
      }}
    >
      {variant !== 'center' && variant !== 'drawer' ? (
        <div
          aria-hidden="true"
          className="mx-auto shrink-0 rounded-full sm:hidden"
          style={{
            width: 'var(--token-primitive-spacing-10)',
            height: 'var(--token-primitive-spacing-1)',
            marginTop: 'var(--token-primitive-spacing-2)',
            backgroundColor: 'var(--token-semantic-colors-border-strong)',
          }}
        />
      ) : null}
      {(title || description || dismissible) && (
        <div
          className="flex items-start justify-between border-b shrink-0"
          style={{
            padding: 'var(--token-semantic-spacing-card-padding)',
            borderColor: 'var(--token-semantic-colors-border-subtle)',
            gap: 'var(--token-primitive-spacing-3)',
          }}
        >
          <div className="min-w-0 flex-1" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--token-primitive-spacing-1)' }}>
            {title ? (
              <h1
                id={titleId}
                className="font-bold leading-snug"
                style={{
                  fontSize: 'var(--token-primitive-font-size-lg)',
                  color: 'var(--token-semantic-colors-text-primary)',
                }}
              >
                {title}
              </h1>
            ) : null}
            {description ? (
              <p
                className="text-xs"
                style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
              >
                {description}
              </p>
            ) : null}
          </div>

          {dismissible ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="inline-flex items-center justify-center rounded-full shrink-0 cursor-pointer transition-colors"
              style={{
                minWidth: 'var(--token-semantic-sizes-control-sm)',
                minHeight: 'var(--token-semantic-sizes-control-sm)',
                color: 'var(--token-semantic-colors-text-secondary)',
                backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
              }}
            >
              <AppIcon name="x" size={16} />
            </button>
          ) : null}
        </div>
      )}

      <div
        className="overflow-y-auto flex-1 safe-pb"
        style={{ padding: 'var(--token-semantic-spacing-card-padding)' }}
      >
        {children}
      </div>

      {footer ? (
        <div
          className="flex items-center justify-end border-t shrink-0 safe-pb"
          style={{
            gap: 'var(--token-primitive-spacing-3)',
            padding: 'var(--token-semantic-spacing-card-padding)',
            backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
            borderColor: 'var(--token-semantic-colors-border-subtle)',
          }}
        >
          {footer}
        </div>
      ) : null}
    </dialog>
  );
}

export interface DialogActionButton {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'destructive' | 'cancel';
  icon?: string;
}

export interface CenterDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  tone?: 'default' | 'warning' | 'destructive' | 'success';
  cancelable?: boolean;
  buttons: DialogActionButton[];
  onClose: () => void;
}

export function CenterDialog({
  visible,
  title,
  message,
  tone = 'default',
  cancelable = true,
  buttons,
  onClose,
}: CenterDialogProps) {
  const mapVariant = (variant?: DialogActionButton['variant']): ButtonVariant => {
    if (variant === 'destructive') return 'destructive';
    if (variant === 'primary') return 'primary';
    if (variant === 'cancel' || variant === 'secondary') return 'outline';
    return 'secondary';
  };

  const toneIcon =
    tone === 'destructive'
      ? 'triangle-alert'
      : tone === 'warning'
        ? 'alert-circle'
        : tone === 'success'
          ? 'check-circle'
          : 'info';

  const toneColor =
    tone === 'destructive'
      ? 'var(--token-semantic-colors-feedback-danger)'
      : tone === 'warning'
        ? 'var(--token-semantic-colors-feedback-warning)'
        : tone === 'success'
          ? 'var(--token-semantic-colors-feedback-success)'
          : 'var(--token-semantic-colors-interaction-primary-default)';

  return (
    <Modal
      isOpen={visible}
      onClose={onClose}
      variant="center"
      size="sm"
      dismissible={cancelable}
      title={
        <span className="inline-flex items-center gap-2">
          <AppIcon name={toneIcon} size={18} color={toneColor} />
          <span>{title}</span>
        </span>
      }
      footer={
        <>
          {buttons.map((btn, index) => (
            <Button
              key={`${btn.label}-${index}`}
              variant={mapVariant(btn.variant)}
              size="sm"
              autoFocus={btn.variant === 'cancel'}
              onClick={() => {
                onClose();
                btn.onPress?.();
              }}
            >
              {btn.label}
            </Button>
          ))}
        </>
      }
    >
      {message ? (
        <p
          className="text-sm leading-relaxed"
          style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
        >
          {message}
        </p>
      ) : null}
    </Modal>
  );
}

export interface BottomSheetProps {
  visible?: boolean;
  isOpen?: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function BottomSheet({
  visible,
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
}: BottomSheetProps) {
  return (
    <Modal
      isOpen={Boolean(visible ?? isOpen)}
      onClose={onClose}
      title={title}
      description={description}
      footer={footer}
      variant="sheet"
      size="lg"
    >
      {children}
    </Modal>
  );
}

export interface ActionSheetProps {
  visible: boolean;
  title?: string;
  message?: string;
  cancelLabel?: string;
  options: DialogActionButton[];
  onClose: () => void;
}

export function ActionSheet({
  visible,
  title,
  message,
  cancelLabel = 'Cancel',
  options,
  onClose,
}: ActionSheetProps) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title={title} description={message}>
      <div className="flex flex-col" style={{ gap: 'var(--token-primitive-spacing-2)' }}>
        {options.map((opt, idx) => (
          <Button
            key={`${opt.label}-${idx}`}
            variant={opt.variant === 'destructive' ? 'destructive' : 'secondary'}
            fullWidth
            leftIcon={opt.icon ? <AppIcon name={opt.icon} size={18} /> : undefined}
            onClick={() => {
              onClose();
              opt.onPress?.();
            }}
          >
            {opt.label}
          </Button>
        ))}
        <Button variant="ghost" fullWidth onClick={onClose} autoFocus>
          {cancelLabel}
        </Button>
      </div>
    </BottomSheet>
  );
}

export default Modal;
