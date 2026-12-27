import type { LucideIcon } from 'lucide-react';
import type { components } from '@/shared/api/openapi';
import { SearchResultDetails } from './search-result-details';

/** Renders a compact icon and details inside the surrounding command item. */
export const IconSearchResult = ({
  item,
  query,
  Icon,
}: {
  item: components['schemas']['FolderDataItemBase'];
  query: string;
  Icon: LucideIcon;
}) => {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
        <Icon aria-hidden="true" />
      </div>
      <SearchResultDetails item={item} query={query} />
    </div>
  );
};
