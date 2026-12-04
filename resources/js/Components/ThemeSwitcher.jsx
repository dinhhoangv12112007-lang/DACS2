import { useEffect, useId, useRef, useState } from 'react';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/Components/ThemeProvider';
import { Button } from '@/Components/ui/button';
import { cn } from '@/lib/utils';

const options = [
    { value: 'light', label: 'Sáng', icon: Sun },
    { value: 'dark', label: 'Tối', icon: Moon },
    { value: 'system', label: 'Theo hệ thống', icon: Monitor },
];

export function ThemeSwitcher() {
    const { mode, setTheme } = useTheme();
    const [open, setOpen] = useState(false);
    const root = useRef(null);
    const trigger = useRef(null);
    const id = useId();
    const selected = options.find((option) => option.value === mode);
    const Icon = selected.icon;
    useEffect(() => {
        if (!open) return;
        root.current?.querySelector('[aria-checked="true"]')?.focus();
        const closeOutside = (event) => {
            if (!root.current?.contains(event.target)) setOpen(false);
        };
        document.addEventListener('pointerdown', closeOutside);
        return () => document.removeEventListener('pointerdown', closeOutside);
    }, [open]);
    const handleKeys = (event) => {
        if (event.key === 'Escape') { setOpen(false); trigger.current?.focus(); }
        if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key) && open) {
            event.preventDefault();
            const buttons = [...root.current.querySelectorAll('[role="menuitemradio"]')];
            const index = buttons.indexOf(document.activeElement);
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? 2 : (index + (event.key === 'ArrowDown' ? 1 : -1) + 3) % 3;
            buttons[next]?.focus();
        }
    };
    return (
        <div ref={root} className="relative" onKeyDown={handleKeys} onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
        }}>
            <Button ref={trigger} variant="ghost" size="icon" title={`Giao diện: ${selected.label}`} aria-label={`Chọn giao diện. Hiện tại: ${selected.label}`} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
                <Icon aria-hidden="true" />
            </Button>
            {open && (
                <div id={id} role="menu" aria-label="Chọn giao diện" className="absolute right-0 top-full z-50 mt-2 w-48 rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg">
                    {options.map(({ value, label, icon: OptionIcon }) => (
                        <button key={value} type="button" role="menuitemradio" aria-checked={mode === value} className={cn('flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-sm hover:bg-muted', mode === value && 'bg-primary-soft text-primary-text')} onClick={() => {
                            setTheme(value); setOpen(false); trigger.current?.focus();
                        }}>
                            <OptionIcon className="h-4 w-4" aria-hidden="true" />
                            <span className="flex-1 text-left">{label}</span>
                            {mode === value && <Check className="h-4 w-4" aria-hidden="true" />}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
