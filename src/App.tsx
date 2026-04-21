/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  BookOpen, 
  Gamepad2, 
  BrainCircuit, 
  Settings,
  ChevronRight,
  LayoutDashboard,
  Info,
  Target,
  Video,
  ScrollText,
  Volume2,
  VolumeX,
  Play,
  Maximize,
  Minimize
} from 'lucide-react';
import BilliardsTable from './components/BilliardsTable';
import AIControl from './components/AIControl';
import TheorySection from './components/TheorySection';
import { SpinController } from './components/SpinController';
import { GameState, GameType, AimData, AIDifficulty, AppMode } from './types';
import { soundManager } from './lib/sound';

export default function App() {
  const [mode, setMode] = useState<AppMode>('dashboard');
  const [gameType, setGameType] = useState<GameType>('3ball');
  const [score, setScore] = useState(0);
  const [consecutiveScore, setConsecutiveScore] = useState(0);
  const [aiForce, setAiForce] = useState<{ id: number; x: number; y: number } | null>(null);
  const [aimData, setAimData] = useState<AimData>({ angle: 0, power: 0 });
  const [resetKey, setResetKey] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);

  // AI Match specific state
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('beginner');
  const [aiMatchActive, setAiMatchActive] = useState(false);
  const [playerGameScore, setPlayerGameScore] = useState(0);
  const [aiGameScore, setAiGameScore] = useState(0);
  const [currentTurn, setCurrentTurn] = useState<'player' | 'ai'>('player');
  const [matchResult, setMatchResult] = useState<'win' | 'lose' | null>(null);
  const [matchStartTime, setMatchStartTime] = useState<number | null>(null);
  const [elapsedScanTime, setElapsedScanTime] = useState(0);
  const [finalMatchTime, setFinalMatchTime] = useState<number | null>(null);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const [userSpin, setUserSpin] = useState(0); // -1 (Left) to 1 (Right)
  const [manualAimAngle, setManualAimAngle] = useState(0);
  const [aiCustomPower, setAiCustomPower] = useState(45);
  const [isGestureActive, setIsGestureActive] = useState(false);
  const gestureTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Apply volume changes
  useEffect(() => {
    soundManager.setVolume(volume);
  }, [volume]);

  // AI Match Logic: Timer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (aiMatchActive && !matchResult) {
      if (!matchStartTime) {
        setMatchStartTime(Date.now());
        setFinalMatchTime(null);
      }
      interval = setInterval(() => {
        if (matchStartTime) {
          setElapsedScanTime(Date.now() - matchStartTime);
        }
      }, 100);
    } else if (matchResult && matchStartTime && finalMatchTime === null) {
      setFinalMatchTime(Date.now() - matchStartTime);
    }
    return () => clearInterval(interval);
  }, [aiMatchActive, matchResult, matchStartTime, finalMatchTime]);

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleMuteToggle = () => {
    const muted = soundManager.toggleMute();
    setIsMuted(muted);
  };

  const handleScore = useCallback((points: number, ballLabel?: string) => {
    // 8-ball game-ending logic (Black Ball)
    if (gameType === '8ball' && ballLabel === 'ball-8') {
      if (mode === 'aimatch' && aiMatchActive && !matchResult) {
        const isPlayer = currentTurn === 'player';
        const currentScore = isPlayer ? playerGameScore : aiGameScore;
        
        // Target is 8 balls. Sinking 7 regular balls + 8-ball = win. Else loss (foul).
        // For simplicity, 7 points is the threshold.
        if (currentScore >= 7) {
          setMatchResult(isPlayer ? 'win' : 'lose');
        } else {
          setMatchResult(isPlayer ? 'lose' : 'win');
        }
      } else if (mode === 'practice' || mode === 'game') {
        if (score >= 7) {
          setMatchResult('win'); // Practice complete!
        } else {
          setMatchResult('lose'); // Potted early
        }
      }
    }

    if (mode === 'aimatch' && aiMatchActive && !matchResult) {
      if (gameType === '8ball') {
        if (currentTurn === 'player') {
          setPlayerGameScore(prev => Math.min(7, prev + 1));
        } else {
          setAiGameScore(prev => Math.min(7, prev + 1));
        }
      } else {
        if (currentTurn === 'player') {
          setPlayerGameScore(prev => prev + points);
        } else {
          setAiGameScore(prev => prev + points);
        }
      }
    } else {
      if (gameType === '8ball') {
        setScore(prev => Math.min(7, prev + 1));
      } else {
        setScore(prev => prev + points);
      }
      setConsecutiveScore(prev => prev + 1);
    }
  }, [mode, aiMatchActive, currentTurn, matchResult, gameType, playerGameScore, aiGameScore, score]);

  const handleTurnEnd = useCallback((scored: boolean) => {
    // Treat fouls (negative points recorded) as not scoring to ensure turn changes
    // The actual 'scored' flag from BilliardsTable indicates if any scoring/foul event happened
    if (mode === 'aimatch' && aiMatchActive && !matchResult) {
      if (!scored) {
        setCurrentTurn(prev => prev === 'player' ? 'ai' : 'player');
      }
    } else {
      if (!scored) {
        setConsecutiveScore(0);
      }
    }
  }, [mode, aiMatchActive, matchResult]);

  const handleAIGesture = useCallback((type: string) => {
    if (type === '주먹(샷 실행)') {
      setIsGestureActive(false);
      soundManager.playCueHit(aiCustomPower * 10);
      const forceMag = aiCustomPower * 0.012; // Apply the exact same physics multiplier as mouse input (0.012)
      const angleRad = (manualAimAngle * Math.PI) / 180;
      setAiForce({
        id: Date.now(),
        x: Math.cos(angleRad) * forceMag,
        y: Math.sin(angleRad) * forceMag
      });
      if (gestureTimeoutRef.current) clearTimeout(gestureTimeoutRef.current);
    } else if (type === '오른쪽(방향)') {
      setManualAimAngle(prev => prev + 2);
      setIsGestureActive(true);
    } else if (type === '왼쪽(방향)') {
      setManualAimAngle(prev => prev - 2);
      setIsGestureActive(true);
    } else if (type === '엄지(파워 증가)') {
      setAiCustomPower(prev => Math.min(90, prev + 2.5));
      setIsGestureActive(true);
    } else if (type === '엄지 아래(파워 감소)') {
      setAiCustomPower(prev => Math.max(5, prev - 2.5));
      setIsGestureActive(true);
    } else if (type === '손바닥(정지)') {
      setIsGestureActive(false);
    }

    if (type !== '주먹(샷 실행)' && type !== '손바닥(정지)') {
      if (gestureTimeoutRef.current) clearTimeout(gestureTimeoutRef.current);
      gestureTimeoutRef.current = setTimeout(() => {
        setIsGestureActive(false);
      }, 1500);
    }
  }, [manualAimAngle, aiCustomPower]);

  const handleAimUpdate = useCallback((data: AimData) => {
    setAimData(data);
    if (data.angle !== undefined) {
      setManualAimAngle(data.angle);
    }
  }, []);

  const handleReset = useCallback(() => {
    setScore(0);
    setConsecutiveScore(0);
    setPlayerGameScore(0);
    setAiGameScore(0);
    setMatchResult(null);
    setMatchStartTime(null);
    setElapsedScanTime(0);
    setFinalMatchTime(null);
    setCurrentTurn('player');
    setAiMatchActive(false);
    setAiForce(null);
    setResetKey(prev => prev + 1);
  }, []);

  // AI Match Logic: End Match
  useEffect(() => {
    if (mode !== 'aimatch' || !aiMatchActive) return;
    
    // In 8-ball, the win/loss condition is strictly determined by sinking the 8-ball in handleScore.
    // So we skip auto-win based just on point values here.
    if (gameType === '8ball') return;

    const targetScore = 10; // For 3ball and 4ball
    
    if (playerGameScore >= targetScore) {
      setMatchResult('win');
    } else if (aiGameScore >= targetScore) {
      setMatchResult('lose');
    }
  }, [playerGameScore, aiGameScore, mode, aiMatchActive, gameType]);

  // Reset or restart match when mode, game type or difficulty changes
  useEffect(() => {
    // We only want to auto-restart if we are in AI Match or Challenge mode
    if (mode === 'aimatch' || mode === 'game') {
      // If difficulty changed while in a match, restart it automatically
      // to avoid confusing UI states
      setScore(0);
      setConsecutiveScore(0);
      setPlayerGameScore(0);
      setAiGameScore(0);
      setMatchResult(null);
      setCurrentTurn('player');
      setAiMatchActive(true); // Keep it active if we are in these modes
      setResetKey(prev => prev + 1);
      setMatchStartTime(Date.now());
      setElapsedScanTime(0);
      setFinalMatchTime(null);
    } else {
      handleReset();
    }
  }, [gameType, mode, aiDifficulty, handleReset]);

  return (
    <div className="min-h-screen bg-[var(--bg-color)] text-[var(--text-primary)] selection:bg-[var(--accent-neon)]/30 flex flex-col w-full overflow-hidden">
      {/* Header */}
      <header className="h-[60px] pl-4 md:px-10 pr-2 flex items-center justify-between bg-[#1a1e23] border-b border-[var(--border-color)] z-50 max-w-full">
        <h1 className="text-lg md:text-xl font-extrabold tracking-[2px] text-[var(--accent-neon)] shrink-0 mr-4 md:mr-8">
          CUEMASTER
        </h1>
        
        <div className="flex gap-1 md:gap-4 items-center mr-auto overflow-x-auto no-scrollbar scroll-smooth py-1 px-1">
          <NavItem 
            icon={<LayoutDashboard className="w-4 h-4" />}
            label="HOME" 
            active={mode === 'dashboard'} 
            onClick={() => setMode('dashboard')} 
          />
          <NavItem 
            icon={<Target className="w-4 h-4" />}
            label="실전 연습" 
            active={mode === 'practice'} 
            onClick={() => setMode('practice')} 
          />
          <NavItem 
            icon={<Trophy className="w-4 h-4" />}
            label="AI 매치" 
            active={mode === 'aimatch'} 
            onClick={() => setMode('aimatch')} 
          />
          <NavItem 
            icon={<BrainCircuit className="w-4 h-4" />}
            label="AI 챌린지" 
            active={mode === 'game'} 
            onClick={() => setMode('game')} 
          />
          <NavItem 
            icon={<BookOpen className="w-4 h-4" />}
            label="이론 학습" 
            active={mode === 'theory'} 
            onClick={() => setMode('theory')} 
          />
        </div>

        <div className="hidden md:flex shrink-0 items-center gap-4 ml-4">
          <div className="flex items-center gap-2 bg-[#2a2e33] px-3 py-1.5 rounded-full border border-white/5">
            <button 
              onClick={handleMuteToggle} 
              className="text-[var(--text-secondary)] hover:text-white transition-colors outline-none"
              title={isMuted ? "소리 켜기" : "소리 끄기"}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.05"
              value={volume}
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                if (isMuted) handleMuteToggle(); // unmute if dragged
              }}
              className="w-20 accent-[var(--accent-neon)] h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
            />
          </div>
          
          <div className="flex items-center gap-2 text-xs font-bold">
            <div className={`w-2 h-2 ${mode === 'dashboard' ? 'bg-blue-400 shadow-[0_0_8px_#60a5fa]' : 'bg-[var(--accent-neon)] shadow-[0_0_8px_var(--accent-neon)]'} rounded-full`} />
            {mode === 'dashboard' ? 'SYSTEM READY' : 'AI ACTIVE'}
          </div>
        </div>
      </header>

        {/* Main Content */}
        {mode === 'dashboard' ? (
          <main className="flex-1 flex flex-col items-center justify-center p-4 lg:p-8 relative overflow-hidden">
            {/* Background Decorative Elements */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full pointer-events-none overflow-hidden opacity-20">
               <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[var(--accent-neon)] to-transparent animate-[shimmer_5s_infinite]" style={{ top: '20%' }} />
               <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[var(--accent-neon)] to-transparent animate-[shimmer_5s_infinite_1.5s]" style={{ top: '50%' }} />
               <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[var(--accent-neon)] to-transparent animate-[shimmer_5s_infinite_3s]" style={{ top: '80%' }} />
               <div className="absolute left-[30%] top-0 h-full w-[1px] bg-[var(--border-color)]" />
               <div className="absolute left-[70%] top-0 h-full w-[1px] bg-[var(--border-color)]" />
            </div>

            <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-2 gap-12 items-center z-10">
              <div className="flex flex-col gap-6">
                <motion.div
                  initial={{ opacity: 0, x: -50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.8 }}
                >
                  <span className="text-sm font-mono tracking-[0.4em] text-[var(--accent-neon)] uppercase mb-2 block">Premium Billiards Engine</span>
                  <h2 className="text-6xl md:text-8xl font-black italic tracking-tight leading-[0.85] mb-6">
                    MASTER<br/>
                    <span className="text-[var(--accent-neon)]">THE TABLE.</span>
                  </h2>
                  <p className="text-lg text-[var(--text-secondary)] max-w-md leading-relaxed">
                    AI 기반의 정밀 물리 시뮬레이션과 제스처 인식을 통해 실전 당구의 정수를 경험하세요. 이론부터 실전 매치까지, 당신의 당구 수지를 혁신합니다.
                  </p>
                </motion.div>

                <motion.div 
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4, duration: 0.6 }}
                  className="flex flex-wrap gap-4 mt-4"
                >
                  <button 
                    onClick={() => setMode('practice')}
                    className="px-8 py-4 bg-[var(--accent-neon)] text-black font-black uppercase tracking-widest rounded hover:bg-white transition-all shadow-[0_10px_30px_rgba(0,255,204,0.3)] hover:shadow-[0_15px_40px_rgba(255,255,255,0.4)] flex items-center gap-3"
                  >
                    지금 시작하기 <ChevronRight className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={() => setMode('game')}
                    className="px-8 py-4 bg-white/5 hover:bg-white/10 text-white font-black uppercase tracking-widest rounded border border-white/10 transition-all flex items-center gap-3"
                  >
                    AI 챌린지 시작
                  </button>
                </motion.div>
                
                <div className="grid grid-cols-3 gap-8 mt-12 border-t border-white/10 pt-8 max-w-sm">
                  <div className="flex flex-col">
                    <span className="text-2xl font-bold font-mono">01.</span>
                    <span className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">Physics</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-2xl font-bold font-mono">02.</span>
                    <span className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">AI Match</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-2xl font-bold font-mono">03.</span>
                    <span className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">Theory</span>
                  </div>
                </div>
              </div>

              <motion.div 
                initial={{ opacity: 0, scale: 0.8, rotate: 5 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ delay: 0.2, duration: 1 }}
                className="relative hidden lg:block"
              >
                <div className="aspect-[4/3] bg-[var(--table-green)] rounded-2xl shadow-[0_50px_100px_rgba(0,0,0,0.8),inset_0_0_80px_rgba(0,0,0,0.5)] border-[8px] border-[var(--table-wood)] relative overflow-hidden group">
                  {/* Mock Table Illustration */}
                  <div className="absolute top-1/4 left-1/4 w-12 h-12 bg-white rounded-full shadow-[0_0_20px_white] blur-[2px]" />
                  <div className="absolute top-1/2 left-2/3 w-12 h-12 bg-red-600 rounded-full shadow-[0_0_30px_rgba(220,38,38,0.5)]" />
                  <div className="absolute bottom-1/4 left-1/2 w-12 h-12 bg-yellow-400 rounded-full shadow-[0_0_30px_rgba(250,204,21,0.5)]" />
                  
                  {/* Decorative Scan Lines */}
                  <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%] pointer-events-none" />
                  
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                    <div className="p-6 border-2 border-[var(--accent-neon)] text-[var(--accent-neon)] font-black uppercase tracking-[0.5em] -rotate-12 translate-y-4 group-hover:translate-y-0 transition-transform">
                      Play Now
                    </div>
                  </div>
                </div>
                
                {/* Floating HUD Elements */}
                <div className="absolute -top-6 -right-6 p-4 panel border-[var(--accent-neon)] shadow-[0_0_20px_rgba(0,255,204,0.2)] animate-bounce-slow">
                   <Target className="w-8 h-8 text-[var(--accent-neon)]" />
                </div>
                <div className="absolute -bottom-6 -left-6 p-4 panel border-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.2)]">
                   <Gamepad2 className="w-8 h-8 text-yellow-400" />
                </div>
              </motion.div>
            </div>
          </main>
        ) : (
          <main className={`flex-1 p-4 lg:pt-4 lg:pb-8 lg:px-8 flex flex-col ${isExpanded ? 'lg:grid lg:grid-cols-[1fr_350px] lg:grid-rows-[auto_1fr_auto]' : 'lg:grid lg:grid-cols-[240px_1fr_220px]'} gap-4 relative overflow-x-hidden overflow-y-auto select-none transition-all duration-500`}>
            
            {/* Top Game Navigation Bar (Mobile Horizontal, Desktop can be here too) */}
            <div className={`col-span-1 lg:col-span-3 order-0 bg-white/5 backdrop-blur-md rounded-xl border border-white/10 p-2 flex flex-wrap lg:flex-nowrap items-center gap-2 overflow-x-auto no-scrollbar`}>
              <div className="flex bg-black/20 rounded-lg p-1 mr-2 shrink-0">
                <GameTypeButton 
                  label="3구" 
                  active={gameType === '3ball'} 
                  onClick={() => setGameType('3ball')} 
                />
                <GameTypeButton 
                  label="4구" 
                  active={gameType === '4ball'} 
                  onClick={() => setGameType('4ball')} 
                />
                <GameTypeButton 
                  label="포켓볼" 
                  active={gameType === '8ball'} 
                  onClick={() => setGameType('8ball')} 
                />
              </div>

              {mode === 'aimatch' && (
                <div className="flex bg-black/20 rounded-lg p-1 mr-2 shrink-0">
                  <GameTypeButton label="초급" active={aiDifficulty === 'beginner'} onClick={() => setAiDifficulty('beginner')} />
                  <GameTypeButton label="중급" active={aiDifficulty === 'intermediate'} onClick={() => setAiDifficulty('intermediate')} />
                  <GameTypeButton label="고급" active={aiDifficulty === 'advanced'} onClick={() => setAiDifficulty('advanced')} />
                </div>
              )}

              <div className="flex gap-2 ml-auto shrink-0">
                {mode === 'aimatch' && !aiMatchActive && (
                  <button 
                    onClick={() => { 
                      setAiMatchActive(true); 
                      setPlayerGameScore(0);
                      setAiGameScore(0);
                      setMatchStartTime(Date.now());
                      setElapsedScanTime(0);
                      setFinalMatchTime(null);
                      setCurrentTurn('player');
                      setMatchResult(null);
                      setResetKey(k => k + 1); 
                    }} 
                    className="px-4 py-2 bg-[var(--accent-neon)] hover:bg-[var(--accent-neon)]/80 text-black text-[11px] font-bold rounded uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(34,197,94,0.3)]"
                  >
                    AI 매치 시작
                  </button>
                )}
                <button 
                  onClick={handleReset}
                  className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-400 text-[11px] font-bold rounded uppercase tracking-widest transition-all shrink-0"
                >
                  초기화
                </button>
              </div>
            </div>

            {/* AI Camera Monitor - Order 2 on Mobile */}
          <aside className={`panel p-5 flex flex-col gap-4 order-2 ${isExpanded ? 'lg:order-2 lg:col-start-2' : 'lg:order-3'} shrink-0`}>
            {mode === 'game' && (
              <>
                <div className="text-xs uppercase font-bold text-[var(--accent-neon)] tracking-wider border-b border-[var(--accent-neon)]/20 pb-2">
                  AI 카메라 모니터
                </div>
                
                <AIControl onGesture={handleAIGesture} />
              </>
            )}

            <div className="text-xs uppercase font-bold text-[var(--accent-neon)] tracking-wider border-b border-[var(--accent-neon)]/20 pb-2 mt-4">
              게임 정보
            </div>
            
            {mode === 'aimatch' ? (
              <div className="flex flex-col gap-4">
                <div className="flex justify-between bg-[var(--bg-color)] p-3 rounded border border-white/10">
                  <StatGroup label="Target" value={gameType === '8ball' ? '8번 볼(8)' : '10 Pts'} />
                  <StatGroup label="Turn" value={currentTurn === 'player' ? 'PLAYER' : 'AI'} />
                </div>
                <div className="flex justify-between items-center text-center">
                  <div className={`p-2 rounded flex flex-col ${currentTurn === 'player' ? 'bg-[var(--accent-neon)]/20 border border-[var(--accent-neon)]' : ''}`}>
                    <span className="text-[10px] text-[var(--text-secondary)]">PLAYER</span>
                    <span className="text-xl font-bold font-mono text-[var(--accent-neon)]">{playerGameScore}</span>
                  </div>
                  <span className="text-2xl font-black text-gray-500">VS</span>
                  <div className={`p-2 rounded flex flex-col ${currentTurn === 'ai' ? 'bg-red-500/20 border border-red-500' : ''}`}>
                    <span className="text-[10px] text-[var(--text-secondary)]">AI</span>
                    <span className="text-xl font-bold font-mono text-red-500">{aiGameScore}</span>
                  </div>
                </div>

                {/* 게임 규칙 안내 (Game Rules) moved to sidebar for ai match */}
                <div className="bg-white/5 p-4 rounded-lg mt-2 border border-white/10">
                  <h4 className="font-bold mb-3 flex items-center gap-2 text-xs">
                    <ScrollText className="w-4 h-4 text-emerald-400" />
                    게임 규칙 안내
                  </h4>
                  <div className="text-[10px] md:text-[11px] text-[var(--text-secondary)] leading-relaxed space-y-3">
                    {gameType === '8ball' && (
                      <div className="animate-in fade-in duration-300">
                        <p className="font-bold text-[var(--accent-neon)] mb-1">포켓볼 (Pocket-ball) 규칙:</p>
                        <ul className="list-disc pl-3 space-y-1">
                          <li>고스트 볼을 활용해 <strong>목적구들을 포켓에 넣으세요.</strong></li>
                          <li>공을 넣으면 1점을 획득하며 계속 턴이 주어집니다.</li>
                          <li><strong>7점을 모은 후 검은색 8번 공을 넣으면 승리</strong>합니다! (단, 그 전에 8번 공을 넣으면 패배)</li>
                          <li>공을 못 넣거나 큐볼이 들어가면 턴이 넘어갑니다.</li>
                        </ul>
                      </div>
                    )}
                    {gameType === '3ball' && (
                      <div className="animate-in fade-in duration-300">
                        <p className="font-bold text-[var(--accent-neon)] mb-1">3구 (3-Ball) 규칙:</p>
                        <ul className="list-disc pl-3 space-y-1">
                          <li>큐볼을 쳐서 <strong>두 개의 목적구를 모두 맞춰야</strong> 합니다.</li>
                          <li>두 번째 목적구 조준 전 <strong>당구대 쿠션(벽)을 3회 이상 거쳐야</strong> 1점으로 인정됩니다.</li>
                          <li>득점 시 턴 유지, 실패 시 AI에게 넘어갑니다.</li>
                          <li>10점 선취 시 승리합니다.</li>
                        </ul>
                      </div>
                    )}
                    {gameType === '4ball' && (
                      <div className="animate-in fade-in duration-300">
                        <p className="font-bold text-[var(--accent-neon)] mb-1">4구 (4-Ball) 규칙:</p>
                        <ul className="list-disc pl-3 space-y-1">
                          <li>큐볼로 <strong>목적구 2개를 연달아 맞추면</strong> 1점입니다.</li>
                          <li>직구로 맞추면 되며 득점 성공 시 턴이 이어집니다.</li>
                          <li>1개만 맞추거나 실패 시 턴이 종료됩니다.</li>
                          <li>10점을 먼저 달성하면 승리합니다.</li>
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <>
                <StatGroup label="연속 득점" value={consecutiveScore.toString()} />
                <StatGroup label="점수" value={score.toString()} />
              </>
            )}

            {mode === 'game' && (
              <div className="flex flex-col gap-2">
                <div className="bg-white/5 p-3 rounded-lg border-l-2 border-yellow-400 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  AI가 손동작을 감지하고 있습니다. 주먹을 쥐어 '샷 실행'을 취하면 공이 발사됩니다.
                </div>
                <div className="flex justify-between items-center bg-white/5 p-3 rounded border border-white/10">
                  <span className="text-xs text-[var(--text-secondary)] font-bold">현재 파워</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono text-[var(--accent-neon)] font-black">{Math.round((aiCustomPower / 90) * 100)}</span>
                    <span className="text-[10px] text-gray-500">%</span>
                  </div>
                </div>
              </div>
            )}

            {/* Mobile Sound Control */}
            <div className="md:hidden flex flex-col gap-2 mt-2">
              <div className="text-xs uppercase font-bold text-[var(--accent-neon)] tracking-wider border-b border-[var(--accent-neon)]/20 pb-2">
                사운드 설정
              </div>
              <div className="flex items-center gap-3 bg-white/5 p-3 rounded">
                <button 
                  onClick={handleMuteToggle} 
                  className="text-[var(--text-secondary)] hover:text-[var(--accent-neon)] transition-colors outline-none"
                >
                  {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>
                <input 
                  type="range" 
                  min="0" 
                  max="1" 
                  step="0.05"
                  value={volume}
                  onChange={(e) => {
                    setVolume(parseFloat(e.target.value));
                    if (isMuted) handleMuteToggle();
                  }}
                  className="flex-1 accent-[var(--accent-neon)] h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>
          </aside>

        {/* Center: Table - Order 1 on Mobile (Top) */}
        <div className={`flex flex-col items-center justify-start pt-4 lg:pt-0 order-1 ${isExpanded ? 'lg:order-1 lg:col-start-1 lg:row-span-3' : 'lg:order-2'} overflow-hidden touch-none`}>
          <AnimatePresence mode="wait">
            {mode === 'theory' ? (
              <motion.div
                key="theory"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="w-full"
              >
                <div className="mb-8 text-center max-w-2xl mx-auto">
                  <h2 className="text-3xl font-bold mb-2">당구의 과학을 배우세요</h2>
                  <p className="text-[var(--text-secondary)] text-sm">단순한 게임이 아닙니다. 물리학과 기하학의 완벽한 조화입니다.</p>
                </div>
                <TheorySection />
              </motion.div>
            ) : (
              <motion.div
                key="play"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                className="w-full flex flex-col items-center relative"
              >
                <BilliardsTable 
                  key={`${gameType}-${mode}-${resetKey}`}
                  mode={mode} 
                  gameType={gameType}
                  onScore={handleScore}
                  onTurnEnd={handleTurnEnd}
                  onAimUpdate={handleAimUpdate}
                  externalForce={aiForce}
                  isExpanded={isExpanded}
                  onToggleExpand={setIsExpanded}
                  currentTurn={currentTurn}
                  aiDifficulty={aiDifficulty}
                  userSpin={userSpin}
                  manualAimAngle={manualAimAngle}
                  aiCustomPower={aiCustomPower}
                  isGestureActive={isGestureActive}
                />

                {/* Match Result Overlay */}
                <AnimatePresence>
                  {matchResult && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="absolute inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm rounded-xl p-4"
                    >
                      <div className="bg-[#1a1e23] border-4 border-[#2a1a0d] p-6 md:p-10 rounded-2xl shadow-[0_0_50px_rgba(34,197,94,0.3)] flex flex-col items-center max-w-md w-[95%] md:w-auto text-center">
                    <Trophy className={`w-16 h-16 md:w-20 md:h-20 mb-4 ${matchResult === 'win' ? 'text-[var(--accent-neon)]' : 'text-red-500'}`} />
                    <h2 className={`text-2xl md:text-4xl font-extrabold mb-2 ${matchResult === 'win' ? 'text-[var(--accent-neon)]' : 'text-red-500'}`}>
                      {mode === 'aimatch' 
                        ? (matchResult === 'win' ? 'PLAYER WINS!' : 'AI WINS!')
                        : (matchResult === 'win' ? 'TARGET ACHIEVED!' : 'FOUL / FAILED!')}
                    </h2>
                    {mode === 'aimatch' && finalMatchTime !== null && (
                      <div className="text-white font-mono bg-white/10 px-4 py-1 rounded-full mb-4 text-sm border border-white/20">
                        경기 시간: {formatTime(finalMatchTime)}
                      </div>
                    )}
                    <p className="text-[var(--text-secondary)] mb-8 text-sm text-center">
                      {mode === 'aimatch' 
                        ? (matchResult === 'win' ? 'AI를 상대로 멋진 승리를 거두었습니다!' : '아쉽게도 AI에게 패배했습니다. 다시 도전해보세요!')
                        : (matchResult === 'win' ? '성공적으로 미션을 완료했습니다!' : '조기 종료되었습니다. 다시 도전해보세요!')}
                    </p>
                    
                    <div className="flex gap-4 w-full">
                      <button 
                        onClick={handleReset}
                        className="flex-1 py-3 bg-[var(--text-secondary)]/10 hover:bg-[var(--text-secondary)]/20 text-white text-sm font-bold rounded transition-all"
                      >
                        닫기
                      </button>
                      <button 
                        onClick={() => {
                          setPlayerGameScore(0);
                          setAiGameScore(0);
                          setMatchStartTime(Date.now());
                          setElapsedScanTime(0);
                          setFinalMatchTime(null);
                          setCurrentTurn('player');
                          setMatchResult(null);
                          setResetKey(k => k + 1); 
                        }}
                        className="flex-1 py-3 bg-[var(--accent-neon)] hover:bg-[var(--accent-neon)]/80 text-black text-sm font-bold rounded transition-all"
                      >
                        다시 시작
                      </button>
                    </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* AI Challenge Description - Order 3 on Mobile */}
        {mode === 'game' && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`panel p-6 bg-[var(--accent-neon)]/5 border-l-4 border-[var(--accent-neon)] shadow-lg order-3 ${isExpanded ? 'lg:order-4 lg:col-start-1 lg:mt-5' : 'lg:col-span-3 lg:mt-5'}`}
          >
            <div className="flex items-center gap-3 mb-3">
              <BrainCircuit className="w-6 h-6 text-[var(--accent-neon)]" />
              <h3 className="text-lg font-bold text-[var(--accent-neon)]">AI 챌린지: 스마트 제스처 제어</h3>
            </div>
            <p className="text-sm text-[var(--text-primary)] leading-relaxed mb-4">
              이 모드에서는 실시간 카메라 분석을 통해 당구를 즐길 수 있습니다. 
              <strong>'AI 카메라 모니터'</strong>의 버튼(Left, Shoot, Right)을 누르면 해당 방향으로 공이 이동하며, 카메라 제스처를 통해 직접 타격도 가능합니다.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="flex flex-col gap-2 p-3 bg-white/5 rounded">
                <span className="font-bold text-[var(--accent-neon)] flex items-center gap-2">
                  <Video className="w-4 h-4" /> 제스처 인식
                </span>
                <p className="text-[var(--text-secondary)]">카메라 앞에서 공을 향해 큐를 밀거나 당기는 동작을 취해 보세요.</p>
              </div>
              <div className="flex flex-col gap-2 p-3 bg-white/5 rounded">
                <span className="font-bold text-yellow-400 flex items-center gap-2">
                  <BrainCircuit className="w-4 h-4" /> 물리 시뮬레이션
                </span>
                <p className="text-[var(--text-secondary)]">AI가 감지한 동작의 가속도를 계산하여 공에 강력한 물리력을 적용합니다.</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Instructions & Goals - Order 4 on Mobile */}
        {mode !== 'theory' && (
          <div className={`mt-8 grid lg:col-span-3 w-full order-4 gap-4 ${mode === 'aimatch' ? 'grid-cols-1 max-w-3xl' : 'grid-cols-1 md:grid-cols-2 max-w-3xl'} ${isExpanded ? 'lg:order-5 lg:col-start-1 lg:max-w-none' : ''}`}>
            <div className="panel p-5">
              <h4 className="font-bold mb-2 flex items-center gap-2 text-sm">
                <Info className="w-4 h-4 text-[var(--accent-neon)]" />
                조작 방법
              </h4>
              <ul className="text-xs text-[var(--text-secondary)] space-y-2">
                <li className="flex items-center gap-2">
                  <ChevronRight className="w-3 h-3 min-w-[12px]" /> 마우스 드래그로 방향과 세기를 조절하세요.
                </li>
                <li className="flex items-center gap-2">
                  <ChevronRight className="w-3 h-3 min-w-[12px]" /> 클릭을 떼면 공이 발사됩니다.
                </li>
                {mode === 'game' && (
                  <li className="flex items-center gap-2">
                    <ChevronRight className="w-3 h-3 min-w-[12px]" /> 카메라에 손 동작을 보여 큐대를 제어할 수 있습니다.
                  </li>
                )}
              </ul>
            </div>
            
            {mode !== 'aimatch' && (
              <div className="panel p-5">
                <h4 className="font-bold mb-2 flex items-center gap-2 text-sm">
                  <Target className="w-4 h-4 text-yellow-400" />
                  오늘의 목표
                </h4>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {gameType === '8ball' && "포켓볼: 목적구를 넣으면 1점씩 올라갑니다. 점수를 7점 모은 뒤 검은색 8번 공을 넣으면 승리하며, 그 전에 8번 공을 넣으면 패배(파울)로 처리됩니다."}
                  {gameType === '3ball' && "3구: 연속 득점을 위해 공을 모으는 '모아치기'와 정밀한 쿠션 제어로 쓰리쿠션을 완성하세요."}
                  {gameType === '4ball' && "4구: 적구들을 한데 모으는 포지션 플레이로 고득점 연속 득점에 도전하세요."}
                </p>
              </div>
            )}
          </div>
        )}

          {/* Game Control Panel - Order 1 on Mobile (Side Panel logic relocated partly to bar) */}
          <aside className={`panel p-5 flex flex-col gap-5 order-5 ${isExpanded ? 'lg:order-3 lg:col-start-2' : 'lg:order-1'} shrink-0`}>
            <div className="text-xs uppercase font-bold text-[var(--accent-neon)] tracking-wider border-b border-[var(--accent-neon)]/20 pb-2">
              물리 제어 파라미터
            </div>
            
            <div className="py-4">
              <div className="text-[11px] text-[var(--text-secondary)] uppercase font-bold mb-4 flex items-center gap-2">
                <Target className="w-4 h-4 text-[var(--accent-neon)]" />
                SHOCK POINT (SPIN)
              </div>
              <SpinController value={userSpin} onChange={setUserSpin} />
            </div>

            <div className="space-y-3">
              <StatGroup label="현재 입사각" value={`${aimData.angle}°`} />
              <StatGroup label="타격 강도 (Power)" value={`${aimData.power}%`} />
            </div>

            {aiMatchActive && !matchResult && mode !== 'game' && (
              <div className="mt-4 p-4 bg-white/5 rounded-lg border border-[var(--accent-neon)]/30 animate-pulse">
                <div className="text-[10px] text-[var(--accent-neon)] uppercase font-bold tracking-widest mb-1">매치 진행 시간</div>
                <div className="text-2xl font-mono text-white flex items-center gap-2">
                  <Play className="w-4 h-4 text-[var(--accent-neon)]" />
                  {formatTime(elapsedScanTime)}
                </div>
              </div>
            )}

            <div className="bg-white/5 p-3 rounded-lg border-l-2 border-[var(--accent-neon)] text-[11px] leading-relaxed text-[var(--text-secondary)]">
              <strong>Tip:</strong> {gameType === '8ball' ? '포켓에 공을 넣으세요.' : '쿠션을 활용하여 적구를 맞추세요.'}
            </div>
          </aside>
        </main>
      )}

      {/* Footer */}
      <footer className="h-[40px] bg-[#111] flex items-center justify-center text-[10px] text-[#555] tracking-widest uppercase">
        DESIGNED FOR AI-DRIVEN BILLIARDS EDUCATION • SYSTEM v2.4.0 • 2024 CORE MODULE
      </footer>
    </div>
  );
}

function NavItem({ icon, label, active, onClick }: { icon?: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <div 
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full font-bold text-[11px] cursor-pointer transition-all flex items-center gap-2 whitespace-nowrap shrink-0 ${
        active 
          ? 'bg-[var(--accent-neon)] text-[var(--bg-color)] shadow-[0_0_10px_rgba(34,197,94,0.4)]' 
          : 'hover:bg-white/5 text-[var(--text-secondary)] hover:text-white'
      }`}
    >
      {icon}
      <span>{label}</span>
    </div>
  )
}

function StatGroup({ label, value }: { label: string, value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="text-[10px] text-[var(--text-secondary)] uppercase">{label}</div>
      <div className="text-lg font-semibold font-mono">{value}</div>
    </div>
  )
}

function GameTypeButton({ label, active, onClick }: { label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`px-4 py-2 text-xs font-black uppercase tracking-widest transition-all rounded-md shrink-0 ${
        active 
          ? 'bg-[var(--accent-neon)] text-black shadow-[0_0_15px_rgba(0,255,204,0.4)] scale-105 z-10' 
          : 'bg-white/5 text-[var(--text-secondary)] hover:bg-white/10 hover:text-white'
      }`}
    >
      {label}
    </button>
  )
}


