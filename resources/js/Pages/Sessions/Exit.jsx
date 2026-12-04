import { Link, router } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Clock } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import { useInterface } from '@/Components/InterfaceProvider';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/Components/ui/card';
import { formatCurrency, formatDateTime, formatDuration } from '@/lib/format';

export default function SessionExit({ session, fee }) {
    const { submitting } = useInterface();
    const handleConfirm = () => {
        if (submitting) return;
        router.post(`/sessions/${session.id}/exit`);
    };

    return (
        <AppLayout title="Xác nhận xe ra" subtitle="Chốt thời gian gửi, giải phóng vị trí và chuyển sang quầy thu tiền">
            <div className="mx-auto max-w-xl">
                <Card>
                    <CardHeader>
                        <CardTitle>Chi tiết phiên gửi xe #{session.id}</CardTitle>
                        <CardDescription>Đơn giá demo: 10.000 VNĐ/giờ, làm tròn lên, tối thiểu 1 giờ.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="space-y-2.5 rounded-xl border bg-muted/50 p-4 text-sm">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Biển số xe</span>
                                <span className="text-base font-bold tracking-wide">{session.vehicle?.plate_number}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Vị trí đỗ</span>
                                <Badge variant="outline">{session.slot?.code}</Badge>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Giờ vào bãi</span>
                                <span className="tabular-nums">{formatDateTime(session.entry_at)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Thời gian gửi</span>
                                <span className="inline-flex items-center gap-1 font-medium">
                                    <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                                    {formatDuration(session.entry_at)} ({session.duration_hours} giờ tính phí)
                                </span>
                            </div>
                            <div className="flex justify-between border-t pt-3 text-lg font-bold">
                                <span>Tổng phí phải thu</span>
                                <span className="text-danger-text tabular-nums">{formatCurrency(fee)}</span>
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter className="justify-between">
                        <Button variant="outline" asChild>
                            <Link href="/sessions">
                                <ArrowLeft className="h-4 w-4" />
                                Quay lại
                            </Link>
                        </Button>
                        <Button variant="warning" onClick={handleConfirm}>
                            <CheckCircle2 className="h-4 w-4" />
                            {submitting ? 'Đang xử lý…' : 'Xác nhận xe ra & tính phí'}
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        </AppLayout>
    );
}
