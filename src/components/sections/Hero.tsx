import { Suspense, lazy, useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { MessageCircle } from 'lucide-react';
import { gsap, ScrollTrigger, useGSAP } from '../../animations/gsap';
import { business } from '../../config/business';
import { useEnquiry } from '../../context/EnquiryContext';
import { useExperience } from '../../context/ExperienceContext';
import { useInView } from '../../hooks/useInView';
import { introFinished, loader } from '../../utils/loader';
import { scrollToSection } from '../../utils/scroll';
import { Button } from '../ui/Button';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { HeroBackdrop } from '../ui/HeroBackdrop';
import { cn } from '../../utils/cn';

const HeroScene = lazy(() => import('../three/HeroScene'));

const facts = [
  { value: String(business.established), label: 'Established' },
  { value: `${business.stats.studentsTrained.toLocaleString('en-IN')}+`, label: 'Students trained' },
  { value: 'Manual & Automatic', label: 'Training' },
];

export function Hero() {
  const { threeD, reducedMotion, disableThreeD } = useExperience();
  const { openEnquiry } = useEnquiry();
  const [sectionRef, inView] = useInView<HTMLElement>({ rootMargin: '0px' });
  const contentRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef(0);
  const [start, setStart] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    let alive = true;
    introFinished.then(() => alive && setStart(true));
    return () => {
      alive = false;
    };
  }, []);

  // Without 3D there is nothing to wait for.
  useEffect(() => {
    if (!threeD) loader.complete('hero');
  }, [threeD]);

  const onSceneReady = useCallback(() => {
    setSceneReady(true);
    loader.complete('hero');
  }, []);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;
      ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom top',
        onUpdate: (self) => {
          scrollRef.current = self.progress;
        },
      });
      if (reducedMotion) return;

      const lines = gsap.utils.toArray<HTMLElement>('.hero-line', section);
      const rest = gsap.utils.toArray<HTMLElement>('.hero-reveal', section);
      gsap.set(lines, { yPercent: 112 });
      gsap.set(rest, { autoAlpha: 0, y: 18 });
      introFinished.then(() => {
        gsap
          .timeline({ delay: 0.35 })
          .to(lines, { yPercent: 0, duration: 1.2, stagger: 0.13, ease: 'expo.out' })
          .to(rest, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out' }, '-=0.75');
      });

      gsap.to(contentRef.current, {
        y: -70,
        autoAlpha: 0.0,
        ease: 'none',
        scrollTrigger: { trigger: section, start: 'top top', end: '75% top', scrub: true },
      });
    },
    { scope: sectionRef, dependencies: [reducedMotion] },
  );

  const exploreCourses = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    scrollToSection('courses');
  };

  return (
    <section
      id="home"
      ref={sectionRef}
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden bg-ink"
    >
      <div className="absolute inset-x-0 top-0 -z-10 h-[62svh] md:inset-0 md:h-auto">
        <HeroBackdrop hidden={threeD && sceneReady} />
        {threeD ? (
          <div
            className={cn('absolute inset-0 transition-opacity duration-[1200ms]', sceneReady ? 'opacity-100' : 'opacity-0')}
            role="img"
            aria-label="Illustration: a stylized white training car revealed in gold light"
          >
            <ErrorBoundary fallback={null} onError={() => disableThreeD('error')}>
              <Suspense fallback={null}>
                <HeroScene active={inView} scrollRef={scrollRef} start={start} onReady={onSceneReady} />
              </Suspense>
            </ErrorBoundary>
          </div>
        ) : null}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink via-ink/70 to-transparent md:hidden" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-[5] hidden md:block md:bg-[linear-gradient(90deg,rgb(8_8_8/0.9)_0%,rgb(8_8_8/0.6)_34%,rgb(8_8_8/0)_60%),linear-gradient(0deg,rgb(8_8_8/0.85)_0%,rgb(8_8_8/0)_32%)]"
      />

      <div className="shell flex min-h-[100svh] flex-col pb-8 pt-[44svh] md:justify-end md:pb-12 md:pt-32">
        <div ref={contentRef} className="max-w-[60rem]">
          <h1 id="hero-title" className="heading-xl uppercase text-paper [text-wrap:initial]">
            <span className="block overflow-hidden pb-[0.04em]">
              <span className="hero-line block">From first gear</span>
            </span>
            <span className="block overflow-hidden pb-[0.06em]">
              <span className="hero-line block">to fearless driving.</span>
            </span>
          </h1>
          <p className="hero-reveal lead mt-6 max-w-[36rem] text-paper/80">
            Learn to drive with confidence at Sri Bhanu Motor Driving School, Chittoor. Professional driving instruction,
            flexible schedules and personalized training since 2010.
          </p>
          <div className="hero-reveal mt-8 flex flex-col gap-3 xs:flex-row xs:flex-wrap" data-fab-avoid>
            <Button onClick={() => openEnquiry()} icon={<MessageCircle size={18} />}>
              Start Your Driving Journey
            </Button>
            <Button variant="outline" href="#courses" onClick={exploreCourses}>
              Explore Our Courses
            </Button>
          </div>
        </div>

        <dl className="hero-reveal mt-10 grid grid-cols-3 border-t border-line pt-5 md:mt-14 md:max-w-[44rem]">
          {facts.map((fact, index) => (
            <div key={fact.label} className={cn('flex flex-col pr-3', index > 0 && 'border-l border-hairline pl-3 sm:pl-6')}>
              <dt className="order-2 mt-1 text-[0.72rem] uppercase tracking-[0.16em] text-muted">{fact.label}</dt>
              <dd className="font-display text-[0.98rem] font-bold leading-tight text-paper sm:text-lg">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div
        aria-hidden="true"
        className="hero-reveal pointer-events-none absolute bottom-14 right-[clamp(1.25rem,4vw,3rem)] hidden flex-col items-center gap-3 md:flex"
      >
        <span className="font-display text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-muted [writing-mode:vertical-rl]">
          Scroll
        </span>
        <span className="relative h-16 w-[2px] overflow-hidden bg-hairline">
          <span className="absolute inset-x-0 top-0 h-6 animate-[scrollcue_1.8s_ease-in-out_infinite] bg-gold motion-reduce:animate-none" />
        </span>
        <style>{`@keyframes scrollcue { 0% { transform: translateY(-100%); } 100% { transform: translateY(280%); } }`}</style>
      </div>
    </section>
  );
}
