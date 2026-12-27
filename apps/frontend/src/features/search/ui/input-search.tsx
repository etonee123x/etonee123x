'use client';

import { InputGroup, InputGroupAddon, InputGroupInput } from '@/shared/ui/ds/input-group';
import { cn } from '@/shared/utils/cn';
import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ComponentProps } from 'react';

/**
 * Renders the reusable controlled search field without suggestions or a popover.
 */
export const InputSearch = ({
  className,
  ...props
}: Pick<ComponentProps<typeof InputGroup>, 'className'> &
  Omit<ComponentProps<typeof InputGroupInput>, 'className' | 'type' | 'placeholder' | 'aria-label'>) => {
  const t = useTranslations('Search');

  return (
    <InputGroup className={cn('w-full min-w-0', className)}>
      {/* Keep addon after input for InputGroup focus management. */}
      <InputGroupAddon>
        <Search aria-hidden="true" />
      </InputGroupAddon>
      <InputGroupInput
        className="text-sm"
        aria-label={t('search')}
        placeholder={t('search')}
        type="search"
        {...props}
      />
    </InputGroup>
  );
};
