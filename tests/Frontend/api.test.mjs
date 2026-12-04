import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApi, RequestError } from '../../public/js/api.js';
const origin = 'http://localhost';
const envelope = (extra = {}) => ({ page: 'Auth/Login', data: {}, auth: { user: null }, flash: {}, errors: {}, csrfToken: 'new-token', ...extra });
function response(payload, { status = 200, url = origin + '/login', json = true } = {}) {
    return { ok: status >= 200 && status < 300, status, url, headers: { get: () => json ? 'application/json' : 'text/html' }, json: async () => payload };
}
test('write requests use session cookies, JSON and CSRF; redirected responses update the token', async () => {
    const calls = [];
    const api = createApi({ origin, csrfToken: 'old-token', fetchImpl: async (url, config) => { calls.push({ url, config }); return response(envelope(), { url: origin + '/' }); } });
    const result = await api.request('/login', { method: 'POST', data: { email: 'test@parking.local', remember: true } });
    assert.equal(result.url, '/');
    assert.equal(calls[0].config.headers['X-CSRF-TOKEN'], 'old-token');
    assert.equal(calls[0].config.credentials, 'same-origin');
    assert.equal(JSON.parse(calls[0].config.body).remember, true);
    await api.request('/parking-slots/1/status', { method: 'PATCH', data: { status: 'BLOCKED' } });
    assert.equal(calls[1].config.headers['X-CSRF-TOKEN'], 'new-token');
    assert.equal(calls[1].config.method, 'PATCH');
});
test('GET requests preserve query strings and never send a write body', async () => {
    let config;
    const api = createApi({ origin, fetchImpl: async (url, options) => { config = options; assert.ok(url.includes('search=30A')); return response(envelope(), { url }); } });
    const result = await api.request('/vehicles?search=30A&page=2');
    assert.equal(result.url, '/vehicles?search=30A&page=2');
    assert.equal(config.body, undefined);
    assert.equal(config.headers.Accept, 'application/json');
});
test('validation errors from both 422 JSON and redirected login are preserved for fields', async () => {
    for (const status of [200, 422]) {
        const api = createApi({ origin, fetchImpl: async () => response(envelope({ errors: { email: ['Sai thông tin đăng nhập'] } }), { status }) });
        await assert.rejects(api.request('/login', { method: 'POST' }), (error) => error instanceof RequestError && error.status === 422 && error.errors.email[0] === 'Sai thông tin đăng nhập');
    }
});
test('business error flash cannot be mistaken for success', async () => {
    const api = createApi({ origin, fetchImpl: async () => response(envelope({ flash: { error: 'Vị trí không còn trống' } })) });
    await assert.rejects(api.request('/sessions/entry', { method: 'POST' }), (error) => error.status === 409 && error.message === 'Vị trí không còn trống');
});
test('authorization, expired CSRF and server failures produce recoverable errors', async () => {
    for (const status of [401, 403, 419, 500]) {
        const api = createApi({ origin, fetchImpl: async () => response({}, { status }) });
        await assert.rejects(api.request('/sessions'), (error) => error instanceof RequestError && error.status === status);
    }
});
test('network failures, aborts, invalid responses and foreign origins are handled safely', async () => {
    const offline = createApi({ origin, fetchImpl: async () => { throw new TypeError('offline'); } });
    await assert.rejects(offline.request('/'), /Không thể kết nối/);
    const abort = new Error('cancelled'); abort.name = 'AbortError';
    const cancelled = createApi({ origin, fetchImpl: async () => { throw abort; } });
    await assert.rejects(cancelled.request('/'), (error) => error.name === 'AbortError');
    const html = createApi({ origin, fetchImpl: async () => response({}, { json: false }) });
    await assert.rejects(html.request('/'), /Không tải được giao diện/);
    let calls = 0;
    const safe = createApi({ origin, fetchImpl: async () => { calls++; return response(envelope()); } });
    await assert.rejects(safe.request('https://other.example/private'), /không hợp lệ/);
    assert.equal(calls, 0);
});
