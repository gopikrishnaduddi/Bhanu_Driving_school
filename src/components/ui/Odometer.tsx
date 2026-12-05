import { useEffect, useState } from 'react';
import { useInView } from '../../hooks/useInView';
import { cn } from '../../utils/cn';

interface OdometerProps {
  /** Final value, e.g. "1000" or "2010". Digits roll; other characters stay fixed. */
  value: string;
  /** Text after the number (e.g. "+"). */
  suffix?: string;
  /** Group thousands with a comma while rolling (1,000). */
  grouped?: boolean;
  className?: string;
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * Mechanical odometer: each digit rolls to its value the first time the figure
 * scrolls into view. Screen readers get the final value as plain text.
 */
export function Odometer({ value, suffix, grouped = false, className }: OdometerProps) {
  const [ref, inView] = useInView<HTMLSpanElement>({ once: true, rootMargin: '0px 0px -10% 0px' });
  const [rolled, setRolled] = useState(false);

  useEffect(() => {
    if (!inView) return;
    const frame = requestAnimationFrame(() => setRolled(true));
    return () => cancelAnimationFrame(frame);
  }, [inView]);

  const display = grouped ? Number(value).toLocaleString('en-IN') : value;
  const characters = display.split('');
  let digitIndex = 0;

  return (
    <span ref={ref} className={cn('odometer', className)}>
      <span className="sr-only">
        {display}
        {suffix}
      </span>
      <span aria-hidden="true" className="inline-flex">
        {characters.map((character, index) => {
          if (!DIGITS.includes(character)) {
            return (
              <span key={`sep-${index}`} className="inline-block">
                {character}
              </span>
            );
          }
          const delay = digitIndex * 90;
          digitIndex += 1;
          const target = rolled ? Number(character) : 0;
          return (
            <span key={`digit-${index}`} className="odo-digit">
              <span
                className="odo-strip"
                style={{ transform: `translateY(-${target}em)`, transitionDelay: `${delay}ms` }}
              >
                {DIGITS.map((digit) => (
                  <span key={digit}>{digit}</span>
                ))}
              </span>
            </span>
          );
        })}
        {suffix ? <span className="inline-block">{suffix}</span> : null}
      </span>
    </span>
  );
}
