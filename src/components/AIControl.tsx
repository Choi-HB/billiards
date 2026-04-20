import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as tmPose from '@teachablemachine/pose';
import { Video, VideoOff, RefreshCw, Zap, MoveLeft, MoveRight, ChevronUp, AlertCircle, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const URL = "https://teachablemachine.withgoogle.com/models/a7YXSfT1s/";

interface AIControlProps {
  onGesture: (gesture: string) => void;
}

const AIControl: React.FC<AIControlProps> = ({ onGesture }) => {
  const [model, setModel] = useState<tmPose.CustomPoseNet | null>(null);
  const [webcam, setWebcam] = useState<tmPose.Webcam | null>(null);
  const [prediction, setPrediction] = useState<{ className: string; probability: number }[]>([]);
  const [isActive, setIsActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [lastGesture, setLastGesture] = useState<string>('손바닥(정지)');
  const [confidence, setConfidence] = useState<number>(0);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [poseData, setPoseData] = useState<any | null>(null);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  const cooldownRef = useRef<boolean>(false);

  const hasInitialized = useRef<boolean>(false);

  useEffect(() => {
    let activeWebcam: tmPose.Webcam | null = null;
    
    const startWebcam = async () => {
      try {
        setIsLoading(true);
        setCameraError(null);
        await tf.ready();
        
        const modelURL = URL + "model.json";
        const metadataURL = URL + "metadata.json";
        const loadedModel = await tmPose.load(modelURL, metadataURL);
        
        if (!hasInitialized.current) return; // check if unmounted during load
        setModel(loadedModel);

        const newWebcam = new tmPose.Webcam(200, 200, true);
        await newWebcam.setup();
        await newWebcam.play();
        
        if (!hasInitialized.current) {
          // Component unmounted while waiting for permissions
          newWebcam.stop();
          return;
        }
        
        activeWebcam = newWebcam;
        setWebcam(newWebcam);
        setIsActive(true);
      } catch (err) {
        console.error("AI Control Init Error:", err);
        setCameraError("카메라를 시작할 수 없습니다. HTTPS 환경 여부와 카메라 권한을 허용해주세요.");
      } finally {
        setIsLoading(false);
      }
    };

    if (!hasInitialized.current) {
      hasInitialized.current = true;
      startWebcam();
    }

    return () => {
      hasInitialized.current = false;
      if (activeWebcam) {
        activeWebcam.stop();
      } else if (webcam) {
        webcam.stop();
      }
      if (requestRef.current) {
        window.cancelAnimationFrame(requestRef.current);
      }
    };
  }, []);

  const predict = useCallback(async () => {
    if (!webcam || !model) return;
    
    webcam.update();
    const { pose, posenetOutput } = await model.estimatePose(webcam.canvas);
    const predictions = await model.predict(posenetOutput);
    
    setPrediction(predictions);
    setPoseData(pose);

    const topPrediction = predictions.reduce((prev, current) => 
      (prev.probability > current.probability) ? prev : current
    );

    setConfidence(topPrediction.probability);

    if (topPrediction.probability > 0.60 && !cooldownRef.current) {
      handleGesture(topPrediction.className);
    }
  }, [webcam, model, onGesture]);

  const loop = useCallback(async () => {
    await predict();
    requestRef.current = window.requestAnimationFrame(loop);
  }, [predict]);

  // Model Loop
  useEffect(() => {
    if (isActive && webcam && model) {
      requestRef.current = window.requestAnimationFrame(loop);
    }
    return () => {
      if (requestRef.current) {
        window.cancelAnimationFrame(requestRef.current);
      }
    };
  }, [isActive, webcam, model, loop]);

  // Canvas Drawing
  useEffect(() => {
    if (!isActive || !webcam || !canvasRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    let drawRafId: number;
    const draw = () => {
      if (webcam.canvas) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        ctx.save();
        // Calculate scaling ratio to fit webcam into target canvas
        const scaleX = canvas.width / webcam.canvas.width;
        const scaleY = canvas.height / webcam.canvas.height;
        ctx.scale(scaleX, scaleY);

        ctx.drawImage(webcam.canvas, 0, 0);
        
        // Draw Pose Keypoints and Skeleton if poseData is available
        if (poseData) {
          const minPartConfidence = 0.5;
          tmPose.drawKeypoints(poseData.keypoints, minPartConfidence, ctx);
          tmPose.drawSkeleton(poseData.keypoints, minPartConfidence, ctx);
        }
        
        ctx.restore();
      }
      drawRafId = requestAnimationFrame(draw);
    };
    
    draw();
    return () => cancelAnimationFrame(drawRafId);
  }, [isActive, webcam, poseData]);

  const handleGesture = (className: string) => {
    if (className === '손바닥(정지)') {
      if (lastGesture !== '손바닥(정지)') setLastGesture('손바닥(정지)');
      onGesture(className); // Still notify App.tsx to clear active states if needed
      return;
    }
    
    setLastGesture(className);

    onGesture(className);

    cooldownRef.current = true;
    const cooldownTime = className === '주먹(샷 실행)' ? 1500 : 200; // Fast repeat for directions/power, very slow for Shoot
    setTimeout(() => {
      cooldownRef.current = false;
    }, cooldownTime);
  };

  return (
    <div className="flex flex-col gap-3 w-full">
      <div className="relative aspect-square md:aspect-video min-h-[260px] bg-[#050505] rounded-lg overflow-hidden border border-[#333] shadow-[0_0_40px_rgba(0,0,0,0.7)] flex flex-col items-center justify-center group">
        {!isActive ? (
          <div className="flex flex-col items-center gap-5 text-center p-8 w-full h-full bg-gradient-to-b from-[#0a0a0a] to-[#050505] justify-center">
            {cameraError ? (
              <div className="flex flex-col items-center gap-3">
                <div className="p-4 bg-red-500/10 rounded-full mb-2 border border-red-500/30">
                  <VideoOff className="w-8 h-8 text-red-500" />
                </div>
                <div className="space-y-2">
                  <h4 className="text-base font-black text-red-500 uppercase tracking-[0.25em]">Camera Blocked</h4>
                  <p className="text-[10px] text-[var(--text-secondary)] opacity-80 max-w-[200px] mx-auto leading-relaxed">
                    카메라 접근 권한이 없거나 다른 앱에서 사용 중입니다. 권한을 허용하고 새로고침해주세요.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4">
                <div className="relative p-5 bg-[var(--accent-neon)]/5 rounded-full mb-2 border border-[var(--accent-neon)]/10">
                  <div className="absolute inset-0 border-2 border-[var(--accent-neon)] rounded-full animate-[spin_3s_linear_infinite] border-t-transparent border-l-transparent" />
                  <Video className="w-8 h-8 text-[var(--accent-neon)] animate-pulse" />
                </div>
                <div className="space-y-2">
                  <h4 className="text-base font-black text-white uppercase tracking-[0.25em] neon-text">인식 시스템 부팅 중...</h4>
                  <div className="flex flex-col items-center justify-center gap-2 text-[10px] text-[var(--accent-neon)] font-mono">
                    <div className="flex items-center gap-2 opacity-80">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>신경망 초기화 중</span>
                    </div>
                    <span className="text-white bg-white/10 px-3 py-1 rounded">카메라 접근 권한을 "허용"으로 설정해주세요</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <canvas 
              ref={canvasRef}
              width={400} 
              height={300} 
              className="w-full h-full object-cover brightness-125 contrast-110" 
            />
            
            {/* Scanning Line Effect */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
               <motion.div 
                 animate={{ y: [0, 300, 0] }}
                 transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                 className="w-full h-[2px] bg-[var(--accent-neon)]/30 shadow-[0_0_10px_rgba(34,197,94,0.5)]"
               />
               
               {/* Vignette */}
               <div className="absolute inset-0 bg-radial-gradient(circle, transparent 70%, rgba(0,0,0,0.4) 100%)" />
            </div>

            {/* Guide overlay to help user position themselves */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="border-2 border-dashed border-[var(--accent-neon)]/20 w-[60%] h-[70%] rounded-2xl flex flex-col items-center justify-center gap-2">
                <div className="w-4 h-4 border-t-2 border-l-2 border-[var(--accent-neon)] absolute top-0 left-0 rounded-tl-lg" />
                <div className="w-4 h-4 border-t-2 border-r-2 border-[var(--accent-neon)] absolute top-0 right-0 rounded-tr-lg" />
                <div className="w-4 h-4 border-b-2 border-l-2 border-[var(--accent-neon)] absolute bottom-0 left-0 rounded-bl-lg" />
                <div className="w-4 h-4 border-b-2 border-r-2 border-[var(--accent-neon)] absolute bottom-0 right-0 rounded-br-lg" />
                <p className="text-[10px] text-[var(--accent-neon)]/60 font-black uppercase tracking-[0.3em] bg-black/60 px-4 py-1.5 rounded-full backdrop-blur-md border border-[var(--accent-neon)]/20 shadow-2xl">
                  Target Zone
                </p>
              </div>
            </div>
            
            <div className="absolute top-4 left-4 flex flex-col gap-1.5 pointer-events-none">
              <div className="flex items-center gap-2 bg-red-500 px-2 py-0.5 rounded-sm text-[8px] font-black text-white animate-pulse uppercase tracking-widest">
                <div className="w-1.5 h-1.5 bg-white rounded-full" /> Live Tracking
              </div>
              <div className="bg-black/80 px-2 py-1 rounded text-[10px] font-mono text-[var(--accent-neon)] border border-[var(--accent-neon)]/30">
                CONF: {(confidence * 100).toFixed(1)}%
              </div>
            </div>

            <div className="absolute inset-0 border-[4px] border-[var(--accent-neon)]/10 pointer-events-none" />
            <div className="absolute inset-8 border border-white/5 pointer-events-none rounded-xl" />

            <AnimatePresence mode="wait">
              {lastGesture !== '손바닥(정지)' && (
                <motion.div 
                  key={lastGesture}
                  initial={{ opacity: 0, y: 10, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.1 }}
                  className="absolute inset-0 flex items-center justify-center pointer-events-none"
                >
                  <div className="flex flex-col items-center gap-4">
                     <div className="w-20 h-20 rounded-full border-4 border-[var(--accent-neon)] flex items-center justify-center bg-[var(--accent-neon)]/10 shadow-[0_0_50px_rgba(34,197,94,0.5)]">
                        {lastGesture === '왼쪽(방향)' && <MoveLeft className="w-10 h-10 text-[var(--accent-neon)]" />}
                        {lastGesture === '오른쪽(방향)' && <MoveRight className="w-10 h-10 text-[var(--accent-neon)]" />}
                        {lastGesture === '주먹(샷 실행)' && <Zap className="w-10 h-10 text-[var(--accent-neon)]" />}
                        {lastGesture === '엄지(파워 증가)' && <ChevronUp className="w-10 h-10 text-[var(--accent-neon)]" />}
                        {lastGesture === '엄지 아래(파워 감소)' && <ChevronUp className="w-10 h-10 text-[var(--accent-neon)] rotate-180" />}
                     </div>
                     <span className="text-xl font-black text-[var(--accent-neon)] uppercase tracking-[0.1em] drop-shadow-[0_0_10px_rgba(34,197,94,0.8)] px-2 text-center bg-black/60 rounded">
                       {lastGesture.replace(/주먹|엄지|아래|오른쪽|왼쪽|\(|\)/g, '')}
                     </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

              {/* Status Bar */}
              <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end pointer-events-none">
                <div className="flex flex-col gap-1">
                  <span className="text-[8px] text-white/40 uppercase font-bold tracking-widest">Neural Link State</span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map(i => (
                      <div key={i} className={`w-3 h-1 rounded-full ${i <= (confidence * 5) ? 'bg-[var(--accent-neon)]' : 'bg-white/10'}`} />
                    ))}
                  </div>
                </div>
                <div className="text-[9px] font-mono text-white/50 bg-black/40 px-2 py-1 rounded backdrop-blur-sm">
                  {lastGesture === 'Normal' ? 'SCANNING...' : 'ACTION TRIGGERED'}
                </div>
              </div>

            <button 
              onClick={stop}
              className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-red-500/80 rounded-lg text-white transition-all opacity-0 group-hover:opacity-100"
            >
              <VideoOff className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* Manual Controls Section */}
      <div className="bg-white/5 rounded-xl p-4 border border-white/10 mt-2">
        <div className="flex justify-between items-center mb-3">
          <span className="text-[10px] text-[var(--text-secondary)] uppercase font-bold tracking-[0.2em]">Manual Tactical Overrides</span>
          <div className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[8px] text-white/40 uppercase">Secondary Input</div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <ControlButton 
            icon={<MoveLeft className="w-5 h-5" />} 
            label="Adjust Left" 
            onClick={() => simulateGesture('Left')} 
            active={lastGesture === 'Left'}
          />
          <ControlButton 
            icon={<Zap className="w-5 h-5 text-yellow-400" />} 
            label="Initiate Shoot" 
            onClick={() => simulateGesture('Shoot')} 
            active={lastGesture === 'Shoot'}
            primary
          />
          <ControlButton 
            icon={<MoveRight className="w-5 h-5" />} 
            label="Adjust Right" 
            onClick={() => simulateGesture('Right')} 
            active={lastGesture === 'Right'}
          />
        </div>
      </div>

      {/* AI Gesture Guide */}
      <div className="bg-white/5 rounded-xl p-4 border border-[var(--accent-neon)]/20 shadow-[0_0_15px_rgba(34,197,94,0.05)] mt-2">
        <div className="flex justify-between items-center mb-3">
          <span className="text-[10px] text-[var(--text-secondary)] uppercase font-bold tracking-[0.2em] flex items-center gap-2">
            <Zap className="w-3 h-3 text-[var(--accent-neon)]" /> Gesture Command Guide
          </span>
        </div>
        <div className="grid grid-cols-2 gap-x-2 gap-y-3">
          <GestureGuideItem icon="✊" title="주먹" desc="샷 실행" />
          <GestureGuideItem icon="👍" title="엄지" desc="파워 증가" />
          <GestureGuideItem icon="👎" title="엄지 아래" desc="파워 감소" />
          <GestureGuideItem icon="👉" title="손가락 방향" desc="방향 조절(좌/우)" />
          <GestureGuideItem icon="✋" title="손바닥" desc="정지" />
        </div>
      </div>
    </div>
  );
};

const GestureGuideItem: React.FC<{ icon: string; title: string; desc: string }> = ({ icon, title, desc }) => (
  <div className="flex items-center gap-2">
    <div className="w-8 h-8 rounded-lg bg-black/40 border border-white/10 flex items-center justify-center text-lg shrink-0">
      {icon}
    </div>
    <div className="flex flex-col">
      <span className="text-[11px] text-white font-bold">{title}</span>
      <span className="text-[9px] text-[var(--accent-neon)] opacity-80">{desc}</span>
    </div>
  </div>
);

const ControlButton: React.FC<{ 
  icon: React.ReactNode; 
  label: string; 
  onClick: () => void; 
  active?: boolean;
  primary?: boolean;
}> = ({ icon, label, onClick, active, primary }) => (
  <button 
    onClick={onClick}
    className={`flex flex-col items-center justify-center py-4 rounded-lg border-2 transition-all active:scale-95 ${
      active 
        ? 'bg-[var(--accent-neon)] border-[var(--accent-neon)] text-black' 
        : primary 
          ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-500 hover:bg-yellow-500/20 shadow-[0_4px_15px_rgba(234,179,8,0.1)]'
          : 'bg-[#111] border-white/5 text-[var(--text-secondary)] hover:bg-white/5 hover:border-white/20'
    }`}
  >
    {icon}
    <span className="text-[10px] font-black uppercase mt-2 tracking-widest">{label}</span>
  </button>
);

export default AIControl;
