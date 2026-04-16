import React, { useEffect, useRef, useState } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as poseDetection from '@teachablemachine/pose';
import { Camera, Video, AlertCircle } from 'lucide-react';

interface AIControlProps {
  onGesture: (force: { x: number; y: number }) => void;
}

const AIControl: React.FC<AIControlProps> = ({ onGesture }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [model, setModel] = useState<any>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [prediction, setPrediction] = useState<string>('None');

  // Note: In a real app, you'd provide a model URL from Teachable Machine
  // For this demo, we'll explain how to use it and provide a placeholder UI
  const MODEL_URL = "https://teachablemachine.withgoogle.com/models/placeholder/";

  useEffect(() => {
    const setupCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setStatus('ready');
      } catch (err) {
        console.error("Camera error:", err);
        setStatus('error');
      }
    };

    setupCamera();
  }, []);

  const simulateGesture = (type: 'left' | 'right' | 'up') => {
    let force = { x: 0, y: 0 };
    if (type === 'left') force = { x: -0.05, y: 0 };
    if (type === 'right') force = { x: 0.05, y: 0 };
    if (type === 'up') force = { x: 0, y: -0.05 };
    
    setPrediction(type);
    onGesture(force);
    setTimeout(() => setPrediction('None'), 1000);
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      <div className="relative aspect-video bg-black rounded-lg overflow-hidden border border-[#333] flex items-center justify-center">
        <video 
          ref={videoRef} 
          autoPlay 
          muted 
          className="absolute inset-0 w-full h-full object-cover grayscale opacity-30"
        />
        
        {/* Hand Skeleton Placeholder */}
        <div className="w-[60%] h-[60%] border-2 border-dashed border-[var(--accent-neon)] rounded-full opacity-50 z-10" />
        
        <div className="absolute bottom-2 left-0 w-full text-center pointer-events-none z-20">
          <span className="text-[8px] text-white uppercase tracking-wider">
            RECOGNIZING: {prediction === 'None' ? 'WAITING...' : `${prediction.toUpperCase()} GESTURE`}
          </span>
        </div>

        {status === 'loading' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-30">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[var(--accent-neon)]" />
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button 
          onClick={() => simulateGesture('left')}
          className="p-2 bg-white/5 hover:bg-white/10 rounded border border-white/5 text-[9px] uppercase font-bold transition-colors"
        >
          Left
        </button>
        <button 
          onClick={() => simulateGesture('up')}
          className="p-2 bg-white/5 hover:bg-white/10 rounded border border-white/5 text-[9px] uppercase font-bold transition-colors"
        >
          Shoot
        </button>
        <button 
          onClick={() => simulateGesture('right')}
          className="p-2 bg-white/5 hover:bg-white/10 rounded border border-white/5 text-[9px] uppercase font-bold transition-colors"
        >
          Right
        </button>
      </div>
    </div>
  );
};


export default AIControl;
