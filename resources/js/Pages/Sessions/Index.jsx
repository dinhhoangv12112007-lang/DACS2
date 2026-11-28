import { useMemo, useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { ArrowDownLeft, ArrowUpRight, Clock, Search } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Pagination } from '@/Components/ui/pagination';
import { Select } from '@/Components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { formatCurrency, formatDateTime, formatDuration, VEHICLE_TYPE_LABELS } from '@/lib/format';

export default function SessionsIndex({ sessions, availableSlots, filters }) {
    const [search, setSearch] = useState(filters?.search || '');
    const [exitSession, setExitSession] = useState(null);

    const { data, setData, post, processing, errors, reset } = useForm({
        plate_number: '',
        vehicle_type: 'CAR',
        slot_id: '',
        owner_name: '',
        phone: '',
    });

    const compatibleSlots = useMemo(
        () => availableSlots.filter((s) => s.vehicle_type === data.vehicle_type),
        [availableSlots, data.vehicle_type]
    );

    const handleVehicleTypeChange = (type) => {
        const firstMatch = availableSlots.find((s) => s.vehicle_type === type);
        setData({
            ...data,
            vehicle_type: type,
            slot_id: firstMatch ? String(firstMatch.id) : '',
        });
    };

    const submitEntry = (e) => {
        e.preventDefault();
        post('/sessions/entry', {
            preserveScroll: true,
            onSuccess: () => reset('plate_number', 'owner_name', 'phone', 'slot_id'),
        });
    };

    const applyFilter = (next) => {
        router.get(
            '/sessions',
            {
                status: next.status ?? filters?.status ?? 'ALL',
                search: next.search ?? search,
            },
            { preserveState: true, replace: true }
        );
    };

    const confirmExit = () => {
        if (!exitSession) return;
        router.post(
            `/sessions/${exitSession.id}/exit`,
            {},
            {
                onSuccess: () => setExitSession(null),
            }
        );
    };

    return (
        <AppLayout
            title="Cổng kiểm soát Xe vào / ra"
            subtitle="Ghi nhận lượt xe vào theo vị trí tương thích và chốt phí khi xe ra"
        >
            <div className="grid gap-6 lg:grid-cols-12">
                {/* Left: Entry Form */}
                <Card className="h-fit lg:col-span-4">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <ArrowDownLeft className="h-4 w-4 text-emerald-600" />
                            Ghi nhận xe vào bãi
                        </CardTitle>
                        <CardDescription>
                            Hệ thống tự động lọc các vị trí trống phù hợp với loại xe
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submitEntry} className="space-y-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="plate_number">Biển số xe *</Label>
                                <Input
                                    id="plate_number"
                                    placeholder="VD: 30A-12345"
                                    value={data.plate_number}
                                    onChange={(e) => setData('plate_number', e.target.value.toUpperCase())}
                                    required
                                />
                                {errors.plate_number && <p className="text-xs text-rose-600">{errors.plate_number}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="vehicle_type">Loại phương tiện *</Label>
                                <Select
                                    id="vehicle_type"
                                    value={data.vehicle_type}
                                    onChange={(e) => handleVehicleTypeChange(e.target.value)}
                                >
                                    {Object.entries(VEHICLE_TYPE_LABELS).map(([k, label]) => (
                                        <option key={k} value={k}>
                                            {label}
                                        </option>
                                    ))}
                                </Select>
                                {errors.vehicle_type && <p className="text-xs text-rose-600">{errors.vehicle_type}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="slot_id">
                                    Vị trí đỗ trống ({compatibleSlots.length} chỗ phù hợp) *
                                </Label>
                                <Select
                                    id="slot_id"
                                    value={data.slot_id}
                                    onChange={(e) => setData('slot_id', e.target.value)}
                                    required
                                >
                                    <option value="">
                                        {compatibleSlots.length === 0 ? 'Không còn ô trống loại này' : '-- Chọn vị trí trống --'}
                                    </option>
                                    {compatibleSlots.map((slot) => (
                                        <option key={slot.id} value={slot.id}>
                                            {slot.code} · Tầng {slot.floor} ({slot.zone})
                                        </option>
                                    ))}
                                </Select>
                                {errors.slot_id && <p className="text-xs text-rose-600">{errors.slot_id}</p>}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="owner_name">Tên khách</Label>
                                    <Input
                                        id="owner_name"
                                        placeholder="Tùy chọn"
                                        value={data.owner_name}
                                        onChange={(e) => setData('owner_name', e.target.value)}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="phone">Số ĐT</Label>
                                    <Input
                                        id="phone"
                                        placeholder="Tùy chọn"
                                        value={data.phone}
                                        onChange={(e) => setData('phone', e.target.value)}
                                    />
                                </div>
                            </div>

                            <Button type="submit" variant="success" className="w-full" disabled={processing || compatibleSlots.length === 0}>
                                {processing ? 'Đang ghi nhận...' : 'Xác nhận xe vào bãi'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Right: Sessions List */}
                <Card className="lg:col-span-8">
                    <CardHeader className="space-y-4">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <CardTitle>Danh sách phiên gửi xe</CardTitle>
                                <CardDescription>Tổng {sessions.total} phiên được ghi nhận</CardDescription>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {[
                                    { key: 'ALL', label: 'Tất cả' },
                                    { key: 'ACTIVE', label: 'Đang gửi' },
                                    { key: 'COMPLETED', label: 'Đã ra bãi' },
                                ].map((tab) => {
                                    const active = (filters?.status || 'ALL') === tab.key;
                                    return (
                                        <Button
                                            key={tab.key}
                                            size="sm"
                                            variant={active ? 'default' : 'outline'}
                                            onClick={() => applyFilter({ status: tab.key })}
                                        >
                                            {tab.label}
                                        </Button>
                                    );
                                })}
                            </div>
                        </div>

                        <form
                            className="relative"
                            onSubmit={(e) => {
                                e.preventDefault();
                                applyFilter({ search });
                            }}
                        >
                            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Tìm nhanh theo biển số xe rồi nhấn Enter..."
                                className="pl-9"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </form>
                    </CardHeader>

                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Biển số</TableHead>
                                    <TableHead>Vị trí</TableHead>
                                    <TableHead>Giờ vào / ra</TableHead>
                                    <TableHead>Phí (tạm tính)</TableHead>
                                    <TableHead>Trạng thái</TableHead>
                                    <TableHead className="text-right">Thao tác</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {sessions.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                                            Không có phiên gửi xe phù hợp.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    sessions.data.map((s) => (
                                        <TableRow key={s.id}>
                                            <TableCell>
                                                <div className="font-semibold tracking-wide">
                                                    {s.vehicle?.plate_number || 'N/A'}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {VEHICLE_TYPE_LABELS[s.vehicle?.vehicle_type] || '—'}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline">{s.slot?.code || '—'}</Badge>
                                            </TableCell>
                                            <TableCell className="text-xs tabular-nums">
                                                <div>Vào: {formatDateTime(s.entry_at)}</div>
                                                <div className="text-muted-foreground">
                                                    {s.exit_at ? `Ra: ${formatDateTime(s.exit_at)}` : `Đã gửi ${formatDuration(s.entry_at)}`}
                                                </div>
                                            </TableCell>
                                            <TableCell className="font-medium tabular-nums">
                                                {formatCurrency(s.fee)}
                                            </TableCell>
                                            <TableCell>
                                                {s.status === 'ACTIVE' ? (
                                                    <Badge variant="destructive">Đang gửi</Badge>
                                                ) : s.is_paid ? (
                                                    <Badge variant="success">Đã thanh toán</Badge>
                                                ) : (
                                                    <Badge variant="warning">Chờ thu tiền</Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {s.status === 'ACTIVE' ? (
                                                    <Button
                                                        size="sm"
                                                        variant="warning"
                                                        onClick={() => setExitSession(s)}
                                                    >
                                                        <ArrowUpRight className="h-3.5 w-3.5" />
                                                        Xe ra
                                                    </Button>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">Đã chốt</span>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>

                        <div className="px-4 pb-4">
                            <Pagination links={sessions.links} />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Exit Confirmation Dialog */}
            <Dialog open={Boolean(exitSession)} onOpenChange={(open) => !open && setExitSession(null)}>
                <DialogContent>
                    {exitSession && (
                        <>
                            <DialogHeader>
                                <DialogTitle>Xác nhận xe ra khỏi bãi</DialogTitle>
                                <DialogDescription>
                                    Kiểm tra thông tin thời gian gửi và số tiền trước khi giải phóng vị trí đỗ.
                                </DialogDescription>
                            </DialogHeader>

                            <div className="space-y-3 rounded-xl border bg-slate-50 p-4 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Biển số xe</span>
                                    <span className="font-bold tracking-wide">{exitSession.vehicle?.plate_number}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Vị trí giải phóng</span>
                                    <Badge variant="outline">{exitSession.slot?.code}</Badge>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Giờ vào</span>
                                    <span className="tabular-nums">{formatDateTime(exitSession.entry_at)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Thời gian gửi</span>
                                    <span className="inline-flex items-center gap-1 font-medium">
                                        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                                        {formatDuration(exitSession.entry_at)}
                                    </span>
                                </div>
                                <div className="flex justify-between border-t pt-3 text-base font-bold">
                                    <span>Tổng phí (10.000 VNĐ/giờ)</span>
                                    <span className="text-rose-600 tabular-nums">{formatCurrency(exitSession.fee)}</span>
                                </div>
                            </div>

                            <DialogFooter>
                                <Button variant="outline" onClick={() => setExitSession(null)}>
                                    Hủy
                                </Button>
                                <Button variant="warning" onClick={confirmExit}>
                                    Xác nhận xe ra &amp; tính phí
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
