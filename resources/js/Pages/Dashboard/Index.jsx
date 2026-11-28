import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, Car, CheckCircle2, Clock, CreditCard, ParkingSquare, TrendingUp, Wrench } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { formatCurrency, formatDateTime, VEHICLE_TYPE_LABELS } from '@/lib/format';

export default function DashboardIndex({ stats, typeBreakdown, revenueChart, recentSessions }) {
    const { auth } = usePage().props;
    const role = auth?.user?.role;
    const occupancyRate = stats.totalSlots > 0 ? Math.round((stats.occupied / stats.totalSlots) * 100) : 0;
    const maxChartAmount = Math.max(10000, ...revenueChart.map((d) => d.amount));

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
                ['admin', 'operator'].includes(role) && (
                    <Button asChild size="sm">
                        <Link href="/sessions">
                            Ghi nhận xe vào / ra
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </Button>
                )
            }
        >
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
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold tabular-nums text-emerald-600">{stats.available}</div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Sẵn sàng đón xe ({stats.reserved} ô đang đặt trước)
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription>Tỷ lệ lấp đầy</CardDescription>
                        <Car className="h-4 w-4 text-rose-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-baseline justify-between">
                            <span className="text-3xl font-bold tabular-nums text-rose-600">{stats.occupied}</span>
                            <span className="text-sm font-semibold tabular-nums text-muted-foreground">{occupancyRate}%</span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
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
                        <CreditCard className="h-4 w-4 text-sky-600" />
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

            {/* Middle Grid: Revenue chart + Slot status breakdown */}
            <div className="mt-6 grid gap-6 lg:grid-cols-7">
                <Card className="lg:col-span-4">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Doanh thu 7 ngày gần nhất</CardTitle>
                            <CardDescription>Tổng hợp các giao dịch đã thanh toán</CardDescription>
                        </div>
                        <TrendingUp className="h-4 w-4 text-emerald-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="flex h-52 items-end gap-3 pt-4">
                            {revenueChart.map((bar) => {
                                const heightPct = Math.max(6, Math.round((bar.amount / maxChartAmount) * 100));
                                return (
                                    <div key={bar.label} className="group flex flex-1 flex-col items-center gap-2">
                                        <div className="text-[11px] font-medium tabular-nums text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                                            {bar.amount > 0 ? `${Math.round(bar.amount / 1000)}k` : '0'}
                                        </div>
                                        <div className="flex h-36 w-full items-end rounded-lg bg-slate-100/80 p-1">
                                            <div
                                                className="w-full rounded-md bg-slate-900 transition-all group-hover:bg-emerald-600"
                                                style={{ height: `${bar.amount > 0 ? heightPct : 4}%` }}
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

                <Card className="lg:col-span-3">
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
                                            Trống <strong className="text-emerald-600">{info.available}</strong> / {info.total}
                                        </span>
                                    </div>
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                        <div className="h-full rounded-full bg-slate-800" style={{ width: `${pct}%` }} />
                                    </div>
                                </div>
                            );
                        })}

                        <div className="mt-4 grid grid-cols-2 gap-3 border-t pt-4">
                            <div className="flex items-center gap-2 rounded-lg bg-amber-50/70 p-2.5 text-xs">
                                <Clock className="h-4 w-4 text-amber-600" />
                                <div>
                                    <div className="text-muted-foreground">Đặt trước</div>
                                    <div className="font-semibold text-foreground">{stats.reserved} ô</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 rounded-lg bg-slate-100 p-2.5 text-xs">
                                <Wrench className="h-4 w-4 text-slate-600" />
                                <div>
                                    <div className="text-muted-foreground">Bảo trì / khóa</div>
                                    <div className="font-semibold text-foreground">{stats.maintenance} ô</div>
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
                                            ) : !session.payment && session.status === 'COMPLETED' ? (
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
