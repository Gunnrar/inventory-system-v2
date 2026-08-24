import React from 'react';

export default function ScanToast({ scanToast, scanError }) {
    return (
        <>
            <div
                style={{
                    position: 'fixed',
                    bottom: '24px',
                    right: '24px',
                    zIndex: 9999,
                    transform: scanToast ? 'translateY(0)' : 'translateY(16px)',
                    opacity: scanToast ? 1 : 0,
                    pointerEvents: scanToast ? 'auto' : 'none',
                    transition: 'transform 0.25s cubic-bezier(0.34,1.56,0.64,1), opacity 0.2s ease',
                }}
            >
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    background: scanToast === 'done' ? '#059669' : '#4f46e5',
                    transition: 'background 0.3s ease',
                    color: '#fff',
                    borderRadius: '999px',
                    padding: '10px 18px',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
                    fontSize: '13px',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    userSelect: 'none',
                }}>
                    {scanToast === 'done' ? (
                        <>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="20 6 9 17 4 12" />
                            </svg>
                            Scan launched
                        </>
                    ) : (
                        <>
                            <span style={{
                                width: '14px', height: '14px', flexShrink: 0,
                                borderRadius: '50%',
                                border: '2px solid rgba(255,255,255,0.35)',
                                borderTopColor: '#fff',
                                animation: 'spin 0.7s linear infinite',
                                display: 'inline-block',
                            }} />
                            Scan running…
                        </>
                    )}
                </div>
            </div>

            {/* Full Scan error banner -- shown when the server refuses the scan
                (e.g. no enabled subnets configured). Mutually exclusive with the
                success/scanning toast above, which is nulled in the catch path. */}
            {scanError && (
                <div
                    style={{
                        position: 'fixed',
                        bottom: '24px',
                        right: '24px',
                        zIndex: 9999,
                        transform: 'translateY(0)',
                        opacity: 1,
                        pointerEvents: 'auto',
                        transition: 'transform 0.25s cubic-bezier(0.34,1.56,0.64,1), opacity 0.2s ease',
                    }}
                >
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        background: '#dc2626',
                        color: '#fff',
                        borderRadius: '999px',
                        padding: '10px 18px',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
                        fontSize: '13px',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        userSelect: 'none',
                    }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="10" />
                            <line x1="12" y1="8" x2="12" y2="12" />
                            <line x1="12" y1="16" x2="12.01" y2="16" />
                        </svg>
                        {scanError}
                    </div>
                </div>
            )}
        </>
    );
}