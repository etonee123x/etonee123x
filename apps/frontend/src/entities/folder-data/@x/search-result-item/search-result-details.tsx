import type { ReactNode } from 'react';
import type { components } from '@/shared/api/openapi';
import { SEARCH_MODULES } from '@/shared/config/search-modules';
import { SearchHighlight } from '@/shared/ui/search-highlight';

/** Keeps matching names and decoded paths consistent inside command items. */
export const SearchResultDetails = ({
  item,
  query,
  children,
}: {
  item: components['schemas']['FolderDataItemBase'];
  query: string;
  children?: ReactNode;
}) => {
  return (
    <div className="min-w-0 flex-1 space-y-1">
      <div className="truncate text-sm leading-snug font-medium">
        <SearchHighlight text={item.name} query={query} />
      </div>
      {children}
      {/* Paths are URL-encoded for navigation, but search matches decoded file names. */}
      <p className="truncate text-xs text-muted-foreground">
        <SearchHighlight text={`${SEARCH_MODULES.explorer.slugPrefix}${decodeURIComponent(item.path)}`} query={query} />
      </p>
    </div>
  );
};
