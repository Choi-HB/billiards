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
    // Only attempt push once per mount and if element is present
    if (isLoadedRef.current) return;

    try {
      if (typeof window !== 'undefined') {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        isLoadedRef.current = true;
      }
    } catch (e) {
      // AdSense push might throw in local development or if already filled
      // Keep it silent in production to prevent UI break
    }
  }, []);

  return (
    <div className={`w-full overflow-hidden flex flex-col items-center justify-center my-6 text-center ${className}`}>
      <div className="text-[10px] text-white/30 uppercase tracking-widest mb-1.5 font-mono select-none">
        Advertisement
      </div>
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={{ display: 'block', minHeight: '90px', width: '100%' }}
        data-ad-client="ca-pub-8987431890843095"
        {...(adSlot ? { 'data-ad-slot': adSlot } : {})}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
};
