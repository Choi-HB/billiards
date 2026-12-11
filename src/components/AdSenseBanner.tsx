import React, { useEffect, useRef } from 'react';

declare global {
  interface Window {
    adsbygoogle?: any[];
  }
}

interface AdSenseResponsiveProps {
  className?: string;
  adSlot?: string;
}

/**
 * Google AdSense Responsive Ad Unit & Auto Ads helper
 * Ensures adsbygoogle.push({}) is invoked safely in React SPA life-cycle.
 */
export const AdSenseResponsive: React.FC<AdSenseResponsiveProps> = ({ 
  className = '',
  adSlot
}) => {
  const adRef = useRef<HTMLModElement | null>(null);
  const isLoadedRef = useRef(false);

  useEffect(() => {
    if (!adSlot || isLoadedRef.current) return;

    try {
      if (typeof window !== 'undefined') {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        isLoadedRef.current = true;
      }
    } catch (e) {
      // Safe fallback
    }
  }, [adSlot]);

  if (!adSlot) {
    return null;
  }

  return (
    <div className={`w-full overflow-hidden flex flex-col items-center justify-center text-center ${className}`}>
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={{ display: 'block', width: '100%' }}
        data-ad-client="ca-pub-8987431890843095"
        data-ad-slot={adSlot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
};
