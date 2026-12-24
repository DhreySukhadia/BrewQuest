import React from 'react';
import { cn } from '@/lib/utils';
import { AvoidIcon, CheckIcon, CloseIcon, HeartIcon } from '../ui/icons';

/** `liked` and `disliked` are for taste answers, `selected` for filters and pickers. */
export type AttributeChipState = 'idle' | 'selected' | 'liked' | 'disliked';

interface ChipBaseProps {
  label: string;
  className?: string;
}

export interface DisplayChipProps extends ChipBaseProps {
  variant?: 'display';
  tone?: 'light' | 'dark';
}

export interface SelectableChipProps extends ChipBaseProps {
  variant: 'selectable';
  state?: AttributeChipState;
  onToggle: () => void;
  disabled?: boolean;
}

export interface RemovableChipProps extends ChipBaseProps {
  variant: 'removable';
  onRemove: () => void;
  disabled?: boolean;
}

export type AttributeChipProps = DisplayChipProps | SelectableChipProps | RemovableChipProps;

/** Each state has its own icon and border as well as a colour, so none relies on colour alone. */
const STATES: Record<
  AttributeChipState,
  { className: string; icon: React.ReactNode; spoken: string | null }
> = {
  idle: {
    className: 'border-border bg-card text-foreground hover:border-outline',
    icon: null,
    spoken: null,
  },
  selected: {
    className: 'border-primary-container bg-primary-container text-primary-foreground',
    icon: <CheckIcon />,
    spoken: null,
  },
  liked: {
    className: 'border-accent bg-accent-container text-primary',
    icon: <HeartIcon className="fill-current" />,
    spoken: 'liked',
  },
  disliked: {
    className: 'border-outline bg-muted text-muted-foreground border-dashed',
    icon: <AvoidIcon />,
    spoken: 'not for me',
  },
};

/** One taste attribute, such as "Chocolate": to read, to choose, or to take away again. */
export function AttributeChip(props: AttributeChipProps) {
  const { label, className } = props;

  if (props.variant === 'selectable') {
    const { state = 'idle', onToggle, disabled } = props;
    const { className: stateClass, icon, spoken } = STATES[state];
    return (
      <button
        type="button"
        aria-pressed={state !== 'idle'}
        onClick={onToggle}
        disabled={disabled}
        className={cn(
          'text-body-md focus-visible:ring-ring focus-visible:ring-offset-background inline-flex min-h-11 items-center gap-2 rounded-sm border px-4 py-2 text-left font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
          stateClass,
          className,
        )}
      >
        {icon}
        {label}
        {spoken ? <span className="sr-only">, {spoken}</span> : null}
      </button>
    );
  }

  if (props.variant === 'removable') {
    return (
      <span
        className={cn(
          'text-body-md border-border bg-secondary text-foreground inline-flex min-h-11 items-center rounded-sm border pl-4 font-medium',
          className,
        )}
      >
        {label}
        <button
          type="button"
          aria-label={`Remove ${label}`}
          onClick={props.onRemove}
          disabled={props.disabled}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex h-11 w-11 items-center justify-center rounded-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CloseIcon />
        </button>
      </span>
    );
  }

  return (
    <span
      className={cn(
        'text-label-md inline-block rounded-sm border px-2.5 py-1 uppercase',
        props.tone === 'dark'
          ? 'border-primary-foreground/25 text-primary-foreground/85'
          : 'border-border bg-secondary text-muted-foreground',
        className,
      )}
    >
      {label}
    </span>
  );
}
