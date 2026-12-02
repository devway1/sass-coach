'use client';

import * as React from 'react';
import * as SwitchPrimitives from '@radix-ui/react-switch';

import { cn } from '@/lib/utils';

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitives.Root
    // The app is RTL (dir="rtl" on <html>). Inside an RTL flex row the thumb
    // starts at the right edge, and the stock `translate-x-5` then pushes it
    // OUTSIDE the track — the switch rendered as a plain colored bar with no
    // visible knob (Ahmed's fixes round). Pinning the switch's own internal
    // direction to LTR keeps the thumb's travel inside the track in every
    // dialog/page that uses this shared component.
    dir="ltr"
    className={cn(
      'peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=unchecked]:bg-input',
      className
    )}
    {...props}
    ref={ref}
  >
    <SwitchPrimitives.Thumb
      className={cn(
        // Solid white thumb + hairline border + shadow: clearly visible on the
        // orange (checked) track and on the grey (unchecked) track, in light
        // AND dark mode (bg-background is near-black in dark mode and the knob
        // vanished against the track).
        'pointer-events-none block h-5 w-5 rounded-full bg-white border border-black/10 shadow-md ring-0 transition-transform data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0'
      )}
    />
  </SwitchPrimitives.Root>
));
Switch.displayName = SwitchPrimitives.Root.displayName;

export { Switch };
