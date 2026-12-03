import { cn } from '../../lib/utils';

export function Label({ className, ...props }) {
    return (
        <label
            className={cn('text-sm font-medium leading-none text-[#0F2537]', className)}
            {...props}
        />
    );
}
