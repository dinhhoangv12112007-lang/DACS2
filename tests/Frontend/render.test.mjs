import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderPage, entryForm } from '../../public/js/pages.js';
import { layout, login, ticket, escapeHtml, pagination, navItems } from '../../public/js/components.js';

const shared = (role = 'admin') => ({ auth: { user: { id: 1, name: 'Nhân viên kiểm thử', email: 'test@parking.local', role } }, flash: {}, navBadges: { availableSlots: 1, activeSessions: 1, pendingPayments: 0 } });
const page = { data: [], total: 0, last_page: 1, links: [] };
const vehicle = { plate_number: 'TEST-001', vehicle_type: 'CAR', owner_name: 'Kiểm thử', phone: '' };
const session = { id: 1, entry_at: '2026-12-04T08:00:00Z', duration_hours: 1, fee: 10000, status: 'ACTIVE', vehicle, slot: { id: 1, code: 'TEST-01', floor: '1', zone: 'A' } };
const stats = { totalSlots: 1, occupied: 1, available: 0, reserved: 0, maintenance: 0, activeSessions: 1, vehicleCount: 1, todayRevenue: 0, todayCash: 0, todayTransfer: 0, todayPaymentsCount: 0, pendingPaymentsCount: 0 };
const fixtures = {
    'Dashboard/Index': { stats, typeBreakdown: [{ vehicle_type: 'CAR', status: 'OCCUPIED', total: 1 }], revenueChart: [{ label: '04/12', amount: 0 }], recentSessions: [session] },
    'ParkingSlots/Index': { slots: [{ ...session.slot, status: 'OCCUPIED', vehicle_type: 'CAR', active_session: { ...session, estimated_fee: 10000 } }], floors: ['1'], summary: { total: 1, occupied: 1, available: 0, reserved: 0, maintenance: 0 }, filters: {} },
    'Sessions/Index': { sessions: { ...page, total: 1, data: [session] }, availableSlots: [], filters: {}, lostTicketSurcharge: 50000 },
    'Sessions/Exit': { session, fee: 10000, lostTicketSurcharge: 50000 },
    'Payments/Index': { sessions: page, payments: page, summary: { pendingCount: 0, pendingAmount: 0, todayTotal: 0, todayCash: 0, todayTransfer: 0 }, filters: {} },
    'Vehicles/Index': { vehicles: { ...page, total: 1, data: [{ id: 1, ...vehicle, sessions_count: 1, sessions: [session] }] }, filters: {} },
};
for (const mode of ['light', 'dark', 'system']) {
    test(`all seven screens render plain HTML in ${mode} mode`, () => {
        const loginHtml = login(mode);
        assert.equal((loginHtml.match(/<h1\b/g) || []).length, 1);
        assert.ok(loginHtml.includes('data-form="login"'));
        for (const [name, data] of Object.entries(fixtures)) {
            const payload = { ...shared(), page: name, data };
            const view = renderPage(payload, {});
            const html = layout(payload, view, '/', mode);
            assert.equal((html.match(/<h1\b/g) || []).length, 1, name);
            assert.ok(html.includes('SmartParking'));
            assert.ok(html.includes('Chọn giao diện'));
            assert.ok(html.includes(`data-theme-option="${mode}"`));
            assert.ok(!html.includes('undefined'), name);
        }
    });
}
test('cashier navigation excludes gate operations while preserving payment and map access', () => {
    const payload = { ...shared('cashier'), page: 'Dashboard/Index', data: fixtures['Dashboard/Index'] };
    const html = layout(payload, renderPage(payload), '/', 'dark');
    assert.ok(html.includes('href="/payments"'));
    assert.ok(html.includes('href="/parking-slots"'));
    assert.ok(!html.includes('href="/sessions"'));
    assert.ok(!html.includes('href="/sessions/1/exit"'));
    assert.equal(navItems('cashier').length, 4);
});
test('empty database states provide useful guidance', () => {
    const states = {
        'Dashboard/Index': { ...fixtures['Dashboard/Index'], stats: { ...stats, totalSlots: 0, occupied: 0 }, typeBreakdown: [], recentSessions: [], revenueChart: [] },
        'Sessions/Index': { ...fixtures['Sessions/Index'], sessions: page },
        'Vehicles/Index': { vehicles: page, filters: {} },
        'ParkingSlots/Index': { ...fixtures['ParkingSlots/Index'], slots: [], floors: [] },
    };
    for (const [name, data] of Object.entries(states)) {
        const html = renderPage({ ...shared(), page: name, data }, {}).html;
        assert.ok(html.includes('Chưa có') || html.includes('Không tìm thấy'), name);
    }
});
test('database/user values are HTML escaped in tables, navigation and printouts', () => {
    const attack = '<img src=x onerror="alert(1)">';
    const payload = { ...shared(), page: 'Vehicles/Index', data: { vehicles: { ...page, data: [{ id: 1, plate_number: attack, owner_name: attack, vehicle_type: 'CAR', sessions_count: 0, sessions: [] }], total: 1 }, filters: { search: attack } } };
    payload.auth.user.name = attack;
    const html = layout(payload, renderPage(payload), '/vehicles', 'light');
    assert.ok(!html.includes(attack));
    assert.ok(html.includes('&lt;img'));
    assert.ok(!ticket({ sessionId: 1, plateNumber: attack, entryAt: session.entry_at }).includes(attack));
    assert.equal(escapeHtml("'\"<&>"), '&#39;&quot;&lt;&amp;&gt;');
});
test('entry form keeps only compatible slots and selects a valid available slot', () => {
    const slots = [{ id: 1, code: 'CAR', vehicle_type: 'CAR', floor: '1', zone: 'A' }, { id: 2, code: 'BIKE', vehicle_type: 'MOTORBIKE', floor: '1', zone: 'A' }];
    const html = entryForm(slots, { vehicle_type: 'MOTORBIKE', slot_id: '1' });
    assert.ok(html.includes('<option value="2" selected>'));
    assert.ok(!html.includes('<option value="1"'));
    assert.ok(entryForm([], {}).includes('Không còn ô trống loại này'));
});
test('pagination preserves both payment page parameters and filters in safe local URLs', () => {
    const html = pagination({ total: 30, last_page: 2, links: [{ label: '&laquo; Previous', url: null }, { label: '2', active: true, url: 'http://localhost/payments?pending_page=2&history_page=3&method=CASH' }] });
    assert.ok(html.includes('pending_page=2&amp;history_page=3&amp;method=CASH'));
    assert.ok(html.includes('aria-current="page"'));
    assert.ok(!html.includes('href="http:'));
});

test('cashier rows keep QR, collection, receipt printing and CSV export controls', () => {
    const completed = { ...session, status: 'LOST_TICKET', fee: 60000, exit_at: '2026-12-04T09:00:00Z' };
    const payment = { id: 10, parking_session_id: 1, amount: 60000, method: 'BANK_TRANSFER', paid_at: completed.exit_at, session: completed, user: { name: 'Thu ngân' } };
    const data = { ...fixtures['Payments/Index'], sessions: { ...page, data: [completed], total: 1 }, payments: { ...page, data: [payment], total: 1 }, filters: { method: 'BANK_TRANSFER' } };
    const html = renderPage({ ...shared('cashier'), page: 'Payments/Index', data }, { methods: { 1: 'BANK_TRANSFER' } });
    assert.ok(html.html.includes('data-action="pay"'));
    assert.ok(html.html.includes('data-action="qr"'));
    assert.ok(html.html.includes('data-action="receipt"'));
    assert.ok(html.html.includes('Mất vé (+phụ thu)'));
    assert.ok(html.actions.includes('/payments/export?method=BANK_TRANSFER'));
    const receipt = ticket({ sessionId: 1, plateNumber: vehicle.plate_number, entryAt: session.entry_at, exitAt: completed.exit_at, method: 'BANK_TRANSFER', amount: 60000, cashierName: 'Thu ngân' }, true);
    assert.ok(receipt.includes('BIÊN LAI THANH TOÁN'));
    assert.ok(receipt.includes('Chuyển khoản'));
    assert.ok(receipt.includes('Thu ngân'));
});
