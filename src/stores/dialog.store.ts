import { create } from 'zustand';
import { stripInternalErrorTraces } from '@/lib/error';

export interface DialogButtonConfig {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'destructive' | 'cancel';
  icon?: string;
}

export interface QueuedCenterDialogRequest {
  kind: 'confirm';
  id: string;
  title: string;
  message?: string;
  tone?: 'default' | 'warning' | 'destructive' | 'success';
  cancelable?: boolean;
  buttons: DialogButtonConfig[];
}

export interface QueuedActionSheetRequest {
  kind: 'sheet';
  id: string;
  title?: string;
  message?: string;
  cancelLabel?: string;
  options: DialogButtonConfig[];
}

export type QueuedOverlayRequest =
  | QueuedCenterDialogRequest
  | QueuedActionSheetRequest;

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

interface DialogQueueStore {
  active: QueuedOverlayRequest | null;
  queue: QueuedOverlayRequest[];
  hostMounted: boolean;
  setHostMounted: (mounted: boolean) => void;
  enqueue: (item: DistributiveOmit<QueuedOverlayRequest, 'id'>) => void;
  dismissActive: () => void;
  clearAll: () => void;
}

let seq = 0;
const nextId = () => `dlg-${Date.now()}-${++seq}`;

export const useDialogQueue = create<DialogQueueStore>((set, get) => ({
  active: null,
  queue: [],
  hostMounted: false,

  setHostMounted: (mounted: boolean) => set({ hostMounted: mounted }),

  enqueue: (item) => {
    const safeMessage = item.message
      ? stripInternalErrorTraces(item.message)
      : item.message;
    const entry = {
      ...item,
      message: safeMessage,
      id: nextId(),
    } as QueuedOverlayRequest;
    const { active, queue } = get();
    if (!active) {
      set({ active: entry });
    } else {
      set({ queue: [...queue, entry] });
    }
  },

  dismissActive: () => {
    const { queue } = get();
    if (queue.length > 0) {
      const [next, ...rest] = queue;
      set({ active: next, queue: rest });
    } else {
      set({ active: null });
    }
  },

  clearAll: () => set({ active: null, queue: [] }),
}));

export function showConfirmDialog(params: {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  tone?: 'default' | 'warning' | 'destructive' | 'success';
  cancelable?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
}): void {
  const buttons: DialogButtonConfig[] = [];
  if (params.cancelLabel !== '') {
    buttons.push({
      label: params.cancelLabel || 'Cancel',
      variant: 'cancel',
      onPress: params.onCancel,
    });
  }
  buttons.push({
    label: params.confirmLabel || 'Confirm',
    variant: params.destructive ? 'destructive' : 'primary',
    onPress: params.onConfirm,
  });

  useDialogQueue.getState().enqueue({
    kind: 'confirm',
    title: params.title,
    message: params.message,
    tone: params.destructive ? 'destructive' : params.tone || 'default',
    cancelable: params.cancelable ?? true,
    buttons,
  });
}

export function showActionSheetDialog(params: {
  title?: string;
  message?: string;
  cancelLabel?: string;
  options: Array<{
    label: string;
    onPress?: () => void;
    destructive?: boolean;
    icon?: string;
  }>;
}): void {
  useDialogQueue.getState().enqueue({
    kind: 'sheet',
    title: params.title,
    message: params.message,
    cancelLabel: params.cancelLabel || 'Cancel',
    options: params.options.map((opt) => ({
      label: opt.label,
      onPress: opt.onPress,
      variant: opt.destructive ? 'destructive' : 'secondary',
      icon: opt.icon,
    })),
  });
}

export interface AlertButtonLike {
  text?: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

export function appAlert(
  title: string,
  message?: string,
  buttons?: AlertButtonLike[],
  options?: { cancelable?: boolean },
): void {
  const normalizedButtons: DialogButtonConfig[] =
    Array.isArray(buttons) && buttons.length > 0
      ? buttons.map((b) => ({
          label: b.text || 'OK',
          onPress: b.onPress,
          variant:
            b.style === 'destructive'
              ? 'destructive'
              : b.style === 'cancel'
                ? 'cancel'
                : 'primary',
        }))
      : [{ label: 'OK', variant: 'primary' }];

  const nonCancelButtons = normalizedButtons.filter(
    (b) => b.variant !== 'cancel',
  );
  if (normalizedButtons.length >= 3 || nonCancelButtons.length >= 2) {
    const cancelBtn = normalizedButtons.find((b) => b.variant === 'cancel');
    const actionBtns = normalizedButtons.filter((b) => b.variant !== 'cancel');
    useDialogQueue.getState().enqueue({
      kind: 'sheet',
      title,
      message,
      cancelLabel: cancelBtn?.label || 'Cancel',
      options: actionBtns,
    });
    return;
  }

  const hasDestructive = normalizedButtons.some(
    (b) => b.variant === 'destructive',
  );
  useDialogQueue.getState().enqueue({
    kind: 'confirm',
    title,
    message,
    tone: hasDestructive ? 'destructive' : 'default',
    cancelable: options?.cancelable ?? true,
    buttons: normalizedButtons,
  });
}
