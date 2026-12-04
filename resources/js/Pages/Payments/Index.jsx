import { EmptyState } from '@/Components/EmptyState';
import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Banknote, CheckCircle2, Clock, Download, Landmark, Printer, QrCode, Receipt, Search } from 'lucide-react';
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
import { Pagination } from '@/Components/ui/pagination';
import { Select } from '@/Components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { formatCurrency, formatDateTime, formatDuration, PAYMENT_METHOD_LABELS } from '@/lib/format';

export default function PaymentsIndex({ sessions, payments, summary, filters }) {
    const [methods, setMethods] = useState({});
    const [paying, setPaying] = useState(null);
    const [qrSession, setQrSession] = useState(null);
    const [qrError, setQrError] = useState(false);
    const [receiptData, setReceiptData] = useState(null);
    const [search, setSearch] = useState(filters?.search || '');

    const getMethod = (id) => methods[id] || 'CASH';

    const handlePay = (sessionId, methodOverride = null) => {
        if (paying !== null) return;
        setPaying(sessionId);
        const method = methodOverride || getMethod(sessionId);
        router.post(
            `/payments/${sessionId}`,
            { method },
            {
                preserveScroll: true,
                onSuccess: (page) => { if (!page.props.flash?.error) setQrSession(null); },
                onFinish: () => setPaying(null),
            }
        );
    };

    const applyFilter = (next) => {
        router.get(
            '/payments',
            {
                method: next.method ?? filters?.method ?? 'ALL',
                search: next.search ?? search,
            },
            { preserveState: true, replace: true }
        );
    };

    const buildVietQrUrl = (session) => {
        const amount = Number(session.fee || 0);
        const addInfo = encodeURIComponent(`PARKING ${session.vehicle?.plate_number || session.id}`);
        return `https://img.vietqr.io/image/VCB-1012345678-compact2.png?amount=${amount}&addInfo=${addInfo}&accountName=SMART%20PARKING`;
    };

    return (
        <AppLayout
            title="Thanh toán"
            subtitle="Thu phí gửi xe, xem lịch sử giao dịch và xuất báo cáo."
            actions={
                <Button variant="outline" size="sm" asChild>
                    <a href={`/payments/export?method=${encodeURIComponent(filters?.method || 'ALL')}`}>
                        <Download className="h-4 w-4" />
                        <span className="hidden sm:inline">Xuất CSV</span>
                    </a>
                </Button>
            }
        >
            {/* Summary Strip */}
            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription>Phiên chờ thanh toán</CardDescription>
                        <Clock className="h-4 w-4 text-warning-text " />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold tabular-nums text-warning-text ">
                            {summary.pendingCount}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Tổng chờ thu: {formatCurrency(summary.pendingAmount)}
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription>Doanh thu hôm nay</CardDescription>
                        <Receipt className="h-4 w-4 text-success-text " />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold tabular-nums text-success-text ">
                            {formatCurrency(summary.todayTotal)}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">Tổng tất cả phương thức</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription>Thu tiền mặt hôm nay</CardDescription>
                        <Banknote className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold tabular-nums">{formatCurrency(summary.todayCash)}</div>
                        <p className="mt-1 text-xs text-muted-foreground">Tại quầy thu ngân</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription>Chuyển khoản hôm nay</CardDescription>
                        <Landmark className="h-4 w-4 text-info-text " />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold tabular-nums text-info-text ">
                            {formatCurrency(summary.todayTransfer)}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">Thanh toán QR / Bank</p>
                    </CardContent>
                </Card>
            </div>

            {/* Pending Payments */}
            <Card className="mb-6">
                <CardHeader>
                    <CardTitle>Phiên chờ thu tiền</CardTitle>
                    <CardDescription>Chọn hình thức thanh toán hoặc mở mã QR chuyển khoản cho khách</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Biển số</TableHead>
                                <TableHead>Vị trí</TableHead>
                                <TableHead>Thời gian gửi</TableHead>
                                <TableHead>Thời điểm xe ra</TableHead>
                                <TableHead>Số tiền</TableHead>
                                <TableHead className="text-right">Thao tác thu tiền</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {sessions.data.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                                        <EmptyState title="Không có phiên chờ thu tiền" description="Các phiên đã ra bãi và chưa thanh toán sẽ xuất hiện tại đây." />
                                    </TableCell>
                                </TableRow>
                            ) : (
                                sessions.data.map((s) => (
                                    <TableRow key={s.id}>
                                        <TableCell>
                                            <div className="font-bold tracking-wide">{s.vehicle?.plate_number || 'N/A'}</div>
                                            {s.status === 'LOST_TICKET' && (
                                                <Badge variant="destructive" className="mt-1 text-xs">
                                                    Mất vé (+phụ thu)
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline">{s.slot?.code || '—'}</Badge>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {formatDuration(s.entry_at, s.exit_at)}
                                        </TableCell>
                                        <TableCell className="tabular-nums text-muted-foreground">
                                            {formatDateTime(s.exit_at)}
                                        </TableCell>
                                        <TableCell className="text-base font-bold tabular-nums text-danger-text ">
                                            {formatCurrency(s.fee)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="inline-flex items-center justify-end gap-2">
                                                <Select
                                                    aria-label={`Hình thức thanh toán cho xe ${s.vehicle?.plate_number}`}
                                                    className="w-36"
                                                    value={getMethod(s.id)}
                                                    onChange={(e) => setMethods({ ...methods, [s.id]: e.target.value })}
                                                >
                                                    <option value="CASH">Tiền mặt</option>
                                                    <option value="BANK_TRANSFER">Chuyển khoản</option>
                                                </Select>

                                                {getMethod(s.id) === 'BANK_TRANSFER' && (
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => {
                                                            setQrError(false);
                                                            setQrSession(s);
                                                        }}
                                                    >
                                                        <QrCode className="h-4 w-4" />
                                                        Mã QR
                                                    </Button>
                                                )}

                                                <Button size="sm" variant="success" onClick={() => handlePay(s.id)}>
                                                    <CheckCircle2 className="h-4 w-4" />
                                                    {paying === s.id ? 'Đang xử lý…' : 'Thu tiền'}
                                                </Button>
                                            </div>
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

            {/* Payment History */}
            <Card>
                <CardHeader className="space-y-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <CardTitle>Lịch sử giao dịch</CardTitle>
                            <CardDescription>Các hóa đơn đã hoàn tất thu phí</CardDescription>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <form
                                className="relative"
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    applyFilter({ search });
                                }}
                            >
                                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Tìm biển số..."
                                    className="w-48 pl-9"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </form>

                            <Select
                                aria-label="Lọc hình thức thanh toán"
                                className="w-40"
                                value={filters?.method || 'ALL'}
                                onChange={(e) => applyFilter({ method: e.target.value })}
                            >
                                <option value="ALL">Mọi hình thức</option>
                                <option value="CASH">Tiền mặt</option>
                                <option value="BANK_TRANSFER">Chuyển khoản</option>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Biển số</TableHead>
                                <TableHead>Số tiền</TableHead>
                                <TableHead>Phương thức</TableHead>
                                <TableHead>Thời gian thu</TableHead>
                                <TableHead>Thu ngân</TableHead>
                                <TableHead className="text-right">Hóa đơn</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {payments.data.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                                        <EmptyState title="Chưa có giao dịch phù hợp" description="Giao dịch đã thu phí sẽ xuất hiện tại đây. Bạn cũng có thể thử xóa bộ lọc." />
                                    </TableCell>
                                </TableRow>
                            ) : (
                                payments.data.map((p) => (
                                    <TableRow key={p.id}>
                                        <TableCell className="font-semibold tracking-wide">
                                            {p.session?.vehicle?.plate_number || 'N/A'}
                                        </TableCell>
                                        <TableCell className="font-semibold tabular-nums text-success-text ">
                                            {formatCurrency(p.amount)}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={p.method === 'CASH' ? 'secondary' : 'info'}>
                                                {PAYMENT_METHOD_LABELS[p.method] || p.method}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="tabular-nums text-muted-foreground">
                                            {formatDateTime(p.paid_at)}
                                        </TableCell>
                                        <TableCell>{p.user?.name || 'N/A'}</TableCell>
                                        <TableCell className="text-right">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    setReceiptData({
                                                        sessionId: p.parking_session_id,
                                                        plateNumber: p.session?.vehicle?.plate_number || 'N/A',
                                                        vehicleType: p.session?.vehicle?.vehicle_type,
                                                        slotCode: p.session?.slot?.code,
                                                        entryAt: p.session?.entry_at,
                                                        exitAt: p.session?.exit_at,
                                                        amount: p.amount,
                                                        method: p.method,
                                                        cashierName: p.user?.name,
                                                    })
                                                }
                                            >
                                                <Printer className="h-3.5 w-3.5" />
                                                In biên lai
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>

                    <div className="px-4 pb-4">
                        <Pagination links={payments.links} />
                    </div>
                </CardContent>
            </Card>

            {/* VietQR Transfer Preview Dialog */}
            <Dialog open={Boolean(qrSession)} onOpenChange={(open) => !open && setQrSession(null)}>
                <DialogContent className="max-w-sm">
                    {qrSession && (
                        <>
                            <DialogHeader>
                                <DialogTitle>Quét mã VietQR chuyển khoản</DialogTitle>
                                <DialogDescription>
                                    Khách hàng quét mã để thanh toán phí gửi xe biển số{' '}
                                    <strong>{qrSession.vehicle?.plate_number}</strong>
                                </DialogDescription>
                            </DialogHeader>

                            <div className="flex flex-col items-center gap-3 rounded-xl border bg-muted/50 p-5 text-center">
                                <div className="flex h-52 w-52 items-center justify-center overflow-hidden rounded-xl border bg-white p-2 shadow-xs">
                                    {!qrError ? (
                                        <img
                                            src={buildVietQrUrl(qrSession)}
                                            alt="VietQR"
                                            className="h-full w-full object-contain"
                                            onError={() => setQrError(true)}
                                        />
                                    ) : (
                                        <div role="alert" className="space-y-3 p-4 text-sm text-slate-700"><QrCode className="mx-auto h-8 w-8" aria-hidden="true" /><p>Không tải được mã QR. Kiểm tra kết nối và mở lại mã để thử lại.</p></div>
                                    )}
                                </div>
                                <div className="text-xl font-bold tabular-nums text-danger-text ">
                                    {formatCurrency(qrSession.fee)}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    Nội dung CK: <strong>PARKING {qrSession.vehicle?.plate_number}</strong>
                                </div>
                            </div>

                            <DialogFooter>
                                <Button variant="outline" onClick={() => setQrSession(null)}>
                                    Đóng
                                </Button>
                                <Button variant="success" onClick={() => handlePay(qrSession.id, 'BANK_TRANSFER')}>
                                    {paying === qrSession.id ? 'Đang xử lý…' : 'Đã nhận chuyển khoản'}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            <TicketPrintDialog
                open={Boolean(receiptData)}
                onOpenChange={(open) => !open && setReceiptData(null)}
                mode="receipt"
                data={receiptData}
            />
        </AppLayout>
    );
}
