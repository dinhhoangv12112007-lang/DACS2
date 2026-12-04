import { createContext, useContext, useEffect, useState } from 'react';
import { router } from '@inertiajs/react';

const InterfaceContext = createContext({ loading: false, submitting: false, error: null, dismissError: () => {} });
export function InterfaceProvider({ children }) {
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);
    useEffect(() => {
        const active = new Set();
        const update = () => {
            setLoading(active.size > 0);
            setSubmitting([...active].some((visit) => visit.method !== 'get'));
        };
        const off = [
            router.on('start', (event) => { active.add(event.detail.visit); setError(null); update(); }),
            router.on('finish', (event) => { active.delete(event.detail.visit); update(); }),
            router.on('networkError', (event) => {
                event.preventDefault();
                setError('Không thể kết nối đến máy chủ. Kiểm tra kết nối và thử lại.');
            }),
            router.on('httpException', (event) => {
                event.preventDefault();
                const status = event.detail.response.status;
                setError(status === 403 ? 'Bạn không có quyền thực hiện thao tác này.' : status === 419 ? 'Phiên đăng nhập đã hết hạn. Tải lại trang để đăng nhập lại.' : `Không thể tải dữ liệu (mã ${status}). Vui lòng thử lại.`);
            }),
        ];
        return () => off.forEach((unsubscribe) => unsubscribe());
    }, []);
    return <InterfaceContext.Provider value={{ loading, submitting, error, dismissError: () => setError(null) }}>{children}</InterfaceContext.Provider>;
}
export const useInterface = () => useContext(InterfaceContext);
