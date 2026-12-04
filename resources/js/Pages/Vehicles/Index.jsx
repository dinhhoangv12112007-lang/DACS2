import { EmptyState } from '@/Components/EmptyState';
import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Input } from '@/Components/ui/input';
import { Pagination } from '@/Components/ui/pagination';
import { Select } from '@/Components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { VEHICLE_TYPE_LABELS } from '@/lib/format';

export default function VehiclesIndex({ vehicles, filters }) {
    const [search, setSearch] = useState(filters?.search || '');

    const applyFilter = (next) => {
        router.get(
            '/vehicles',
            {
                vehicle_type: next.vehicle_type ?? filters?.vehicle_type ?? 'ALL',
                search: next.search ?? search,
            },
            { preserveState: true, replace: true }
        );
    };

    return (
        <AppLayout title="Danh bạ phương tiện" subtitle="Tra cứu xe đã đăng ký, chủ xe và trạng thái hiện tại trong bãi">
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
                            placeholder="Tìm theo biển số, tên chủ xe hoặc số điện thoại..."
                            className="pl-9"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </form>

                    <div className="flex gap-2">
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

                        {(filters?.search || filters?.vehicle_type) && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    setSearch('');
                                    router.get('/vehicles');
                                }}
                            >
                                Xóa lọc
                            </Button>
                        )}
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Phương tiện đã lưu ({vehicles.total})</CardTitle>
                    <CardDescription>Tự động cập nhật khi có xe mới vào bãi</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Biển số</TableHead>
                                <TableHead>Loại xe</TableHead>
                                <TableHead>Hãng / Màu</TableHead>
                                <TableHead>Chủ xe</TableHead>
                                <TableHead>Số điện thoại</TableHead>
                                <TableHead>Lượt gửi</TableHead>
                                <TableHead>Trạng thái</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {vehicles.data.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                                        <EmptyState title="Không tìm thấy phương tiện" description="Thử tìm bằng biển số, tên chủ xe hoặc số điện thoại khác." />
                                    </TableCell>
                                </TableRow>
                            ) : (
                                vehicles.data.map((v) => {
                                    const activeSession = v.sessions?.[0];
                                    return (
                                        <TableRow key={v.id}>
                                            <TableCell className="font-bold tracking-wide">{v.plate_number}</TableCell>
                                            <TableCell>
                                                <Badge variant="outline">
                                                    {VEHICLE_TYPE_LABELS[v.vehicle_type] || v.vehicle_type}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">
                                                {[v.brand, v.color].filter(Boolean).join(' · ') || '—'}
                                            </TableCell>
                                            <TableCell>{v.owner_name || '—'}</TableCell>
                                            <TableCell className="tabular-nums text-muted-foreground">{v.phone || '—'}</TableCell>
                                            <TableCell className="tabular-nums font-medium">{v.sessions_count}</TableCell>
                                            <TableCell>
                                                {activeSession ? (
                                                    <Badge variant="destructive">
                                                        Đang đỗ tại {activeSession.slot?.code || 'bãi'}
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="muted">Ngoài bãi</Badge>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>

                    <div className="px-4 pb-4">
                        <Pagination links={vehicles.links} />
                    </div>
                </CardContent>
            </Card>
        </AppLayout>
    );
}
