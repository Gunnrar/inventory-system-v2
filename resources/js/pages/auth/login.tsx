import { Head } from '@inertiajs/react';
import LoginForm from '../../components/auth/LoginForm';

export default function Login() {
    return (
        <>
            <Head title="Log in" />

            <div style={styles.wrapper}>
                <div style={styles.card}>
                    <h1 style={styles.title}>PC Specs Admin</h1>
                    <p style={styles.subtitle}>Sign in to view network PC specs</p>

                    <LoginForm />
                </div>
            </div>
        </>
    );
}

const styles: Record<string, React.CSSProperties> = {
    wrapper: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        backgroundColor: '#f4f5f7',
        fontFamily: 'system-ui, -apple-system, sans-serif',
    },
    card: {
        width: '100%',
        maxWidth: '380px',
        backgroundColor: '#ffffff',
        borderRadius: '10px',
        padding: '32px',
        boxShadow: '0 2px 12px rgba(0, 0, 0, 0.08)',
    },
    title: {
        fontSize: '22px',
        fontWeight: 600,
        marginBottom: '4px',
        color: '#1a1a1a',
    },
    subtitle: {
        fontSize: '14px',
        color: '#6b7280',
        marginBottom: '24px',
    },
};