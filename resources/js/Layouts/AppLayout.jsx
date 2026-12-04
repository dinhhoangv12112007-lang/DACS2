import { useEffect, useRef, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { AlertCircle, ArrowLeftRight, Bell, Car, CheckCircle2, ChevronDown, ChevronRight, CreditCard, LayoutDashboard, LogOut, PanelLeftClose, PanelLeftOpen, ParkingSquare, RefreshCw, Search, ShieldCheck, X } from 'lucide-react';
import { CommandPalette } from '@/Components/CommandPalette';
import { ThemeSwitcher } from '@/Components/ThemeSwitcher';
import { useInterface } from '@/Components/InterfaceProvider';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { ROLE_LABELS } from '@/lib/format';
import { cn } from '@/lib/utils';

const GROUPS = [
    { label: 'Không gian làm việc', items: [
        { name: 'Tổng quan', href: '/', icon: LayoutDashboard, roles: ['admin', 'operator', 'cashier'] },
        { name: 'Sơ đồ bãi đỗ', href: '/parking-slots', icon: ParkingSquare, roles: ['admin', 'operator', 'cashier'], badge: 'availableSlots' },
        { name: 'Phương tiện', href: '/vehicles', icon: Car, roles: ['admin', 'operator', 'cashier'] },
    ] },
    { label: 'Quản lý vận hành', items: [
        { name: 'Xe vào / ra', href: '/sessions', icon: ArrowLeftRight, roles: ['admin', 'operator'], badge: 'activeSessions' },
        { name: 'Thanh toán', href: '/payments', icon: CreditCard, roles: ['admin', 'operator', 'cashier'], badge: 'pendingPayments' },
    ] },
];

function Sidebar({ compact, onNavigate }) {
    const { auth, navBadges } = usePage().props;
    const pathname = usePage().url.split('?')[0];
    return (
        <div className="flex h-full flex-col border-r bg-sidebar">
            <Link href="/" aria-label="SmartParking - Tổng quan" onClick={onNavigate} className={cn('flex h-[72px] shrink-0 items-center gap-3 border-b px-6', compact && 'justify-center px-3')}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"><ParkingSquare className="h-6 w-6" aria-hidden="true" /></span>
                {!compact && <span><span className="block text-base font-bold tracking-tight">SmartParking</span><span className="block text-xs text-muted-foreground">Quản lý bãi đỗ xe</span></span>}
            </Link>
            <nav aria-label="Điều hướng chính" className="flex-1 space-y-7 overflow-y-auto px-3 py-6">
                {GROUPS.map((group) => {
                    const items = group.items.filter((item) => item.roles.includes(auth?.user?.role));
                    if (!items.length) return null;
                    return <div key={group.label}>
                        {!compact && <p className="mb-3 px-3 text-xs font-medium text-muted-foreground">{group.label}</p>}
                        <div className="space-y-1">{items.map((item) => {
                            const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
                            const Icon = item.icon;
                            const count = Number(navBadges?.[item.badge] || 0);
                            return <Link key={item.href} href={item.href} onClick={onNavigate} aria-current={active ? 'page' : undefined} aria-label={compact ? `${item.name}${count ? `, ${count}` : ''}` : undefined} title={compact ? item.name : undefined} className={cn('flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium', compact && 'justify-center', active ? 'bg-primary-soft text-primary-text' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
                                <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                                {!compact && <><span className="flex-1">{item.name}</span>{count > 0 && <span className={cn('rounded-md px-2 py-0.5 text-xs tabular-nums', active ? 'bg-primary/10 text-primary-text' : 'bg-muted text-muted-foreground')}>{count}</span>}</>}
                            </Link>;
                        })}</div>
                    </div>;
                })}
            </nav>
            <div className={cn('border-t p-4', compact && 'px-3')}>
                <div className={cn('flex items-center gap-3 rounded-lg bg-muted/60 p-3', compact && 'justify-center p-2')} title={ROLE_LABELS[auth?.user?.role]}>
                    <ShieldCheck className="h-5 w-5 shrink-0 text-primary-text" aria-hidden="true" />
                    {!compact && <div><p className="text-xs font-medium">{ROLE_LABELS[auth?.user?.role]}</p><p className="mt-0.5 text-xs text-muted-foreground">Không gian nội bộ</p></div>}
                </div>
            </div>
        </div>
    );
}

function HeaderDropdown({ children, label, trigger, className }) {
    const ref = useRef(null);
    useEffect(() => {
        const close = (event) => {
            if (event.type === 'keydown' && event.key !== 'Escape') return;
            if (event.type === 'keydown' || !ref.current?.contains(event.target)) {
                if (ref.current?.open) {
                    ref.current.open = false;
                    if (event.type === 'keydown') ref.current.querySelector('summary')?.focus();
                }
            }
        };
        document.addEventListener('pointerdown', close);
        document.addEventListener('keydown', close);
        return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close); };
    }, []);
    return <details ref={ref} className="relative" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}>
        <summary aria-label={label} title={label} className={cn('flex min-h-10 cursor-pointer list-none items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground [&::-webkit-details-marker]:hidden', className)}>{trigger}</summary>
        <div className="absolute right-0 top-full z-40 mt-2 w-[min(320px,calc(100vw-32px))] rounded-xl border bg-popover p-2 text-popover-foreground shadow-lg">{children}</div>
    </details>;
}

export default function AppLayout({ title, subtitle, actions, children }) {
    const { auth, flash, navBadges } = usePage().props;
    const currentUrl = usePage().url;
    const { loading, error, dismissError } = useInterface();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [commandOpen, setCommandOpen] = useState(false);
    const [toast, setToast] = useState(null);
    const [showSkeleton, setShowSkeleton] = useState(false);
    const [collapsed, setCollapsed] = useState(() => {
        if (typeof window === 'undefined') return false;
        try { return window.localStorage.getItem('sp_sidebar_collapsed') === '1'; } catch { return false; }
    });
    useEffect(() => {
        if (!loading) { setShowSkeleton(false); return; }
        const timer = setTimeout(() => setShowSkeleton(true), 200);
        return () => clearTimeout(timer);
    }, [loading]);
    useEffect(() => {
        if (flash?.success) setToast({ type: 'success', message: flash.success });
        else if (flash?.error) setToast({ type: 'error', message: flash.error });
    }, [flash]);
    useEffect(() => {
        if (!toast || toast.type === 'error') return;
        const timer = setTimeout(() => setToast(null), 6500);
        return () => clearTimeout(timer);
    }, [toast]);
    const toggleSidebar = () => {
        setCollapsed((previous) => {
            const next = !previous;
            try { localStorage.setItem('sp_sidebar_collapsed', next ? '1' : '0'); } catch { /* Optional storage. */ }
            return next;
        });
    };
    const currentItem = GROUPS.flatMap((group) => group.items).find((item) => item.href !== '/' && currentUrl.startsWith(item.href));
    const childPage = currentItem && currentUrl.split('?')[0] !== currentItem.href;
    const pending = Number(navBadges?.pendingPayments || 0);
    const notice = error ? { type: 'error', message: error } : toast;
    return (
        <div className="min-h-screen bg-background">
            <Head title={title} />
            <a className="skip-link" href="#main-content">Chuyển đến nội dung chính</a>
            <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
            <aside aria-label="Thanh điều hướng" className={cn('fixed inset-y-0 left-0 z-30 hidden lg:block', collapsed ? 'w-20' : 'w-60')}><Sidebar compact={collapsed} /></aside>
            <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
                <DialogContent className="left-0 top-0 h-dvh max-h-dvh w-[min(288px,calc(100vw-48px))] max-w-none translate-x-0 translate-y-0 gap-0 rounded-none border-0 p-0">
                    <DialogHeader className="sr-only"><DialogTitle>Menu điều hướng</DialogTitle><DialogDescription>Chọn chức năng quản lý bãi đỗ xe</DialogDescription></DialogHeader>
                    <Sidebar onNavigate={() => setMobileOpen(false)} />
                </DialogContent>
            </Dialog>
            <div className={cn('flex min-h-screen min-w-0 flex-col', collapsed ? 'lg:pl-20' : 'lg:pl-60')}>
                <header className="sticky top-0 z-20 flex min-h-[72px] items-center justify-between gap-2 border-b bg-card px-4 sm:px-6 lg:px-8">
                    <div className="flex min-w-0 items-center gap-3">
                        <Button variant="ghost" size="icon" className="hidden lg:inline-flex" onClick={toggleSidebar} title={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'} aria-label={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'} aria-expanded={!collapsed}>{collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}</Button>
                        <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Mở menu điều hướng" title="Mở menu điều hướng" aria-expanded={mobileOpen}><PanelLeftOpen /></Button>
                        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
                            <Link href="/" className="hidden hover:text-primary-text sm:inline">Không gian làm việc</Link>
                            <ChevronRight aria-hidden="true" className="hidden h-3.5 w-3.5 shrink-0 sm:block" />
                            {childPage && <><Link href={currentItem.href} className="hidden whitespace-nowrap hover:text-primary-text md:inline">{currentItem.name}</Link><ChevronRight aria-hidden="true" className="hidden h-3.5 w-3.5 shrink-0 md:block" /></>}
                            <span aria-current="page" className="truncate font-medium text-foreground">{childPage ? title : currentItem?.name || 'Tổng quan'}</span>
                        </nav>
                    </div>
                    <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                        <Button variant="ghost" size="icon" onClick={() => setCommandOpen(true)} title="Tìm nhanh (Ctrl+K)" aria-label="Tìm kiếm nhanh"><Search /></Button>
                        <Button variant="ghost" size="icon" onClick={() => router.reload()} disabled={loading} title="Làm mới dữ liệu" aria-label="Làm mới dữ liệu" className="hidden sm:inline-flex"><RefreshCw className={loading ? 'animate-spin' : ''} /></Button>
                        <ThemeSwitcher />
                        <HeaderDropdown label={`Thông báo: ${pending} phiên chờ thanh toán`} className="relative w-10" trigger={<><Bell className="h-[18px] w-[18px]" aria-hidden="true" />{pending > 0 && <span className="notification-dot" />}</>}>
                            <div className="border-b px-3 py-3 text-sm font-semibold">Thông báo vận hành</div>
                            <Link href="/payments" className="mt-1 flex items-start gap-3 rounded-lg p-3 hover:bg-muted"><CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-primary-text" /><span><span className="block text-sm font-medium">{pending ? `${pending} phiên đang chờ thu tiền` : 'Không có khoản thu đang chờ'}</span><span className="mt-1 block text-xs text-muted-foreground">Xem chi tiết tại quầy thanh toán</span></span></Link>
                        </HeaderDropdown>
                        <div className="mx-1 hidden h-6 w-px bg-border sm:block" />
                        <HeaderDropdown label="Mở menu tài khoản" className="gap-2 px-1 sm:px-2" trigger={<><span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary-text">{auth?.user?.name?.slice(0, 2).toUpperCase() || 'SP'}</span><span className="hidden max-w-28 truncate text-sm font-medium text-foreground xl:block">{auth?.user?.name}</span><ChevronDown className="hidden h-3.5 w-3.5 sm:block" aria-hidden="true" /></>}>
                            <div className="space-y-1 border-b p-3"><p className="text-sm font-semibold">{auth?.user?.name}</p><p className="break-all text-xs text-muted-foreground">{auth?.user?.email}</p><p className="text-xs text-primary-text">{ROLE_LABELS[auth?.user?.role]}</p></div>
                            <Button variant="ghost" className="mt-1 w-full justify-start text-danger-text" onClick={() => router.post('/logout')}><LogOut />Đăng xuất</Button>
                        </HeaderDropdown>
                    </div>
                </header>
                <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1600px] min-w-0 flex-1 p-4 outline-none sm:p-6 lg:p-8">
                    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="min-w-0"><h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>{subtitle && <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted-foreground">{subtitle}</p>}</div>
                        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
                    </div>
                    {notice && <div role={notice.type === 'error' ? 'alert' : 'status'} className={cn('fixed bottom-4 right-4 z-[60] flex w-[calc(100%-32px)] max-w-md items-start gap-3 rounded-xl border p-4 text-sm shadow-lg sm:bottom-6 sm:right-6', notice.type === 'error' ? 'border-danger-border bg-danger-soft text-danger-text' : 'border-success-border bg-success-soft text-success-text')}>
                        {notice.type === 'error' ? <AlertCircle className="h-5 w-5 shrink-0" /> : <CheckCircle2 className="h-5 w-5 shrink-0" />}<p className="min-w-0 flex-1 leading-relaxed">{notice.message}</p><button type="button" className="rounded p-0.5" aria-label="Đóng thông báo" onClick={() => { setToast(null); dismissError(); }}><X className="h-4 w-4" /></button>
                    </div>}
                    <div className="relative" aria-busy={loading}>
                        {showSkeleton && <div className="page-skeleton" role="status" aria-label="Đang tải dữ liệu"><span className="sr-only">Đang tải dữ liệu…</span><div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-32 rounded-xl border bg-card p-5"><div className="skeleton h-3 w-24" /><div className="skeleton mt-5 h-8 w-20" /></div>)}</div><div className="rounded-xl border bg-card p-6"><div className="skeleton mb-6 h-5 w-48" />{[0, 1, 2, 3].map((i) => <div className="skeleton mb-4 h-12 w-full" key={i} />)}</div></div>}
                        <div inert={showSkeleton ? true : undefined} style={{ opacity: showSkeleton ? 0 : 1 }}>{children}</div>
                    </div>
                    <footer className="mt-8 flex flex-wrap justify-between gap-2 border-t pt-4 text-xs text-muted-foreground"><span>SmartParking</span><span>Quản lý bãi đỗ xe</span></footer>
                </main>
            </div>
        </div>
    );
}
