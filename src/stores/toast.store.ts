import { create } from 'zustand';
import { normalizeApiError } from '@/lib/error';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastAction {
  label: string;
  onPress: () => void;
}

export interface ToastOptions {
  action?: ToastAction;
  visibilityTime?: number;
  onPress?: () => void;
}

export interface ToastEntry {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  action?: ToastAction;
  visibilityTime: number;
  onPress?: () => void;
}

interface ToastStore {
  toasts: ToastEntry[];
  enqueue: (entry: Omit<ToastEntry, 'id'>) => string;
  dismiss: (id: string) => void;
  clearAll: () => void;
}

let toastSeq = 0;

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  enqueue: (entry) => {
    const id = `toast-${Date.now()}-${++toastSeq}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { ...entry, id }],
    }));
    if (typeof window !== 'undefined' && entry.visibilityTime > 0) {
      window.setTimeout(() => {
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }));
      }, entry.visibilityTime);
    }
    return id;
  },
  dismiss: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
  clearAll: () => set({ toasts: [] }),
}));

export const showToast = {
  success: (title: string, message?: string, options?: ToastOptions) => {
    return useToastStore.getState().enqueue({
      type: 'success',
      title,
      message,
      action: options?.action,
      onPress: options?.onPress,
      visibilityTime: options?.visibilityTime || (options?.action ? 5500 : 4000),
    });
  },
  error: (title: string, message?: string, options?: ToastOptions) => {
    return useToastStore.getState().enqueue({
      type: 'error',
      title,
      message,
      action: options?.action,
      onPress: options?.onPress,
      visibilityTime: options?.visibilityTime || 5000,
    });
  },
  warning: (title: string, message?: string, options?: ToastOptions) => {
    return useToastStore.getState().enqueue({
      type: 'warning',
      title,
      message,
      action: options?.action,
      onPress: options?.onPress,
      visibilityTime: options?.visibilityTime || 4500,
    });
  },
  info: (title: string, message?: string, options?: ToastOptions) => {
    return useToastStore.getState().enqueue({
      type: 'info',
      title,
      message,
      action: options?.action,
      onPress: options?.onPress,
      visibilityTime: options?.visibilityTime || (options?.action ? 5000 : 3500),
    });
  },
  action: (
    type: ToastType,
    title: string,
    message: string,
    action: ToastAction,
  ) => {
    return showToast[type](title, message, { action, visibilityTime: 5500 });
  },
  fromError: (error: unknown, fallbackTitle = 'Something went wrong') => {
    const normalized = normalizeApiError(error);
    return showToast.error(fallbackTitle, normalized.message);
  },
  dismiss: (id: string) => useToastStore.getState().dismiss(id),
  clearAll: () => useToastStore.getState().clearAll(),
};
