import { Toaster } from 'react-hot-toast';

const ToastProvider = () => {
    return (
        <Toaster
            position="bottom-center"
            containerClassName="toast-container-center"
            reverseOrder={false}
            gutter={8}
            toastOptions={{
                duration: 1000,
                // Explicitly ensure close button is enabled
                closeButton: true,
                style: {
                    background: '#fff',
                    color: '#363636',
                    padding: '20px 24px',
                    borderRadius: '12px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
                    fontSize: '16px',
                    fontWeight: '500',
                    minWidth: '300px',
                    maxWidth: '500px',
                    position: 'relative', // Ensure toast has relative positioning for absolute close button
                },
                success: {
                    closeButton: true,
                    iconTheme: {
                        primary: '#10b981',
                        secondary: '#fff',
                    },
                    style: {
                        background: '#f0fdf4',
                        color: '#166534',
                        border: '2px solid #10b981',
                        padding: '20px 24px',
                        borderRadius: '12px',
                        fontSize: '16px',
                        fontWeight: '500',
                        minWidth: '300px',
                        maxWidth: '500px',
                        position: 'relative',
                    },
                },
                error: {
                    closeButton: true,
                    iconTheme: {
                        primary: '#ef4444',
                        secondary: '#fff',
                    },
                    style: {
                        background: '#fef2f2',
                        color: '#991b1b',
                        border: '2px solid #ef4444',
                        padding: '20px 24px',
                        borderRadius: '12px',
                        fontSize: '16px',
                        fontWeight: '500',
                        minWidth: '300px',
                        maxWidth: '500px',
                        position: 'relative',
                    },
                },
            }}
        />
    );
};

export default ToastProvider;
