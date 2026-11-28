# Smart Parking Management System (Laravel starter)

Starter modules for a Laravel + PHP + MySQL smart parking management system. This archive contains project files to copy into a fresh Laravel application; it is not a complete Laravel framework installation.

## Stack
- PHP 8.2+ and Laravel 11/12
- MySQL
- Blade + HTML/CSS/JavaScript (no React/Vue/Node backend)

## Setup
1. Install PHP, Composer and MySQL (Laragon is convenient on Windows).
2. Create a Laravel project: `composer create-project laravel/laravel smart-parking-app`
3. Copy the contents of this archive into the Laravel project, merging folders.
4. Create a MySQL database `smart_parking` and configure `.env` DB settings.
5. Run `php artisan migrate`.
6. Run `php artisan serve` and visit `http://127.0.0.1:8000`.

The starter dashboard uses a demo view and database-backed slot/vehicle lists. It does not yet implement production authentication, payments, plate OCR, or real hardware integrations.

## Included
- Dashboard page
- Parking slot listing and status updates
- Vehicle list
- MySQL migrations for parking lots, slots, vehicles and parking sessions
- Starter models/controllers/routes/views/CSS

## Routes
- `/` Dashboard
- `/parking-slots` Slot list
- `/vehicles` Vehicle list

Use this as a development starter. Add auth and policies before deploying publicly.

After migrations, run the included sample seeder:
`php artisan db:seed`

## Bản mở rộng: đăng nhập, phân quyền, xe vào/ra, thanh toán
- Chạy `php artisan migrate` để thêm role và bảng payments.
- Chạy `php artisan db:seed` để tạo tài khoản mẫu và dữ liệu demo.
- Tài khoản demo (mật khẩu chung `Parking@123`): `admin@parking.local` (admin), `operator@parking.local` (operator), `cashier@parking.local` (cashier).
- Admin: truy cập toàn bộ; Operator: quản lý phiên xe vào/ra và thanh toán; Cashier: màn thanh toán.
- Quy trình: ghi nhận xe vào và chọn chỗ trống -> xác nhận xe ra, giải phóng chỗ và tính phí -> thu tiền, chọn tiền mặt/chuyển khoản.
- Giá demo: 10.000 VNĐ/giờ, làm tròn lên, tối thiểu 1 giờ. Chỉnh hàm `calculateFee()` trong `ParkingSessionController` để đổi biểu phí.
- Đây là demo nền tảng: chưa tích hợp cổng thanh toán, OCR biển số, thiết bị barrier, hóa đơn thuế, và cần bổ sung bảo mật/kiểm thử trước triển khai thật. Đổi mật khẩu demo ngay nếu dùng trên môi trường truy cập mạng.
