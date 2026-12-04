import { ConfirmDialog } from '@/Components/ConfirmDialog';
import { useInterface } from '@/Components/InterfaceProvider';
import { EmptyState } from '@/Components/EmptyState';
import { useEffect, useMemo, useState } from 'react';
import { router, useForm, usePage } from '@inertiajs/react';
import { AlertTriangle, Bike, Car, Clock, Layers, Printer, Search, Trash2, Wrench, Zap } from 'lucide-react';
import { TicketPrintDialog } from '@/Components/TicketPrintDialog';
import AppLayout from '@/Layouts/AppLayout';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent } from '@/Components/ui/card';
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
import { Select } from '@/Components/ui/select';
import {
    formatCurrency,
    formatDateTime,
    formatDuration,
    SLOT_STATUS_LABELS,
    VEHICLE_TYPE_LABELS,
} from '@/lib/format';
import { cn } from '@/lib/utils';

const STATUS_STYLE = {
    AVAILABLE: {
        card: 'border-success-border bg-success-soft hover:border-success-border hover:bg-success-soft ',
        badge: 'success',
    },
    OCCUPIED: {
        card: 'border-danger-border bg-danger-soft hover:border-danger-border hover:bg-danger-soft ',
        badge: 'destructive',
    },
    RESERVED: {
        card: 'border-warning-border bg-warning-soft hover:border-warning-border hover:bg-warning-soft ',
        badge: 'warning',
    },
    MAINTENANCE: {
        card: 'border-border bg-muted hover:border-border ',
        badge: 'muted',
    },
    BLOCKED: {
        card: 'border-border bg-muted hover:border-border ',
        badge: 'muted',
    },
};

function VehicleIcon({ type, className = 'h-4 w-4' }) {
    if (type === 'MOTORBIKE' || type === 'BICYCLE') return <Bike className={className} />;
    if (type === 'ELECTRIC') return <Zap className={className} />;
    return <Car className={className} />;
}

export default function ParkingSlotsIndex({ slots, floors, summary, filters }) {
    const { auth } = usePage().props;
    const canManage = ['admin', 'operator'].includes(auth?.user?.role);

    const [confirmation, setConfirmation] = useState(null);
    const { submitting } = useInterface();
    const [search, setSearch] = useState(filters?.search || '');
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [ticketData, setTicketData] = useState(null);
    const [, setTick] = useState(0);

    // Live ticker every 30s so parked durations stay fresh
    useEffect(() => {
        const timer = setInterval(() => setTick((t) => t + 1), 30000);
        return () => clearInterval(timer);
    }, []);

    const entryForm = useForm({
        plate_number: '',
        vehicle_type: 'CAR',
        slot_id: '',
        owner_name: '',
        phone: '',
    });

    const statusForm = useForm({
        status: 'AVAILABLE',
    });

    const groupedByZone = useMemo(() => {
        const groups = {};
        slots.forEach((slot) => {
            const key = `Tầng ${slot.floor} · Khu ${slot.zone}`;
            if (!groups[key]) groups[key] = [];
            groups[key].push(slot);
        });
        return Object.entries(groups);
    }, [slots]);

    const applyFilter = (nextFilters) => {
        router.get(
            '/parking-slots',
            {
                floor: nextFilters.floor ?? filters?.floor ?? 'ALL',
                status: nextFilters.status ?? filters?.status ?? 'ALL',
                vehicle_type: nextFilters.vehicle_type ?? filters?.vehicle_type ?? 'ALL',
                search: nextFilters.search ?? search,
            },
            { preserveState: true, replace: true }
        );
    };

    const openSlotModal = (slot) => {
        setSelectedSlot(slot);
        entryForm.reset();
        entryForm.clearErrors();
        entryForm.setData({
            plate_number: '',
            vehicle_type: slot.vehicle_type,
            slot_id: slot.id,
            owner_name: '',
            phone: '',
        });
        statusForm.setData('status', slot.status);
    };

    const submitQuickEntry = (e) => {
        e.preventDefault();
        entryForm.post('/sessions/entry', {
            preserveScroll: true,
            onSuccess: (page) => { if (!page.props.flash?.error) setSelectedSlot(null); },
        });
    };

    const submitQuickExit = () => {
        if (!selectedSlot?.active_session) return;
        router.post(`/sessions/${selectedSlot.active_session.id}/exit`, {}, { onSuccess: (page) => { if (!page.props.flash?.error) setSelectedSlot(null); } });
    };

    const submitCancelSession = () => {
        if (!selectedSlot?.active_session) return;
        setConfirmation({ title: 'Hủy phiên gửi xe?', description: `Phiên xe ${selectedSlot.active_session.vehicle.plate_number} sẽ có phí 0 VNĐ và giải phóng ô ${selectedSlot.code}.`, label: 'Xác nhận hủy phiên', url: `/sessions/${selectedSlot.active_session.id}/cancel` });
    };
    const submitLostTicket = () => {
        if (!selectedSlot?.active_session) return;
        setConfirmation({ title: 'Xác nhận mất vé?', description: `Xe ${selectedSlot.active_session.vehicle.plate_number} sẽ được cho ra bãi và tính thêm phụ thu mất vé 50.000 VNĐ.`, label: 'Xác nhận mất vé', url: `/sessions/${selectedSlot.active_session.id}/lost-ticket` });
    };
    const performConfirmedAction = () => {
        if (!confirmation || submitting) return;
        router.post(confirmation.url, {}, {
            onSuccess: (page) => {
                setConfirmation(null);
                if (!page.props.flash?.error) setSelectedSlot(null);
            },
        });
    };

    const submitStatusChange = (e) => {
        e.preventDefault();
        if (!selectedSlot) return;
        statusForm.patch(`/parking-slots/${selectedSlot.id}/status`, {
            preserveScroll: true,
            onSuccess: (page) => { if (!page.props.flash?.error) setSelectedSlot(null); },
        });
    };

    const occupancyPct = summary.total > 0 ? Math.round((summary.occupied / summary.total) * 100) : 0;

    return (
        <AppLayout
            title="Sơ đồ bãi đỗ"
            subtitle="Theo dõi vị trí theo tầng, chọn ô đỗ để xem chi tiết và thao tác."
        >
            {/* Quick summary chips */}
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {[
                    { key: 'ALL', label: 'Tất cả vị trí', count: summary.total, tone: 'text-foreground' },
                    { key: 'AVAILABLE', label: 'Đang trống', count: summary.available, tone: 'text-success-text ' },
                    { key: 'OCCUPIED', label: 'Có xe', count: summary.occupied, tone: 'text-danger-text ' },
                    { key: 'RESERVED', label: 'Đặt trước', count: summary.reserved, tone: 'text-warning-text ' },
                    { key: 'MAINTENANCE', label: 'Bảo trì / khóa', count: summary.maintenance, tone: 'text-muted-foreground' },
                ].map((item) => {
                    const active = (filters?.status || 'ALL') === item.key;
                    return (
                        <button
                            key={item.key}
                            type="button"
                            onClick={() => applyFilter({ status: item.key })}
                            aria-pressed={active}
                            className={cn(
                                'rounded-xl border bg-card p-3.5 text-left transition-all hover:shadow-xs cursor-pointer',
                                active ? 'border-primary ring-1 ring-primary' : 'border-border'
                            )}
                        >
                            <div className="text-xs text-muted-foreground">{item.label}</div>
                            <div className={cn('mt-1 text-2xl font-bold tabular-nums', item.tone)}>{item.count}</div>
                        </button>
                    );
                })}
            </div>

            {/* Floor Tabs + Live Capacity Strip */}
            <div className="mb-4 flex flex-col gap-3 rounded-xl border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <Layers className="h-3.5 w-3.5" />
                        Tầng:
                    </span>
                    <Button
                        size="sm"
                        variant={(filters?.floor || 'ALL') === 'ALL' ? 'default' : 'outline'}
                        onClick={() => applyFilter({ floor: 'ALL' })}
                    >
                        Tất cả
                    </Button>
                    {floors.map((floor) => (
                        <Button
                            key={floor}
                            size="sm"
                            variant={filters?.floor === floor ? 'default' : 'outline'}
                            onClick={() => applyFilter({ floor })}
                            aria-pressed={filters?.floor === floor}
                        >
                            Tầng {floor}
                        </Button>
                    ))}
                </div>

                <div className="flex items-center gap-3 text-xs">
                    <span className="text-muted-foreground">Công suất đang dùng:</span>
                    <div className="h-2 w-28 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-danger" style={{ width: `${occupancyPct}%` }} />
                    </div>
                    <span className="font-semibold tabular-nums">{occupancyPct}%</span>
                </div>
            </div>

            {/* Search & Vehicle Type Toolbar */}
            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                    <form
                        className="relative flex-1"
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilter({ search });
                        }}
                    >
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Tìm theo mã ô (A-001) hoặc biển số xe đang đỗ..."
                            className="pl-9"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </form>

                    <div className="flex flex-wrap gap-2">
                        <Select
                            aria-label="Lọc theo loại phương tiện"
                            className="w-40"
                            value={filters?.vehicle_type || 'ALL'}
                            onChange={(e) => applyFilter({ vehicle_type: e.target.value })}
                        >
                            <option value="ALL">Mọi loại xe</option>
                            {Object.entries(VEHICLE_TYPE_LABELS).map(([k, label]) => (
                                <option key={k} value={k}>
                                    {label}
                                </option>
                            ))}
                        </Select>

                        {(filters?.search || filters?.floor || filters?.status || filters?.vehicle_type) && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    setSearch('');
                                    router.get('/parking-slots');
                                }}
                            >
                                Xóa lọc
                            </Button>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Zone-grouped Interactive Parking Map */}
            {groupedByZone.length === 0 ? (
                <Card>
                    <CardContent className="py-12 text-center text-sm text-muted-foreground">
                        <EmptyState title="Không tìm thấy vị trí đỗ" description="Thử chọn tầng khác hoặc xóa bộ lọc để xem các vị trí." />
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-6">
                    {groupedByZone.map(([zoneTitle, zoneSlots]) => {
                        const freeCount = zoneSlots.filter((s) => s.status === 'AVAILABLE').length;
                        return (
                            <div key={zoneTitle} className="rounded-xl border bg-card p-4 sm:p-5">
                                <div className="mb-4 flex items-center justify-between border-b pb-3">
                                    <div className="flex items-center gap-2.5">
                                        <span className="h-2.5 w-2.5 rounded-full bg-success" />
                                        <h2 className="text-sm font-bold tracking-tight">{zoneTitle}</h2>
                                    </div>
                                    <span className="text-xs text-muted-foreground tabular-nums">
                                        Trống <strong className="text-success-text ">{freeCount}</strong> / {zoneSlots.length} ô
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                                    {zoneSlots.map((slot) => {
                                        const style = STATUS_STYLE[slot.status] || STATUS_STYLE.MAINTENANCE;
                                        return (
                                            <button
                                                key={slot.id}
                                                type="button"
                                                onClick={() => openSlotModal(slot)}
                                                aria-label={`${slot.code}, ${SLOT_STATUS_LABELS[slot.status]}${slot.active_session ? `, xe ${slot.active_session.vehicle.plate_number}` : ""}`}
                                                className={cn(
                                                    'flex min-h-[124px] flex-col justify-between rounded-xl border p-3.5 text-left transition-all cursor-pointer',
                                                    style.card
                                                )}
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div>
                                                        <div className="text-sm font-bold text-foreground">{slot.code}</div>
                                                        <div className="text-xs text-muted-foreground">
                                                            {VEHICLE_TYPE_LABELS[slot.vehicle_type]}
                                                        </div>
                                                    </div>
                                                    <span className="rounded-md bg-background/90 p-1.5 text-foreground shadow-2xs ring-1 ring-border/60">
                                                        <VehicleIcon type={slot.vehicle_type} className="h-3.5 w-3.5" />
                                                    </span>
                                                </div>

                                                {slot.active_session ? (
                                                    <div className="my-2 rounded-md bg-background/90 px-2 py-1.5 shadow-2xs ring-1 ring-danger-border ">
                                                        <div className="truncate text-xs font-bold tracking-wide text-danger-text ">
                                                            {slot.active_session.vehicle.plate_number}
                                                        </div>
                                                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                                            <Clock className="h-3 w-3" />
                                                            {formatDuration(slot.active_session.entry_at)}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="my-2 text-xs text-muted-foreground">
                                                        {slot.status === 'AVAILABLE' ? 'Bấm để nhận xe' : 'Bấm để tùy chỉnh'}
                                                    </div>
                                                )}

                                                <Badge variant={style.badge} className="w-fit text-xs">
                                                    {SLOT_STATUS_LABELS[slot.status] || slot.status}
                                                </Badge>
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="mt-4 flex items-center justify-center rounded-lg border border-dashed bg-muted/40 py-1.5 text-xs font-semibold tracking-normal text-muted-foreground">
                                    Lối di chuyển xe · {zoneTitle}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Slot Action Dialog */}
            <Dialog open={Boolean(selectedSlot)} onOpenChange={(open) => !open && setSelectedSlot(null)}>
                <DialogContent>
                    {selectedSlot && (
                        <>
                            <DialogHeader>
                                <DialogTitle className="flex items-center gap-2">
                                    <span>Vị trí {selectedSlot.code}</span>
                                    <Badge variant={(STATUS_STYLE[selectedSlot.status] || STATUS_STYLE.MAINTENANCE).badge}>
                                        {SLOT_STATUS_LABELS[selectedSlot.status]}
                                    </Badge>
                                </DialogTitle>
                                <DialogDescription>
                                    {selectedSlot.lot_name} · Tầng {selectedSlot.floor} · Khu {selectedSlot.zone} · Dành cho{' '}
                                    <strong>{VEHICLE_TYPE_LABELS[selectedSlot.vehicle_type]}</strong>
                                </DialogDescription>
                            </DialogHeader>

                            {selectedSlot.status === 'OCCUPIED' && selectedSlot.active_session && (
                                <div className="space-y-4">
                                    <div className="space-y-2 rounded-xl border bg-muted/50 p-4 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Biển số xe</span>
                                            <span className="font-bold tracking-wide text-foreground">
                                                {selectedSlot.active_session.vehicle.plate_number}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Khách hàng</span>
                                            <span>{selectedSlot.active_session.vehicle.owner_name || 'Khách vãng lai'}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Giờ vào</span>
                                            <span className="tabular-nums">{formatDateTime(selectedSlot.active_session.entry_at)}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Thời gian gửi</span>
                                            <span>{formatDuration(selectedSlot.active_session.entry_at)}</span>
                                        </div>
                                        <div className="flex justify-between border-t pt-2 text-base font-semibold">
                                            <span>Phí tạm tính</span>
                                            <span className="text-danger-text tabular-nums">
                                                {formatCurrency(selectedSlot.active_session.estimated_fee)}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                                setTicketData({
                                                    sessionId: selectedSlot.active_session.id,
                                                    plateNumber: selectedSlot.active_session.vehicle.plate_number,
                                                    vehicleType: selectedSlot.active_session.vehicle.vehicle_type,
                                                    slotCode: selectedSlot.code,
                                                    entryAt: selectedSlot.active_session.entry_at,
                                                });
                                            }}
                                        >
                                            <Printer className="h-4 w-4" />
                                            In vé xe
                                        </Button>

                                        {canManage && (
                                            <div className="flex flex-wrap gap-2">
                                                <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={submitCancelSession}>
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    Hủy phiên
                                                </Button>
                                                <Button type="button" variant="destructive" size="sm" onClick={submitLostTicket}>
                                                    <AlertTriangle className="h-3.5 w-3.5" />
                                                    Mất vé
                                                </Button>
                                                <Button type="button" variant="warning" size="sm" onClick={submitQuickExit}>
                                                    Xe ra &amp; tính phí
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {selectedSlot.status === 'AVAILABLE' && canManage && (
                                <form onSubmit={submitQuickEntry} className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="quick-plate">Biển số xe *</Label>
                                        <Input
                                            id="quick-plate"
                                            error={entryForm.errors.plate_number}
                                            autoFocus
                                            placeholder="VD: 30A-99999"
                                            value={entryForm.data.plate_number}
                                            onChange={(e) => entryForm.setData('plate_number', e.target.value.toUpperCase())}
                                            required
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-2">
                                            <Label htmlFor="quick-owner">Tên khách</Label>
                                            <Input
                                                id="quick-owner"
                                            error={entryForm.errors.owner_name}
                                                placeholder="Tùy chọn"
                                                value={entryForm.data.owner_name}
                                                onChange={(e) => entryForm.setData('owner_name', e.target.value)}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="quick-phone">Số điện thoại</Label>
                                            <Input
                                                id="quick-phone"
                                            error={entryForm.errors.phone}
                                                placeholder="Tùy chọn"
                                                value={entryForm.data.phone}
                                                onChange={(e) => entryForm.setData('phone', e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    {(entryForm.errors.slot_id || entryForm.errors.vehicle_type) && <p role="alert" className="text-sm text-danger-text">{entryForm.errors.slot_id || entryForm.errors.vehicle_type}</p>}
                                    <DialogFooter>
                                        <Button type="button" variant="outline" onClick={() => setSelectedSlot(null)}>
                                            Hủy
                                        </Button>
                                        <Button type="submit" variant="success" disabled={entryForm.processing}>
                                            {entryForm.processing ? 'Đang lưu...' : `Cho xe vào ô ${selectedSlot.code}`}
                                        </Button>
                                    </DialogFooter>
                                </form>
                            )}

                            {selectedSlot.status !== 'OCCUPIED' && canManage && (
                                <form onSubmit={submitStatusChange} className="space-y-3 border-t pt-4">
                                    <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                                        <Wrench className="h-3.5 w-3.5" />
                                        <span>Hoặc đổi trạng thái vận hành của ô đỗ</span>
                                    </div>
                                    {statusForm.errors.status && <p role="alert" className="text-xs text-danger-text">{statusForm.errors.status}</p>}
                                    <div className="flex gap-2">
                                        <Select
                                            aria-label="Trạng thái vận hành của vị trí"
                                            value={statusForm.data.status}
                                            onChange={(e) => statusForm.setData('status', e.target.value)}
                                        >
                                            <option value="AVAILABLE">Trống (AVAILABLE)</option>
                                            <option value="RESERVED">Đặt trước (RESERVED)</option>
                                            <option value="MAINTENANCE">Bảo trì (MAINTENANCE)</option>
                                            <option value="BLOCKED">Khóa tạm (BLOCKED)</option>
                                        </Select>
                                        <Button type="submit" variant="secondary" disabled={statusForm.processing}>
                                            Lưu trạng thái
                                        </Button>
                                    </div>
                                </form>
                            )}

                            {!canManage && selectedSlot.status !== 'OCCUPIED' && (
                                <p className="text-sm text-muted-foreground">
                                    Tài khoản Thu ngân chỉ có quyền xem sơ đồ vị trí đỗ.
                                </p>
                            )}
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
