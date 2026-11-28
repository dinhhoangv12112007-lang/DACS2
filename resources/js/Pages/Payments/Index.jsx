import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Banknote, CheckCircle2, Clock, Landmark, QrCode, Receipt } from 'lucide-react';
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
import { Pagination } from '@/Components/ui/pagination';
import { Select } from '@/Components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { formatCurrency, formatDateTime, formatDuration, PAYMENT_METHOD_LABELS } from '@/lib/format';

export default function PaymentsIndex({ sessions, payments, summary }) {
    const [methods, setMethods] = useState({});
    const [qrSession, setQrSession] = useState(null);

    const getMethod = (id) => methods[id] || 'CASH';

    const handlePay = (sessionId, methodOverride = null) => {
        const method = methodOverride || getMethod(sessionId);
        router.post(
            `/payments/${sessionId}`,
            { method },
            {
                preserveScroll: true,
                onSuccess: () => setQrSession(null),
            }
        );
    };

    return (
        <AppLayout title="Quầy thu ngân & Thanh toán" subtitle="Thu phí các phiên xe đã ra bãi và đối soát doanh thu theo ca">
            {/* Summary Strip */}
            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription>Phiên chờ thanh toán</CardDescription>
                        <Clock className="h-4 w-4 text-amber-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold tabular-nums text-amber-600">{summary.pendingCount}</div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Tổng chờ thu: {formatCurrency(summary.pendingAmount)}
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription>Doanh thu hôm nay</CardDescription>
                        <Receipt className="h-4 w-4 text-emerald-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold tabular-nums text-emerald-600">
                            {formatCurrency(summary.todayTotal)}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">Tổng tất cả phương thức</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription>Thu tiền mặt hôm nay</CardDescription>
                        <Banknote className="h-4 w-4 text-slate-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold tabular-nums">{formatCurrency(summary.todayCash)}</div>
                        <p className="mt-1 text-xs text-muted-foreground">Tại quầy thu ngân</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription>Chuyển khoản hôm nay</CardDescription>
                        <Landmark className="h-4 w-4 text-sky-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold tabular-nums text-sky-600">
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
                                        Tuyệt vời! Không có phiên nào đang chờ thanh toán.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                sessions.data.map((s) => (
                                    <TableRow key={s.id}>
                                        <TableCell className="font-bold tracking-wide">
                                            {s.vehicle?.plate_number || 'N/A'}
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
                                        <TableCell className="text-base font-bold tabular-nums text-rose-600">
                                            {formatCurrency(s.fee)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="inline-flex items-center justify-end gap-2">
                                                <Select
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
                                                        onClick={() => setQrSession(s)}
                                                    >
                                                        <QrCode className="h-4 w-4" />
                                                        Mã QR
                                                    </Button>
                                                )}

                                                <Button size="sm" variant="success" onClick={() => handlePay(s.id)}>
                                                    <CheckCircle2 className="h-4 w-4" />
                                                    Thu tiền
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
                <CardHeader>
                    <CardTitle>Lịch sử giao dịch gần đây</CardTitle>
                    <CardDescription>Các hóa đơn đã hoàn tất thu phí</CardDescription>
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
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {payments.data.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                                        Chưa có giao dịch thanh toán nào.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                payments.data.map((p) => (
                                    <TableRow key={p.id}>
                                        <TableCell className="font-semibold tracking-wide">
                                            {p.session?.vehicle?.plate_number || 'N/A'}
                                        </TableCell>
                                        <TableCell className="font-semibold tabular-nums text-emerald-700">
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

            {/* QR Transfer Preview Dialog */}
            <Dialog open={Boolean(qrSession)} onOpenChange={(open) => !open && setQrSession(null)}>
                <DialogContent className="max-w-sm">
                    {qrSession && (
                        <>
                            <DialogHeader>
                                <DialogTitle>Quét mã chuyển khoản</DialogTitle>
                                <DialogDescription>
                                    Khách hàng quét mã để thanh toán phí gửi xe biển số{' '}
                                    <strong>{qrSession.vehicle?.plate_number}</strong>
                                </DialogDescription>
                            </DialogHeader>

                            <div className="flex flex-col items-center gap-3 rounded-xl border bg-slate-50 p-5 text-center">
                                <div className="flex h-44 w-44 items-center justify-center rounded-xl border bg-white p-3 shadow-xs">
                                    <div className="grid grid-cols-5 gap-1.5 opacity-85">
                                        {Array.from({ length: 25 }).map((_, i) => (
                                            <span
                                                key={i}
                                                className={`h-5 w-5 rounded-[2px] ${
                                                    [0, 1, 2, 4, 5, 6, 10, 12, 14, 18, 20, 22, 23, 24].includes(i)
                                                        ? 'bg-slate-900'
                                                        : 'bg-slate-200'
                                                }`}
                                            />
                                        ))}
                                    </div>
                                </div>
                                <div className="text-xl font-bold tabular-nums text-rose-600">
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
                                    Đã nhận chuyển khoản
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
