import { Printer } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/Components/ui/dialog';
import { formatCurrency, formatDateTime, PAYMENT_METHOD_LABELS, VEHICLE_TYPE_LABELS } from '@/lib/format';

export function TicketPrintDialog({ open, onOpenChange, mode = 'ticket', data }) {
    if (!data) return null;

    const isReceipt = mode === 'receipt';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-sm">
                <DialogHeader>
                    <DialogTitle>{isReceipt ? 'Biên lai thanh toán' : 'Phiếu gửi xe (Khổ K80)'}</DialogTitle>
                    <DialogDescription>
                        Xem trước mẫu in nhiệt. Nhấn In ngay để gửi lệnh tới máy in.
                    </DialogDescription>
                </DialogHeader>

                <div
                    id="printable-ticket"
                    className="mx-auto w-full rounded-lg border border-dashed border-slate-300 bg-white p-5 font-mono text-xs text-slate-900"
                >
                    <div className="border-b border-dashed border-slate-300 pb-3 text-center">
                        <div className="text-sm font-bold tracking-wider">SMART PARKING</div>
                        <div className="text-[11px] text-slate-500">Bãi đỗ trung tâm · LOT-A</div>
                        <div className="mt-1 font-bold uppercase">
                            {isReceipt ? '*** HÓA ĐƠN THANH TOÁN ***' : '*** VÉ GỬI XE ĐIỆN TỬ ***'}
                        </div>
                    </div>

                    <div className="space-y-1.5 py-3">
                        <div className="flex justify-between">
                            <span>Mã phiên:</span>
                            <span className="font-bold">#{String(data.sessionId).padStart(6, '0')}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Biển số:</span>
                            <span className="text-sm font-bold">{data.plateNumber}</span>
                        </div>
                        {data.vehicleType && (
                            <div className="flex justify-between">
                                <span>Loại xe:</span>
                                <span>{VEHICLE_TYPE_LABELS[data.vehicleType] || data.vehicleType}</span>
                            </div>
                        )}
                        <div className="flex justify-between">
                            <span>Vị trí:</span>
                            <span className="font-bold">{data.slotCode || '—'}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Giờ vào:</span>
                            <span>{formatDateTime(data.entryAt)}</span>
                        </div>
                        {isReceipt && (
                            <>
                                <div className="flex justify-between">
                                    <span>Giờ ra:</span>
                                    <span>{formatDateTime(data.exitAt)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Hình thức:</span>
                                    <span>{PAYMENT_METHOD_LABELS[data.method] || data.method}</span>
                                </div>
                                {data.cashierName && (
                                    <div className="flex justify-between">
                                        <span>Thu ngân:</span>
                                        <span>{data.cashierName}</span>
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    {isReceipt ? (
                        <div className="flex items-center justify-between border-t border-dashed border-slate-300 pt-3 text-sm font-bold">
                            <span>TỔNG THU:</span>
                            <span>{formatCurrency(data.amount)}</span>
                        </div>
                    ) : (
                        <div className="border-t border-dashed border-slate-300 pt-3 text-center">
                            <div className="mx-auto mb-1.5 flex h-10 w-44 items-center justify-center gap-0.5 bg-white px-2">
                                {Array.from({ length: 28 }).map((_, idx) => (
                                    <span
                                        key={idx}
                                        className="h-8 bg-slate-900"
                                        style={{ width: idx % 3 === 0 ? '3px' : '1px' }}
                                    />
                                ))}
                            </div>
                            <div className="text-[10px] text-slate-500">
                                Vui lòng giữ phiếu để đối chiếu khi ra bãi
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Đóng
                    </Button>
                    <Button onClick={() => window.print()}>
                        <Printer className="h-4 w-4" />
                        In ngay
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
