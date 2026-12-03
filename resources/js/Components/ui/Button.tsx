import { cn } from '../../lib/utils';

const variants = {
    default: 'bg-[#0F2537] text-white hover:bg-[#19364f]',
    gold: 'bg-[#C5A059] text-[#0F2537] hover:bg-[#d5b776]',
    outline: 'border border-slate-300 bg-white text-[#0F2537] hover:border-[#C5A059]',
    ghost: 'text-[#0F2537] hover:bg-slate-100',
};

export function Button({ variant = 'default', className, type = 'button', ...props }) {
    return (
        <button
            type={type}
            className={cn(
                'inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
                variants[variant] ?? variants.default,
                className,
            )}
            {...props}
        />
    );
}
