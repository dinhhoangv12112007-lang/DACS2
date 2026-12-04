import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';

export function Pagination({ links }) {
    if (!links || links.length <= 3) return null;

    return (
        <nav className="flex flex-wrap items-center justify-between gap-2 pt-4" aria-label="Phân trang">
            <div className="flex flex-wrap items-center gap-1">
                {links.map((link, idx) => {
                    const label = link.label
                        .replace('&laquo; Previous', '← Trước')
                        .replace('Next &raquo;', 'Sau →')
                        .replace('&laquo;', '«')
                        .replace('&raquo;', '»');

                    if (!link.url) {
                        return (
                            <span
                                key={idx}
                                className="inline-flex h-8 min-w-8 items-center justify-center rounded-md border border-transparent px-2.5 text-xs text-muted-foreground opacity-50"
                            >
                                {label}
                            </span>
                        );
                    }

                    return (
                        <Link
                            key={idx}
                            href={link.url}
                            aria-current={link.active ? 'page' : undefined}
                            aria-label={/^\d+$/.test(label) ? `Trang ${label}` : label}
                            preserveScroll
                            className={cn(
                                'inline-flex h-8 min-w-8 items-center justify-center rounded-md border px-2.5 text-xs font-medium transition-colors',
                                link.active
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border bg-card text-foreground hover:bg-accent'
                            )}
                        >
                            {label}
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
