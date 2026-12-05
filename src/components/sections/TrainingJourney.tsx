import { Suspense, lazy, useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { MessageCircle } from 'lucide-react';
import { gsap, ScrollTrigger, useGSAP } from '../../animations/gsap';
import { dayForProgress, journeyTimeline, stageForProgress, trainingStages } from '../../data/trainingStages';
import { useExperience } from '../../context/ExperienceContext';
import { useEnquiry } from '../../context/EnquiryContext';
import { useSound } from '../../context/SoundContext';
import { useInView } from '../../hooks/useInView';
import { prefersReducedMotion } from '../../hooks/useMediaQuery';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { StageIllustration } from '../ui/StageIllustration';
import { cn } from '../../utils/cn';

const JourneyScene = lazy(() => import('../three/JourneyScene'));

/** Total height of the scroll track in viewport heights (3D mode). */
const TRACK_VH = 680;
const SCROLL_VH = TRACK_VH - 100;

/** Scroll position (0–1) at which each stage card is centred on screen. */
function stageCenter(index: number) {
  const [start, end] = journeyTimeline.stages[index];
  // The last stage card comes a little earlier so it never meets the closing card.
  return index === journeyTimeline.stages.length - 1 ? start + (end - start) * 0.4 : (start + end) / 2;
}
const OUTRO_CENTER = 0.995;

interface HudProps {
  active: number;
  fillsRef: RefObject<Array<HTMLSpanElement | null>>;
  dayRef: RefObject<HTMLSpanElement | null>;
  onJump: (index: number) => void;
  floating: boolean;
}

/** Road-marking progress indicator: Days 01–07 → 08–14 → 15–21 → 22–30, plus the current day. */
function JourneyHud({ active, fillsRef, dayRef, onJump, floating }: HudProps) {
  return (
    <div
      className={cn(
        'z-20 w-full',
        floating ? 'pointer-events-none' : 'sticky top-[4.25rem] border-b border-hairline bg-ink/90 py-3 backdrop-blur',
      )}
    >
      <div className="shell">
        <nav
          aria-label="Training stages"
          className={cn('pointer-events-auto flex items-center gap-3 sm:gap-5', floating && 'rounded-[2px] border border-hairline bg-ink/60 px-3 py-2.5 backdrop-blur-md sm:px-4')}
        >
          <p className="hidden shrink-0 font-display text-xs font-bold uppercase tracking-[0.18em] text-gold md:block">
            Stage {Math.max(active, 0) + 1} of 4
          </p>
          <ol className="grid flex-1 grid-cols-4 gap-1.5 sm:gap-2.5">
            {trainingStages.map((stage, index) => (
              <li key={stage.id}>
                <button
                  type="button"
                  onClick={() => onJump(index)}
                  aria-current={active === index ? 'step' : undefined}
                  aria-label={`${stage.dayLabel}: ${stage.heading}`}
                  className="group grid w-full gap-1.5 text-left"
                >
                  <span className="relative block h-[4px] overflow-hidden bg-[repeating-linear-gradient(90deg,rgb(245_243_238/0.18)_0_10px,transparent_10px_15px)]">
                    <span
                      ref={(element) => {
                        fillsRef.current[index] = element;
                      }}
                      className="absolute inset-0 origin-left scale-x-0 bg-[repeating-linear-gradient(90deg,var(--color-gold)_0_10px,transparent_10px_15px)]"
                    />
                  </span>
                  <span
                    className={cn(
                      'font-display text-[0.64rem] font-semibold tabular tracking-[0.04em] transition-colors sm:text-[0.72rem]',
                      active === index ? 'text-champagne' : 'text-muted group-hover:text-paper',
                    )}
                  >
                    <span className="hidden sm:inline">Days </span>
                    {stage.dayLabel.replace('Days ', '')}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <p className="shrink-0 text-right font-display text-[0.72rem] font-bold text-paper sm:text-sm" aria-live="off">
            Day <span ref={dayRef} className="tabular text-champagne">01</span>
            <span className="text-muted">/30</span>
          </p>
        </nav>
      </div>
    </div>
  );
}

function StagePanel({ index, floating }: { index: number; floating: boolean }) {
  const stage = trainingStages[index];
  return (
    <article
      className={cn(
        'journey-panel pointer-events-auto max-w-[27rem] border border-line',
        // Over the 3D scene on phones the card stays compact so the car remains visible.
        floating ? 'bg-ink/80 p-5 backdrop-blur-md md:p-8' : 'bg-ink-2 p-6 sm:p-8',
      )}
      aria-labelledby={`${stage.id}-title`}
      data-fab-avoid
    >
      <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-gold">
        {stage.dayLabel} <span className="text-muted">· Stage {index + 1}</span>
      </p>
      <h3
        id={`${stage.id}-title`}
        className={cn(
          'mt-3 font-display font-extrabold leading-[1.04] tracking-[-0.03em] text-paper',
          floating ? 'text-[1.6rem] md:text-[clamp(1.7rem,3vw,2.4rem)]' : 'text-[clamp(1.7rem,3vw,2.4rem)]',
        )}
      >
        {stage.heading}
      </h3>
      <p className={cn('mt-3 text-[0.98rem] leading-relaxed text-paper/75', floating && 'hidden md:block')}>{stage.summary}</p>
      <ul className={cn(floating ? 'mt-4 flex flex-wrap gap-1.5 md:mt-5 md:grid md:gap-2' : 'mt-5 grid gap-2')}>
        {stage.topics.map((topic) => (
          <li
            key={topic}
            className={cn(
              'text-paper',
              floating
                ? 'border border-hairline px-2.5 py-1 text-[0.8rem] md:flex md:items-start md:gap-3 md:border-0 md:p-0 md:text-[0.95rem]'
                : 'flex items-start gap-3 text-[0.95rem]',
            )}
          >
            <span aria-hidden="true" className={cn('mt-[0.6rem] h-[2px] w-3 shrink-0 bg-gold', floating && 'hidden md:block')} />
            {topic}
          </li>
        ))}
      </ul>
      <p className={cn('mt-5 border-t border-hairline pt-3 text-xs text-muted', floating && 'hidden md:block')}>Scene: {stage.setting}</p>
    </article>
  );
}

export function TrainingJourney() {
  const { threeD, reducedMotion, disableThreeD } = useExperience();
  const { openEnquiry } = useEnquiry();
  const { play, setAmbient } = useSound();
  const immersive = threeD && !reducedMotion;
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);
  const fillsRef = useRef<Array<HTMLSpanElement | null>>([]);
  const dayRef = useRef<HTMLSpanElement>(null);
  const [activeStage, setActiveStage] = useState(0);
  const stageRef = useRef(0);
  const [nearRef, near] = useInView<HTMLDivElement>({ rootMargin: '120% 0px', once: true });
  const [visibleRef, visible] = useInView<HTMLDivElement>({ rootMargin: '10% 0px' });

  const setTrack = useCallback(
    (element: HTMLDivElement | null) => {
      trackRef.current = element;
      nearRef.current = element;
      visibleRef.current = element;
    },
    [nearRef, visibleRef],
  );

  const updateHud = useCallback(
    (progress: number) => {
      journeyTimeline.stages.forEach(([start, end], index) => {
        const fill = fillsRef.current[index];
        if (fill) fill.style.transform = `scaleX(${Math.min(1, Math.max(0, (progress - start) / (end - start)))})`;
      });
      if (dayRef.current) dayRef.current.textContent = String(dayForProgress(progress)).padStart(2, '0');
      const stage = stageForProgress(progress);
      if (stage !== stageRef.current) {
        stageRef.current = stage;
        setActiveStage(stage);
        play('gearShift');
      }
    },
    [play],
  );

  useEffect(() => {
    setAmbient(immersive && visible);
    return () => setAmbient(false);
  }, [immersive, visible, setAmbient]);

  useGSAP(
    () => {
      const track = trackRef.current;
      if (!track) return;
      if (immersive) {
        ScrollTrigger.create({
          trigger: track,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (self) => {
            progressRef.current = self.progress;
            updateHud(self.progress);
          },
          onRefresh: (self) => updateHud(self.progress),
        });
        gsap.utils.toArray<HTMLElement>('.journey-panel', track).forEach((panel) => {
          gsap.fromTo(
            panel,
            { autoAlpha: 0, y: 40 },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.7,
              ease: 'power3.out',
              scrollTrigger: { trigger: panel, start: 'top 82%', end: 'bottom 18%', toggleActions: 'play reverse play reverse' },
            },
          );
        });
      } else {
        // 2D version: the indicator follows the stage blocks as they scroll past.
        const blocks = gsap.utils.toArray<HTMLElement>('[data-stage-block]', track);
        blocks.forEach((block, index) => {
          ScrollTrigger.create({
            trigger: block,
            start: 'top 60%',
            end: 'bottom 60%',
            onUpdate: (self) => {
              const [start, end] = journeyTimeline.stages[index];
              updateHud(start + (end - start) * self.progress);
            },
          });
        });
      }
    },
    { scope: trackRef, dependencies: [immersive, updateHud] },
  );

  const jumpTo = (index: number) => {
    const track = trackRef.current;
    if (!track) return;
    const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';
    if (immersive) {
      const [start] = journeyTimeline.stages[index];
      const top = track.getBoundingClientRect().top + window.scrollY;
      const scrollable = track.offsetHeight - window.innerHeight;
      window.scrollTo({ top: top + scrollable * (start + 0.035), behavior });
    } else {
      track.querySelectorAll<HTMLElement>('[data-stage-block]')[index]?.scrollIntoView({ behavior, block: 'center' });
    }
  };

  return (
    <section id="journey" ref={sectionRef} aria-labelledby="journey-title" className="relative bg-ink">
      <div className="shell pb-14 pt-24 md:pt-32">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="grid gap-5 lg:col-span-7">
            <p className="section-label">Training Journey</p>
            <h2 id="journey-title" className="heading-section">
              Your 30-day journey, from the practice ground to the open road
            </h2>
          </div>
          <p className="lead lg:col-span-5 lg:pb-2">
            The main programme is 30 one-hour lessons in four stages.{' '}
            {immersive ? 'Scroll to drive through each one.' : 'Here is what each stage covers.'}
          </p>
        </div>
      </div>

      {immersive ? (
        <div ref={setTrack} className="relative" style={{ height: `${TRACK_VH}vh` }} data-testid="journey-track">
          <div className="sticky top-0 h-screen overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_60%_60%,rgb(212_175_55/0.08),transparent_70%)]" />
            {near ? (
              <ErrorBoundary fallback={null} onError={() => disableThreeD('error')}>
                <Suspense fallback={null}>
                  <JourneyScene progressRef={progressRef} active={visible} />
                </Suspense>
              </ErrorBoundary>
            ) : null}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgb(8_8_8/0.55)_0%,rgb(8_8_8/0)_45%),linear-gradient(0deg,rgb(8_8_8/0.5)_0%,rgb(8_8_8/0)_30%),linear-gradient(180deg,rgb(8_8_8/0.7)_0%,rgb(8_8_8/0)_18%)]" />
          </div>

          <div className="pointer-events-none absolute inset-0">
            {trainingStages.map((stage, index) => (
              <div
                key={stage.id}
                className="absolute inset-x-0 flex h-screen items-end pb-6 md:items-center md:pb-0"
                style={{ top: `${stageCenter(index) * SCROLL_VH}vh` }}
              >
                <div className="shell">
                  <StagePanel index={index} floating />
                </div>
              </div>
            ))}
            <div
              className="absolute inset-x-0 flex h-screen items-end pb-6 md:items-center md:pb-0"
              style={{ top: `${OUTRO_CENTER * SCROLL_VH}vh` }}
            >
              <div className="shell">
                <div className="journey-panel pointer-events-auto max-w-[27rem] border border-line bg-ink/75 p-6 backdrop-blur-md sm:p-8" data-fab-avoid>
                  <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-gold">Day 30</p>
                  <p className="mt-3 font-display text-[clamp(1.7rem,3vw,2.4rem)] font-extrabold leading-[1.04] tracking-[-0.03em] text-paper">
                    From first gear to the open road.
                  </p>
                  <p className="mt-3 text-paper/75">Ask us about the next batch, timings and fees.</p>
                  <button type="button" className="btn btn-gold mt-6" onClick={() => openEnquiry({ courseId: 'four-wheeler' })}>
                    <MessageCircle size={18} aria-hidden="true" />
                    Start Your Journey
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Progress indicator above the 3D view and the stage cards. It stops sticking a
              little before the track ends so it never peeks out under the navigation bar. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-40 top-0 z-30">
            <div className="sticky top-[4.75rem] sm:top-[5.25rem]">
              <JourneyHud active={activeStage} fillsRef={fillsRef} dayRef={dayRef} onJump={jumpTo} floating />
            </div>
          </div>
        </div>
      ) : (
        <div ref={setTrack} className="relative pb-24" data-testid="journey-fallback">
          <JourneyHud active={activeStage} fillsRef={fillsRef} dayRef={dayRef} onJump={jumpTo} floating={false} />
          <ol className="shell mt-10 grid gap-16 md:gap-24">
            {trainingStages.map((stage, index) => (
              <li key={stage.id} data-stage-block className="grid items-center gap-8 md:grid-cols-12 md:gap-12">
                <figure className={cn('md:col-span-6', index % 2 === 1 && 'md:order-2 md:col-start-7')}>
                  <StageIllustration stage={index} />
                  <figcaption className="mt-3 text-xs text-muted">Illustration: {stage.setting}</figcaption>
                </figure>
                <div className={cn('md:col-span-6', index % 2 === 1 && 'md:order-1')}>
                  <StagePanel index={index} floating={false} />
                </div>
              </li>
            ))}
          </ol>
          <div className="shell mt-16">
            <button type="button" className="btn btn-gold" onClick={() => openEnquiry({ courseId: 'four-wheeler' })}>
              <MessageCircle size={18} aria-hidden="true" />
              Start Your Journey
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
