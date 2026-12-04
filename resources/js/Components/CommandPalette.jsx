import { useEffect, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import {
    ArrowLeftRight,
    Car,
    CornerDownLeft,
    CreditCard,
    LayoutDashboard,
    ParkingSquare,
    Search,
} from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';

export function CommandPalette({ open, onOpenChange }) {
    const { auth } = usePage().props;
    const role = auth?.user?.role;
    const [query, setQuery] = useState('');

    useEffect(() => {
        const onKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                onOpenChange(!open);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, onOpenChange]);

    useEffect(() => {
        if (!open) setQuery('');
    }, [open]);

    const trimmed = query.trim();

    const commands = [
        { label: 'Tổng quan Dashboard', hint: '/', href: '/', icon: LayoutDashboard, roles: ['admin', 'operator', 'cashier'] },
        { label: 'Sơ đồ bãi đỗ tương tác', hint: '/parking-slots', href: '/parking-slots', icon: ParkingSquare, roles: ['admin', 'operator', 'cashier'] },
        { label: 'Cổng kiểm soát Xe vào / ra', hint: '/sessions', href: '/sessions', icon: ArrowLeftRight, roles: ['admin', 'operator'] },
        { label: 'Quầy thu ngân & Thanh toán', hint: '/payments', href: '/payments', icon: CreditCard, roles: ['admin', 'operator', 'cashier'] },
        { label: 'Danh bạ phương tiện', hint: '/vehicles', href: '/vehicles', icon: Car, roles: ['admin', 'operator', 'cashier'] },
    ].filter((c) => c.roles.includes(role) && (!trimmed || c.label.toLowerCase().includes(trimmed.toLowerCase())));

    const go = (url) => {
        onOpenChange(false);
        router.get(url);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg gap-0 overflow-hidden p-0">
                <DialogHeader className="sr-only">
                    <DialogTitle>Tìm kiếm nhanh &amp; Điều hướng</DialogTitle>
                    <DialogDescription>Tìm theo biển số hoặc chuyển đến một chức năng. Dùng Tab để chọn kết quả.</DialogDescription>
                </DialogHeader>

                <div className="flex items-center border-b px-4 py-3">
                    <Search className="mr-3 h-4 w-4 shrink-0 text-muted-foreground" />
                    <Input
                        autoFocus
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Nhập biển số xe hoặc tên màn hình..."
                        onKeyDown={(event) => {
                            if (event.key === 'Enter' && trimmed) {
                                event.preventDefault();
                                go(commands[0]?.href || `/parking-slots?search=${encodeURIComponent(trimmed)}`);
                            }
                        }}
                        className="h-auto border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0"
                    />
                </div>

                <div className="max-h-80 overflow-y-auto p-2">
                    {trimmed && (
                        <div className="mb-2">
                            <div className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Tra cứu nhanh &ldquo;{trimmed.toUpperCase()}&rdquo;
                            </div>
                            <button
                                type="button"
                                onClick={() => go(`/parking-slots?search=${encodeURIComponent(trimmed)}`)}
                                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-accent"
                            >
                                <span className="flex items-center gap-2.5">
                                    <ParkingSquare className="h-4 w-4 text-success-text" />
                                    Tìm trên sơ đồ bãi đỗ
                                </span>
                                <CornerDownLeft className="h-3.5 w-3.5 text-muted-foreground" />
                            </button>
                            {['admin', 'operator'].includes(role) && (
                                <button
                                    type="button"
                                    onClick={() => go(`/sessions?search=${encodeURIComponent(trimmed)}`)}
                                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-accent"
                                >
                                    <span className="flex items-center gap-2.5">
                                        <ArrowLeftRight className="h-4 w-4 text-warning-text" />
                                        Tìm trong phiên xe vào / ra
                                    </span>
                                    <CornerDownLeft className="h-3.5 w-3.5 text-muted-foreground" />
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => go(`/vehicles?search=${encodeURIComponent(trimmed)}`)}
                                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-accent"
                            >
                                <span className="flex items-center gap-2.5">
                                    <Car className="h-4 w-4 text-info-text" />
                                    Tìm trong danh bạ phương tiện
                                </span>
                                <CornerDownLeft className="h-3.5 w-3.5 text-muted-foreground" />
                            </button>
                        </div>
                    )}

                    <div className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Điều hướng nhanh
                    </div>
                    {commands.length === 0 ? (
                        <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                            Không có màn hình khớp với từ khóa.
                        </div>
                    ) : (
                        commands.map((cmd) => {
                            const Icon = cmd.icon;
                            return (
                                <button
                                    key={cmd.href}
                                    type="button"
                                    onClick={() => go(cmd.href)}
                                    className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm hover:bg-accent"
                                >
                                    <span className="flex items-center gap-2.5 font-medium">
                                        <Icon className="h-4 w-4 text-muted-foreground" />
                                        {cmd.label}
                                    </span>
                                    <span className="text-xs text-muted-foreground">{cmd.hint}</span>
                                </button>
                            );
                        })
                    )}
                </div>

                <div className="flex items-center justify-between border-t bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
                    <span>Mẹo: Nhấn Ctrl + K ở mọi trang để mở nhanh</span>
                    <span>ESC để đóng</span>
                </div>
            </DialogContent>
        </Dialog>
    );
}
