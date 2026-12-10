export type ToastKind = 'success' | 'info' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  kind: ToastKind;
}

type ToastListener = (item: ToastItem) => void;
const listeners = new Set<ToastListener>();

export function showToast(message: string, kind: ToastKind = 'success'): void {
  const item: ToastItem = {
    id: `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    message,
    kind,
  };
  listeners.forEach((fn) => fn(item));
}

export function subscribeToasts(listener: ToastListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
