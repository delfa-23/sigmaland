import {
    Dialog as HeadlessDialog,
    DialogBackdrop,
    DialogPanel,
    DialogTitle as HeadlessDialogTitle,
} from '@headlessui/react';
import { cn } from '../../lib/utils';

export function Dialog({ open, onOpenChange, children }) {
    return (
        <HeadlessDialog open={open} onClose={onOpenChange} className="relative z-50">
            <DialogBackdrop className="fixed inset-0 bg-[#0F2537]/60 backdrop-blur-sm" />
            {children}
        </HeadlessDialog>
    );
}

export function DialogContent({ className, children }) {
    return (
        <div className="fixed inset-0 flex items-center justify-center p-4">
            <DialogPanel
                className={cn(
                    'flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden bg-white shadow-2xl',
                    className,
                )}
            >
                {children}
            </DialogPanel>
        </div>
    );
}

export function DialogHeader({ className, children }) {
    return <div className={cn('border-b border-slate-100 px-6 py-5', className)}>{children}</div>;
}

export function DialogTitle({ className, children }) {
    return <DialogTitlePrimitive className={className}>{children}</DialogTitlePrimitive>;
}

function DialogTitlePrimitive({ className, children }) {
    return (
        <HeadlessDialogTitle className={cn('font-serif text-xl font-semibold text-[#0F2537]', className)}>
            {children}
        </HeadlessDialogTitle>
    );
}

export function DialogFooter({ className, children }) {
    return (
        <div className={cn('flex flex-col-reverse gap-3 border-t border-slate-100 px-6 py-4 sm:flex-row sm:justify-end', className)}>
            {children}
        </div>
    );
}
