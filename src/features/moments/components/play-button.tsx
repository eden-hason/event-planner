import { cn } from '@/lib/utils';

/** What pressing play or pause does, for the button and the hero's videos */
export function playLabel(isPlaying: boolean): string {
  return isPlaying ? 'עצירת הסרטון' : 'הפעלת הסרטון';
}

/** Pause while playing, play while not */
export function PlayIcon({ isPlaying, className }: { isPlaying: boolean; className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={isPlaying ? 'M8 5v14M16 5v14' : 'M7 4.5v15l12-7.5Z'} />
    </svg>
  );
}

interface PlayButtonProps {
  isPlaying: boolean;
  onClick: () => void;
  className?: string;
}

/** The round play/pause button in a video's corner */
export function PlayButton({ isPlaying, onClick, className }: PlayButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={playLabel(isPlaying)}
      className={cn(
        'absolute end-3 bottom-3 flex size-11 cursor-pointer items-center justify-center rounded-full bg-card/90 text-foreground outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring',
        className,
      )}
    >
      <PlayIcon isPlaying={isPlaying} className="size-[18px]" />
    </button>
  );
}
