import { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeftRight,
    Car,
    CheckCircle2,
    CreditCard,
    LayoutDashboard,
    LogOut,
    Menu,
    Moon,
    PanelLeftClose,
    PanelLeftOpen,
    ParkingSquare,
    RefreshCw,
    Search,
    ShieldCheck,
    Sun,
    X,
} from 'lucide-react';
import { CommandPalette } from '@/Components/CommandPalette';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { ROLE_LABELS } from '@/lib/format';
import { cn } from '@/lib/utils';

export default function AppLayout({ title, subtitle, actions, children }) {
    const { auth, flash, navBadges } = usePage().props;
    const currentUrl = usePage().url;
    const user = auth?.user;

    const [mobileOpen, setMobileOpen] = useState(false);
    const [commandOpen, setCommandOpen] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [toast, setToast] = useState(null);

    const [collapsed, setCollapsed] = useState(() => {
        try {
            return localStorage.getItem('sp_sidebar_collapsed') === '1';
        } catch {
            return false;
        }
    });

    const [darkMode, setDarkMode] = useState(() => {
        try {
            return localStorage.getItem('sp_theme') === 'dark';
        } catch {
            return false;
        }
    });

    const toggleDark = () => {
        const next = !darkMode;
        setDarkMode(next);
        document.documentElement.classList.toggle('dark', next);
        try {
            localStorage.setItem('sp_theme', next ? 'dark' : 'light');
        } catch {}
    };

    const toggleSidebar = () => {
        const next = !collapsed;
        setCollapsed(next);
        try {
            localStorage.setItem('sp_sidebar_collapsed', next ? '1' : '0');
        } catch {}
    };

    useEffect(() => {
        if (flash?.success) {
            setToast({ type: 'success', message: flash.success });
        } else if (flash?.error) {
            setToast({ type: 'error', message: flash.error });
        }
    }, [flash?.success, flash?.error]);

    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => setToast(null), 4500);
        return () => clearTimeout(timer);
    }, [toast]);

    const handleRefresh = () => {
        setRefreshing(true);
        router.reload({
            onFinish: () => setRefreshing(false),
        });
    };

    const navGroups = [
        {
            label: 'Tổng quan',
            items: [
                {
                    name: 'Dashboard',
                    href: '/',
                    match: (url) => url === '/',
                    icon: LayoutDashboard,
                    roles: ['admin', 'operator', 'cashier'],
                },
                {
                    name: 'Sơ đồ bãi đỗ',
                    href: '/parking-slots',
                    match: (url) => url.startsWith('/parking-slots'),
                    icon: ParkingSquare,
                    roles: ['admin', 'operator', 'cashier'],
                    badge: navBadges?.availableSlots,
                    badgeTone: 'bg-emerald-500/20 text-emerald-300',
                },
                {
                    name: 'Phương tiện',
                    href: '/vehicles',
                    match: (url) => url.startsWith('/vehicles'),
                    icon: Car,
                    roles: ['admin', 'operator', 'cashier'],
                },
            ],
        },
        {
            label: 'Nghiệp vụ cổng & quầy',
            items: [
                {
                    name: 'Xe vào / ra',
                    href: '/sessions',
                    match: (url) => url.startsWith('/sessions'),
                    icon: ArrowLeftRight,
                    roles: ['admin', 'operator'],
                    badge: navBadges?.activeSessions,
                    badgeTone: 'bg-rose-500/20 text-rose-300',
                },
                {
                    name: 'Thanh toán',
                    href: '/payments',
                    match: (url) => url.startsWith('/payments'),
                    icon: CreditCard,
                    roles: ['admin', 'operator', 'cashier'],
                    badge: navBadges?.pendingPayments,
                    badgeTone: 'bg-amber-500/20 text-amber-300',
                },
            ],
        },
    ];

    const handleLogout = () => {
        router.post('/logout');
    };

    const SidebarContent = ({ isCompact = false, onNavigate }) => (
        <div className="flex h-full flex-col bg-slate-950 text-slate-200 border-r border-slate-800/70">
            <div className={cn('flex h-16 items-center border-b border-slate-800/80', isCompact ? 'justify-center px-2' : 'justify-between px-4')}>
                <div className="flex items-center gap-3 overflow-hidden">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
                        <ParkingSquare className="h-5 w-5" />
                    </div>
                    {!isCompact && (
                        <div>
                            <div className="text-sm font-bold tracking-tight text-white">SmartParking</div>
                            <div className="text-[11px] text-slate-400">Operations Console</div>
                        </div>
                    )}
                </div>

                {!isCompact && (
                    <button
                        type="button"
                        onClick={toggleSidebar}
                        className="hidden rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:inline-flex"
                        title="Thu gọn sidebar"
                    >
                        <PanelLeftClose className="h-4 w-4" />
                    </button>
                )}
            </div>

            {isCompact && (
                <div className="hidden justify-center pt-3 lg:flex">
                    <button
                        type="button"
                        onClick={toggleSidebar}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                        title="Mở rộng sidebar"
                    >
                        <PanelLeftOpen className="h-4 w-4" />
                    </button>
                </div>
            )}

            <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
                {navGroups.map((group) => {
                    const visibleItems = group.items.filter((item) => item.roles.includes(user?.role));
                    if (visibleItems.length === 0) return null;

                    return (
                        <div key={group.label}>
                            {!isCompact && (
                                <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                    {group.label}
                                </div>
                            )}
                            <div className="space-y-1">
                                {visibleItems.map((item) => {
                                    const Icon = item.icon;
                                    const isActive = item.match(currentUrl);
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            onClick={onNavigate}
                                            title={isCompact ? item.name : undefined}
                                            className={cn(
                                                'flex items-center rounded-lg py-2.5 text-sm font-medium transition-colors',
                                                isCompact ? 'justify-center px-2' : 'justify-between px-3',
                                                isActive
                                                    ? 'bg-slate-800 text-white shadow-xs ring-1 ring-slate-700'
                                                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
                                            )}
                                        >
                                            <span className="flex items-center gap-3">
                                                <Icon className={cn('h-4 w-4 shrink-0', isActive ? 'text-emerald-400' : 'text-slate-400')} />
                                                {!isCompact && <span>{item.name}</span>}
                                            </span>
                                            {!isCompact && item.badge > 0 && (
                                                <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums', item.badgeTone)}>
                                                    {item.badge}
                                                </span>
                                            )}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </nav>

            <div className="border-t border-slate-800/80 p-3">
                {!isCompact && (
                    <div className="mb-2 flex items-center gap-3 rounded-lg bg-slate-900/90 p-3 ring-1 ring-slate-800">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-emerald-400">
                            {user?.name?.slice(0, 2)?.toUpperCase() || 'SP'}
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-medium text-white">{user?.name}</div>
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                                <ShieldCheck className="h-3 w-3 text-emerald-400" />
                                <span>{ROLE_LABELS[user?.role] || user?.role}</span>
                            </div>
                        </div>
                    </div>
                )}
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLogout}
                    title={isCompact ? 'Đăng xuất' : undefined}
                    className={cn(
                        'w-full text-slate-400 hover:bg-slate-900 hover:text-rose-400',
                        isCompact ? 'justify-center px-0' : 'justify-start gap-2'
                    )}
                >
                    <LogOut className="h-4 w-4 shrink-0" />
                    {!isCompact && <span>Đăng xuất</span>}
                </Button>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-background">
            <Head title={title} />
            <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />

            {/* Desktop Sidebar */}
            <aside className={cn('fixed inset-y-0 left-0 z-30 hidden transition-all duration-200 lg:block', collapsed ? 'w-[72px]' : 'w-64')}>
                <SidebarContent isCompact={collapsed} />
            </aside>

            {/* Mobile Drawer */}
            {mobileOpen && (
                <div className="fixed inset-0 z-40 lg:hidden">
                    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
                    <div className="fixed inset-y-0 left-0 w-64 shadow-2xl">
                        <SidebarContent onNavigate={() => setMobileOpen(false)} />
                    </div>
                </div>
            )}

            {/* Main Area */}
            <div className={cn('flex min-h-screen flex-col transition-all duration-200', collapsed ? 'lg:pl-[72px]' : 'lg:pl-64')}>
                <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b bg-card/90 px-4 backdrop-blur-md sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <Button
                            variant="outline"
                            size="icon"
                            className="lg:hidden"
                            onClick={() => setMobileOpen(true)}
                            aria-label="Mở menu"
                        >
                            <Menu className="h-4 w-4" />
                        </Button>
                        <div className="min-w-0">
                            <h1 className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">{title}</h1>
                            {subtitle && <p className="hidden truncate text-xs text-muted-foreground sm:block">{subtitle}</p>}
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCommandOpen(true)}
                            className="hidden h-9 gap-2 text-muted-foreground md:inline-flex"
                        >
                            <Search className="h-3.5 w-3.5" />
                            <span className="text-xs">Tìm nhanh...</span>
                            <kbd className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold">Ctrl K</kbd>
                        </Button>

                        <Button
                            variant="outline"
                            size="icon"
                            className="md:hidden"
                            onClick={() => setCommandOpen(true)}
                            title="Tìm kiếm nhanh (Ctrl+K)"
                        >
                            <Search className="h-4 w-4" />
                        </Button>

                        <Button
                            variant="outline"
                            size="icon"
                            onClick={handleRefresh}
                            title="Làm mới dữ liệu"
                        >
                            <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
                        </Button>

                        <Button
                            variant="outline"
                            size="icon"
                            onClick={toggleDark}
                            title={darkMode ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối'}
                        >
                            {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
                        </Button>

                        {actions}

                        <Badge variant="success" className="hidden xl:inline-flex">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Sẵn sàng
                        </Badge>
                    </div>
                </header>

                {/* Toast notification */}
                {toast && (
                    <div className="fixed right-4 top-20 z-50 max-w-md animate-in fade-in slide-in-from-top-2">
                        <div
                            className={cn(
                                'flex items-start gap-3 rounded-xl border p-4 shadow-lg',
                                toast.type === 'success'
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100'
                                    : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-100'
                            )}
                        >
                            {toast.type === 'success' ? (
                                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                            )}
                            <p className="text-sm font-medium leading-snug">{toast.message}</p>
                            <button
                                type="button"
                                onClick={() => setToast(null)}
                                className="ml-2 rounded p-0.5 opacity-60 hover:opacity-100"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                )}

                <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">{children}</main>
            </div>
        </div>
    );
}
