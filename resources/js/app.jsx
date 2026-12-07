import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';

const configuredAppName = import.meta.env.VITE_APP_NAME;
const appName =
    configuredAppName &&
    configuredAppName !== 'Laravel' &&
    configuredAppName !== 'SIGMALAND Property'
        ? configuredAppName
        : 'PT. Mulia Berkah Berdaya';

const pages = import.meta.glob('./Pages/**/*.{jsx,tsx}');

createInertiaApp({
    title: (title) => `${title} - ${appName}`,
    resolve: async (name) => {
        const pagePath = `./Pages/${name}`;
        const page = pages[`${pagePath}.tsx`] ?? pages[`${pagePath}.jsx`];

        if (!page) {
            throw new Error(`Inertia page "${name}" was not found.`);
        }

        return page();
    },
    setup({ el, App, props }) {
        const root = createRoot(el);

        root.render(<App {...props} />);
    },
    progress: {
        color: '#4B5563',
    },
});
