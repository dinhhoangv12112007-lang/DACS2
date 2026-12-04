import { ROLE_LABELS, formatCurrency, formatDateTime, PAYMENT_METHOD_LABELS, VEHICLE_TYPE_LABELS } from './format.js';

export function escapeHtml(value = '') {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
export const e = escapeHtml;
export const icon = (name, className = '') => `<svg class="icon ${e(className)}" aria-hidden="true" focusable="false"><use href="/icons.svg#${e(name)}"></use></svg>`;
export const badge = (label, tone = 'muted') => `<span class="badge badge-${e(tone)}">${e(label)}</span>`;
export const canOperate = (payload) => ['admin', 'operator'].includes(payload.auth?.user?.role);
export const button = (label, action, variant = '', extra = '') => `<button type="button" class="btn ${variant ? `btn-${variant}` : ''}" data-action="${e(action)}" ${extra}>${label}</button>`;
export const navLink = (label, href, variant = 'outline') => `<a class="btn btn-${e(variant)}" data-nav href="${e(href)}">${label}</a>`;
export function emptyState(title, description = 'Thử thay đổi từ khóa hoặc xóa bộ lọc để xem thêm kết quả.', name = 'search-x') {
    return `<div class="empty-state">${icon(name)}<strong>${e(title)}</strong><p>${e(description)}</p></div>`;
}
export function card(title, subtitle, content, action = '') {
    return `<section class="card"><div class="card-header"><div><h2>${e(title)}</h2>${subtitle ? `<p>${e(subtitle)}</p>` : ''}</div>${action}</div><div class="card-body">${content}</div></section>`;
}
export function metric(label, value, detail, name, tone = '') {
    return `<section class="card card-padded"><div class="metric-label"><span>${e(label)}</span><span class="metric-icon ${e(tone)}">${icon(name)}</span></div><p class="metric-value number">${e(value)}</p><p class="metric-detail">${e(detail)}</p></section>`;
}
export function table(headers, rows, emptyTitle = 'Không có dữ liệu phù hợp', emptyDescription) {
    return `<div class="table-wrap"><table><thead><tr>${headers.map((header) => `<th${header === 'Thao tác' || header === 'Hóa đơn' ? ' class="actions"' : ''} scope="col">${e(header)}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.join('') : `<tr><td colspan="${headers.length}">${emptyState(emptyTitle, emptyDescription)}</td></tr>`}</tbody></table></div>`;
}
export function localPath(value) {
    try { const url = new URL(value, 'http://localhost'); return url.pathname + url.search + url.hash; }
    catch { return '/'; }
}
export function pagination(page) {
    if (!page?.links || page.last_page <= 1) return '';
    return `<nav class="pagination" aria-label="Phân trang">${page.links.map((link) => {
        const label = String(link.label).replace(/&laquo;\s*Previous/i, 'Trước').replace(/Next\s*&raquo;/i, 'Sau').replace(/&laquo;/g, '«').replace(/&raquo;/g, '»');
        return link.url ? `<a data-nav class="page-link" href="${e(localPath(link.url))}" ${link.active ? 'aria-current="page"' : ''} aria-label="${e(/^\d+$/.test(label) ? `Trang ${label}` : label)}">${e(label)}</a>` : `<span class="page-link" aria-disabled="true">${e(label)}</span>`;
    }).join('')}<span class="muted small">${page.total} kết quả</span></nav>`;
}
export function options(items, value, allLabel = '') {
    const source = allLabel ? { ALL: allLabel, ...items } : items;
    return Object.entries(source).map(([key, text]) => `<option value="${e(key)}" ${String(value) === String(key) ? 'selected' : ''}>${e(text)}</option>`).join('');
}
export function field(name, label, config = {}) {
    const { type = 'text', value = '', required = false, maxLength, choices, placeholder = '', prefix = '', autoComplete = '' } = config;
    const id = prefix + name;
    const attributes = `id="${e(id)}" name="${e(name)}" aria-describedby="${e(id)}-error" ${required ? 'required' : ''}`;
    const control = choices !== undefined
        ? `<select ${attributes}>${choices}</select>`
        : `<input ${attributes} type="${e(type)}" value="${e(value)}" placeholder="${e(placeholder)}" ${maxLength ? `maxlength="${Number(maxLength)}"` : ''} ${autoComplete ? `autocomplete="${e(autoComplete)}"` : ''}>`;
    return `<div class="field"><label for="${e(id)}">${e(label)}${required ? ' *' : ''}</label>${control}<p class="field-error" data-error-field="${e(name)}" id="${e(id)}-error" role="alert" hidden></p></div>`;
}
export function searchForm(filters, label, route) {
    return `<form class="search-form" data-form="search" data-route="${e(route)}">${icon('search')}<input type="search" name="search" value="${e(filters?.search || '')}" aria-label="${e(label)}" placeholder="${e(label)}"></form>`;
}
export const THEME_OPTIONS = { light: ['Sáng', 'sun'], dark: ['Tối', 'moon'], system: ['Theo hệ thống', 'monitor'] };
export function themeSwitcher(mode = 'system') {
    const [label, name] = THEME_OPTIONS[mode] || THEME_OPTIONS.system;
    return `<details class="dropdown theme-menu"><summary aria-label="Chọn giao diện: ${label}" title="Giao diện: ${label}" data-theme-trigger>${icon(name)}</summary><div class="dropdown-panel" role="menu" aria-label="Chọn giao diện">${Object.entries(THEME_OPTIONS).map(([value, [text, svg]]) => `<button type="button" class="menu-item" role="menuitemradio" aria-checked="${mode === value}" data-action="theme" data-theme-option="${value}">${icon(svg)}<span>${text}</span><span data-theme-check ${mode !== value ? 'hidden' : ''}>${icon('check-circle-2')}</span></button>`).join('')}</div></details>`;
}
const GROUPS = [
    ['Không gian làm việc', [
        ['Tổng quan', '/', 'layout-dashboard', null, ['admin', 'operator', 'cashier']],
        ['Sơ đồ bãi đỗ', '/parking-slots', 'parking-square', 'availableSlots', ['admin', 'operator', 'cashier']],
        ['Phương tiện', '/vehicles', 'car', null, ['admin', 'operator', 'cashier']],
    ]],
    ['Quản lý vận hành', [
        ['Xe vào / ra', '/sessions', 'arrow-left-right', 'activeSessions', ['admin', 'operator']],
        ['Thanh toán', '/payments', 'credit-card', 'pendingPayments', ['admin', 'operator', 'cashier']],
    ]],
];
export const navItems = (role) => GROUPS.flatMap(([, items]) => items).filter((item) => item[4].includes(role));
export const brand = () => `<a data-nav href="/" class="brand"><span class="brand-mark">${icon('parking-square')}</span><span class="brand-name">SmartParking<small>Quản lý bãi đỗ xe</small></span></a>`;
export function sidebar(payload, pathname) {
    const user = payload.auth?.user;
    return `<aside class="sidebar" aria-label="Thanh điều hướng">${brand()}<nav class="sidebar-nav" aria-label="Điều hướng chính">${GROUPS.map(([label, items]) => {
        const visible = items.filter((item) => item[4].includes(user?.role));
        if (!visible.length) return '';
        return `<div class="nav-group"><p class="nav-label">${label}</p>${visible.map(([text, href, name, countKey]) => {
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
            const count = Number(payload.navBadges?.[countKey] || 0);
            return `<a data-nav href="${href}" class="nav-link" title="${text}" ${active ? 'aria-current="page"' : ''}>${icon(name)}<span class="nav-text">${text}</span>${count > 0 ? `<span class="nav-count">${count}</span>` : ''}</a>`;
        }).join('')}</div>`;
    }).join('')}</nav><div class="sidebar-footer"><div class="sidebar-role">${icon('shield-check')}<span><strong class="small">${e(ROLE_LABELS[user?.role] || user?.role)}</strong><small class="muted" style="display:block">Không gian nội bộ</small></span></div></div></aside>`;
}
export function layout(payload, page, pathname, mode) {
    const user = payload.auth.user;
    const pending = Number(payload.navBadges?.pendingPayments || 0);
    const parent = navItems(user.role).find((item) => item[1] !== '/' && pathname.startsWith(item[1]));
    const child = parent && parent[1] !== pathname;
    return `<div class="app-shell">${sidebar(payload, pathname)}<div class="workspace"><header class="header"><div class="header-left">${button(icon('panel-left-close'), 'sidebar', 'ghost btn-icon desktop-only', 'title="Thu gọn/mở rộng thanh điều hướng" aria-label="Thu gọn/mở rộng thanh điều hướng" aria-expanded="true" data-sidebar-trigger')}${button(icon('menu'), 'mobile-nav', 'ghost btn-icon mobile-only', 'aria-label="Mở menu điều hướng" title="Mở menu điều hướng"')}<nav class="breadcrumb" aria-label="Breadcrumb"><a data-nav href="/" class="breadcrumb-home">Không gian làm việc</a><span class="breadcrumb-home">${icon('chevron-right')}</span>${child ? `<a class="breadcrumb-parent" data-nav href="${parent[1]}">${e(parent[0])}</a><span class="breadcrumb-parent">${icon('chevron-right')}</span>` : ''}<span class="current" aria-current="page">${e(child ? page.title : parent?.[0] || 'Tổng quan')}</span></nav></div><div class="header-tools">${button(icon('search'), 'command', 'ghost btn-icon', 'title="Tìm nhanh (Ctrl+K)" aria-label="Tìm kiếm nhanh"')}${button(icon('refresh-cw'), 'refresh', 'ghost btn-icon refresh-button', 'title="Làm mới dữ liệu" aria-label="Làm mới dữ liệu"')}${themeSwitcher(mode)}<details class="dropdown"><summary title="Thông báo vận hành" aria-label="Thông báo: ${pending} phiên chờ thanh toán">${icon('bell')}${pending ? '<span class="notification-dot"></span>' : ''}</summary><div class="dropdown-panel"><div class="menu-section strong">Thông báo vận hành</div><a data-nav href="/payments" class="menu-item">${icon('credit-card')}<span>${pending ? `${pending} phiên chờ thu tiền` : 'Không có khoản thu đang chờ'}<small class="muted" style="display:block">Xem chi tiết tại quầy thanh toán</small></span></a></div></details><span class="header-divider"></span><details class="dropdown"><summary title="Tài khoản" aria-label="Mở menu tài khoản"><span class="avatar">${e(user.name.slice(0, 2).toUpperCase())}</span><span class="user-name">${e(user.name)}</span><span class="account-chevron">${icon('chevron-down')}</span></summary><div class="dropdown-panel"><div class="menu-section"><p class="strong">${e(user.name)}</p><p class="small muted">${e(user.email)}</p><p class="small primary-text">${e(ROLE_LABELS[user.role] || user.role)}</p></div>${button(`${icon('log-out')} Đăng xuất`, 'logout', 'ghost btn-block')}</div></details></div></header><main class="content" id="main-content" tabindex="-1"><div class="page-heading"><div><h1>${e(page.title)}</h1><p>${e(page.subtitle)}</p></div><div class="page-actions">${page.actions || ''}</div></div><div class="page-content" id="page-content">${page.html}</div><footer class="footer"><span>SmartParking</span><span>Quản lý bãi đỗ xe</span></footer></main></div></div>`;
}
export function login(mode = 'system') {
    return `<div class="login-layout"><aside class="login-aside">${brand()}<div class="login-story"><div class="login-illustration" aria-hidden="true"><svg viewBox="0 0 360 180" fill="none"><path d="M28 136H332M28 44H332M82 44V88M136 44V88M190 44V88M244 44V88M298 44V88M82 136V110M136 136V110M190 136V110M244 136V110M298 136V110" stroke="var(--border)" stroke-width="2"/><path d="M30 100H328" stroke="var(--muted-foreground)" stroke-dasharray="7 9"/><rect x="147" y="53" width="32" height="50" rx="9" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="2"/><rect x="152" y="63" width="22" height="14" rx="4" fill="var(--primary)" opacity=".6"/></svg></div><h2>Vận hành thông suốt.<br>Quản lý trong tầm tay.</h2><p>Một không gian làm việc cho chỗ đỗ, xe vào ra và thanh toán mỗi ngày.</p><div class="feature-list"><div class="row">${icon('car')}Theo dõi vị trí đỗ trực quan</div><div class="row">${icon('arrow-left-right')}Xử lý xe vào, xe ra tại một nơi</div><div class="row">${icon('shield-check')}Truy cập theo đúng vai trò công việc</div></div></div><p class="small muted">SmartParking · Không gian vận hành nội bộ</p></aside><main class="login-main" id="main-content" tabindex="-1"><header class="login-header">${brand()}${themeSwitcher(mode)}</header><div class="login-center"><section class="login-form"><span class="login-lock">${icon('lock-keyhole')}</span><h1>Chào mừng trở lại</h1><p class="login-intro">Đăng nhập bằng tài khoản nhân viên để bắt đầu ca làm việc.</p><form data-form="login" action="/login" method="post"><div class="form-error" data-form-error role="alert" hidden></div>${field('email', 'Địa chỉ email', { type: 'email', required: true, placeholder: 'ban@parking.local', autoComplete: 'username' })}<div class="field"><label for="password">Mật khẩu *</label><div class="input-icon password-input"><input id="password" name="password" type="password" placeholder="Nhập mật khẩu của bạn" autocomplete="current-password" required aria-describedby="password-error">${button(icon('eye'), 'password', 'ghost btn-icon', 'aria-label="Hiển thị mật khẩu" title="Hiển thị mật khẩu" aria-pressed="false"')}</div><p id="password-error" class="field-error" data-error-field="password" role="alert" hidden></p></div><label class="checkbox-label"><input type="checkbox" name="remember" value="1">Ghi nhớ đăng nhập</label><button type="submit" class="btn btn-block">Đăng nhập ${icon('arrow-right')}</button></form><details class="demo-accounts"><summary>Tài khoản dùng thử có sẵn</summary><p class="muted">Điền nhanh tài khoản demo. Mật khẩu: <code>Parking@123</code></p><div class="demo-buttons">${[['Quản trị', 'admin'], ['Vận hành', 'operator'], ['Thu ngân', 'cashier']].map(([label, role]) => button(label, 'demo', 'outline btn-small', `data-email="${role}@parking.local"`)).join('')}</div></details></section></div><footer class="login-footer">SmartParking · Hệ thống quản lý bãi đỗ xe</footer></main></div>`;
}
export function ticket(data, receipt = false) {
    const row = (label, value) => `<div class="paper-row"><span>${label}</span><strong>${e(value)}</strong></div>`;
    return `<div class="paper" id="printable-ticket"><div class="paper-heading"><strong>SMART PARKING</strong><p>Hệ thống quản lý bãi đỗ xe</p><strong>${receipt ? 'BIÊN LAI THANH TOÁN' : 'VÉ GỬI XE'}</strong></div>${row('Mã phiên', `#${String(data.sessionId).padStart(6, '0')}`)}${row('Biển số', data.plateNumber)}${row('Loại xe', VEHICLE_TYPE_LABELS[data.vehicleType] || data.vehicleType || '—')}${row('Vị trí', data.slotCode || '—')}${row('Giờ vào', formatDateTime(data.entryAt))}${receipt ? `${row('Giờ ra', formatDateTime(data.exitAt))}${row('Hình thức', PAYMENT_METHOD_LABELS[data.method] || data.method)}${data.cashierName ? row('Thu ngân', data.cashierName) : ''}<div class="paper-row paper-total"><span>TỔNG THU</span><span>${e(formatCurrency(data.amount))}</span></div>` : '<p style="text-align:center;margin-top:16px">Vui lòng giữ phiếu để đối chiếu khi ra bãi.</p>'}</div>`;
}
