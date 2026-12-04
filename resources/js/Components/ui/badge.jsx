import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';
const badgeVariants = cva('inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-1 text-xs font-medium leading-none', {
    variants: { variant: {
        default: 'border-info-border bg-primary-soft text-primary-text',
        secondary: 'border-border bg-muted text-foreground',
        destructive: 'border-danger-border bg-danger-soft text-danger-text',
        outline: 'border-border bg-card text-foreground',
        success: 'border-success-border bg-success-soft text-success-text',
        warning: 'border-warning-border bg-warning-soft text-warning-text',
        info: 'border-info-border bg-info-soft text-info-text',
        muted: 'border-border bg-muted text-muted-foreground',
    } }, defaultVariants: { variant: 'default' },
});
function Badge({ className, variant, ...props }) { return <span className={cn(badgeVariants({ variant }), className)} {...props} />; }
export { Badge, badgeVariants };
