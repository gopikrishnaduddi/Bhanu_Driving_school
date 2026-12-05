import { business, yearsSinceEstablished } from '../../config/business';
import { Odometer } from '../ui/Odometer';
import { cn } from '../../utils/cn';

const stats = [
  {
    value: String(business.stats.studentsTrained),
    suffix: '+',
    grouped: true,
    label: 'Students trained',
    note: `Since ${business.established}`,
  },
  {
    value: String(business.established),
    label: 'Established',
    note: `${yearsSinceEstablished()} years in Chittoor`,
  },
  { value: String(business.stats.programmeDays), label: 'Day training programme', note: 'Main programme' },
  { value: String(business.stats.dailyHours), label: 'Hour of training daily', note: `${business.stats.totalHours} hours planned` },
  { value: String(business.languages.length), label: 'Training languages', note: business.languages.join(', ') },
];

/** Key figures as instrument read-outs: digits roll like an odometer when they come into view. */
export function Statistics() {
  return (
    <section aria-labelledby="stats-title" className="relative bg-ink py-16 md:py-20">
      <h2 id="stats-title" className="sr-only">
        Sri Bhanu Motor Driving School at a glance
      </h2>
      <div className="shell">
        <div className="lane-divider mb-12" aria-hidden="true" />
        <dl className="grid grid-cols-2 gap-y-10 md:grid-cols-5 md:gap-y-0">
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              className={cn(
                'flex flex-col gap-2 pr-4',
                index === 0 && 'col-span-2 md:col-span-1',
                index > 0 && 'md:border-l md:border-hairline md:pl-6',
                index % 2 === 0 && index > 0 && 'border-l border-hairline pl-5 md:pl-6',
              )}
            >
              <dt className="order-2 text-sm font-medium text-paper/85">{stat.label}</dt>
              <dd className="order-1 text-[clamp(2.7rem,5.2vw,4.4rem)] font-extrabold tracking-[-0.04em] text-paper">
                <Odometer value={stat.value} suffix={stat.suffix} grouped={stat.grouped} className="[&>span:last-child>span:last-child]:text-gold" />
              </dd>
              <dd className="order-3 text-xs text-muted">{stat.note}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
