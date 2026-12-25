import * as React from 'react';

import { cn } from '@/lib/utils';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          // RTL app default: right-aligned field text on the component
          // itself (see input.tsx). Direction stays inherited / caller-set.
          'flex min-h-[88px] w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-[15px] leading-relaxed text-right ring-offset-background transition-[border-color,box-shadow] duration-150 ease-out-strong placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';

export { Textarea };
