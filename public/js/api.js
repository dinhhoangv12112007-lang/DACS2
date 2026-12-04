export class RequestError extends Error {
    constructor(message, status = 0, errors = {}) {
        super(message);
        this.name = 'RequestError';
        this.status = status;
        this.errors = errors;
    }
}

export function createApi({ origin, csrfToken = '', fetchImpl = globalThis.fetch }) {
    let token = csrfToken;
    return {
        setToken: (value) => { token = value; },
        async request(path, { method = 'GET', data, signal } = {}) {
            const url = new URL(path, origin);
            if (url.origin !== origin) throw new RequestError('Đường dẫn yêu cầu không hợp lệ.');
            const headers = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
            const config = { method, headers, credentials: 'same-origin', cache: 'no-store', signal };
            if (method !== 'GET') {
                headers['Content-Type'] = 'application/json';
                headers['X-CSRF-TOKEN'] = token;
                config.body = JSON.stringify(data || {});
            }
            let response;
            try { response = await fetchImpl(url.href, config); }
            catch (error) {
                if (error.name === 'AbortError') throw error;
                throw new RequestError('Không thể kết nối máy chủ. Kiểm tra kết nối rồi thử lại.');
            }
            const json = response.headers.get('content-type')?.includes('application/json');
            let payload;
            try { payload = json ? await response.json() : {}; }
            catch { throw new RequestError('Máy chủ trả về dữ liệu không hợp lệ. Vui lòng tải lại trang.', response.status); }
            if (payload.csrfToken) token = payload.csrfToken;
            if (!response.ok) {
                const message = response.status === 401 ? 'Vui lòng đăng nhập lại.'
                    : response.status === 419 ? 'Phiên làm việc đã hết hạn. Tải lại trang trước khi thử lại.'
                    : response.status === 403 ? 'Bạn không có quyền thực hiện thao tác này.'
                    : response.status === 422 ? 'Vui lòng kiểm tra thông tin đã nhập.'
                    : `Không thể xử lý yêu cầu (mã ${response.status}). Vui lòng thử lại.`;
                throw new RequestError(message, response.status, payload.errors || {});
            }
            if (payload.errors && Object.keys(payload.errors).length) {
                throw new RequestError('Vui lòng kiểm tra thông tin đã nhập.', 422, payload.errors);
            }
            if (payload.flash?.error) throw new RequestError(payload.flash.error, 409);
            if (!json || !payload.page || !payload.data || !payload.auth) {
                throw new RequestError('Không tải được giao diện. Vui lòng tải lại trang.', response.status);
            }
            const finalUrl = new URL(response.url || url.href, origin);
            if (finalUrl.origin !== origin) throw new RequestError('Đường dẫn phản hồi không hợp lệ.');
            return { payload, url: finalUrl.pathname + finalUrl.search + finalUrl.hash };
        },
    };
}
