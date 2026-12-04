# SmartParking

Ứng dụng quản lý bãi đỗ xe: **HTML, CSS, JavaScript thuần** cho giao diện; **Laravel 13 / PHP 8.3+** cho backend và database.

Giao diện chạy trực tiếp từ các file tĩnh. Không sử dụng React, Inertia, Blade, Tailwind hoặc Vite trong mã giao diện ứng dụng. Không cần cài thư viện JavaScript hay build trước khi chạy.

## Chạy dự án hiện tại

Mở PowerShell trong thư mục dự án:

```powershell
cd D:\VSCode\DACS2\smart-parking-app
composer install
php artisan serve
```

Mở **http://127.0.0.1:8000**. Nếu server cũ đang chạy, dừng bằng Ctrl+C rồi chạy lại. Nhấn Ctrl+F5 trên trình duyệt để nhận CSS/JavaScript mới.

Database hiện tại sử dụng SQLite theo cấu hình `.env`, với file `smart_parking`. Giữ nguyên `.env` và các file database khi cập nhật mã nguồn.

## Cài trên môi trường mới

Yêu cầu: PHP 8.3+, Composer và các extension Laravel yêu cầu; bật `pdo_sqlite` và `sqlite3` nếu dùng SQLite. Node.js chỉ cần cho kiểm thử frontend tùy chọn.

```powershell
composer install
Copy-Item .env.example .env
php artisan key:generate
```

Chỉ sao chép `.env.example` và tạo key khi **chưa có `.env`**. Sau đó cấu hình database trong `.env`. Nếu dùng database SQLite được cung cấp cùng dự án:

```dotenv
DB_CONNECTION=sqlite
DB_DATABASE=smart_parking
```

Để tạo schema và dữ liệu mẫu trên database mới:

```powershell
php artisan migrate
php artisan db:seed
php artisan serve
```

Không cần reset database đang sử dụng. Seeder tạo tài khoản demo và dữ liệu mẫu; không chạy lại để thay thế dữ liệu vận hành.

## Tài khoản demo hiện có

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Quản trị | admin@parking.local | Parking@123 |
| Vận hành | operator@parking.local | Parking@123 |
| Thu ngân | cashier@parking.local | Parking@123 |

Trang đăng nhập có nút điền nhanh tài khoản. Cơ chế đăng nhập vẫn dùng Laravel session, remember-me và CSRF; quyền được kiểm tra ở backend.

## Chức năng được giữ lại

- Dashboard: số chỗ đỗ, công suất, doanh thu hôm nay, biểu đồ doanh thu 7 ngày, phân bổ hình thức thu và phiên gần đây.
- Sơ đồ bãi theo tầng/khu; lọc loại xe, trạng thái, mã ô và biển số; xem chi tiết ô đỗ.
- Cho xe vào từ cổng hoặc trực tiếp trên sơ đồ; gợi ý chỗ trống đúng loại xe; lưu chủ xe và điện thoại.
- Xe ra, tính phí, giải phóng chỗ đỗ; hủy phiên; xử lý mất vé.
- Biểu phí hiện tại: 10.000 VNĐ/giờ, làm tròn lên, tối thiểu 1 giờ; phụ thu mất vé 50.000 VNĐ. Phí được tính tại backend.
- Thu tiền mặt/chuyển khoản, xem VietQR, lịch sử giao dịch, tìm/lọc, phân trang riêng cho chờ thu và lịch sử, xuất CSV.
- In vé gửi xe và biên lai khổ 80 mm qua chức năng in của trình duyệt.
- Danh bạ phương tiện, tìm theo biển số/chủ xe/điện thoại và phân trang.
- Light/Dark/System, lưu lựa chọn, đồng bộ tab, theo hệ điều hành; sidebar thu gọn và mobile drawer.
- Tìm nhanh Ctrl+K, điền biển số F2, làm mới và tự cập nhật dashboard mỗi 30 giây.
- Validation tại trường, toast, skeleton, thông báo lỗi mạng/phiên hết hạn, xác nhận hủy/mất vé và ngăn gửi lặp.

VietQR giữ cấu hình tài khoản hiện có trong `public/js/app.js`; thao tác xác nhận khoản thu vẫn do nhân viên đối chiếu. Ứng dụng chưa tự đối soát giao dịch ngân hàng hoặc kết nối OCR/barrier. Icon dùng SVG nội bộ, giấy phép tại `public/LICENSE.lucide.txt`.

## Cấu trúc chính

```text
app/Http/Controllers/              Xử lý và kiểm tra nghiệp vụ hiện có
app/Http/Middleware/RoleMiddleware.php
app/Http/Middleware/FrontendRedirects.php
app/Support/Frontend.php           Trả HTML hoặc JSON, chia sẻ auth/CSRF/flash
app/Models/                       Eloquent models
routes/web.php                    Giữ các URL và phân quyền hiện có
database/                         Migrations, seeders, factories
resources/html/app.html           HTML shell thuần
public/css/app.css                CSS thuần và design tokens
public/js/app.js                  Điều hướng, sự kiện, form, dialog, in, QR
public/js/api.js                  Fetch JSON, CSRF và xử lý lỗi
public/js/components.js           Thành phần HTML dùng chung và escape dữ liệu
public/js/pages.js                Các màn hình theo dữ liệu backend
public/js/format.js               Định dạng và nhãn tiếng Việt
public/js/theme.js                Theme store dùng chung
public/js/theme-init.js           Áp dụng theme trước khi tải giao diện
public/icons.svg                  SVG sprite nội bộ
tests/Feature/                    Kiểm thử Laravel với database in-memory
tests/Frontend/                   Kiểm thử JavaScript bằng node:test
scripts/check-frontend.mjs        Kiểm tra cú pháp và asset không cần thư viện
```

Các skill trong `.agents/skills` được giữ nguyên để hỗ trợ phát triển. `.env`, migrations và database được giữ lại. Các trang JSX/Blade cũ, cấu hình Vite, bundle cũ và dependency giao diện đã được gỡ.

## Cách frontend giao tiếp với backend

Giữ nguyên các URL `/login`, `/`, `/parking-slots`, `/vehicles`, `/sessions`, `/sessions/{id}/exit`, `/payments` và các URL thao tác hiện có.

- Mở URL bằng trình duyệt: Laravel trả HTML shell kèm dữ liệu JSON ban đầu đã escape an toàn trong `<script type="application/json">`.
- Điều hướng/lọc bằng JavaScript: `fetch()` gửi `Accept: application/json`; Laravel trả `page`, `data`, `auth`, `navBadges`, `flash`, `errors`, `csrfToken`.
- Gửi POST/PATCH: JSON, cookie cùng origin, `X-CSRF-TOKEN`; Laravel vẫn validate, kiểm tra quyền và chạy transaction như trước.
- Redirect PATCH dùng HTTP 303 để fetch tiếp tục bằng GET; các flash và lỗi đăng nhập được chuyển về giao diện.
- Refresh, URL trực tiếp, quay lại/tiến tới và phân trang đều dùng cùng các route được bảo vệ.

Không có trang PHP riêng kết nối database bên ngoài Laravel và không có API bỏ qua session/phân quyền.

## Theme

`sp_theme`: `light`, `dark`, `system`, mặc định `system`. `theme-init.js` chạy trước CSS; `theme.js` đồng bộ lựa chọn và thay đổi hệ điều hành. CSS variables nằm trong `public/css/app.css`. `sp_sidebar_collapsed` lưu trạng thái sidebar. In vé luôn dùng nền giấy trắng.

## Kiểm thử

```powershell
php artisan test
node scripts/check-frontend.mjs
node --test tests/Frontend/api.test.mjs tests/Frontend/render.test.mjs tests/Frontend/theme.test.mjs
```

Có thể dùng `npm run check` và `npm test` thay cho hai lệnh Node; `package.json` chỉ chứa lệnh kiểm tra và không có dependency. Không cần `npm install`.

Kiểm thử PHP chạy trên SQLite in-memory theo `phpunit.xml`, không dùng database vận hành. Kiểm thử frontend dùng Node, không mở trình duyệt hay gọi mạng thật.

### Kết quả chuyển đổi 05/12/2026

- PHP: 14 test đạt, 173 assertions.
- JavaScript: 21 test đạt, gồm API client, 7 màn HTML, dữ liệu rỗng, escape dữ liệu, phân quyền hiển thị và theme.
- Kiểm tra cú pháp 7 file JavaScript, local imports, asset HTML, ID và CSS variables: đạt.
- Composer validate: đạt. Laravel Pint áp dụng cho các file PHP liên quan.
- Cần xác minh trực quan responsive, bàn phím/focus, máy in và QR trên trình duyệt thực tế; công cụ browser chưa được cấp quyền trong phiên làm việc này.
