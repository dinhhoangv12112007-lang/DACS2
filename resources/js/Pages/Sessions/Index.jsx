import { ConfirmDialog } from '@/Components/ConfirmDialog';
import { useInterface } from '@/Components/InterfaceProvider';
import { EmptyState } from '@/Components/EmptyState';
import { useEffect, useMemo, useRef, useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowDownLeft,
    ArrowUpRight,
    Bike,
    Car,
    Clock,
    Printer,
    Search,
    Trash2,
    Zap,
} from 'lucide-react';
import { TicketPrintDialog } from '@/Components/TicketPrintDialog';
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
import { cn } from '@/lib/utils';

const VEHICLE_CHIPS = [
    { type: 'CAR', label: 'Ô tô', icon: Car },
    { type: 'MOTORBIKE', label: 'Xe máy', icon: Bike },
    { type: 'ELECTRIC', label: 'Xe điện', icon: Zap },
    { type: 'BICYCLE', label: 'Xe đạp', icon: Bike },
    { type: 'OTHER', label: 'Khác', icon: Car },
];

export default function SessionsIndex({ sessions, availableSlots, filters, lostTicketSurcharge = 50000 }) {
    const [confirmation, setConfirmation] = useState(null);
    const { submitting } = useInterface();
    const [search, setSearch] = useState(filters?.search || '');
    const [exitSession, setExitSession] = useState(null);
    const [ticketData, setTicketData] = useState(null);
    const plateInputRef = useRef(null);

    const { data, setData, post, processing, errors, reset } = useForm({
        plate_number: '',
        vehicle_type: 'CAR',
        slot_id: availableSlots.find((s) => s.vehicle_type === 'CAR')?.id?.toString() || '',
        owner_name: '',
        phone: '',
    });

    // F2 shortcut focuses the plate input for fast gate entry
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'F2') {
                e.preventDefault();
                plateInputRef.current?.focus();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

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
            onSuccess: (page) => {
                if (page.props.flash?.error) return;
                reset('plate_number', 'owner_name', 'phone');
                const nextSlot = page.props.availableSlots?.find((slot) => slot.vehicle_type === data.vehicle_type);
                setData('slot_id', nextSlot ? String(nextSlot.id) : '');
            },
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
        if (!exitSession || submitting) return;
        router.post(`/sessions/${exitSession.id}/exit`, {}, {
            onSuccess: (page) => { if (!page.props.flash?.error) setExitSession(null); },
        });
    };

    const cancelSession = () => {
        if (!exitSession) return;
        setConfirmation({ title: 'Hủy phiên gửi xe?', description: `Phiên của xe ${exitSession.vehicle?.plate_number} sẽ được chốt với phí 0 VNĐ và giải phóng vị trí đỗ.`, label: 'Xác nhận hủy phiên', url: `/sessions/${exitSession.id}/cancel` });
    };
    const markLostTicket = () => {
        if (!exitSession) return;
        setConfirmation({ title: 'Xác nhận mất vé?', description: `Xe ${exitSession.vehicle?.plate_number} sẽ được cho ra bãi. Phí gửi xe cộng thêm ${formatCurrency(lostTicketSurcharge)} phụ thu mất vé.`, label: 'Xác nhận mất vé', url: `/sessions/${exitSession.id}/lost-ticket` });
    };
    const performConfirmedAction = () => {
        if (!confirmation || submitting) return;
        router.post(confirmation.url, {}, {
            onSuccess: (page) => {
                setConfirmation(null);
                if (!page.props.flash?.error) setExitSession(null);
            },
        });
    };

    return (
        <AppLayout
            title="Cổng kiểm soát Xe vào / ra"
            subtitle="Ghi nhận xe vào bãi, theo dõi phiên gửi và xử lý xe ra."
        >
            <div className="grid gap-6 lg:grid-cols-12">
                {/* Left: Fast Gate Entry Form */}
                <Card className="h-fit lg:col-span-4">
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle className="flex items-center gap-2">
                                <ArrowDownLeft className="h-4 w-4 text-success-text " />
                                Ghi nhận xe vào bãi
                            </CardTitle>
                            <kbd className="rounded border bg-muted px-1.5 py-0.5 text-xs font-semibold text-muted-foreground">
                                F2
                            </kbd>
                        </div>
                        <CardDescription>
                            Chọn nhanh loại xe để tự động gợi ý vị trí trống phù hợp
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submitEntry} className="space-y-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="plate_number">Biển số xe *</Label>
                                <Input
                                    ref={plateInputRef}
                                    id="plate_number"
                                    error={errors.plate_number}
                                    placeholder="VD: 30A-12345"
                                    className="text-base font-semibold tracking-wider"
                                    value={data.plate_number}
                                    onChange={(e) => setData('plate_number', e.target.value.toUpperCase())}
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <Label>Loại phương tiện *</Label>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {VEHICLE_CHIPS.map((chip) => {
                                        const Icon = chip.icon;
                                        const active = data.vehicle_type === chip.type;
                                        return (
                                            <button
                                                key={chip.type}
                                                type="button"
                                                onClick={() => handleVehicleTypeChange(chip.type)}
                                                disabled={processing}
                                                aria-pressed={active}
                                                className={cn(
                                                    'flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium transition-all cursor-pointer',
                                                    active
                                                        ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                                                        : 'border-border bg-card text-foreground hover:bg-accent'
                                                )}
                                            >
                                                <Icon className="h-3.5 w-3.5" />
                                                {chip.label}
                                            </button>
                                        );
                                    })}
                                </div>
                                {errors.vehicle_type && <p className="text-xs text-danger-text">{errors.vehicle_type}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="slot_id">
                                    Vị trí đỗ trống ({compatibleSlots.length} chỗ phù hợp) *
                                </Label>
                                <Select
                                    id="slot_id"
                                    aria-invalid={Boolean(errors.slot_id)}
                                    aria-describedby={errors.slot_id ? "slot-error" : undefined}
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
                                {errors.slot_id && <p id="slot-error" role="alert" className="text-xs text-danger-text">{errors.slot_id}</p>}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="owner_name">Tên khách</Label>
                                    <Input
                                        id="owner_name"
                                    error={errors.owner_name}
                                        placeholder="Tùy chọn"
                                        value={data.owner_name}
                                        onChange={(e) => setData('owner_name', e.target.value)}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="phone">Số ĐT</Label>
                                    <Input
                                        id="phone"
                                    error={errors.phone}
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
                                    { key: 'COMPLETED', label: 'Đã ra' },
                                    { key: 'LOST_TICKET', label: 'Mất vé' },
                                    { key: 'CANCELLED', label: 'Đã hủy' },
                                ].map((tab) => {
                                    const active = (filters?.status || 'ALL') === tab.key;
                                    return (
                                        <Button
                                            key={tab.key}
                                            size="sm"
                                            variant={active ? 'default' : 'outline'}
                                            onClick={() => applyFilter({ status: tab.key })}
                                            aria-pressed={active}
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
                                    <TableHead>Phí</TableHead>
                                    <TableHead>Trạng thái</TableHead>
                                    <TableHead className="text-right">Thao tác</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {sessions.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                                            <EmptyState title="Không tìm thấy phiên gửi xe" description="Thử biển số khác hoặc thay đổi bộ lọc trạng thái." />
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
                                                ) : s.status === 'CANCELLED' ? (
                                                    <Badge variant="muted">Đã hủy</Badge>
                                                ) : s.status === 'LOST_TICKET' && !s.is_paid ? (
                                                    <Badge variant="destructive">Mất vé · Chờ thu</Badge>
                                                ) : s.is_paid ? (
                                                    <Badge variant="success">Đã thanh toán</Badge>
                                                ) : (
                                                    <Badge variant="warning">Chờ thu tiền</Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {s.status === 'ACTIVE' ? (
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <Button
                                                            size="icon"
                                                            variant="outline"
                                                            className="h-8 w-8"
                                                            title="In vé gửi xe"
                                                            aria-label={`In vé xe ${s.vehicle?.plate_number}`}
                                                            onClick={() =>
                                                                setTicketData({
                                                                    sessionId: s.id,
                                                                    plateNumber: s.vehicle?.plate_number,
                                                                    vehicleType: s.vehicle?.vehicle_type,
                                                                    slotCode: s.slot?.code,
                                                                    entryAt: s.entry_at,
                                                                })
                                                            }
                                                        >
                                                            <Printer className="h-3.5 w-3.5" />
                                                        </Button>
                                                        <Button size="sm" variant="warning" onClick={() => setExitSession(s)}>
                                                            <ArrowUpRight className="h-3.5 w-3.5" />
                                                            Xe ra
                                                        </Button>
                                                    </div>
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

            {/* Exit / Cancel / Lost Ticket Dialog */}
            <Dialog open={Boolean(exitSession)} onOpenChange={(open) => !open && setExitSession(null)}>
                <DialogContent>
                    {exitSession && (
                        <>
                            <DialogHeader>
                                <DialogTitle>Xác nhận xử lý xe ra bãi</DialogTitle>
                                <DialogDescription>
                                    Kiểm tra thông tin gửi xe trước khi giải phóng vị trí {exitSession.slot?.code}.
                                </DialogDescription>
                            </DialogHeader>

                            <div className="space-y-3 rounded-xl border bg-muted/50 p-4 text-sm">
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
                                    <span>Phí gửi (10.000 VNĐ/giờ)</span>
                                    <span className="text-danger-text tabular-nums">
                                        {formatCurrency(exitSession.fee)}
                                    </span>
                                </div>
                            </div>

                            <DialogFooter className="flex-wrap justify-between gap-2 sm:justify-between">
                                <div className="flex gap-1.5">
                                    <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={cancelSession}>
                                        <Trash2 className="h-3.5 w-3.5" />
                                        Hủy phiên
                                    </Button>
                                    <Button type="button" variant="destructive" size="sm" onClick={markLostTicket}>
                                        <AlertTriangle className="h-3.5 w-3.5" />
                                        Mất vé (+{formatCurrency(lostTicketSurcharge)})
                                    </Button>
                                </div>
                                <div className="flex gap-2">
                                    <Button variant="outline" onClick={() => setExitSession(null)}>
                                        Đóng
                                    </Button>
                                    <Button variant="warning" onClick={confirmExit}>
                                        Xác nhận xe ra
                                    </Button>
                                </div>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            <TicketPrintDialog
                open={Boolean(ticketData)}
                onOpenChange={(open) => !open && setTicketData(null)}
                mode="ticket"
                data={ticketData}
            />
            <ConfirmDialog action={confirmation} onClose={() => setConfirmation(null)} onConfirm={performConfirmedAction} />
        </AppLayout>
    );
}
