import '../css/app.css';

import { useEffect, useRef } from 'react';
import { createInertiaApp, usePage } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import ToastProvider, { useToast } from '@/Components/Toast';
import Layout from '@/Components/Layout';

/**
 * Komponen listener otomatis untuk menyinkronkan flash message Laravel dengan Toast
 */
function FlashMessageListener() {
    const { flash } = usePage().props;
    const { success, error } = useToast();
    const lastFlashRef = useRef(null);

    useEffect(() => {
        if (!flash || flash === lastFlashRef.current) {
            return;
        }

        if (flash.success) {
            success(flash.success);
        }

        if (flash.error) {
            error(flash.error);
        }

        lastFlashRef.current = flash;
    }, [flash, success, error]);

    return null;
}

/**
 * Persistent Layout untuk halaman publik (Login, Auth, Test)
 */
const publicLayout = (page) => (
    <ToastProvider>
        <FlashMessageListener />
        {page}
    </ToastProvider>
);

/**
 * Persistent Layout untuk halaman terautentikasi (Dashboard, Tiket, Data Master, dll)
 */
const defaultLayout = (page) => (
    <ToastProvider>
        <Layout>{page}</Layout>
    </ToastProvider>
);

createInertiaApp({
    resolve: async (name) => {
        const page = await resolvePageComponent(
            `./Pages/${name}.jsx`,
            import.meta.glob('./Pages/**/*.jsx'),
        );

        if (page.default.layout === undefined) {
            if (name === 'Login' || name.startsWith('Auth/') || name === 'TestInertia') {
                page.default.layout = publicLayout;
            } else if (name === 'App') {
                // App.jsx masih mengelola layout internalnya sendiri sebelum dipensiunkan di Fase 3
                page.default.layout = (page) => page;
            } else {
                page.default.layout = defaultLayout;
            }
        }

        return page;
    },
    setup({ el, App, props }) {
        createRoot(el).render(<App {...props} />);
    },
});
