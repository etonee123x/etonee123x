import { cn } from '@/shared/utils/cn';
import { PlayCircle } from 'lucide-react';

export const BaseVideo = ({ className, ...props }: React.ComponentProps<'video'>) => {
  return (
    <div className={cn('isolate flex justify-center items-center max-w-full relative', className)}>
      <video className="max-w-full" {...props} />
      {/* Give the indicator its own compositing layer above video during Safari pinch zoom. */}
      <PlayCircle className="absolute z-10 transform-gpu text-primary size-[max(20%,1rem)] pointer-events-none" />
    </div>
  );
};
