import { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    Activity,
    ArrowLeftRight,
    ArrowRight,
    Banknote,
    Car,
    CheckCircle2,
    Clock,
    CreditCard,
    Landmark,
    ParkingSquare,
    TrendingUp,
    Wrench,
} from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { formatCurrency, formatDateTime, VEHICLE_TYPE_LABELS } from '@/lib/format';
import { cn } from '@/lib/utils';

export default function DashboardIndex({ stats, typeBreakdown, revenueChart, recentSessions }) {
    const { auth } = usePage().props;
    const role = auth?.user?.role;
    const [autoRefresh, setAutoRefresh] = useState(false);

    useEffect(() => {
        if (!autoRefresh) return;
        const interval = setInterval(() => {
            router.reload({ preserveScroll: true });
        }, 30000);
        return () => clearInterval(interval);
    }, [autoRefresh]);

    const occupancyRate = stats.totalSlots > 0 ? Math.round((stats.occupied / stats.totalSlots) * 100) : 0;
    const maxChartAmount = Math.max(10000, ...revenueChart.map((d) => d.amount));
    const cashPct = stats.todayRevenue > 0 ? Math.round((stats.todayCash / stats.todayRevenue) * 100) : 0;
    const transferPct = stats.todayRevenue > 0 ? 100 - cashPct : 0;

    const groupedTypes = typeBreakdown.reduce((acc, row) => {
        if (!acc[row.vehicle_type]) {
            acc[row.vehicle_type] = { total: 0, available: 0, occupied: 0 };
        }
        acc[row.vehicle_type].total += Number(row.total);
        if (row.status === 'AVAILABLE') acc[row.vehicle_type].available += Number(row.total);
        if (row.status === 'OCCUPIED') acc[row.vehicle_type].occupied += Number(row.total);
        return acc;
    }, {});

    return (
        <AppLayout
            title="Tổng quan vận hành"
            subtitle="Theo dõi công suất bãi đỗ, phiên xe gần đây và doanh thu trong ngày"
            actions={
                <div className="flex items-center gap-2">
                    <Button
                        variant={autoRefresh ? 'success' : 'outline'}
                        size="sm"
                        onClick={() => setAutoRefresh(!autoRefresh)}
                        title="Tự động cập nhật số liệu mỗi 30 giây"
                    >
                        <Activity className={cn('h-3.5 w-3.5', autoRefresh && 'animate-pulse')} />
                        <span className="hidden sm:inline">{autoRefresh ? 'Live 30s' : 'Tự cập nhật'}</span>
                    </Button>
                    {['admin', 'operator'].includes(role) && (
                        <Button asChild size="sm">
                            <Link href="/sessions">
                                Cổng vào / ra
                                <ArrowRight className="h-4 w-4" />
                            </Link>
                        </Button>
                    )}
                </div>
            }
        >
            {/* Quick Action Banner */}
            <div className="mb-6 grid gap-3 sm:grid-cols-3">
                {['admin', 'operator'].includes(role) && (
                    <Link
                        href="/sessions"
                        className="group flex items-center justify-between rounded-xl border bg-card p-4 transition-all hover:border-emerald-400 hover:shadow-sm"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                <ArrowLeftRight className="h-5 w-5" />
                            </div>
                            <div>
                                <div className="text-sm font-semibold">Ghi nhận xe vào / ra</div>
                                <div className="text-xs text-muted-foreground">{stats.activeSessions} xe đang trong bãi</div>
                            </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
                    </Link>
                )}

                <Link
                    href="/parking-slots"
                    className="group flex items-center justify-between rounded-xl border bg-card p-4 transition-all hover:border-sky-400 hover:shadow-sm"
                >
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                            <ParkingSquare className="h-5 w-5" />
                        </div>
                        <div>
                            <div className="text-sm font-semibold">Sơ đồ bãi đỗ trực quan</div>
                            <div className="text-xs text-muted-foreground">Còn {stats.available} vị trí trống</div>
                        </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
                </Link>

                <Link
                    href="/payments"
                    className="group flex items-center justify-between rounded-xl border bg-card p-4 transition-all hover:border-amber-400 hover:shadow-sm"
                >
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                            <CreditCard className="h-5 w-5" />
                        </div>
                        <div>
                            <div className="text-sm font-semibold">Quầy thu ngân</div>
                            <div className="text-xs text-muted-foreground">
                                {stats.pendingPaymentsCount} phiên đang chờ thu tiền
                            </div>
                        </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
                </Link>
            </div>

            {/* KPI Row */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription>Tổng vị trí đỗ</CardDescription>
                        <ParkingSquare className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold tabular-nums">{stats.totalSlots}</div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {stats.vehicleCount} phương tiện đã lưu hồ sơ
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription>Chỗ đang trống</CardDescription>
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                            {stats.available}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Sẵn sàng đón xe ({stats.reserved} ô đặt trước)
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription>Tỷ lệ lấp đầy</CardDescription>
                        <Car className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-baseline justify-between">
                            <span className="text-3xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
                                {stats.occupied}
                            </span>
                            <span className="text-sm font-semibold tabular-nums text-muted-foreground">{occupancyRate}%</span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                            <div
                                className="h-full rounded-full bg-rose-500 transition-all"
                                style={{ width: `${occupancyRate}%` }}
                            />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription>Doanh thu hôm nay</CardDescription>
                        <CreditCard className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold tabular-nums text-foreground">
                            {formatCurrency(stats.todayRevenue)}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {stats.todayPaymentsCount} lượt thu · {stats.pendingPaymentsCount} phiên chờ thu
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Middle Grid: Revenue chart + Payment Split + Capacity */}
            <div className="mt-6 grid gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-5">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Doanh thu 7 ngày gần nhất</CardTitle>
                            <CardDescription>Tổng hợp các giao dịch đã thanh toán</CardDescription>
                        </div>
                        <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="flex h-52 items-end gap-3 pt-4">
                            {revenueChart.map((bar) => {
                                const heightPct = Math.max(8, Math.round((bar.amount / maxChartAmount) * 100));
                                return (
                                    <div key={bar.label} className="group flex flex-1 flex-col items-center gap-2">
                                        <div className="text-[11px] font-medium tabular-nums text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                                            {bar.amount > 0 ? `${Math.round(bar.amount / 1000)}k` : '0'}
                                        </div>
                                        <div className="flex h-36 w-full items-end rounded-lg bg-muted/80 p-1">
                                            <div
                                                className="w-full rounded-md bg-slate-900 transition-all group-hover:bg-emerald-500 dark:bg-emerald-500/80 dark:group-hover:bg-emerald-400"
                                                style={{ height: `${bar.amount > 0 ? heightPct : 5}%` }}
                                                title={`${bar.label}: ${formatCurrency(bar.amount)}`}
                                            />
                                        </div>
                                        <span className="text-xs font-medium text-muted-foreground">{bar.label}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-4">
                    <CardHeader>
                        <CardTitle>Phân bổ sức chứa bãi xe</CardTitle>
                        <CardDescription>Chi tiết theo loại xe và trạng thái bảo trì</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {Object.entries(groupedTypes).map(([type, info]) => {
                            const pct = info.total > 0 ? Math.round((info.occupied / info.total) * 100) : 0;
                            return (
                                <div key={type} className="space-y-1.5">
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="font-medium">{VEHICLE_TYPE_LABELS[type] || type}</span>
                                        <span className="tabular-nums text-muted-foreground">
                                            Trống <strong className="text-emerald-600 dark:text-emerald-400">{info.available}</strong> / {info.total}
                                        </span>
                                    </div>
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                        <div className="h-full rounded-full bg-slate-800 dark:bg-sky-400" style={{ width: `${pct}%` }} />
                                    </div>
                                </div>
                            );
                        })}

                        <div className="mt-4 grid grid-cols-2 gap-3 border-t pt-4">
                            <div className="flex items-center gap-2 rounded-lg bg-amber-50/70 p-2.5 text-xs dark:bg-amber-950/40">
                                <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                                <div>
                                    <div className="text-muted-foreground">Đặt trước</div>
                                    <div className="font-semibold text-foreground">{stats.reserved} ô</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 rounded-lg bg-muted p-2.5 text-xs">
                                <Wrench className="h-4 w-4 text-muted-foreground" />
                                <div>
                                    <div className="text-muted-foreground">Bảo trì / khóa</div>
                                    <div className="font-semibold text-foreground">{stats.maintenance} ô</div>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-3">
                    <CardHeader>
                        <CardTitle>Tỷ trọng thu hôm nay</CardTitle>
                        <CardDescription>Tiền mặt vs Chuyển khoản</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
                            <div className="bg-emerald-500 transition-all" style={{ width: `${cashPct}%` }} />
                            <div className="bg-sky-500 transition-all" style={{ width: `${transferPct}%` }} />
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center justify-between rounded-lg border p-3">
                                <div className="flex items-center gap-2.5 text-sm">
                                    <Banknote className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                    <span>Tiền mặt</span>
                                </div>
                                <div className="text-right">
                                    <div className="text-sm font-bold tabular-nums">{formatCurrency(stats.todayCash)}</div>
                                    <div className="text-[11px] text-muted-foreground">{cashPct}%</div>
                                </div>
                            </div>

                            <div className="flex items-center justify-between rounded-lg border p-3">
                                <div className="flex items-center gap-2.5 text-sm">
                                    <Landmark className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                                    <span>Chuyển khoản</span>
                                </div>
                                <div className="text-right">
                                    <div className="text-sm font-bold tabular-nums">{formatCurrency(stats.todayTransfer)}</div>
                                    <div className="text-[11px] text-muted-foreground">{transferPct}%</div>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Recent Sessions */}
            <Card className="mt-6">
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Phiên gửi xe gần đây</CardTitle>
                        <CardDescription>8 lượt xe ra vào mới nhất trong hệ thống</CardDescription>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                        <Link href="/parking-slots">Xem sơ đồ bãi đỗ</Link>
                    </Button>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Biển số</TableHead>
                                <TableHead>Loại xe</TableHead>
                                <TableHead>Vị trí</TableHead>
                                <TableHead>Thời gian vào</TableHead>
                                <TableHead>Trạng thái</TableHead>
                                <TableHead className="text-right">Thao tác</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {recentSessions.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                                        Chưa có phiên gửi xe nào.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                recentSessions.map((session) => (
                                    <TableRow key={session.id}>
                                        <TableCell className="font-semibold tracking-wide">
                                            {session.vehicle?.plate_number || 'N/A'}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {VEHICLE_TYPE_LABELS[session.vehicle?.vehicle_type] || '—'}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline">{session.slot?.code || '—'}</Badge>
                                        </TableCell>
                                        <TableCell className="tabular-nums text-muted-foreground">
                                            {formatDateTime(session.entry_at)}
                                        </TableCell>
                                        <TableCell>
                                            {session.status === 'ACTIVE' ? (
                                                <Badge variant="destructive">Đang trong bãi</Badge>
                                            ) : session.status === 'CANCELLED' ? (
                                                <Badge variant="muted">Đã hủy</Badge>
                                            ) : session.payment ? (
                                                <Badge variant="success">Đã thanh toán</Badge>
                                            ) : (
                                                <Badge variant="warning">Chờ thu tiền</Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {session.status === 'ACTIVE' && ['admin', 'operator'].includes(role) ? (
                                                <Button size="sm" variant="outline" asChild>
                                                    <Link href={`/sessions/${session.id}/exit`}>Xe ra</Link>
                                                </Button>
                                            ) : !session.payment && ['COMPLETED', 'LOST_TICKET'].includes(session.status) ? (
                                                <Button size="sm" variant="outline" asChild>
                                                    <Link href="/payments">Thu tiền</Link>
                                                </Button>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">Hoàn tất</span>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </AppLayout>
    );
}
