import { createContext, useContext, useState } from 'react';
import { cn } from '../../lib/utils';

const TabsContext = createContext(null);

export function Tabs({ defaultValue, children, className, ...props }) {
    const [value, setValue] = useState(defaultValue);

    return (
        <TabsContext.Provider value={{ value, setValue }}>
            <div className={className} {...props}>{children}</div>
        </TabsContext.Provider>
    );
}

export function TabsList({ className, ...props }) {
    return (
        <div
            role="tablist"
            className={cn('inline-flex h-11 items-center gap-1 border-b border-slate-200', className)}
            {...props}
        />
    );
}

export function TabsTrigger({ value, className, onKeyDown, ...props }) {
    const tabs = useContext(TabsContext);

    if (!tabs) {
        throw new Error('TabsTrigger must be rendered inside Tabs.');
    }

    const isSelected = tabs.value === value;

    const handleKeyDown = (event) => {
        onKeyDown?.(event);

        if (event.defaultPrevented || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
            return;
        }

        event.preventDefault();
        const triggers = Array.from(event.currentTarget.parentElement.querySelectorAll('[role="tab"]'));
        const currentIndex = triggers.indexOf(event.currentTarget);
        const nextIndex =
            event.key === 'Home'
                ? 0
                : event.key === 'End'
                  ? triggers.length - 1
                  : (currentIndex + (event.key === 'ArrowRight' ? 1 : -1) + triggers.length) % triggers.length;
        const nextTrigger = triggers[nextIndex];

        nextTrigger.focus();
        tabs.setValue(nextTrigger.dataset.value);
    };

    return (
        <button
            type="button"
            role="tab"
            id={`tab-${value}`}
            aria-controls={`panel-${value}`}
            aria-selected={isSelected}
            tabIndex={isSelected ? 0 : -1}
            data-value={value}
            onClick={() => tabs.setValue(value)}
            onKeyDown={handleKeyDown}
            className={cn(
                'inline-flex h-11 items-center border-b-2 border-transparent px-4 text-sm font-medium text-slate-500 transition-colors hover:text-[#0F2537] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059]',
                isSelected && 'border-[#C5A059] text-[#0F2537]',
                className,
            )}
            {...props}
        />
    );
}

export function TabsContent({ value, className, ...props }) {
    const tabs = useContext(TabsContext);

    if (!tabs) {
        throw new Error('TabsContent must be rendered inside Tabs.');
    }

    return (
        <div
            role="tabpanel"
            id={`panel-${value}`}
            aria-labelledby={`tab-${value}`}
            tabIndex={0}
            hidden={tabs.value !== value}
            className={cn('pt-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059]', className)}
            {...props}
        />
    );
}
