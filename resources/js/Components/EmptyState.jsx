import { SearchX } from 'lucide-react';

export function EmptyState({ title = 'Không có dữ liệu phù hợp', description = 'Thử thay đổi từ khóa hoặc xóa bộ lọc để xem thêm kết quả.', icon: Icon = SearchX, children }) {
    return <div className="flex flex-col items-center gap-3 px-4 py-8 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground"><Icon className="h-6 w-6" aria-hidden="true" /></span>
        <div><p className="text-sm font-medium text-foreground">{title}</p>{description && <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>}</div>{children}
    </div>;
}
