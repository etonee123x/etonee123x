import Image from 'next/image';
import type { components } from '@/shared/api/openapi';
import { SearchResultDetails } from '../search-result-details';

/** Shows a contained image thumbnail beside matching details. */
export const ImageSearchResult = ({
  item,
  query,
}: {
  item: components['schemas']['FolderDataItemImage'];
  query: string;
}) => {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
        <Image
          src={item.src}
          alt=""
          width={item.metadata.width}
          height={item.metadata.height}
          className="size-full object-contain"
        />
      </div>
      <SearchResultDetails item={item} query={query} />
    </div>
  );
};
