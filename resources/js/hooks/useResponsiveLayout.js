import { useState, useEffect } from 'react';

// Returns true when screen is portrait OR narrow (< 1024px wide)
export default function useResponsiveLayout() {
    const [isPortraitOrVertical, setIsPortraitOrVertical] = useState(false);

    useEffect(() => {
        const handleLayoutCheck = () => {
            const isPortrait = window.innerHeight > window.innerWidth;
            const isSmallWidth = window.innerWidth < 1024;
            setIsPortraitOrVertical(isSmallWidth || isPortrait);
        };

        handleLayoutCheck();
        window.addEventListener('resize', handleLayoutCheck);
        window.addEventListener('orientationchange', handleLayoutCheck);
        return () => {
            window.removeEventListener('resize', handleLayoutCheck);
            window.removeEventListener('orientationchange', handleLayoutCheck);
        };
    }, []);

    return isPortraitOrVertical;
}