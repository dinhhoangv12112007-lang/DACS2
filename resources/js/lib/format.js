export function formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN').format(Number(amount || 0)) + ' VNĐ';
}

export function formatDateTime(isoString) {
    if (!isoString) return '—';
    const d = new Date(isoString);
    return d.toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function formatDuration(entryIso, exitIso = null) {
    if (!entryIso) return '—';
    const start = new Date(entryIso).getTime();
    const end = exitIso ? new Date(exitIso).getTime() : Date.now();
    const totalMinutes = Math.max(1, Math.round((end - start) / 60000));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours === 0) return `${minutes} phút`;
    if (minutes === 0) return `${hours} giờ`;
    return `${hours}g ${minutes}p`;
}

export const VEHICLE_TYPE_LABELS = {
    CAR: 'Ô tô',
    MOTORBIKE: 'Xe máy',
    ELECTRIC: 'Xe điện',
    BICYCLE: 'Xe đạp',
    OTHER: 'Khác',
};

export const SLOT_STATUS_LABELS = {
    AVAILABLE: 'Trống',
    OCCUPIED: 'Đang sử dụng',
    RESERVED: 'Đặt trước',
    MAINTENANCE: 'Bảo trì',
    BLOCKED: 'Khóa',
};

export const ROLE_LABELS = {
    admin: 'Quản trị viên',
    operator: 'Vận hành',
    cashier: 'Thu ngân',
};

export const PAYMENT_METHOD_LABELS = {
    CASH: 'Tiền mặt',
    BANK_TRANSFER: 'Chuyển khoản',
};
