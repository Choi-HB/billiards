import React, { useRef, useEffect, useState } from 'react';

interface SpinControllerProps {
  value: number; // -1 to 1
  onChange: (value: number) => void;
}

export const SpinController: React.FC<SpinControllerProps> = ({ value, onChange }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const updateSpin = (e: MouseEvent | TouchEvent | React.MouseEvent | React.TouchEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
    
    // We only care about X for now based on current app logic
    const x = clientX - rect.left;
    const centerX = rect.width / 2;
    
    // Calculate relative position from center (-1 to 1)
    let newValue = (x - centerX) / (rect.width / 2);
    newValue = Math.max(-1, Math.min(1, newValue));
    
    onChange(newValue);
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
        className="relative w-24 h-24 rounded-full bg-white shadow-[inset_0_0_20px_rgba(0,0,0,0.2),0_10px_20px_rgba(0,0,0,0.3)] cursor-crosshair overflow-hidden border-2 border-[#333]"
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
            transform: `translate(calc(-50% + ${value * 35}px), -50%)`
          }}
        />
      </div>
      
      <div className="flex justify-between w-full px-1">
         <span className="text-[10px] text-[var(--text-secondary)] font-bold">LEFT</span>
         <span className="text-[10px] text-[var(--accent-neon)] font-mono font-bold">
           {Math.abs(Math.round(value * 100))}% {value > 0 ? 'R' : value < 0 ? 'L' : ''}
         </span>
         <span className="text-[10px] text-[var(--text-secondary)] font-bold">RIGHT</span>
      </div>

      <button 
        onClick={() => onChange(0)}
        className="w-full py-1.5 rounded bg-white/5 border border-white/10 text-[9px] uppercase tracking-widest font-bold hover:bg-white/10 transition-all"
      >
        Reset Center
      </button>
    </div>
  );
};
