import { createThemeStore } from './theme.js';
import { createApi, RequestError } from './api.js';
import { e, icon, button, canOperate, sidebar, layout, login, ticket, THEME_OPTIONS, navItems } from './components.js';
import { renderPage, entryForm, sessionDetails } from './pages.js';
import { formatCurrency, formatDuration, SLOT_STATUS_LABELS, VEHICLE_TYPE_LABELS } from './format.js';

const app = document.querySelector('#app');
const theme = createThemeStore(window, document.documentElement);
const state = { payload: null, draft: {}, methods: {}, autoRefresh: false, busy: false, loading: false };
let api;
let activeGet;
let toastTimer;

function updateThemeControls() {
    const { mode } = theme.getSnapshot();
    const [label, name] = THEME_OPTIONS[mode];
    document.querySelectorAll('[data-theme-trigger]').forEach((trigger) => {
        trigger.setAttribute('aria-label', `Chọn giao diện: ${label}`);
        trigger.title = `Giao diện: ${label}`;
        trigger.innerHTML = icon(name);
    });
    document.querySelectorAll('[data-theme-option]').forEach((item) => {
        const selected = item.dataset.themeOption === mode;
        item.setAttribute('aria-checked', String(selected));
        item.querySelector('[data-theme-check]').hidden = !selected;
    });
}
function updateSidebar() {
    const collapsed = document.documentElement.dataset.sidebar === 'collapsed';
    document.querySelectorAll('[data-sidebar-trigger]').forEach((trigger) => {
        trigger.setAttribute('aria-expanded', String(!collapsed));
        trigger.innerHTML = icon(collapsed ? 'panel-left-open' : 'panel-left-close');
    });
}
function notify(message, error = false) {
    if (!message) return;
    const region = document.querySelector('#toast-region');
    region.innerHTML = `<div class="toast ${error ? 'error' : ''}" role="${error ? 'alert' : 'status'}">${icon(error ? 'alert-triangle' : 'check-circle-2')}<p></p><button type="button" data-action="close-toast" aria-label="Đóng thông báo">${icon('x')}</button></div>`;
    region.querySelector('p').textContent = message;
    clearTimeout(toastTimer);
    if (!error) toastTimer = setTimeout(() => { region.innerHTML = ''; }, 6500);
}
function closeDialogs() {
    document.querySelectorAll('dialog').forEach((dialog) => {
        if (dialog.open) dialog.close();
        dialog.replaceChildren();
    });
}
function draw({ focus = false } = {}) {
    const payload = state.payload;
    const mode = theme.getSnapshot().mode;
    if (payload.page === 'Auth/Login') {
        document.title = 'Đăng nhập - SmartParking';
        app.innerHTML = login(mode);
    } else {
        const page = renderPage(payload, state);
        document.title = `${page.title} - SmartParking`;
        app.innerHTML = layout(payload, page, window.location.pathname, mode);
    }
    document.querySelector('meta[name="csrf-token"]').content = payload.csrfToken;
    updateSidebar();
    if (focus) document.querySelector('#main-content')?.focus({ preventScroll: true });
}
function commit(result, { historyMode = 'push', preserveScroll = false, focus = true } = {}) {
    const changed = result.url !== window.location.pathname + window.location.search;
    if (historyMode === 'push' && changed) {
        history.replaceState({ scrollY: window.scrollY }, '', window.location.href);
        history.pushState({ scrollY: 0 }, '', result.url);
    } else if (historyMode === 'replace' || (historyMode === 'none' && changed)) {
        history.replaceState({ scrollY: window.scrollY }, '', result.url);
    }
    closeDialogs();
    if (state.payload?.auth?.user?.id !== result.payload.auth?.user?.id) {
        state.draft = {}; state.methods = {}; state.autoRefresh = false;
    }
    state.payload = result.payload;
    api.setToken(result.payload.csrfToken);
    draw({ focus });
    if (!preserveScroll) window.scrollTo(0, 0);
    notify(result.payload.flash?.success);
}
function setLoading(show) {
    const content = document.querySelector('#page-content');
    document.querySelectorAll('.loading-overlay').forEach((node) => node.remove());
    if (!content) return;
    content.setAttribute('aria-busy', String(show));
    [...content.children].forEach((node) => { node.inert = show; });
    if (show) {
        const skeleton = document.createElement('div');
        skeleton.className = 'loading-overlay';
        skeleton.setAttribute('role', 'status');
        skeleton.innerHTML = '<span class="sr-only">Đang tải dữ liệu…</span><div class="metrics">' + '<div class="card card-padded skeleton-card"><div class="skeleton"></div></div>'.repeat(4) + '</div><div class="card card-padded">' + '<div class="skeleton skeleton-row"></div>'.repeat(4) + '</div>';
        content.append(skeleton);
    }
}
async function navigate(path, settings = {}) {
    if (state.busy) {
        state.queuedNavigation?.resolve();
        return new Promise((resolve) => { state.queuedNavigation = { path, settings, resolve }; });
    }
    activeGet?.abort();
    const controller = new AbortController();
    activeGet = controller;
    state.loading = true;
    const timer = setTimeout(() => setLoading(true), 200);
    try {
        const result = await api.request(path, { signal: controller.signal });
        if (!controller.signal.aborted) commit(result, settings);
    } catch (error) {
        if (error.name !== 'AbortError') handleError(error);
    } finally {
        clearTimeout(timer);
        if (activeGet === controller) {
            state.loading = false;
            activeGet = null;
            setLoading(false);
        }
    }
}
function showErrors(form, errors, message) {
    if (!form) { notify(message, true); return; }
    form.querySelectorAll('[data-error-field]').forEach((item) => { item.hidden = true; item.textContent = ''; });
    form.querySelectorAll('[aria-invalid]').forEach((item) => item.removeAttribute('aria-invalid'));
    for (const [name, messages] of Object.entries(errors || {})) {
        const text = Array.isArray(messages) ? messages[0] : messages;
        [...form.querySelectorAll('[data-error-field]')].filter((item) => item.dataset.errorField === name).forEach((item) => { item.textContent = text; item.hidden = false; });
        const input = form.elements.namedItem(name);
        input?.setAttribute?.('aria-invalid', 'true');
    }
    const summary = form.querySelector('[data-form-error]');
    if (summary) { summary.textContent = message; summary.hidden = false; }
    const invalid = form.querySelector('[aria-invalid="true"]:not([type="hidden"])');
    invalid?.focus();
}
function handleError(error, form) {
    if (error instanceof RequestError && error.status === 401 && state.payload?.auth?.user) {
        window.location.assign('/login');
        return;
    }
    if (error instanceof RequestError && error.status === 422 && form) showErrors(form, error.errors, error.message);
    else if (form) showErrors(form, {}, error.message || 'Không thể xử lý yêu cầu. Vui lòng thử lại.');
    else notify(error.message || 'Không thể xử lý yêu cầu. Vui lòng thử lại.', true);
}
async function mutate(path, data = {}, { method = 'POST', form, trigger, success } = {}) {
    if (state.busy || state.loading) return;
    state.busy = true;
    const controls = [...document.querySelectorAll('button')].map((node) => [node, node.disabled]);
    controls.forEach(([node]) => { node.disabled = true; });
    const submit = trigger || form?.querySelector('[type="submit"]');
    const oldLabel = submit?.innerHTML;
    if (submit) submit.innerHTML = `${icon('refresh-cw', 'spinning')} Đang xử lý…`;
    form?.setAttribute('aria-busy', 'true');
    try {
        const result = await api.request(path, { method, data });
        success?.(result);
        commit(result, { preserveScroll: window.location.pathname === new URL(result.url, location.origin).pathname });
    } catch (error) { handleError(error, form); }
    finally {
        state.busy = false;
        controls.forEach(([node, previous]) => { node.disabled = previous; });
        if (submit && oldLabel !== undefined) submit.innerHTML = oldLabel;
        form?.setAttribute('aria-busy', 'false');
        const queued = state.queuedNavigation;
        state.queuedNavigation = null;
        if (queued) void navigate(queued.path, queued.settings).then(queued.resolve);
    }
}
function modal(id, title, description, body, footer = '') {
    const dialog = document.getElementById(id);
    const titleId = id === 'confirm-dialog' ? 'confirm-title' : id === 'print-dialog' ? 'print-title' : id === 'command-dialog' ? 'command-title' : 'modal-title';
    const descriptionId = `${titleId}-description`;
    dialog.innerHTML = `<div class="modal-heading"><div><h2 id="${titleId}">${e(title)}</h2>${description ? `<p id="${descriptionId}">${e(description)}</p>` : ''}</div>${button(icon('x'), 'close-dialog', 'ghost btn-icon', 'aria-label="Đóng hộp thoại" title="Đóng"')}</div>${body}${footer ? `<div class="modal-actions">${footer}</div>` : ''}`;
    if (description) dialog.setAttribute('aria-describedby', descriptionId);
    else dialog.removeAttribute('aria-describedby');
    if (!dialog.open) dialog.showModal();
    return dialog;
}
function findSession(id) {
    const d = state.payload.data;
    return d.sessions?.data?.find((session) => session.id === id) || (d.session?.id === id ? d.session : null);
}
function findSlot(id) { return state.payload.data.slots?.find((slot) => slot.id === id); }
function openSlot(id) {
    const slot = findSlot(id);
    if (!slot) return;
    let body = '';
    if (slot.active_session) {
        const session = { ...slot.active_session, slot };
        body += sessionDetails(session, session.estimated_fee);
        body += `<p class="small muted" style="margin-top:12px">Khách: ${e(session.vehicle.owner_name || 'Khách vãng lai')}${session.vehicle.phone ? ` · ${e(session.vehicle.phone)}` : ''}</p><div class="modal-actions split">${button(`${icon('printer')}In vé xe`, 'print-slot-ticket', 'outline btn-small', `data-id="${id}"`)}${canOperate(state.payload) ? `<div class="chips">${button('Hủy phiên', 'cancel', 'ghost btn-small', `data-id="${session.id}"`)}${button('Mất vé', 'lost-ticket', 'danger btn-small', `data-id="${session.id}"`)}${button('Xe ra & tính phí', 'exit', 'warning btn-small', `data-id="${session.id}"`)}</div>` : ''}</div>`;
    } else if (canOperate(state.payload)) {
        if (slot.status === 'AVAILABLE') body += entryForm([], {}, 'quick-', slot);
        if (slot.status !== 'OCCUPIED') body += `<form data-form="slot-status" data-id="${id}" style="margin-top:24px;padding-top:20px;border-top:1px solid var(--border)"><div class="form-error" data-form-error role="alert" hidden></div><h3 class="small muted" style="margin-bottom:12px">Trạng thái vận hành của ô đỗ</h3><div class="field"><label class="sr-only" for="slot-status">Trạng thái</label><select id="slot-status" name="status">${['AVAILABLE', 'RESERVED', 'MAINTENANCE', 'BLOCKED'].map((status) => `<option value="${status}" ${slot.status === status ? 'selected' : ''}>${e(SLOT_STATUS_LABELS[status])}</option>`).join('')}</select><p class="field-error" data-error-field="status" hidden></p></div><button type="submit" class="btn btn-secondary btn-block">Lưu trạng thái</button></form>`;
        else body += '<p class="muted">Không tìm thấy phiên đang gửi cho vị trí này. Vui lòng làm mới dữ liệu.</p>';
    } else body = '<p class="muted">Tài khoản thu ngân có quyền xem thông tin vị trí đỗ.</p>';
    const dialog = modal('app-dialog', `Vị trí ${slot.code} · ${SLOT_STATUS_LABELS[slot.status]}`, `${slot.lot_name || ''} · Tầng ${slot.floor} · Khu ${slot.zone} · ${VEHICLE_TYPE_LABELS[slot.vehicle_type]}`, body);
    dialog.querySelector('input[name="plate_number"]')?.focus();
}
function openSession(id) {
    const session = findSession(id);
    if (!session || session.status !== 'ACTIVE') return;
    const surcharge = state.payload.data.lostTicketSurcharge || 50000;
    modal('app-dialog', 'Xác nhận xử lý xe ra bãi', `Kiểm tra thông tin trước khi giải phóng vị trí ${session.slot?.code}.`, sessionDetails(session, session.fee, surcharge), `${button(`${icon('trash-2')}Hủy phiên`, 'cancel', 'ghost btn-small', `data-id="${id}"`)}${button(`${icon('alert-triangle')}Mất vé`, 'lost-ticket', 'danger btn-small', `data-id="${id}"`)}${button('Xác nhận xe ra', 'exit', 'warning btn-small', `data-id="${id}"`)}`);
}
function sessionData(id) {
    const session = findSession(id);
    if (session) return session;
    const slot = state.payload.data.slots?.find((item) => item.active_session?.id === id);
    return slot ? { ...slot.active_session, slot } : null;
}
function confirmSession(id, action) {
    if (!canOperate(state.payload)) return;
    const session = sessionData(id);
    if (!session) return;
    const cancel = action === 'cancel';
    const surcharge = state.payload.data.lostTicketSurcharge || 50000;
    const description = cancel ? `Phiên xe ${session.vehicle?.plate_number} sẽ có phí 0 VNĐ và giải phóng vị trí đỗ.` : `Xe ${session.vehicle?.plate_number} sẽ ra bãi và tính thêm ${formatCurrency(surcharge)} phụ thu mất vé.`;
    modal('confirm-dialog', cancel ? 'Hủy phiên gửi xe?' : 'Xác nhận mất vé?', description, '', `${button('Quay lại', 'close-dialog', 'outline', 'autofocus')}${button(cancel ? 'Xác nhận hủy phiên' : 'Xác nhận mất vé', 'confirm-session', 'danger', `data-id="${id}" data-operation="${action}"`)}`);
}
function printTicket(session) {
    if (!session) return;
    const data = { sessionId: session.id, plateNumber: session.vehicle?.plate_number, vehicleType: session.vehicle?.vehicle_type, slotCode: session.slot?.code, entryAt: session.entry_at };
    modal('print-dialog', 'Phiếu gửi xe (khổ K80)', 'Xem trước phiếu in nhiệt.', ticket(data), `${button('Đóng', 'close-dialog', 'outline')}${button(`${icon('printer')}In ngay`, 'print')}`);
}
function printReceipt(id) {
    const payment = state.payload.data.payments?.data?.find((item) => item.id === id);
    if (!payment) return;
    const data = { sessionId: payment.parking_session_id, plateNumber: payment.session?.vehicle?.plate_number, vehicleType: payment.session?.vehicle?.vehicle_type, slotCode: payment.session?.slot?.code, entryAt: payment.session?.entry_at, exitAt: payment.session?.exit_at, amount: payment.amount, method: payment.method, cashierName: payment.user?.name };
    modal('print-dialog', 'Biên lai thanh toán', 'Xem trước biên lai in nhiệt.', ticket(data, true), `${button('Đóng', 'close-dialog', 'outline')}${button(`${icon('printer')}In ngay`, 'print')}`);
}
function openQr(id) {
    const session = state.payload.data.sessions?.data?.find((item) => item.id === id);
    if (!session) return;
    const url = `https://img.vietqr.io/image/VCB-1012345678-compact2.png?amount=${Number(session.fee)}&addInfo=${encodeURIComponent(`PARKING ${session.vehicle?.plate_number || session.id}`)}&accountName=SMART%20PARKING`;
    modal('app-dialog', 'Quét mã VietQR chuyển khoản', `Phí gửi xe ${session.vehicle?.plate_number}. Xác nhận sau khi đã đối chiếu khoản thu.`, `<div class="qr-preview"><img src="${e(url)}" alt="VietQR chuyển khoản phí gửi xe" width="200" height="200" data-qr-image><p class="qr-error" role="alert" hidden>Không tải được mã QR. Kiểm tra kết nối rồi mở lại để thử lại.</p></div><p class="strong danger-text money" style="font-size:22px;text-align:center">${e(formatCurrency(session.fee))}</p><p class="small muted" style="text-align:center;margin-top:8px">Nội dung: PARKING ${e(session.vehicle?.plate_number)}</p>`, `${button('Đóng', 'close-dialog', 'outline')}${button('Đã nhận chuyển khoản', 'pay', 'success', `data-id="${id}" data-method="BANK_TRANSFER"`)}`);
}
function openCommand() {
    modal('command-dialog', 'Tìm kiếm nhanh & điều hướng', 'Nhập biển số hoặc tên chức năng. Dùng Tab hoặc phím mũi tên để chọn.', '<form data-form="command"><div class="field"><label class="sr-only" for="command-query">Tìm kiếm nhanh</label><input id="command-query" name="query" type="search" placeholder="Nhập biển số xe hoặc tên màn hình…" autocomplete="off"></div></form><div id="command-results"></div>');
    updateCommands('');
    document.querySelector('#command-query').focus();
}
function updateCommands(query) {
    const trimmed = query.trim();
    const role = state.payload.auth?.user?.role;
    const commands = navItems(role).filter(([name]) => !trimmed || name.toLocaleLowerCase('vi').includes(trimmed.toLocaleLowerCase('vi')));
    const quick = trimmed ? `<p class="small muted" style="padding:8px">Tra cứu ${e(trimmed.toUpperCase())}</p><a data-nav class="menu-item" href="/parking-slots?search=${encodeURIComponent(trimmed)}">${icon('parking-square')}Tìm trên sơ đồ bãi đỗ</a>${canOperate(state.payload) ? `<a data-nav class="menu-item" href="/sessions?search=${encodeURIComponent(trimmed)}">${icon('arrow-left-right')}Tìm trong phiên gửi xe</a>` : ''}<a data-nav class="menu-item" href="/vehicles?search=${encodeURIComponent(trimmed)}">${icon('car')}Tìm phương tiện</a>` : '';
    document.querySelector('#command-results').innerHTML = quick + '<p class="small muted" style="padding:8px">Điều hướng nhanh</p>' + commands.map(([name, href, svg]) => `<a data-nav class="menu-item" href="${href}">${icon(svg)}${e(name)}</a>`).join('') + (!commands.length ? '<p class="small muted" style="padding:12px">Không có màn hình khớp với từ khóa.</p>' : '');
}
function applyFilter(name, value, route = window.location.pathname) {
    const params = new URLSearchParams(window.location.search);
    ['page', 'pending_page', 'history_page'].forEach((key) => params.delete(key));
    if (!value || value === 'ALL') params.delete(name); else params.set(name, value);
    const search = params.toString();
    return navigate(route + (search ? `?${search}` : ''), { historyMode: 'replace', preserveScroll: true, focus: false });
}
function replaceEntryType(type) {
    const form = document.querySelector('#page-content form[data-form="entry"]');
    if (!form) return;
    state.draft = { ...Object.fromEntries(new FormData(form)), vehicle_type: type, slot_id: '' };
    form.outerHTML = entryForm(state.payload.data.availableSlots, state.draft);
    document.querySelector(`[data-action="vehicle-type"][data-type="${type}"]`)?.focus();
}
async function onAction(target) {
    const action = target.dataset.action;
    const id = Number(target.dataset.id);
    if (action === 'reload') { window.location.reload(); return; }
    if (action === 'close-toast') { document.querySelector('#toast-region').innerHTML = ''; return; }
    if (state.busy) return;
    switch (action) {
        case 'theme': {
            const dropdown = target.closest('details');
            theme.setTheme(target.dataset.themeOption);
            dropdown.open = false;
            dropdown.querySelector('summary').focus();
            break;
        }
        case 'sidebar': {
            const collapsed = document.documentElement.dataset.sidebar !== 'collapsed';
            document.documentElement.dataset.sidebar = collapsed ? 'collapsed' : 'expanded';
            try { localStorage.setItem('sp_sidebar_collapsed', collapsed ? '1' : '0'); } catch { /* Optional storage. */ }
            updateSidebar(); break;
        }
        case 'mobile-nav': {
            const dialog = document.querySelector('#nav-dialog');
            dialog.innerHTML = button(icon('x'), 'close-dialog', 'ghost btn-icon drawer-close', 'aria-label="Đóng menu"') + sidebar(state.payload, location.pathname);
            dialog.showModal(); break;
        }
        case 'refresh': await navigate(location.pathname + location.search, { historyMode: 'none', preserveScroll: true }); break;
        case 'auto-refresh': state.autoRefresh = !state.autoRefresh; target.setAttribute('aria-pressed', String(state.autoRefresh)); target.innerHTML = icon('refresh-cw') + (state.autoRefresh ? 'Tự cập nhật: bật' : 'Tự cập nhật'); break;
        case 'command': openCommand(); break;
        case 'logout': await mutate('/logout', {}, { trigger: target }); break;
        case 'close-dialog': target.closest('dialog').close(); break;
        case 'password': {
            const input = document.querySelector('#password');
            const visible = input.type === 'password';
            input.type = visible ? 'text' : 'password';
            target.innerHTML = icon(visible ? 'eye-off' : 'eye');
            target.setAttribute('aria-label', visible ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu');
            target.setAttribute('aria-pressed', String(visible)); break;
        }
        case 'demo': document.querySelector('#email').value = target.dataset.email; document.querySelector('#password').value = 'Parking@123'; break;
        case 'filter': await applyFilter(target.dataset.filter, target.dataset.value); break;
        case 'vehicle-type': replaceEntryType(target.dataset.type); break;
        case 'slot': openSlot(id); break;
        case 'session': openSession(id); break;
        case 'cancel': case 'lost-ticket': confirmSession(id, action); break;
        case 'confirm-session': await mutate(`/sessions/${id}/${target.dataset.operation}`, {}, { trigger: target }); break;
        case 'exit': await mutate(`/sessions/${id}/exit`, {}, { trigger: target }); break;
        case 'print-ticket': printTicket(findSession(id)); break;
        case 'print-slot-ticket': { const slot = findSlot(id); printTicket(slot ? { ...slot.active_session, slot } : null); break; }
        case 'receipt': printReceipt(id); break;
        case 'print': window.print(); break;
        case 'qr': openQr(id); break;
        case 'pay': {
            const method = target.dataset.method || state.methods[id] || 'CASH';
            await mutate(`/payments/${id}`, { method }, { trigger: target }); break;
        }
    }
}

document.addEventListener('click', (event) => {
    const navigation = event.target.closest('a[data-nav]');
    if (navigation && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        if (state.busy) return;
        const url = new URL(navigation.href, location.origin);
        if (url.origin === location.origin) {
            closeDialogs();
            void navigate(url.pathname + url.search);
        }
        return;
    }
    const target = event.target.closest('[data-action]');
    if (target) void onAction(target).catch((error) => handleError(error));
    const dialog = event.target.closest('dialog');
    if (dialog && event.target === dialog && !state.busy) {
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    }
});
document.addEventListener('submit', (event) => {
    const form = event.target.closest('form[data-form]');
    if (!form) return;
    event.preventDefault();
    if (state.busy) return;
    const data = Object.fromEntries(new FormData(form));
    switch (form.dataset.form) {
        case 'search': void applyFilter('search', (data.search || '').trim(), form.dataset.route); break;
        case 'command': {
            const first = document.querySelector('#command-results a[data-nav]');
            if (first) { closeDialogs(); void navigate(first.getAttribute('href')); }
            break;
        }
        case 'login': void mutate('/login', { ...data, remember: Boolean(data.remember) }, { form }); break;
        case 'entry': void mutate('/sessions/entry', data, { form, success: () => { state.draft = { vehicle_type: data.vehicle_type }; } }); break;
        case 'slot-status': void mutate(`/parking-slots/${form.dataset.id}/status`, data, { method: 'PATCH', form }); break;
    }
});
document.addEventListener('input', (event) => {
    if (event.target.id === 'command-query') { updateCommands(event.target.value); return; }
    const form = event.target.closest('form[data-form="entry"]');
    if (event.target.name === 'plate_number') event.target.value = event.target.value.toUpperCase();
    if (form && !form.hasAttribute('data-quick-entry')) state.draft = Object.fromEntries(new FormData(form));
});
document.addEventListener('change', (event) => {
    const target = event.target;
    if (target.matches('select[data-filter]')) void applyFilter(target.dataset.filter, target.value);
    if (target.hasAttribute('data-payment-method')) {
        state.methods[target.dataset.paymentMethod] = target.value;
        document.querySelector(`[data-qr-button="${target.dataset.paymentMethod}"]`).hidden = target.value !== 'BANK_TRANSFER';
    }
});
document.addEventListener('error', (event) => {
    if (event.target.matches?.('[data-qr-image]')) { event.target.hidden = true; event.target.nextElementSibling.hidden = false; }
}, true);
document.addEventListener('pointerdown', (event) => {
    document.querySelectorAll('details.dropdown[open]').forEach((item) => { if (!item.contains(event.target)) item.open = false; });
});
document.addEventListener('focusout', (event) => {
    const dropdown = event.target.closest?.('details.dropdown');
    if (dropdown && !dropdown.contains(event.relatedTarget)) dropdown.open = false;
});
document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && state.payload?.auth?.user) { event.preventDefault(); if (!state.busy) { const dialog = document.querySelector('#command-dialog'); if (dialog.open) dialog.close(); else openCommand(); } }
    if (event.key === 'F2') { const input = document.querySelector('#page-content form[data-form="entry"] input[name="plate_number"]'); if (input) { event.preventDefault(); input.focus(); } }
    if (event.key === 'Escape') {
        const open = document.querySelectorAll('details.dropdown[open]');
        if (open.length) { event.preventDefault(); open.forEach((item) => { item.open = false; item.querySelector('summary').focus(); }); }
    }
    const menu = event.target.closest?.('[role="menu"]') || (event.target.id === 'command-query' || event.target.closest?.('#command-results') ? document.querySelector('#command-dialog') : null);
    if (menu && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        const items = [...menu.querySelectorAll('[role="menuitemradio"], #command-results a')];
        const index = items.indexOf(document.activeElement);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items[next]?.focus();
    }
});
document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('cancel', (event) => { if (state.busy) event.preventDefault(); });
});
window.addEventListener('popstate', (event) => {
    void navigate(location.pathname + location.search, { historyMode: 'none', preserveScroll: true }).then(() => window.scrollTo(0, event.state?.scrollY || 0));
});
try {
    state.payload = JSON.parse(document.querySelector('#page-data').textContent);
    api = createApi({ origin: location.origin, csrfToken: state.payload.csrfToken });
    theme.subscribe(updateThemeControls);
    history.replaceState({ scrollY: window.scrollY }, '', location.href);
    draw();
    if (Object.keys(state.payload.errors || {}).length) showErrors(document.querySelector('form[data-form]'), state.payload.errors, 'Vui lòng kiểm tra thông tin đã nhập.');
    notify(state.payload.flash?.error || state.payload.flash?.success, Boolean(state.payload.flash?.error));
    requestAnimationFrame(() => document.documentElement.classList.add('theme-ready'));
    setInterval(() => {
        document.querySelectorAll('[data-duration-entry]').forEach((node) => { node.textContent = formatDuration(node.dataset.durationEntry, node.dataset.durationExit || null); });
        if (state.autoRefresh && state.payload.page === 'Dashboard/Index' && !document.hidden && !state.busy && !state.loading && !document.querySelector('dialog[open]')) {
            void navigate(location.pathname + location.search, { historyMode: 'none', preserveScroll: true, focus: false });
        }
    }, 30000);
} catch (error) {
    app.innerHTML = `<main class="boot-state"><h1>Không thể mở giao diện</h1><p>${e(error.message)}</p>${button('Tải lại trang', 'reload')}</main>`;
    console.error(error);
}
