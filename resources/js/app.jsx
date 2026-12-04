import { createRoot } from 'react-dom/client';
import { createInertiaApp } from '@inertiajs/react';
import { ThemeProvider } from '@/Components/ThemeProvider';
import { InterfaceProvider } from '@/Components/InterfaceProvider';

createInertiaApp({
    title: (title) => (title ? `${title} - SmartParking` : 'SmartParking'),
    resolve: (name) => {
        const pages = import.meta.glob('./Pages/**/*.jsx');
        return pages[`./Pages/${name}.jsx`]();
    },
    setup({ el, App, props }) {
        createRoot(el).render(<ThemeProvider><InterfaceProvider><App {...props} /></InterfaceProvider></ThemeProvider>);
    },
    progress: {
        color: 'var(--primary)',
        showSpinner: false,
    },
});
