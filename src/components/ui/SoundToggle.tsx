import { Volume2, VolumeX } from 'lucide-react';
import { useSound } from '../../context/SoundContext';
import { cn } from '../../utils/cn';

/** Hidden when no audio files exist. Sound is off until the visitor turns it on. */
export function SoundToggle({ className, withLabel = false }: { className?: string; withLabel?: boolean }) {
  const { available, enabled, toggle } = useSound();
  if (!available) return null;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      aria-label={enabled ? 'Turn sound effects off' : 'Turn sound effects on'}
      className={cn(
        'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-[2px] border border-hairline px-3 text-sm text-paper transition-colors hover:border-line-strong',
        enabled && 'border-line-strong text-champagne',
        className,
      )}
    >
      {enabled ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
      {withLabel ? <span>{enabled ? 'Sound on' : 'Sound off'}</span> : null}
    </button>
  );
}
