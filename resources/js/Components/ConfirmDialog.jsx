import { AlertTriangle } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { useInterface } from '@/Components/InterfaceProvider';

export function ConfirmDialog({ action, onClose, onConfirm }) {
    const { submitting } = useInterface();
    return <Dialog open={Boolean(action)} onOpenChange={(open) => { if (!open && !submitting) onClose(); }}>
        <DialogContent onCloseAutoFocus={(event) => { if (submitting) event.preventDefault(); }}>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-warning-soft text-warning-text"><AlertTriangle aria-hidden="true" className="h-5 w-5" /></div>
            <DialogHeader><DialogTitle>{action?.title}</DialogTitle><DialogDescription>{action?.description}</DialogDescription></DialogHeader>
            <DialogFooter><Button variant="outline" onClick={onClose} autoFocus disabled={submitting}>Quay lại</Button><Button variant={action?.variant || 'destructive'} disabled={submitting} onClick={onConfirm}>{submitting ? 'Đang xử lý…' : action?.label || 'Xác nhận'}</Button></DialogFooter>
        </DialogContent>
    </Dialog>;
}
