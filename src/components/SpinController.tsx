import React, { useRef, useEffect, useState } from 'react';

interface SpinControllerProps {
  value: { x: number; y: number }; // -1 to 1 for both
  onChange: (value: { x: number; y: number }) => void;
}

export const SpinController: React.FC<SpinControllerProps> = ({ value, onChange }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const updateSpin = (e: MouseEvent | TouchEvent | React.MouseEvent | React.TouchEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as MouseEvent).clientY;
    
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    // Calculate relative position from center (-1 to 1)
    let newX = (x - centerX) / (rect.width / 2);
    let newY = (y - centerY) / (rect.height / 2);
    
    // Constrain to circle (x^2 + y^2 <= 1)
    const distance = Math.sqrt(newX * newX + newY * newY);
    if (distance > 1) {
      newX = newX / distance;
      newY = newY / distance;
    }
    
    onChange({ x: newX, y: newY });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    updateSpin(e);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        updateSpin(e);
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div 
        ref={containerRef}
        className="relative w-24 h-24 rounded-full bg-white shadow-[inset_0_0_20px_rgba(0,0,0,0.2),0_10px_20px_rgba(0,0,0,0.3)] cursor-crosshair overflow-hidden border-2 border-[#333] select-none touch-none"
        onMouseDown={handleMouseDown}
        onTouchStart={(e) => {
          setIsDragging(true);
          updateSpin(e);
        }}
      >
        {/* Ball Grid/Texture for better visual sense of rotation */}
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <div className="absolute inset-0 border-r border-black" style={{ left: '50%' }} />
          <div className="absolute inset-0 border-b border-black" style={{ top: '50%' }} />
          <div className="absolute inset-x-0 h-px bg-black opacity-20" style={{ top: '25%' }} />
          <div className="absolute inset-x-0 h-px bg-black opacity-20" style={{ top: '75%' }} />
          <div className="absolute inset-y-0 w-px bg-black opacity-20" style={{ left: '25%' }} />
          <div className="absolute inset-y-0 w-px bg-black opacity-20" style={{ left: '75%' }} />
        </div>

        {/* Highlight for spherical look */}
        <div className="absolute top-2 left-4 w-8 h-4 bg-white/60 blur-[6px] rounded-full rotate-[-30deg]" />

        {/* Spin Indicator (The Dot) */}
        <div 
          className="absolute w-4 h-4 bg-red-600 rounded-full border-2 border-white shadow-[0_0_8px_rgba(0,0,0,0.5)] transition-transform duration-75 pointer-events-none"
          style={{ 
            left: '50%',
            top: '50%',
            transform: `translate(calc(-50% + ${value.x * 35}px), calc(-50% + ${value.y * 35}px))`
          }}
        />
      </div>
      
      <div className="flex justify-between w-full px-1">
         <span className="text-[12px] text-[var(--accent-neon)] font-mono font-bold">
           X: {Math.round(value.x * 100)}%
         </span>
         <span className="text-[12px] text-[var(--accent-neon)] font-mono font-bold">
           Y: {Math.round(value.y * 100)}%
         </span>
      </div>

      <button 
        onClick={() => onChange({ x: 0, y: 0 })}
        className="w-full py-1.5 rounded bg-white/5 border border-white/10 text-[11px] uppercase tracking-widest font-bold hover:bg-white/10 transition-all"
      >
        Reset Center
      </button>
    </div>
  );
};
