import { Head, useForm } from '@inertiajs/react';
import { CarFront, Lock, Mail, ParkingSquare, ShieldCheck, Zap } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';

const DEMO_ACCOUNTS = [
    { label: 'Admin', email: 'admin@parking.local', role: 'Toàn quyền' },
    { label: 'Vận hành', email: 'operator@parking.local', role: 'Cổng vào/ra' },
    { label: 'Thu ngân', email: 'cashier@parking.local', role: 'Thanh toán' },
];

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/login');
    };

    const fillDemo = (email) => {
        setData({
            ...data,
            email,
            password: 'Parking@123',
        });
    };

    return (
        <div className="grid min-h-screen lg:grid-cols-2">
            <Head title="Đăng nhập" />

            {/* Left branding panel */}
            <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-10 text-white lg:flex">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.18),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(56,189,248,0.14),transparent_45%)]" />
                <div className="relative z-10 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/30">
                        <ParkingSquare className="h-6 w-6" />
                    </div>
                    <div>
                        <div className="text-lg font-bold tracking-tight">SmartParking</div>
                        <div className="text-xs text-slate-400">Hệ thống quản lý bãi đỗ xe thông minh</div>
                    </div>
                </div>

                <div className="relative z-10 max-w-md space-y-6">
                    <h2 className="text-3xl font-bold leading-tight tracking-tight">
                        Kiểm soát luồng xe vào/ra, sơ đồ ô đỗ và doanh thu theo thời gian thực.
                    </h2>
                    <div className="space-y-3 text-sm text-slate-300">
                        <div className="flex items-center gap-3">
                            <Zap className="h-4 w-4 text-emerald-400" />
                            <span>Khóa giao dịch cấp DB tránh trùng chỗ đỗ khi cao điểm</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <CarFront className="h-4 w-4 text-sky-400" />
                            <span>Sơ đồ bãi đỗ trực quan tương tác theo tầng & loại xe</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <ShieldCheck className="h-4 w-4 text-amber-400" />
                            <span>Phân quyền rõ ràng cho Admin, Nhân viên cổng & Thu ngân</span>
                        </div>
                    </div>
                </div>

                <div className="relative z-10 text-xs text-slate-500">
                    SmartParking Management Platform · Laravel + Inertia + React + shadcn/ui
                </div>
            </div>

            {/* Right login form */}
            <div className="flex items-center justify-center bg-slate-50 p-6">
                <div className="w-full max-w-md space-y-6">
                    <div className="flex items-center justify-center gap-2 lg:hidden">
                        <ParkingSquare className="h-6 w-6 text-emerald-600" />
                        <span className="text-xl font-bold">SmartParking</span>
                    </div>

                    <Card className="border-slate-200/80 shadow-lg">
                        <CardHeader className="space-y-1">
                            <CardTitle className="text-2xl">Đăng nhập hệ thống</CardTitle>
                            <CardDescription>Nhập tài khoản nhân viên để truy cập bảng điều khiển</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="email">Email</Label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            id="email"
                                            type="email"
                                            placeholder="operator@parking.local"
                                            className="pl-9"
                                            value={data.email}
                                            onChange={(e) => setData('email', e.target.value)}
                                            required
                                        />
                                    </div>
                                    {errors.email && <p className="text-xs font-medium text-rose-600">{errors.email}</p>}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="password">Mật khẩu</Label>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            id="password"
                                            type="password"
                                            placeholder="••••••••"
                                            className="pl-9"
                                            value={data.password}
                                            onChange={(e) => setData('password', e.target.value)}
                                            required
                                        />
                                    </div>
                                    {errors.password && <p className="text-xs font-medium text-rose-600">{errors.password}</p>}
                                </div>

                                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <input
                                        type="checkbox"
                                        className="h-4 w-4 rounded border-slate-300"
                                        checked={data.remember}
                                        onChange={(e) => setData('remember', e.target.checked)}
                                    />
                                    Ghi nhớ phiên đăng nhập
                                </label>

                                <Button type="submit" className="w-full" size="lg" disabled={processing}>
                                    {processing ? 'Đang xác thực...' : 'Đăng nhập'}
                                </Button>
                            </form>

                            <div className="mt-6 border-t pt-4">
                                <p className="mb-2.5 text-xs font-medium text-muted-foreground">
                                    Điền nhanh tài khoản demo (mật khẩu: <code className="rounded bg-slate-100 px-1 py-0.5">Parking@123</code>):
                                </p>
                                <div className="grid grid-cols-3 gap-2">
                                    {DEMO_ACCOUNTS.map((acc) => (
                                        <button
                                            key={acc.email}
                                            type="button"
                                            onClick={() => fillDemo(acc.email)}
                                            className="rounded-lg border bg-slate-50 p-2 text-left transition-colors hover:border-slate-400 hover:bg-slate-100"
                                        >
                                            <div className="text-xs font-semibold text-foreground">{acc.label}</div>
                                            <div className="text-[11px] text-muted-foreground">{acc.role}</div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
