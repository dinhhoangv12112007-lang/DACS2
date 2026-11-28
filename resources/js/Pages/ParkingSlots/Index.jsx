import { useState } from 'react';
import { router, useForm, usePage } from '@inertiajs/react';
import { Bike, Car, Clock, Search, Wrench, Zap } from 'lucide-react';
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
        card: 'border-emerald-200 bg-emerald-50/60 hover:border-emerald-400 hover:bg-emerald-50',
        badge: 'success',
    },
    OCCUPIED: {
        card: 'border-rose-200 bg-rose-50/70 hover:border-rose-400 hover:bg-rose-50',
        badge: 'destructive',
    },
    RESERVED: {
        card: 'border-amber-200 bg-amber-50/70 hover:border-amber-400 hover:bg-amber-50',
        badge: 'warning',
    },
    MAINTENANCE: {
        card: 'border-slate-200 bg-slate-100/80 hover:border-slate-400',
        badge: 'muted',
    },
    BLOCKED: {
        card: 'border-slate-300 bg-slate-200/70 hover:border-slate-400',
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

    const [search, setSearch] = useState(filters?.search || '');
    const [selectedSlot, setSelectedSlot] = useState(null);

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
            onSuccess: () => setSelectedSlot(null),
        });
    };

    const submitQuickExit = () => {
        if (!selectedSlot?.active_session) return;
        router.post(
            `/sessions/${selectedSlot.active_session.id}/exit`,
            {},
            {
                onSuccess: () => setSelectedSlot(null),
            }
        );
    };

    const submitStatusChange = (e) => {
        e.preventDefault();
        if (!selectedSlot) return;
        statusForm.patch(`/parking-slots/${selectedSlot.id}/status`, {
            preserveScroll: true,
            onSuccess: () => setSelectedSlot(null),
        });
    };

    return (
        <AppLayout
            title="Sơ đồ bãi đỗ tương tác"
            subtitle="Bấm trực tiếp vào ô trống để cho xe vào, hoặc ô đang đỗ để xem chi tiết & cho xe ra"
        >
            {/* Quick summary chips */}
            <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {[
                    { key: 'ALL', label: 'Tất cả vị trí', count: summary.total, tone: 'text-foreground' },
                    { key: 'AVAILABLE', label: 'Đang trống', count: summary.available, tone: 'text-emerald-600' },
                    { key: 'OCCUPIED', label: 'Có xe', count: summary.occupied, tone: 'text-rose-600' },
                    { key: 'RESERVED', label: 'Đặt trước', count: summary.reserved, tone: 'text-amber-600' },
                    { key: 'MAINTENANCE', label: 'Bảo trì / khóa', count: summary.maintenance, tone: 'text-slate-600' },
                ].map((item) => {
                    const active = (filters?.status || 'ALL') === item.key;
                    return (
                        <button
                            key={item.key}
                            type="button"
                            onClick={() => applyFilter({ status: item.key })}
                            className={cn(
                                'rounded-xl border bg-card p-3.5 text-left transition-all hover:shadow-xs',
                                active ? 'border-primary ring-1 ring-primary' : 'border-border'
                            )}
                        >
                            <div className="text-xs text-muted-foreground">{item.label}</div>
                            <div className={cn('mt-1 text-2xl font-bold tabular-nums', item.tone)}>{item.count}</div>
                        </button>
                    );
                })}
            </div>

            {/* Filter Toolbar */}
            <Card className="mb-5">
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
                            className="w-36"
                            value={filters?.floor || 'ALL'}
                            onChange={(e) => applyFilter({ floor: e.target.value })}
                        >
                            <option value="ALL">Mọi tầng</option>
                            {floors.map((floor) => (
                                <option key={floor} value={floor}>
                                    Tầng {floor}
                                </option>
                            ))}
                        </Select>

                        <Select
                            className="w-36"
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

            {/* Interactive Slot Grid */}
            {slots.length === 0 ? (
                <Card>
                    <CardContent className="py-12 text-center text-sm text-muted-foreground">
                        Không tìm thấy vị trí đỗ phù hợp với bộ lọc hiện tại.
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                    {slots.map((slot) => {
                        const style = STATUS_STYLE[slot.status] || STATUS_STYLE.MAINTENANCE;
                        return (
                            <button
                                key={slot.id}
                                type="button"
                                onClick={() => openSlotModal(slot)}
                                className={cn(
                                    'flex min-h-[124px] flex-col justify-between rounded-xl border p-3.5 text-left transition-all cursor-pointer',
                                    style.card
                                )}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <div className="text-sm font-bold text-foreground">{slot.code}</div>
                                        <div className="text-[11px] text-muted-foreground">
                                            Tầng {slot.floor} · {slot.zone}
                                        </div>
                                    </div>
                                    <span className="rounded-md bg-white/80 p-1.5 text-slate-700 shadow-2xs">
                                        <VehicleIcon type={slot.vehicle_type} className="h-3.5 w-3.5" />
                                    </span>
                                </div>

                                {slot.active_session ? (
                                    <div className="my-2 rounded-md bg-white/90 px-2 py-1.5 shadow-2xs">
                                        <div className="truncate text-xs font-bold tracking-wide text-rose-700">
                                            {slot.active_session.vehicle.plate_number}
                                        </div>
                                        <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                                            <Clock className="h-3 w-3" />
                                            {formatDuration(slot.active_session.entry_at)}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="my-2 text-[11px] text-muted-foreground">
                                        {VEHICLE_TYPE_LABELS[slot.vehicle_type]}
                                    </div>
                                )}

                                <Badge variant={style.badge} className="w-fit text-[10px]">
                                    {SLOT_STATUS_LABELS[slot.status] || slot.status}
                                </Badge>
                            </button>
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

                            {/* Occupied detail & Quick Exit */}
                            {selectedSlot.status === 'OCCUPIED' && selectedSlot.active_session && (
                                <div className="space-y-4">
                                    <div className="rounded-xl border bg-slate-50 p-4 space-y-2 text-sm">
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
                                            <span className="text-rose-600 tabular-nums">
                                                {formatCurrency(selectedSlot.active_session.estimated_fee)}
                                            </span>
                                        </div>
                                    </div>

                                    {canManage && (
                                        <DialogFooter>
                                            <Button variant="outline" onClick={() => setSelectedSlot(null)}>
                                                Đóng
                                            </Button>
                                            <Button variant="warning" onClick={submitQuickExit}>
                                                Xác nhận xe ra & chuyển thanh toán
                                            </Button>
                                        </DialogFooter>
                                    )}
                                </div>
                            )}

                            {/* Available quick entry */}
                            {selectedSlot.status === 'AVAILABLE' && canManage && (
                                <form onSubmit={submitQuickEntry} className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="quick-plate">Biển số xe *</Label>
                                        <Input
                                            id="quick-plate"
                                            placeholder="VD: 30A-99999"
                                            value={entryForm.data.plate_number}
                                            onChange={(e) => entryForm.setData('plate_number', e.target.value.toUpperCase())}
                                            required
                                        />
                                        {entryForm.errors.plate_number && (
                                            <p className="text-xs text-rose-600">{entryForm.errors.plate_number}</p>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-2">
                                            <Label htmlFor="quick-owner">Tên khách</Label>
                                            <Input
                                                id="quick-owner"
                                                placeholder="Tùy chọn"
                                                value={entryForm.data.owner_name}
                                                onChange={(e) => entryForm.setData('owner_name', e.target.value)}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="quick-phone">Số điện thoại</Label>
                                            <Input
                                                id="quick-phone"
                                                placeholder="Tùy chọn"
                                                value={entryForm.data.phone}
                                                onChange={(e) => entryForm.setData('phone', e.target.value)}
                                            />
                                        </div>
                                    </div>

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

                            {/* Change non-occupied status */}
                            {selectedSlot.status !== 'OCCUPIED' && canManage && (
                                <form onSubmit={submitStatusChange} className="space-y-3 border-t pt-4">
                                    <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                                        <Wrench className="h-3.5 w-3.5" />
                                        <span>Hoặc đổi trạng thái vận hành của ô đỗ</span>
                                    </div>
                                    <div className="flex gap-2">
                                        <Select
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
        </AppLayout>
    );
}
