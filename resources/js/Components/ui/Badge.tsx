import { cn } from '../../lib/utils';

const variants = {
    default: 'border-transparent bg-[#0F2537] text-white',
    gold: 'border-transparent bg-[#C5A059]/15 text-[#795916]',
    outline: 'border-slate-200 bg-white text-slate-700',
    success: 'border-transparent bg-emerald-50 text-emerald-800',
    warning: 'border-transparent bg-amber-50 text-amber-800',
    muted: 'border-transparent bg-slate-100 text-slate-600',
};

export function Badge({ variant = 'default', className, ...props }) {
    return (
        <span
            className={cn(
                'inline-flex items-center border px-3 py-1 text-xs font-semibold',
                variants[variant] ?? variants.default,
                className,
            )}
            {...props}
        />
    );
}
