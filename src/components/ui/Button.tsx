import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';

type Variant = 'gold' | 'outline' | 'quiet';
type Size = 'md' | 'sm';

interface CommonProps {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  iconPosition?: 'start' | 'end';
  className?: string;
  children: ReactNode;
}

type ButtonAsButton = CommonProps & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
type ButtonAsLink = CommonProps & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; external?: boolean };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

function classes(variant: Variant, size: Size, className?: string) {
  return cn('btn', `btn-${variant}`, size === 'sm' && 'btn-sm', className);
}

/** Gold primary, outlined secondary and quiet buttons. Renders a link when `href` is set. */
export function Button(props: ButtonProps) {
  const { variant = 'gold', size = 'md', icon, iconPosition = 'start', className, children } = props;
  const content = (
    <>
      {icon && iconPosition === 'start' ? <span aria-hidden="true" className="-ml-0.5 flex">{icon}</span> : null}
      <span>{children}</span>
      {icon && iconPosition === 'end' ? <span aria-hidden="true" className="-mr-0.5 flex">{icon}</span> : null}
    </>
  );

  if (props.href !== undefined) {
    const { variant: _v, size: _s, icon: _i, iconPosition: _p, className: _c, children: _ch, external, ...rest } =
      props as ButtonAsLink;
    const externalProps = external ? { target: '_blank', rel: 'noopener noreferrer' } : {};
    return (
      <a {...externalProps} {...rest} className={classes(variant, size, className)}>
        {content}
      </a>
    );
  }

  const { variant: _v, size: _s, icon: _i, iconPosition: _p, className: _c, children: _ch, type, ...rest } =
    props as ButtonAsButton;
  return (
    <button type={type ?? 'button'} {...rest} className={classes(variant, size, className)}>
      {content}
    </button>
  );
}
