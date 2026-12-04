import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Module } from 'node:module';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { rolldown } from 'rolldown';

// Render actual React components in Node. This uses no browser or network.
const root = fileURLToPath(new URL('../../', import.meta.url));
const pages = {
    'Auth/Login': 'Auth/Login', 'Dashboard/Index': 'Dashboard/Index',
    'ParkingSlots/Index': 'ParkingSlots/Index', 'Sessions/Index': 'Sessions/Index',
    'Sessions/Exit': 'Sessions/Exit', 'Payments/Index': 'Payments/Index', 'Vehicles/Index': 'Vehicles/Index',
};
const entry = `
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { App } from '@inertiajs/react';
import { ThemeProvider } from '@/Components/ThemeProvider';
import { InterfaceProvider } from '@/Components/InterfaceProvider';
${Object.entries(pages).map(([, path], i) => `import Page${i} from '@/Pages/${path}.jsx';`).join('\n')}
const pages = { ${Object.keys(pages).map((name, i) => `${JSON.stringify(name)}: Page${i}`).join(',')} };
export function render(name, props, mode) {
    return renderToStaticMarkup(createElement(ThemeProvider, { initialMode: mode }, createElement(InterfaceProvider, null,
        createElement(App, { initialPage: { component: name, props, url: '/', version: null }, initialComponent: pages[name], resolveComponent: (name) => pages[name] })
    )));
}
`;
const bundle = await rolldown({
    input: 'virtual:render-test', cwd: root, platform: 'node',
    transform: { jsx: 'react-jsx', define: { 'process.env.NODE_ENV': '"production"' } },
    external: ['axios'],
    onLog: (level, log, defaultHandler) => { if (log.code !== 'MODULE_LEVEL_DIRECTIVE') defaultHandler(level, log); },
    resolve: { alias: { '@': resolve(root, 'resources/js') } },
    plugins: [{ name: 'render-test', resolveId: (id) => id === 'virtual:render-test' ? id : null, load: (id) => id === 'virtual:render-test' ? entry : null }],
});
const { output } = await bundle.generate({ format: 'cjs' });
await bundle.close();
const compiled = new Module(resolve(root, 'tests/Frontend/.render-bundle.cjs'));
compiled.filename = resolve(root, 'tests/Frontend/.render-bundle.cjs');
compiled.paths = Module._nodeModulePaths(root);
compiled._compile(output[0].code, compiled.filename);
const { render } = compiled.exports;

const shared = (role = 'admin') => ({
    auth: { user: { id: 1, name: 'Nhân viên kiểm thử', email: 'test@parking.local', role } },
    flash: {}, navBadges: { availableSlots: 1, activeSessions: 1, pendingPayments: 0 },
});
const pagination = { data: [], total: 0, links: [] };
const vehicle = { plate_number: 'TEST-001', vehicle_type: 'CAR', owner_name: 'Kiểm thử', phone: '' };
const session = { id: 1, entry_at: '2026-12-04T08:00:00Z', duration_hours: 1, fee: 10000, status: 'ACTIVE', vehicle, slot: { id: 1, code: 'TEST-01', floor: '1', zone: 'A' } };
const stats = { totalSlots: 1, occupied: 1, available: 0, reserved: 0, maintenance: 0, activeSessions: 1, vehicleCount: 1, todayRevenue: 0, todayCash: 0, todayTransfer: 0, todayPaymentsCount: 0, pendingPaymentsCount: 0 };
const fixtures = {
    'Auth/Login': {},
    'Dashboard/Index': { stats, typeBreakdown: [{ vehicle_type: 'CAR', status: 'OCCUPIED', total: 1 }], revenueChart: [{ label: '04/12', amount: 0 }], recentSessions: [session] },
    'ParkingSlots/Index': { slots: [{ ...session.slot, status: 'OCCUPIED', vehicle_type: 'CAR', active_session: { ...session, estimated_fee: 10000 } }], floors: ['1'], summary: { total: 1, occupied: 1, available: 0, reserved: 0, maintenance: 0 }, filters: {} },
    'Sessions/Index': { sessions: { ...pagination, total: 1, data: [session] }, availableSlots: [], filters: {}, lostTicketSurcharge: 50000 },
    'Sessions/Exit': { session, fee: 10000 },
    'Payments/Index': { sessions: pagination, payments: pagination, summary: { pendingCount: 0, pendingAmount: 0, todayTotal: 0, todayCash: 0, todayTransfer: 0 }, filters: {} },
    'Vehicles/Index': { vehicles: { ...pagination, total: 1, data: [{ id: 1, ...vehicle, sessions_count: 1, sessions: [session] }] }, filters: {} },
};

for (const mode of ['light', 'dark', 'system']) {
    test(`all seven pages render actual components in ${mode} mode`, () => {
        for (const [name, props] of Object.entries(fixtures)) {
            const html = render(name, { ...shared(), ...props }, mode);
            assert.equal((html.match(/<h1\b/g) || []).length, 1, `${name}: one main heading`);
            assert.ok(html.includes('SmartParking'), name);
            assert.ok(html.includes('Chọn giao diện'), `${name}: theme selector`);
        }
    });
}

test('cashier navigation excludes gate operations while keeping payment access', () => {
    const html = render('Dashboard/Index', { ...shared('cashier'), ...fixtures['Dashboard/Index'] }, 'dark');
    assert.ok(html.includes('href="/payments"'));
    assert.ok(!html.includes('href="/sessions"'));
    assert.ok(!html.includes('href="/sessions/1/exit"'));
});

test('empty database states render useful instructions rather than missing-data errors', () => {
    const states = {
        'Dashboard/Index': { ...fixtures['Dashboard/Index'], stats: { ...stats, totalSlots: 0, occupied: 0 }, typeBreakdown: [], recentSessions: [], revenueChart: [] },
        'Sessions/Index': { ...fixtures['Sessions/Index'], sessions: pagination },
        'Vehicles/Index': { vehicles: pagination, filters: {} },
        'ParkingSlots/Index': { ...fixtures['ParkingSlots/Index'], slots: [], floors: [] },
    };
    for (const [name, props] of Object.entries(states)) {
        const html = render(name, { ...shared(), ...props }, 'light');
        assert.ok(html.includes('Chưa có') || html.includes('Không tìm thấy'), name);
    }
});
