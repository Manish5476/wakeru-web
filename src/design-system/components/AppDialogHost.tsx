'use client';

import React, { useEffect } from 'react';
import { useDialogQueue } from '@/stores/dialog.store';
import { ActionSheet, CenterDialog } from './Modal';

export function AppDialogHost() {
  const active = useDialogQueue((s) => s.active);
  const dismissActive = useDialogQueue((s) => s.dismissActive);
  const setHostMounted = useDialogQueue((s) => s.setHostMounted);

  useEffect(() => {
    setHostMounted(true);
    return () => setHostMounted(false);
  }, [setHostMounted]);

  if (!active) return null;

  if (active.kind === 'confirm') {
    return (
      <CenterDialog
        visible
        title={active.title}
        message={active.message}
        tone={active.tone}
        cancelable={active.cancelable}
        buttons={active.buttons}
        onClose={dismissActive}
      />
    );
  }

  return (
    <ActionSheet
      visible
      title={active.title}
      message={active.message}
      cancelLabel={active.cancelLabel}
      options={active.options}
      onClose={dismissActive}
    />
  );
}

export default AppDialogHost;
