import { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { Activity, ArrowLeftRight, ArrowRight, Banknote, Car, CircleParking, CreditCard, Landmark, ParkingSquare, RefreshCw } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import { EmptyState } from '@/Components/EmptyState';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { formatCurrency, formatDateTime, VEHICLE_TYPE_LABELS } from '@/lib/format';

function Metric({ label, value, detail, icon: Icon, tone = 'text-primary-text', background = 'bg-primary-soft' }) {
    return <Card><CardContent className="p-5"><div className="flex items-center justify-between gap-3"><p className="text-sm text-muted-foreground">{label}</p><span className={`flex h-9 w-9 items-center justify-center rounded-lg ${background} ${tone}`}><Icon aria-hidden="true" className="h-[18px] w-[18px]" /></span></div><p className="mt-4 text-[28px] font-semibold leading-none tracking-tight tabular-nums">{value}</p><p className="mt-3 text-xs leading-relaxed text-muted-foreground">{detail}</p></CardContent></Card>;
}

export default function DashboardIndex({ stats, typeBreakdown, revenueChart, recentSessions }) {
    const { auth } = usePage().props;
    const canOperate = ['admin', 'operator'].includes(auth?.user?.role);
    const [autoRefresh, setAutoRefresh] = useState(false);
    useEffect(() => {
        if (!autoRefresh) return;
        const interval = setInterval(() => { if (!document.hidden) router.reload({ preserveScroll: true }); }, 30000);
        return () => clearInterval(interval);
    }, [autoRefresh]);
    const occupancy = stats.totalSlots ? Math.round(stats.occupied / stats.totalSlots * 100) : 0;
    const maximum = Math.max(1, ...revenueChart.map((day) => day.amount));
    const totalRevenue = revenueChart.reduce((total, day) => total + day.amount, 0);
    const cashPercentage = stats.todayRevenue ? Math.round(stats.todayCash / stats.todayRevenue * 100) : 0;
    const types = typeBreakdown.reduce((acc, row) => {
        acc[row.vehicle_type] ||= { total: 0, available: 0 };
        acc[row.vehicle_type].total += Number(row.total);
        if (row.status === 'AVAILABLE') acc[row.vehicle_type].available += Number(row.total);
        return acc;
    }, {});
    return <AppLayout title="Tổng quan" subtitle="Nắm bắt tình hình bãi đỗ và các khoản thu trong ngày." actions={<><Button variant={autoRefresh ? 'secondary' : 'outline'} size="sm" aria-pressed={autoRefresh} onClick={() => setAutoRefresh(!autoRefresh)} title="Tự động làm mới mỗi 30 giây"><RefreshCw className={autoRefresh ? 'text-primary-text' : ''} />{autoRefresh ? 'Tự cập nhật: bật' : 'Tự cập nhật'}</Button>{canOperate && <Button size="sm" asChild><Link href="/sessions"><ArrowLeftRight />Xe vào / ra</Link></Button>}</>}>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Tổng vị trí đỗ" value={stats.totalSlots} detail={`${stats.vehicleCount} phương tiện đã lưu hồ sơ`} icon={ParkingSquare} />
            <Metric label="Đang sử dụng" value={stats.occupied} detail={`${stats.activeSessions} phiên gửi đang hoạt động`} icon={Car} tone="text-danger-text" background="bg-danger-soft" />
            <Metric label="Vị trí còn trống" value={stats.available} detail={`${stats.reserved} vị trí đang được giữ trước`} icon={CircleParking} tone="text-success-text" background="bg-success-soft" />
            <Metric label="Doanh thu hôm nay" value={formatCurrency(stats.todayRevenue)} detail={`${stats.todayPaymentsCount} giao dịch đã thanh toán`} icon={Banknote} />
        </div>
        <div className="mt-6 grid gap-6 xl:grid-cols-3">
            <Card className="min-w-0 xl:col-span-2"><CardHeader className="flex flex-row items-start justify-between gap-3"><div><CardTitle>Doanh thu 7 ngày</CardTitle><CardDescription className="mt-1">Các khoản phí đã được thu</CardDescription></div><Badge variant="outline">VNĐ</Badge></CardHeader><CardContent><p className="text-2xl font-semibold tracking-tight tabular-nums">{formatCurrency(totalRevenue)}</p><p className="mt-1 text-xs text-muted-foreground">Tổng doanh thu trong kỳ</p>
            <div className="relative mt-6"><div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-7 top-3 flex flex-col justify-between">{[0, 1, 2, 3].map((i) => <div key={i} className="border-t border-dashed" />)}</div><div className="relative grid h-48 grid-cols-7 gap-2 sm:gap-5">{revenueChart.map((day) => <div key={day.label} className="flex min-w-0 flex-col items-center gap-2"><div className="flex w-full flex-1 items-end justify-center pb-0.5"><div tabIndex={0} role="img" aria-label={`${day.label}: ${formatCurrency(day.amount)}`} title={`${day.label}: ${formatCurrency(day.amount)}`} className="chart-bar w-full max-w-12 rounded-t-md" style={{ height: `${day.amount > 0 ? Math.max(3, day.amount / maximum * 90) : 0}%`, minHeight: day.amount ? 4 : 0 }} /></div><span className="text-xs text-muted-foreground tabular-nums">{day.label}</span></div>)}</div></div>
            {!totalRevenue && <p className="mt-4 text-center text-xs text-muted-foreground">Chưa có giao dịch thanh toán trong 7 ngày này.</p>}
            <table className="sr-only"><caption>Doanh thu theo ngày, đơn vị VNĐ</caption><thead><tr><th>Ngày</th><th>Doanh thu</th></tr></thead><tbody>{revenueChart.map((day) => <tr key={day.label}><td>{day.label}</td><td>{day.amount}</td></tr>)}</tbody></table>
            </CardContent></Card>
            <Card><CardHeader><CardTitle>Công suất bãi đỗ</CardTitle><CardDescription>Tỷ lệ vị trí đang có xe</CardDescription></CardHeader><CardContent>
                <div className="relative mx-auto mb-6 h-36 w-36"><svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true"><circle cx="60" cy="60" r="50" fill="none" stroke="var(--muted)" strokeWidth="9" /><circle cx="60" cy="60" r="50" fill="none" stroke="var(--primary)" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${occupancy * Math.PI} ${100 * Math.PI}`} /></svg><div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-3xl font-semibold tabular-nums">{occupancy}%</span><span className="mt-1 text-xs text-muted-foreground">Đang sử dụng</span></div></div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3">{[['Còn trống', stats.available, 'bg-success'], ['Có xe', stats.occupied, 'bg-danger'], ['Đặt trước', stats.reserved, 'bg-warning'], ['Bảo trì / khóa', stats.maintenance, 'bg-muted-foreground']].map(([label, value, color]) => <div key={label} className="flex items-center gap-2 text-xs"><span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${color}`} /><span className="flex-1 text-muted-foreground">{label}</span><strong className="font-semibold tabular-nums">{value}</strong></div>)}</div>
                <div className="mt-5 space-y-2 border-t pt-4">{Object.entries(types).map(([type, info]) => <div key={type} className="flex justify-between gap-2 text-xs"><span className="text-muted-foreground">{VEHICLE_TYPE_LABELS[type] || type}</span><span className="tabular-nums">{info.available}/{info.total} chỗ trống</span></div>)}</div>
            </CardContent></Card>
        </div>
        <div className="mt-6 grid items-start gap-6 xl:grid-cols-3">
            <Card className="min-w-0 xl:col-span-2"><CardHeader className="flex flex-row items-center justify-between gap-3"><div><CardTitle>Hoạt động gần đây</CardTitle><CardDescription className="mt-1">8 phiên gửi xe mới nhất</CardDescription></div>{canOperate && <Button variant="ghost" size="sm" asChild><Link href="/sessions">Xem tất cả<ArrowRight /></Link></Button>}</CardHeader><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Phương tiện</TableHead><TableHead>Vị trí</TableHead><TableHead>Giờ vào</TableHead><TableHead>Trạng thái</TableHead><TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader><TableBody>{recentSessions.length ? recentSessions.map((session) => <TableRow key={session.id}><TableCell><p className="font-semibold tracking-wide">{session.vehicle?.plate_number || 'N/A'}</p><p className="mt-1 text-xs text-muted-foreground">{VEHICLE_TYPE_LABELS[session.vehicle?.vehicle_type] || '—'}</p></TableCell><TableCell><Badge variant="outline">{session.slot?.code || '—'}</Badge></TableCell><TableCell className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">{formatDateTime(session.entry_at)}</TableCell><TableCell><Badge variant={session.status === 'ACTIVE' ? 'info' : session.status === 'CANCELLED' ? 'muted' : session.payment ? 'success' : 'warning'}>{session.status === 'ACTIVE' ? 'Đang gửi' : session.status === 'CANCELLED' ? 'Đã hủy' : session.payment ? 'Đã thanh toán' : 'Chờ thu tiền'}</Badge></TableCell><TableCell className="text-right">{session.status === 'ACTIVE' && canOperate ? <Button variant="outline" size="sm" asChild><Link href={`/sessions/${session.id}/exit`}>Xe ra</Link></Button> : !session.payment && ['COMPLETED', 'LOST_TICKET'].includes(session.status) ? <Button variant="ghost" size="sm" asChild><Link href="/payments">Thu tiền</Link></Button> : <span className="text-xs text-muted-foreground">—</span>}</TableCell></TableRow>) : <TableRow><TableCell colSpan={5}><EmptyState title="Chưa có hoạt động" description="Các phiên gửi xe sẽ xuất hiện tại đây khi được ghi nhận." icon={Activity} /></TableCell></TableRow>}</TableBody></Table></CardContent></Card>
            <div className="space-y-6"><Card><CardHeader><CardTitle>Thu ngân hôm nay</CardTitle><CardDescription>Phân bổ theo hình thức thanh toán</CardDescription></CardHeader><CardContent className="space-y-4"><div className="flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true"><span className="bg-primary" style={{ width: `${cashPercentage}%` }} /><span className="bg-success" style={{ width: `${stats.todayRevenue ? 100 - cashPercentage : 0}%` }} /></div>{[[Banknote, 'Tiền mặt', stats.todayCash, 'text-primary-text'], [Landmark, 'Chuyển khoản', stats.todayTransfer, 'text-success-text']].map(([Icon, label, value, color]) => <div key={label} className="flex items-center gap-3"><Icon className={`h-4 w-4 ${color}`} aria-hidden="true" /><span className="flex-1 text-sm text-muted-foreground">{label}</span><strong className="text-sm font-semibold tabular-nums">{formatCurrency(value)}</strong></div>)}<Link href="/payments" className="flex items-center justify-between gap-3 rounded-lg border border-warning-border bg-warning-soft p-3 text-sm text-warning-text"><span>{stats.pendingPaymentsCount} phiên chờ thu tiền</span><ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" /></Link></CardContent></Card><Link href="/parking-slots" className="surface-shadow flex items-center gap-4 rounded-xl border bg-card p-5 hover:border-primary"><ParkingSquare className="h-6 w-6 text-primary-text" aria-hidden="true" /><span className="flex-1"><span className="block text-sm font-semibold">Sơ đồ bãi đỗ</span><span className="mt-1 block text-xs text-muted-foreground">Xem vị trí và xử lý xe tại ô đỗ</span></span><ArrowRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" /></Link></div>
        </div>
    </AppLayout>;
}
