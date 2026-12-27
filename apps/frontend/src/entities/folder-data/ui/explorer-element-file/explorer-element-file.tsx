'use client';

import { FILE_TYPES } from '@/entities/file/@x/folder-data';
import { DownloadButton } from '@/features/file-download';
import { ShareButton } from '@/features/share';
import { type components } from '@/shared/api/openapi';
import { checkExhaustive } from '@/shared/utils/check-exhaustive';
import { CardFooter } from '@/shared/ui/ds/card';
import dynamic from 'next/dynamic';
import { type CSSProperties, type PropsWithChildren } from 'react';

const ExplorerElementFileAudio = dynamic(() => {
  return import('./explorer-element-file-audio').then((module) => {
    return module.ExplorerElementFileAudio;
  });
});

const ExplorerElementFileImage = dynamic(() => {
  return import('./explorer-element-file-image').then((module) => {
    return module.ExplorerElementFileImage;
  });
});

const ExplorerElementFileVideo = dynamic(() => {
  return import('./explorer-element-file-video').then((module) => {
    return module.ExplorerElementFileVideo;
  });
});

const ExplorerElementFileUnknown = dynamic(() => {
  return import('./explorer-element-file-unknown').then((module) => {
    return module.ExplorerElementFileUnknown;
  });
});

/** Wraps file-specific actions with the common download and share controls. */
const FileFooter = ({
  element,
  href,
  children,
}: PropsWithChildren<{
  element: components['schemas']['FolderDataItemFile'];
  href: string;
}>) => {
  // element.src is the direct URL to the file itself; href is the route inside the app that opens the file viewer.
  const onClickShareButton = () => {
    return globalThis.navigator.share({
      title: element.name,
      url: new URL(href, globalThis.location.origin).toString(),
    });
  };

  return (
    <footer className="contents">
      <CardFooter className="justify-end gap-2">
        {children}
        <DownloadButton
          href={element.src}
          download={element.name}
          fileSize={element.size}
          size="icon"
          className="pointer-events-auto relative z-1"
        />
        <ShareButton
          className="pointer-events-auto relative z-1"
          size="icon"
          variant="secondary"
          onClick={onClickShareButton}
        />
      </CardFooter>
    </footer>
  );
};

export const ExplorerElementFile = ({
  element,
  href,
  style,
}: {
  element: components['schemas']['FolderDataItemFile'];
  href: string;
  style?: CSSProperties;
}) => {
  // href opens the file viewer; element.src points directly to the downloadable file.
  // Specialized file cards supply their own footer actions through this wrapper.
  const Footer = ({ children }: PropsWithChildren) => {
    return (
      <FileFooter element={element} href={href}>
        {children}
      </FileFooter>
    );
  };

  switch (element.fileType) {
    case FILE_TYPES.AUDIO: {
      return <ExplorerElementFileAudio element={element} href={href} style={style} Footer={Footer} />;
    }
    case FILE_TYPES.IMAGE: {
      return <ExplorerElementFileImage element={element} href={href} style={style} Footer={Footer} />;
    }
    case FILE_TYPES.VIDEO: {
      return <ExplorerElementFileVideo element={element} href={href} style={style} Footer={Footer} />;
    }
    case FILE_TYPES.UNKNOWN: {
      return <ExplorerElementFileUnknown element={element} href={href} style={style} Footer={Footer} />;
    }
    default: {
      throw checkExhaustive(element);
    }
  }
};
