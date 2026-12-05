import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Film, Images, MessageCircle, VideoOff, X } from 'lucide-react';
import { assets, type Photo, type Video } from '../../config/assets';
import { useEnquiry } from '../../context/EnquiryContext';
import { useDialog } from '../../hooks/useDialog';
import { useInView } from '../../hooks/useInView';
import { useReveal } from '../../animations/reveal';
import { SectionHeading } from '../ui/SectionHeading';
import { cn } from '../../utils/cn';

/** A video that only mounts its <video> element near the viewport, and never shows a broken player. */
function VideoCard({ video, featured }: { video: Video; featured: boolean }) {
  const [ref, near] = useInView<HTMLDivElement>({ rootMargin: '300px 0px', once: true });
  const [aspect, setAspect] = useState(16 / 9);
  const [failed, setFailed] = useState(false);
  const failures = useRef(0);
  // Without a poster, show the first frame (the #t fragment also works on iOS).
  const withFrame = (src: string) => (video.poster ? src : `${src}#t=0.1`);

  const onSourceError = () => {
    failures.current += 1;
    if (failures.current >= video.sources.length) setFailed(true);
  };

  const portrait = aspect < 1;

  return (
    <figure className={cn('grid gap-3', featured && 'md:col-span-2')}>
      <div
        ref={ref}
        className={cn('relative w-full overflow-hidden border border-line bg-surface', portrait && 'mx-auto max-w-[24rem]')}
        style={{ aspectRatio: String(aspect) }}
        data-fab-avoid
      >
        {failed ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-muted">
            <VideoOff size={28} aria-hidden="true" className="text-gold" />
            <p className="text-sm">This video couldn't be loaded.</p>
          </div>
        ) : near ? (
          <video
            className="absolute inset-0 h-full w-full bg-black object-contain"
            controls
            playsInline
            preload="metadata"
            poster={video.poster ?? undefined}
            aria-label={video.title}
            onLoadedMetadata={(event) => {
              const { videoWidth, videoHeight } = event.currentTarget;
              if (videoWidth && videoHeight) setAspect(videoWidth / videoHeight);
            }}
            onError={() => setFailed(true)}
          >
            {video.sources.map((source) => (
              <source key={source.src} src={withFrame(source.src)} type={source.type} onError={onSourceError} />
            ))}
          </video>
        ) : (
          <div className="flex h-full items-center justify-center text-muted">
            <Film size={28} aria-hidden="true" />
          </div>
        )}
      </div>
      <figcaption className={cn(portrait && 'mx-auto w-full max-w-[24rem]')}>
        <p className="font-display font-bold text-paper">{video.title}</p>
        {video.description ? <p className="mt-1 text-sm text-muted">{video.description}</p> : null}
      </figcaption>
    </figure>
  );
}

function PhotoGallery({ photos }: { photos: Photo[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = useCallback(() => setIndex(null), []);
  useDialog(dialogRef, index !== null, close);
  const current = index !== null ? photos[index] : null;

  const step = useCallback(
    (direction: number) => setIndex((value) => (value === null ? value : (value + direction + photos.length) % photos.length)),
    [photos.length],
  );

  useEffect(() => {
    if (index === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') step(1);
      if (event.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, step]);

  const touchStart = useRef<number | null>(null);

  return (
    <>
      <ul className="columns-1 gap-4 sm:columns-2 lg:columns-3" aria-label="Photographs">
        {photos.map((photo, photoIndex) => (
          <li key={photo.key} className="mb-4 break-inside-avoid">
            <figure>
              <button
                type="button"
                className="group block w-full overflow-hidden border border-hairline bg-surface"
                onClick={() => setIndex(photoIndex)}
                aria-label={`Open photo: ${photo.alt}`}
              >
                <picture>
                  {photo.srcSet ? <source type="image/webp" srcSet={photo.srcSet} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw" /> : null}
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    width={photo.width || undefined}
                    height={photo.height || undefined}
                    loading="lazy"
                    decoding="async"
                    className="h-auto w-full transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                  />
                </picture>
              </button>
              {photo.caption ? <figcaption className="mt-2 text-sm text-muted">{photo.caption}</figcaption> : null}
            </figure>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        aria-label="Photo viewer"
        className="m-0 h-[100dvh] max-h-none w-full max-w-none bg-transparent p-0"
      >
        <div
          className="dialog-panel flex h-full flex-col bg-ink/95"
          onTouchStart={(event) => (touchStart.current = event.touches[0]?.clientX ?? null)}
          onTouchEnd={(event) => {
            const start = touchStart.current;
            const end = event.changedTouches[0]?.clientX;
            if (start !== null && end !== undefined && Math.abs(end - start) > 50) step(end < start ? 1 : -1);
            touchStart.current = null;
          }}
        >
          <div className="shell flex h-16 shrink-0 items-center justify-between">
            <p className="text-sm text-muted tabular" aria-live="polite">
              {index !== null ? `${index + 1} / ${photos.length}` : ''}
            </p>
            <button
              type="button"
              onClick={close}
              data-autofocus
              aria-label="Close photo viewer"
              className="inline-flex min-h-11 min-w-11 items-center justify-center text-paper hover:text-champagne"
            >
              <X size={24} aria-hidden="true" />
            </button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-6">
            {current ? (
              <figure className="flex max-h-full flex-col items-center">
                <picture className="flex min-h-0">
                  {current.srcSet ? <source type="image/webp" srcSet={current.srcSet} sizes="92vw" /> : null}
                  <img src={current.src} alt={current.alt} className="max-h-[78dvh] w-auto max-w-full object-contain" />
                </picture>
                {current.caption ? <figcaption className="mt-3 text-sm text-muted">{current.caption}</figcaption> : null}
              </figure>
            ) : null}
            {photos.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous photo"
                  className="absolute left-2 top-1/2 inline-flex min-h-12 min-w-12 -translate-y-1/2 items-center justify-center border border-line-strong bg-ink/70 text-paper hover:text-champagne sm:left-6"
                >
                  <ChevronLeft size={22} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next photo"
                  className="absolute right-2 top-1/2 inline-flex min-h-12 min-w-12 -translate-y-1/2 items-center justify-center border border-line-strong bg-ink/70 text-paper hover:text-champagne sm:right-6"
                >
                  <ChevronRight size={22} aria-hidden="true" />
                </button>
              </>
            ) : null}
          </div>
        </div>
      </dialog>
    </>
  );
}

function EmptyState() {
  const { openEnquiry } = useEnquiry();
  return (
    <div className="relative overflow-hidden border border-line bg-ink-2 px-6 py-14 sm:px-12 sm:py-20" data-testid="media-empty">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 bg-[repeating-linear-gradient(90deg,rgb(212_175_55/0.25)_0_34px,transparent_34px_60px)]"
      />
      <div className="relative mx-auto grid max-w-[34rem] justify-items-center gap-5 bg-ink-2 px-4 text-center">
        <div className="flex gap-3 text-gold" aria-hidden="true">
          <Film size={26} strokeWidth={1.5} />
          <Images size={26} strokeWidth={1.5} />
        </div>
        <p className="heading-card text-paper">Training films and photos are on their way</p>
        <p className="text-muted">
          Real lessons from Chittoor's roads will appear here soon. Until then, the best way to see how we teach is to book
          your first lesson.
        </p>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => openEnquiry()}>
          <MessageCircle size={16} aria-hidden="true" />
          Start Your Journey
        </button>
      </div>
    </div>
  );
}

export function TrainingVideos() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  const { videos, photos } = assets;
  const empty = videos.length === 0 && photos.length === 0;

  return (
    <section id="experience" ref={ref} aria-labelledby="experience-title" className="relative bg-ink py-24 md:py-32">
      <div className="shell">
        <SectionHeading
          id="experience-title"
          label="On the road"
          title="Experience the Journey"
          layout="split"
          intro="A feel for learning to drive in Chittoor, from first gear to the open road. Images and films are illustrative."
        />
        <div className="mt-14 grid gap-14">
          {videos.length ? (
            <div className="grid items-start gap-8 md:grid-cols-2" aria-label="Training videos" role="group">
              {videos.map((video, index) => (
                <VideoCard key={video.key} video={video} featured={index === 0 && videos.length !== 2} />
              ))}
            </div>
          ) : null}
          {photos.length ? <PhotoGallery photos={photos} /> : null}
          {empty ? <EmptyState /> : null}
        </div>
      </div>
    </section>
  );
}