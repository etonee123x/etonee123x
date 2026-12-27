import { Music } from 'lucide-react';
import Image from 'next/image';
import type { components } from '@/shared/api/openapi';
import { SearchResultDetails } from '../search-result-details';

/** Shows audio artwork and metadata inside the surrounding command item. */
export const AudioSearchResult = ({
  item,
  query,
}: {
  item: components['schemas']['FolderDataItemAudio'];
  query: string;
}) => {
  const cover = item.metadata.cover;
  const audioDetails = [...item.metadata.artists, item.metadata.album].filter(Boolean).join(' · ');

  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      {cover ? (
        <div className="size-10 shrink-0 overflow-hidden rounded-md bg-muted">
          <Image src={cover.src} alt="" width={cover.width} height={cover.height} className="size-full object-cover" />
        </div>
      ) : (
        <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <Music aria-hidden="true" />
        </div>
      )}
      <SearchResultDetails item={item} query={query}>
        {audioDetails && <p className="truncate text-xs text-muted-foreground">{audioDetails}</p>}
      </SearchResultDetails>
    </div>
  );
};
