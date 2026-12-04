import { useId } from 'react';
import * as React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef(({ className, type, error, id, ...props }, ref) => {
    const generated = useId();
    const inputId = id || generated;
    return <>
        <input type={type} id={inputId} ref={ref} aria-label={props['aria-label'] ?? (!id ? props.placeholder : undefined)} aria-invalid={error ? true : undefined} aria-describedby={error ? `${inputId}-error` : undefined} className={cn('flex h-10 w-full rounded-lg border border-input bg-input-surface px-3 py-2 text-sm text-foreground shadow-none placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50', className)} {...props} />
        {error && <p id={`${inputId}-error`} role="alert" className="mt-1.5 text-xs leading-relaxed text-danger-text">{error}</p>}
    </>;
});
Input.displayName = 'Input';
export { Input };
