import { useRef } from 'react';
import { courses, mainProgramme, type Course } from '../../data/courses';
import { trainingStages } from '../../data/trainingStages';
import { useEnquiry } from '../../context/EnquiryContext';
import { useReveal } from '../../animations/reveal';
import { SectionHeading } from '../ui/SectionHeading';
import { CourseIllustration } from '../ui/CourseIllustrations';
import { cn } from '../../utils/cn';

/** The 30 days of the main programme drawn as lane dashes, grouped by stage. */
function ProgrammeStrip() {
  return (
    <div className="border border-line bg-ink-2 p-6 sm:p-8" data-reveal>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div>
          <p className="font-display text-sm font-semibold text-gold">The main programme</p>
          <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-4">
            {[
              [`${mainProgramme.days}`, 'days'],
              [`${mainProgramme.dailyHours}`, 'hour of driving a day'],
              [`${mainProgramme.totalHours}`, 'hours of planned training'],
            ].map(([value, label]) => (
              <div key={label} className="flex items-baseline gap-2.5">
                <dt className="sr-only">{label}</dt>
                <dd className="font-display text-4xl font-extrabold tracking-[-0.04em] text-paper sm:text-5xl">{value}</dd>
                <dd aria-hidden="true" className="max-w-[7rem] text-sm leading-tight text-muted">
                  {label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="max-w-[22rem] text-sm text-muted">
          Every day of the programme is a one-hour lesson. Fees are shared on request: use the enquiry button on any course.
        </p>
      </div>

      <div className="mt-8" aria-hidden="true">
        <div className="flex gap-[3px]">
          {trainingStages.map((stage) => (
            <div
              key={stage.id}
              className="grid flex-1 gap-[3px] pr-2"
              style={{ gridTemplateColumns: `repeat(${stage.lastDay - stage.firstDay + 1}, minmax(0, 1fr))`, flexGrow: stage.lastDay - stage.firstDay + 1 }}
            >
              {Array.from({ length: stage.lastDay - stage.firstDay + 1 }, (_, day) => (
                <span key={day} className={cn('h-[6px]', stage.index % 2 === 0 ? 'bg-gold' : 'bg-champagne/60')} />
              ))}
            </div>
          ))}
        </div>
        <div className="mt-3 flex gap-[3px]">
          {trainingStages.map((stage) => (
            <span
              key={stage.id}
              className="flex-1 pr-2 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-muted"
              style={{ flexGrow: stage.lastDay - stage.firstDay + 1 }}
            >
              <span className="hidden sm:inline">{stage.dayLabel}</span>
              <span className="sm:hidden">{stage.firstDay}–{stage.lastDay}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function CourseBlock({ course, wide }: { course: Course; wide: boolean }) {
  const { openEnquiry } = useEnquiry();
  const transmissionNote =
    course.transmission === 'manual'
      ? 'Manual transmission'
      : course.transmission === 'automatic'
        ? 'Automatic transmission'
        : 'Manual or automatic';

  return (
    <article
      className={cn('group relative flex flex-col bg-ink p-7 sm:p-9', wide ? 'lg:col-span-7' : 'lg:col-span-5')}
      aria-labelledby={`course-${course.id}`}
    >
      <div className="flex items-start justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">{transmissionNote}</p>
          <h3 id={`course-${course.id}`} className="heading-card mt-3 max-w-[20rem] text-[1.45rem] text-paper sm:text-[1.65rem]">
            {course.name}
          </h3>
        </div>
        <div
          aria-hidden="true"
          className={cn(
            'shrink-0 text-gold/80 transition-colors duration-500 group-hover:text-champagne',
            wide ? 'h-24 w-24 sm:h-28 sm:w-28' : 'h-20 w-20 sm:h-24 sm:w-24',
          )}
        >
          <CourseIllustration course={course.id} />
        </div>
      </div>
      <p className="mt-5 max-w-[34rem] text-[0.98rem] leading-relaxed text-paper/75">{course.summary}</p>
      <ul className="mt-6 flex flex-wrap gap-2" aria-label={`What you practise in ${course.name}`}>
        {course.learn.map((item) => (
          <li key={item} className="border border-hairline px-3 py-1.5 text-[0.82rem] text-paper/85">
            {item}
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-8">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => openEnquiry({ courseId: course.id })}
          aria-label={`Enquire for pricing: ${course.name}`}
          data-testid={`enquire-${course.id}`}
        >
          Enquire for Pricing
        </button>
      </div>
    </article>
  );
}

export function Courses() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  const layout = [true, false, false, true];

  return (
    <section id="courses" ref={ref} aria-labelledby="courses-title" className="relative bg-ink py-24 md:py-32">
      <div className="shell">
        <SectionHeading
          id="courses-title"
          label="Courses"
          title="Find Your Road to Confidence"
          layout="split"
          intro="One-to-one lessons in a dual-control car, for complete beginners and for drivers who want to rebuild their confidence."
        />
        <div className="mt-14">
          <ProgrammeStrip />
        </div>
        <div className="mt-px grid gap-px border border-line bg-line lg:grid-cols-12">
          {courses.map((course, index) => (
            <CourseBlock key={course.id} course={course} wide={layout[index]} />
          ))}
        </div>
      </div>
    </section>
  );
}
