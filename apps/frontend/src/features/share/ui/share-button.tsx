'use client';

import { useTimeoutFn } from '@reactuses/core';
import { Button } from '@/shared/ui/ds/button';
import { Check, Share2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { ComponentProps } from 'react';

export const ShareButton = ({
  onClick: _onClick,
  ...props
}: Readonly<
  Omit<ComponentProps<typeof Button>, 'aria-label' | 'children' | 'title' | 'onClick'> & {
    onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void | Promise<void>;
  }
>) => {
  const t = useTranslations('ShareButton');

  const [wasShared, setWasShared] = useState(false);

  const [, startSharedTimeout] = useTimeoutFn(
    () => {
      setWasShared(false);
    },
    1500,
    { immediate: false },
  );

  /** Do not show success when the native share is cancelled or fails. */
  const onClick: ComponentProps<typeof Button>['onClick'] = async (event) => {
    if (!_onClick) {
      return;
    }

    try {
      await _onClick(event);

      setWasShared(true);
      startSharedTimeout();
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }

      console.error('Share failed', error);
    }
  };

  // Keep the accessible label and icon in sync with the share state.
  const {
    //
    label,
    icon,
  } = wasShared
    ? {
        label: t('shared'),
        icon: <Check aria-hidden="true" />,
      }
    : {
        label: t('share'),
        // Balance the share icon's heavier right side without moving the checkmark.
        icon: <Share2 aria-hidden="true" className="-translate-x-px" />,
      };

  return (
    <Button {...props} aria-label={label} title={label} onClick={onClick}>
      {icon}
    </Button>
  );
};
