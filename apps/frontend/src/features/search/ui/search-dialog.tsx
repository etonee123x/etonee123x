'use client';

import { getSearchResultItemHandler } from '@/entities/search-result-item';
import { useRouter } from '@/i18n/navigation';
import { Button } from '@/shared/ui/ds/button';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/shared/ui/ds/command';
import { cn } from '@/shared/utils/cn';
import { useVisualViewport } from '@/shared/hooks/use-visual-viewport';
import { useCssVar } from '@reactuses/core';
import { useTranslations } from 'next-intl';
import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useQuerySearch } from '../api/query/use-query-search';
import { isServer } from '@/shared/utils/target';

const getBody = () => {
  return isServer ? null : document.body;
};

/** Opens a modal command menu for grouped, server-filtered search results. */
export const SearchDialog = ({ className }: { className?: string }) => {
  const t = useTranslations('Search');

  const router = useRouter();

  const [search, setSearch] = useState('');
  const [searchDebounced, setSearchDebounced] = useState('');

  const [isOpen, setIsOpen] = useState(false);

  const visualViewport = useVisualViewport();

  // Empty defaults preserve existing CSS until the viewport is measured.
  const [, setDialogCenter] = useCssVar('--search-dialog-center', getBody, '');
  const [, setListMaxHeight] = useCssVar('--search-list-max-height', getBody, '');

  /** Clear both query values on every close path, including result selection. */
  const onOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setSearch('');
      setSearchDebounced('');
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setSearchDebounced(search.trim());
    }, 400);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [search]);

  // Keep the variables local to the inline dialog instead of modifying the document root.
  useEffect(() => {
    if (!isOpen || !visualViewport) {
      setDialogCenter('');
      setListMaxHeight('');
      return;
    }

    setDialogCenter(`${visualViewport.offsetTop + visualViewport.height / 2}px`);
    setListMaxHeight(`${visualViewport.height * 0.8}px`);
  }, [isOpen, setDialogCenter, setListMaxHeight, visualViewport]);

  const queryMatchesInput = searchDebounced === search.trim();

  const { data, isFetching, isError } = useQuerySearch(searchDebounced, {
    enabled: searchDebounced.length >= 3 && queryMatchesInput,
  });

  // Hide cached results while the user is changing the query.
  const results = queryMatchesInput ? (data?.results ?? []) : [];

  // Group once by result kind, then combine all explorer items under Content.
  const kindToResults = Object.groupBy(results, (result) => {
    return result.kind;
  });

  const groups = [
    ...(kindToResults.FOLDER_DATA_ITEM && kindToResults.FOLDER_DATA_ITEM.length > 0
      ? [
          {
            title: t('contentCount', { count: kindToResults.FOLDER_DATA_ITEM.length }),
            results: kindToResults.FOLDER_DATA_ITEM,
          },
        ]
      : []),
    ...(kindToResults.POST && kindToResults.POST.length > 0
      ? [
          {
            title: t('blogCount', { count: kindToResults.POST.length }),
            results: kindToResults.POST,
          },
        ]
      : []),
  ];

  const renderListContent = () => {
    if (search.trim().length < 3) {
      return <CommandEmpty role="status">{t('enterAtLeastThreeCharacters')}</CommandEmpty>;
    }

    if (!queryMatchesInput || isFetching) {
      return <CommandEmpty role="status">{t('searching')}</CommandEmpty>;
    }

    if (isError) {
      return <CommandEmpty role="alert">{t('couldNotSearch')}</CommandEmpty>;
    }

    if (results.length === 0) {
      return <CommandEmpty role="status">{t('noResults')}</CommandEmpty>;
    }

    return (
      <>
        {groups
          .filter((group) => {
            return group.results.length > 0;
          })
          .map((group) => {
            return (
              <CommandGroup key={group.title} heading={group.title}>
                {group.results.map((searchResultItem) => {
                  const resultHandler = getSearchResultItemHandler(searchResultItem);

                  return (
                    <CommandItem
                      className="cursor-pointer [&>svg]:hidden"
                      key={resultHandler.toKey()}
                      value={resultHandler.toKey()}
                      onSelect={() => {
                        onOpenChange(false);
                        router.push(resultHandler.toHref());
                      }}
                    >
                      <resultHandler.Component query={searchDebounced} />
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            );
          })}
      </>
    );
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        aria-haspopup="dialog"
        size="sm"
        aria-label={t('search')}
        className={cn(className)}
        onClick={() => {
          onOpenChange(true);
        }}
      >
        <Search aria-hidden="true" />
        {t('search')}
      </Button>
      <CommandDialog
        open={isOpen}
        onOpenChange={onOpenChange}
        title={t('search')}
        description={t('searchDialogDescription')}
        className="top-(--search-dialog-center) -translate-y-1/2 sm:max-w-xl"
      >
        {/* cmdk only handles keyboard navigation; backend remains source of search filtering. */}
        <Command shouldFilter={false}>
          <CommandInput
            autoFocus
            aria-label={t('search')}
            aria-busy={search.trim().length >= 3 && (!queryMatchesInput || isFetching)}
            placeholder={t('search')}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList className="max-h-(--search-list-max-height)">{renderListContent()}</CommandList>
        </Command>
      </CommandDialog>
    </>
  );
};
