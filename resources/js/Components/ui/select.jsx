import * as React from 'react';
import { cn } from '@/lib/utils';
const Select = React.forwardRef(({ className, children, ...props }, ref) => (
    <select ref={ref} className={cn('flex h-10 w-full cursor-pointer rounded-lg border border-input bg-input-surface px-3 py-2 text-sm text-foreground shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50', className)} {...props}>{children}</select>
));
Select.displayName = 'Select';
export { Select };
