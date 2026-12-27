'use client';

import { useCallback, useState, type ComponentProps } from 'react';
import { useAudioPlayer } from '@/entities/audio-player';
import { Pause, Play, Shuffle, SkipBack, SkipForward, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { BaseAlwaysScrollable } from '@/shared/ui/base-always-scrollable';
import { Button } from '@/shared/ui/ds/button';
import { Slider } from '@/shared/ui/ds/slider';
import { millisecondsToHumanReadable } from '@/shared/utils/milliseconds-to-human-readable';
import { Temporal } from 'temporal-polyfill';
import { useEventListener } from '@reactuses/core';
import { ShareButton } from '@/features/share';
import { Toggle } from '@/shared/ui/ds/toggle';
import { useIsTouchOnly } from '@/shared/hooks/use-is-touch-only';
import { useHasMounted } from '@/shared/hooks/use-has-mounted';
import { throwError } from '@/shared/utils/throw-error';
import { DEFAULT_VOLUME } from '@/entities/audio-player/model/local-storage-volume';
import { cn } from '@/shared/utils/cn';
import { isNil } from '@/shared/utils/is-nil';
import { useGalleryContext } from '@/shared/lib/gallery';
import Image from 'next/image';

const millisecondsToTimeFormats = (milliseconds: number) => {
  return {
    humanReadable: millisecondsToHumanReadable(milliseconds),
    iso: Temporal.Duration.from({ milliseconds: Math.ceil(milliseconds) }).toString(),
  };
};

const PlayerSlider = ({ className }: Pick<ComponentProps<'div'>, 'className'>) => {
  const t = useTranslations('ThePlayer');
  const { audio, currentTrack } = useAudioPlayer();
  if (!currentTrack) {
    throw new Error('No track available');
  }

  const getCurrentTime = () => {
    return audio.current?.currentTime ?? 0;
  };

  const [currentTime, setCurrentTime] = useState(getCurrentTime());

  const [seekPreview, setSeekPreview] = useState<number | null>(null);
  const duration = currentTrack.metadata.duration;

  useEventListener(
    'timeupdate',
    () => {
      setCurrentTime(getCurrentTime());
    },
    audio,
  );

  useEventListener(
    'loadstart',
    () => {
      setCurrentTime(getCurrentTime());
    },
    audio,
  );

  const sliderTimeSeconds = seekPreview ?? currentTime;

  const currentTimeFormats = millisecondsToTimeFormats(sliderTimeSeconds * 1000);
  const durationFormats = millisecondsToTimeFormats(duration);

  const onValueCommitted: ComponentProps<typeof Slider>['onValueCommitted'] = (value) => {
    const seconds = Number(value);

    if (audio.current) {
      // eslint-disable-next-line react-hooks/immutability -- HTMLAudioElement is an imperative browser API.
      audio.current.currentTime = seconds;
    }
    setCurrentTime(seconds);
    setSeekPreview(null);
  };

  const onValueChange: ComponentProps<typeof Slider>['onValueChange'] = (value) => {
    setSeekPreview(Number(value));
  };

  return (
    <div
      className={cn(
        'tabular-nums w-full mx-auto flex text-sm text-muted-foreground justify-between items-center gap-2',
        className,
      )}
    >
      <time dateTime={currentTimeFormats.iso}>{currentTimeFormats.humanReadable}</time>
      <Slider
        aria-label={t('trackProgress')}
        className="cursor-pointer"
        max={duration / 1000}
        min={0}
        step={1}
        onValueChange={onValueChange}
        onValueCommitted={onValueCommitted}
        value={[sliderTimeSeconds]}
      />
      <time dateTime={durationFormats.iso}>{durationFormats.humanReadable}</time>
    </div>
  );
};

const PlayerControlsVolume = () => {
  const { audio } = useAudioPlayer();
  const getVolume = () => {
    return audio.current?.volume ?? DEFAULT_VOLUME;
  };

  const [volume, setVolume] = useState(getVolume());
  const t = useTranslations('ThePlayer');

  const hasMounted = useHasMounted();

  const isTouchOnly = useIsTouchOnly();

  useEventListener(
    'volumechange',
    () => {
      setVolume(getVolume());
    },
    audio,
  );

  const onValueChangeVolume: ComponentProps<typeof Slider>['onValueChange'] = (value) => {
    const volume = Number(value);

    if (audio.current) {
      // eslint-disable-next-line react-hooks/immutability -- HTMLAudioElement is an imperative browser API.
      audio.current.volume = volume;
    }
    setVolume(volume);
  };

  return (
    hasMounted &&
    !isTouchOnly && (
      <Slider
        aria-label={t('volume')}
        className="cursor-pointer w-5/6 max-w-20"
        max={1}
        min={0}
        step={0.05}
        onValueChange={onValueChangeVolume}
        value={[volume]}
      />
    )
  );
};

const PlayerControls = () => {
  const t = useTranslations('ThePlayer');

  const { audio, next, previous, isShuffleModeEnabled, setIsShuffleModeEnabled, canGoBack } = useAudioPlayer();

  const getIsPlaying = () => {
    if (!audio.current) {
      return false;
    }

    return !audio.current.paused;
  };

  const [isPlaying, setIsPlaying] = useState(getIsPlaying());

  const onPlaybackChange = () => {
    setIsPlaying(getIsPlaying());
  };

  useEventListener('play', onPlaybackChange, audio);
  useEventListener('pause', onPlaybackChange, audio);

  const onClickPlay = async () => {
    await audio.current?.play();
  };

  const onClickPause = () => {
    audio.current?.pause();
  };

  const onClickPrevious = () => {
    previous();
  };

  const onClickNext = () => {
    next();
  };

  const onPressedChangeIsShuffleModeEnabled: ComponentProps<typeof Toggle>['onPressedChange'] = (pressed) => {
    setIsShuffleModeEnabled(pressed);
  };

  const buttons = [
    {
      disabled: isShuffleModeEnabled && !canGoBack,
      ariaLabel: t('previousTrack'),
      onClick: onClickPrevious,
      Icon: SkipBack,
    },
    isPlaying
      ? {
          ariaLabel: t('pauseTrack'),
          onClick: onClickPause,
          Icon: Pause,
        }
      : {
          ariaLabel: t('playTrack'),
          onClick: onClickPlay,
          Icon: Play,
        },
    {
      ariaLabel: t('nextTrack'),
      onClick: onClickNext,
      Icon: SkipForward,
    },
  ];

  return (
    <div className="grid grid-cols-[1fr_min-content_1fr] gap-4 items-center">
      <Toggle
        className="justify-self-end"
        aria-label={isShuffleModeEnabled ? t('disableShuffleTracks') : t('enableShuffleTracks')}
        pressed={isShuffleModeEnabled}
        onPressedChange={onPressedChangeIsShuffleModeEnabled}
      >
        <Shuffle />
      </Toggle>
      <ul className="flex justify-center gap-2">
        {buttons.map((button, index) => {
          return (
            <li key={index}>
              <Button size="icon" disabled={button.disabled} aria-label={button.ariaLabel} onClick={button.onClick}>
                <button.Icon />
              </Button>
            </li>
          );
        })}
      </ul>
      <PlayerControlsVolume />
    </div>
  );
};

const PlayerShareButton = () => {
  const currentTrack = useAudioPlayer().currentTrack ?? throwError();

  const onClickShareButton = () => {
    return globalThis.navigator.share({
      title: currentTrack.name,
      url: new URL('/explorer' + currentTrack.path, globalThis.location.origin).toString(),
    });
  };

  return <ShareButton className="col-start-3" size="icon-sm" variant="ghost" onClick={onClickShareButton} />;
};

const PlayerCoverButton = () => {
  const t = useTranslations('ThePlayer');
  const { currentTrack } = useAudioPlayer();
  const { open } = useGalleryContext();

  const onClick = useCallback(() => {
    if (!currentTrack?.metadata.cover) {
      return;
    }

    const cover = {
      src: currentTrack.metadata.cover.src,
      width: currentTrack.metadata.cover.width,
      height: currentTrack.metadata.cover.height,
      name: currentTrack.name,
      type: 'image' as const,
    };

    open(cover, [cover], { shouldShowName: true });
  }, [open, currentTrack]);

  if (isNil(currentTrack?.metadata.cover)) {
    return null;
  }

  return (
    <Button
      className="ms-auto me-2 rounded-sm size-10 p-0 overflow-hidden"
      variant="ghost"
      aria-label={t('openCover')}
      onClick={onClick}
    >
      <Image
        width={currentTrack.metadata.cover.width}
        height={currentTrack.metadata.cover.height}
        src={currentTrack.metadata.cover.src}
        alt={t('cover', { trackName: currentTrack.name })}
      />
    </Button>
  );
};

export const Player = () => {
  const t = useTranslations('ThePlayer');

  const { currentTrack, close } = useAudioPlayer();

  const onClickClose = useCallback(() => {
    close();
  }, [close]);

  if (!currentTrack) {
    return null;
  }

  return (
    <section className="layout-container flex flex-col justify-center bg-background z-player border-t border-primary pt-4 pb-6 w-full sticky bottom-0">
      <Button
        className="absolute inset-e-4 border-primary top-0 -translate-y-1/2!"
        aria-label={t('closePlayer')}
        size="icon"
        variant="secondary"
        onClick={onClickClose}
      >
        <X />
      </Button>

      <header className="grid grid-cols-[1fr_auto_1fr] items-center mb-2">
        <PlayerCoverButton />
        <BaseAlwaysScrollable className="col-start-2 [--base-always-scrollable--content--margin:0_auto]">
          <h2 className="text-lg">{currentTrack.name}</h2>
        </BaseAlwaysScrollable>
        <PlayerShareButton />
      </header>

      <PlayerSlider className="mb-4" />

      <PlayerControls />
    </section>
  );
};
