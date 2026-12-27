import type { components } from '@/shared/api/openapi';
import { millisecondsToHumanReadable } from '@/shared/utils/milliseconds-to-human-readable';
import { getLocale, getTranslations } from 'next-intl/server';
import {
  isFolderDataItemFileAudio,
  isFolderDataItemFileImage,
  isFolderDataItemFileUnknown,
  isFolderDataItemFileVideo,
} from '../model/guards';
import { isNil } from '@/shared/utils/is-nil';
import { checkExhaustive } from '@/shared/utils/check-exhaustive';

/** Builds an explorer description using the caller's translation namespace. */
export const getExplorerDescription = async ({
  folderName,
  file,
}: Readonly<{
  folderName: string;
  file: components['schemas']['FolderDataItemFile'] | null;
}>) => {
  const t = await getTranslations('GetExplorerDescription');
  const locale = await getLocale();

  if (isFolderDataItemFileAudio(file)) {
    return t('audio.checkOutTrack', {
      name: file.name,
      artists:
        file.metadata.artists.length > 0
          ? new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(file.metadata.artists)
          : t('audio.idkWho'),
      album: t('audio.album', { album: file.metadata.album ?? folderName }),
      year: file.metadata.year ? t('audio.year', { year: file.metadata.year }) : '',
      duration: file.metadata.duration
        ? t('audio.duration', {
            duration: millisecondsToHumanReadable(file.metadata.duration),
          })
        : '',
    });
  }

  if (isFolderDataItemFileImage(file)) {
    return t('common.soWhatWeHaveHere', {
      folderName,
      fileDescription: t('common.watch', {
        watchableType: t('common.image'),
        fileName: file.name,
      }),
    });
  }

  if (isFolderDataItemFileVideo(file)) {
    return t('common.soWhatWeHaveHere', {
      folderName,
      fileDescription: t('common.watch', {
        watchableType: t('common.video'),
        fileName: file.name,
      }),
    });
  }

  if (isFolderDataItemFileUnknown(file)) {
    return t('common.soWhatWeHaveHere', {
      folderName,
      fileDescription: t('common.checkOutFile', {
        fileName: file.name,
      }),
    });
  }

  if (isNil(file)) {
    return t('common.soWhatWeHaveHere', {
      folderName,
      fileDescription: '',
    });
  }

  throw checkExhaustive(file);
};
