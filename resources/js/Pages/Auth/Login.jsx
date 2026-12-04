import { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { ArrowRight, ArrowLeftRight, Car, Eye, EyeOff, LockKeyhole, Mail, ParkingSquare, ShieldCheck } from 'lucide-react';
import { ThemeSwitcher } from '@/Components/ThemeSwitcher';
import { useInterface } from '@/Components/InterfaceProvider';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';

const DEMO_ACCOUNTS = [
    { label: 'Quản trị', email: 'admin@parking.local' },
    { label: 'Vận hành', email: 'operator@parking.local' },
    { label: 'Thu ngân', email: 'cashier@parking.local' },
];

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({ email: '', password: '', remember: false });
    const [visible, setVisible] = useState(false);
    const { error } = useInterface();
    const handleSubmit = (event) => {
        event.preventDefault();
        if (!processing) post('/login');
    };
    return (
        <div className="grid min-h-dvh bg-background lg:grid-cols-[0.95fr_1.05fr]">
            <Head title="Đăng nhập" />
            <aside className="relative hidden flex-col justify-between overflow-hidden border-r bg-sidebar p-10 lg:flex xl:p-14">
                <div className="relative z-10 flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground"><ParkingSquare className="h-7 w-7" aria-hidden="true" /></span>
                    <span><span className="block text-lg font-bold tracking-tight">SmartParking</span><span className="block text-xs text-muted-foreground">Quản lý bãi đỗ xe</span></span>
                </div>
                <div className="relative z-10 my-12 max-w-lg">
                    <div className="login-grid relative mb-10 flex h-52 items-center justify-center overflow-hidden rounded-xl border bg-background" aria-hidden="true">
                        <svg viewBox="0 0 360 180" className="h-44 w-full max-w-sm fill-none" focusable="false">
                            <path d="M28 136H332M28 44H332M82 44V88M136 44V88M190 44V88M244 44V88M298 44V88M82 136V110M136 136V110M190 136V110M244 136V110M298 136V110" stroke="var(--border)" strokeWidth="2" />
                            <path d="M30 100H328" stroke="var(--muted-foreground)" strokeWidth="1.5" strokeDasharray="7 9" />
                            <rect x="147" y="53" width="32" height="50" rx="9" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="2" />
                            <rect x="152" y="63" width="22" height="14" rx="4" fill="var(--primary)" opacity="0.6" />
                            <path d="M157 86H169M252 97H278M272 91L278 97L272 103" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </div>
                    <h2 className="max-w-md text-3xl font-semibold leading-tight tracking-tight xl:text-4xl">Vận hành thông suốt.<br />Quản lý trong tầm tay.</h2>
                    <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">Một không gian làm việc cho chỗ đỗ, xe vào ra và thanh toán mỗi ngày.</p>
                    <div className="mt-8 space-y-4 text-sm">
                        {[[Car, 'Theo dõi vị trí đỗ trực quan'], [ArrowLeftRight, 'Xử lý xe vào, xe ra tại một nơi'], [ShieldCheck, 'Truy cập theo đúng vai trò công việc']].map(([Icon, text]) => <div key={text} className="flex items-center gap-3"><Icon aria-hidden="true" className="h-[18px] w-[18px] text-primary-text" /><span>{text}</span></div>)}
                    </div>
                </div>
                <p className="text-xs text-muted-foreground">SmartParking · Không gian vận hành nội bộ</p>
            </aside>
            <main className="relative flex min-w-0 flex-col">
                <header className="flex h-20 items-center justify-between px-6 sm:px-10">
                    <span className="flex items-center gap-2 text-sm font-semibold lg:invisible"><ParkingSquare className="h-6 w-6 text-primary-text" aria-hidden="true" />SmartParking</span><ThemeSwitcher />
                </header>
                <div className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10">
                    <div className="w-full max-w-[400px]">
                        <span className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl border bg-card text-primary-text"><LockKeyhole className="h-6 w-6" aria-hidden="true" /></span>
                        <h1 className="text-3xl font-semibold tracking-tight">Chào mừng trở lại</h1>
                        <p className="mb-8 mt-3 text-sm leading-relaxed text-muted-foreground">Đăng nhập bằng tài khoản nhân viên để bắt đầu ca làm việc.</p>
                        {error && <p role="alert" className="mb-5 rounded-lg border border-danger-border bg-danger-soft p-3 text-sm text-danger-text">{error}</p>}
                        <form onSubmit={handleSubmit} className="space-y-5" aria-busy={processing}>
                            <div className="space-y-2"><Label htmlFor="email">Địa chỉ email</Label><div className="relative"><Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden="true" /><Input id="email" type="email" name="email" autoComplete="username" placeholder="ban@parking.local" className="pl-10" value={data.email} onChange={(event) => setData('email', event.target.value)} error={errors.email} required /></div></div>
                            <div className="space-y-2"><Label htmlFor="password">Mật khẩu</Label><div className="relative"><Input id="password" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" placeholder="Nhập mật khẩu của bạn" className="pr-12" value={data.password} onChange={(event) => setData('password', event.target.value)} error={errors.password} required /><button type="button" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'} aria-pressed={visible} title={visible ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'} onClick={() => setVisible(!visible)} className="absolute right-1 top-0 flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground">{visible ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}</button></div></div>
                            <label className="flex min-h-8 cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" name="remember" className="h-4 w-4 rounded border-border" checked={data.remember} onChange={(event) => setData('remember', event.target.checked)} />Ghi nhớ đăng nhập</label>
                            <Button type="submit" size="lg" className="w-full" disabled={processing}>{processing ? 'Đang đăng nhập…' : 'Đăng nhập'}{!processing && <ArrowRight aria-hidden="true" />}</Button>
                        </form>
                        <details className="mt-8 rounded-xl border bg-card p-4"><summary className="cursor-pointer text-xs font-medium text-muted-foreground">Tài khoản dùng thử có sẵn</summary><p className="mt-3 text-xs leading-relaxed text-muted-foreground">Điền nhanh tài khoản demo. Mật khẩu: <code>Parking@123</code></p><div className="mt-3 grid grid-cols-3 gap-2">{DEMO_ACCOUNTS.map((account) => <Button key={account.email} variant="outline" size="sm" disabled={processing} onClick={() => setData({ ...data, email: account.email, password: 'Parking@123' })}>{account.label}</Button>)}</div></details>
                    </div>
                </div>
                <footer className="px-6 py-6 text-center text-xs text-muted-foreground">SmartParking · Hệ thống quản lý bãi đỗ xe</footer>
            </main>
        </div>
    );
}
