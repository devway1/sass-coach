import * as React from 'react';

import { cn } from '@/lib/utils';

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          // RTL app default: field text sits right-aligned on the component
          // itself (the @layer base global rule alone didn't hold in the
          // cascade). Direction is NOT forced here — callers passing
          // dir="ltr" (emails, phones, URLs, SMTP) keep LTR character order
          // while text-right keeps them right-aligned like everything else.
          'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-right ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export { Input };
