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
  ScrollText,
  Volume2,
  VolumeX,
  Play,
  Maximize,
  Minimize
} from 'lucide-react';
import BilliardsTable from './components/BilliardsTable';
import TheorySection from './components/TheorySection';
import { GameGuideSection } from './components/GameGuideSection';
import { PrivacyPolicy, TermsOfService, AboutUs, ContactUs } from './components/LegalPages';
import { SpinController } from './components/SpinController';
import { GameState, GameType, AimData, AIDifficulty, AppMode } from './types';
import { soundManager } from './lib/sound';

export default function App() {
  const [mode, setModeState] = useState<AppMode>(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.replace('#', '');
      if (['practice', 'aimatch', 'theory', 'dashboard', 'about', 'contact', 'terms', 'policy'].includes(hash)) {
        return hash as AppMode;
      }
    }
    return 'practice';
  });

  const setMode = useCallback((newMode: AppMode) => {
    setModeState(newMode);
    if (typeof window !== 'undefined') {
      const hash = newMode === 'practice' ? '' : `#${newMode}`;
      if (window.location.hash !== hash) {
        window.history.pushState(null, '', hash || window.location.pathname);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.replace('#', '');
      if (['practice', 'aimatch', 'theory', 'dashboard', 'about', 'contact', 'terms', 'policy'].includes(hash)) {
        setModeState(hash as AppMode);
      } else if (!hash) {
        setModeState('practice');
      }
    };
    window.addEventListener('hashchange', handleHash);
    window.addEventListener('popstate', handleHash);
    return () => {
      window.removeEventListener('hashchange', handleHash);
      window.removeEventListener('popstate', handleHash);
    };
  }, []);

  const [gameType, setGameType] = useState<GameType>('3ball');
  const [score, setScore] = useState(0);
  const [consecutiveScore, setConsecutiveScore] = useState(0);
  const [aiForce, setAiForce] = useState<{ id: number; x: number; y: number } | null>(null);
  const [aimData, setAimData] = useState<AimData>({ angle: 0, power: 0 });
  const [resetKey, setResetKey] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);

  // AI Match specific state
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('advanced');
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
  const [userSpin, setUserSpin] = useState({ x: 0, y: 0 }); // -1 to 1 for both x and y
  const [manualAimAngle, setManualAimAngle] = useState(0);
  const [gameState, setGameState] = useState<GameState>('idle');

  // Apply volume changes
  useEffect(() => {
    soundManager.setVolume(volume);
  }, [volume]);

  // Audio Context Resume on first interaction
  useEffect(() => {
    const handleFirstClick = () => {
      soundManager.init();
      window.removeEventListener('click', handleFirstClick);
      window.removeEventListener('keydown', handleFirstClick);
      window.removeEventListener('pointerdown', handleFirstClick);
    };
    window.addEventListener('click', handleFirstClick);
    window.addEventListener('keydown', handleFirstClick);
    window.addEventListener('pointerdown', handleFirstClick);
    return () => {
      window.removeEventListener('click', handleFirstClick);
      window.removeEventListener('keydown', handleFirstClick);
      window.removeEventListener('pointerdown', handleFirstClick);
    };
  }, []);

  // Reset aim on game or mode switch
  useEffect(() => {
    setManualAimAngle(0);
    setAimData({ angle: 0, power: 0 });
  }, [mode, gameType, resetKey]);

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
        if (currentScore >= 7) {
          setMatchResult(isPlayer ? 'win' : 'lose');
        } else {
          setMatchResult(isPlayer ? 'lose' : 'win');
        }
      } else if (mode === 'practice') {
        if (score >= 7) {
          setMatchResult('win'); 
        } else {
          setMatchResult('lose'); 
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
    setManualAimAngle(0);
    setAimData({ angle: 0, power: 0 });
    setResetKey(prev => prev + 1);
    setIsExpanded(false);
  }, []);

  // AI Match Logic: End Match
  useEffect(() => {
    if (mode !== 'aimatch' || !aiMatchActive) return;
    if (gameType === '8ball') return;
    const targetScore = 10; 
    if (playerGameScore >= targetScore) {
      setMatchResult('win');
    } else if (aiGameScore >= targetScore) {
      setMatchResult('lose');
    }
  }, [playerGameScore, aiGameScore, mode, aiMatchActive, gameType]);

  // Reset or restart match when mode, game type or difficulty changes
  useEffect(() => {
    if (mode === 'aimatch') {
      setScore(0);
      setConsecutiveScore(0);
      setPlayerGameScore(0);
      setAiGameScore(0);
      setMatchResult(null);
      setCurrentTurn('player');
      setAiMatchActive(true); 
      setResetKey(prev => prev + 1);
      setMatchStartTime(Date.now());
      setElapsedScanTime(0);
      setFinalMatchTime(null);
    } else {
      handleReset();
    }
  }, [gameType, mode, aiDifficulty, handleReset]);

  return (
    <div className="min-h-screen bg-[var(--bg-color)] text-[var(--text-primary)] selection:bg-[var(--accent-neon)]/30 flex flex-col w-full overflow-x-hidden overflow-y-auto">
      {/* Header */}
      {!isExpanded && (
        <header className="h-[60px] pl-4 md:px-10 pr-2 flex items-center justify-between bg-[#1a1e23] border-b border-[var(--border-color)] z-50 max-w-full shrink-0">
          <h1 className="text-lg md:text-xl font-extrabold tracking-[2px] text-[var(--accent-neon)] shrink-0 mr-4 md:mr-8">
            CUEMASTER
          </h1>
          
          <div className="flex gap-1 md:gap-4 items-center mr-auto overflow-x-auto no-scrollbar scroll-smooth py-1 px-1">
            <NavItem 
              icon={<LayoutDashboard className="w-4 h-4" />}
              label="홈 (대시보드)" 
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
              icon={<BookOpen className="w-4 h-4" />}
              label="이론 학습" 
              active={mode === 'theory'} 
              onClick={() => setMode('theory')} 
            />
            <NavItem 
              icon={<Info className="w-4 h-4" />}
              label="소개" 
              active={mode === 'about'} 
              onClick={() => setMode('about')} 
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
      )}

      {/* Main Content Wrapper with Switch Animation */}
      <AnimatePresence mode="wait">
        {mode === 'dashboard' ? (
          <motion.main 
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 overflow-y-auto w-full relative"
          >
            <div className="w-full min-h-[calc(100vh-60px)] flex flex-col items-center justify-center p-4 lg:p-8 relative">
              <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden opacity-20">
                 <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[var(--accent-neon)] to-transparent animate-[shimmer_5s_infinite]" style={{ top: '20%' }} />
                 <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[var(--accent-neon)] to-transparent animate-[shimmer_5s_infinite_1.5s]" style={{ top: '50%' }} />
                 <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[var(--accent-neon)] to-transparent animate-[shimmer_5s_infinite_3s]" style={{ top: '80%' }} />
                 <div className="absolute left-[30%] top-0 h-full w-[1px] bg-[var(--border-color)]" />
                 <div className="absolute left-[70%] top-0 h-full w-[1px] bg-[var(--border-color)]" />
              </div>

              <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-2 gap-12 items-center z-10 my-auto">
                <div className="flex flex-col gap-6">
                  <motion.div
                    initial={{ opacity: 0, x: -50 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.8 }}
                  >
                    <span className="text-sm font-mono tracking-[0.4em] text-[var(--accent-neon)] uppercase mb-2 block">Premium Billiards Engine</span>
                    <h1 className="text-6xl md:text-8xl font-black italic tracking-tight leading-[0.85] mb-6">
                      PLAY &<br/>
                      <span className="text-[var(--accent-neon)]">IMPROVE.</span>
                    </h1>
                    <p className="text-lg text-[var(--text-secondary)] max-w-md leading-relaxed">
                      가볍고 재미있게 즐기는 물리엔진 기반 당구 시뮬레이션 게임입니다. 3구, 4구, 포켓볼 등 다양한 모드와 AI 매치를 통해 게임을 즐기다 보면 어느새 자연스럽게 당구 실력이 향상되는 것을 느낄 수 있습니다. 당구 규칙과 스핀, 분리각 등의 핵심 이론도 함께 제공합니다.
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
                      onClick={() => {
                        const theoryEl = document.getElementById('theory-section-home');
                        if (theoryEl) theoryEl.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="px-8 py-4 bg-transparent border border-white/20 text-white font-black uppercase tracking-widest rounded hover:bg-white/5 transition-all flex items-center gap-3"
                    >
                      <BookOpen className="w-5 h-5" /> 이론 학습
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
                    <div className="absolute top-1/4 left-1/4 w-12 h-12 bg-white rounded-full shadow-[0_0_20px_white] blur-[2px]" />
                    <div className="absolute top-1/2 left-2/3 w-12 h-12 bg-red-600 rounded-full shadow-[0_0_30px_rgba(220,38,38,0.5)]" />
                    <div className="absolute bottom-1/4 left-1/2 w-12 h-12 bg-yellow-400 rounded-full shadow-[0_0_30px_rgba(250,204,21,0.5)]" />
                    <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%] pointer-events-none" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                      <div className="p-6 border-2 border-[var(--accent-neon)] text-[var(--accent-neon)] font-black uppercase tracking-[0.5em] -rotate-12 translate-y-4 group-hover:translate-y-0 transition-transform">
                        Play Now
                      </div>
                    </div>
                  </div>
                  <div className="absolute -top-6 -right-6 p-4 panel border-[var(--accent-neon)] shadow-[0_0_20px_rgba(0,255,204,0.2)] animate-bounce-slow">
                     <Target className="w-8 h-8 text-[var(--accent-neon)]" />
                  </div>
                  <div className="absolute -bottom-6 -left-6 p-4 panel border-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.2)]">
                     <Gamepad2 className="w-8 h-8 text-yellow-400" />
                  </div>
                </motion.div>
              </div>
            </div>

            <div id="theory-section-home" className="w-full pb-32">
               <TheorySection />
            </div>
          </motion.main>
      ) : mode === 'policy' || mode === 'terms' || mode === 'about' || mode === 'contact' ? (
        <motion.main 
          key="legal-section"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="flex-1 p-4 lg:p-8 overflow-y-auto w-full"
        >
          {mode === 'policy' && <PrivacyPolicy />}
          {mode === 'terms' && <TermsOfService />}
          {mode === 'about' && <AboutUs />}
          {mode === 'contact' && <ContactUs />}
        </motion.main>
      ) : (
        <motion.main 
          key="game-section"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="flex-1 w-full flex flex-col overflow-x-hidden overflow-y-auto"
        >
          {mode === 'theory' ? (
            <div className="w-full p-4 lg:p-8 flex items-center justify-center">
              <TheorySection />
            </div>
          ) : (
            <>
              {/* Game Table Arena */}
              <div className={`w-full p-4 lg:pt-4 lg:pb-8 lg:px-8 flex flex-col ${isExpanded ? 'lg:grid lg:grid-cols-[1fr_350px] lg:grid-rows-[auto_1fr_auto]' : 'lg:grid lg:grid-cols-[260px_1fr_300px]'} gap-6 relative select-none transition-all duration-500`}>
                
                {/* Top Game Navigation Bar (Mobile) - Order 0 */}
                {!isExpanded && (
            <div className="col-span-1 lg:col-span-3 order-0 bg-white/5 backdrop-blur-md rounded-xl border border-white/10 p-2 flex flex-wrap lg:flex-nowrap items-center gap-2 overflow-x-auto no-scrollbar">
              <div className="flex bg-black/20 rounded-lg p-1 mr-2 shrink-0">
                <GameTypeButton label="3구" active={gameType === '3ball'} onClick={() => setGameType('3ball')} />
                <GameTypeButton label="4구" active={gameType === '4ball'} onClick={() => setGameType('4ball')} />
                <GameTypeButton label="포켓볼" active={gameType === '8ball'} onClick={() => setGameType('8ball')} />
              </div>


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
          )}

          {/* AI Match Info / Practice Scores & Instructions - Order 2 on Mobile */}
          {mode !== 'theory' && (
            <aside className={`panel p-5 flex flex-col gap-4 order-2 ${isExpanded ? 'lg:order-2 lg:col-start-2' : 'lg:order-3'} shrink-0`}>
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

                  {/* 게임 규칙 안내 */}
                  <div className="bg-white/5 p-4 rounded-lg mt-2 border border-white/10">
                    <h4 className="font-bold mb-3 flex items-center gap-2 text-xs">
                      <ScrollText className="w-4 h-4 text-emerald-400" />
                      게임 규칙 안내
                    </h4>
                    <div className="text-[10px] md:text-[11px] text-[var(--text-secondary)] leading-relaxed space-y-3">
                      {gameType === '8ball' && (
                        <div className="animate-in fade-in duration-300">
                          <p className="font-bold text-[var(--accent-neon)] mb-1">포켓볼 규칙:</p>
                          <ul className="list-disc pl-3 space-y-1">
                            <li>목적구들을 포켓에 넣으세요. 모든 공은 1점입니다.</li>
                            <li>7점을 모은 후 8번 공을 넣으면 승리합니다!</li>
                          </ul>
                        </div>
                      )}
                      {(gameType === '3ball' || gameType === '4ball') && (
                        <div className="animate-in fade-in duration-300">
                          <p className="font-bold text-[var(--accent-neon)] mb-1">{gameType === '3ball' ? '3구' : '4구'} 규칙:</p>
                          <ul className="list-disc pl-3 space-y-1">
                            <li>{gameType === '3ball' ? '두 개의 목적구를 모두 맞춰야 합니다. (쓰리쿠션 필요)' : '목적구 2개를 연달아 맞추면 1점입니다.'}</li>
                            <li>먼저 <strong className="text-white">10점</strong>을 달성하면 승리합니다!</li>
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 조작 방법 */}
                  <div className="bg-white/5 p-4 rounded-lg mt-4 border border-white/10">
                    <h4 className="font-bold mb-3 flex items-center gap-2 text-xs">
                      <Info className="w-4 h-4 text-[var(--accent-neon)]" />
                      조작 방법
                    </h4>
                    <ul className="text-[10px] md:text-[11px] text-[var(--text-secondary)] space-y-2">
                      <li className="flex items-center gap-2">
                        <ChevronRight className="w-3 h-3 min-w-[12px]" /> 화면을 드래그하여 <strong className="text-white">조준 방향</strong>을 조절하세요. (<kbd className="bg-white/10 px-1 rounded text-[9px]">화살표</kbd>로 미세조정)
                      </li>
                      <li className="flex items-center gap-2">
                        <ChevronRight className="w-3 h-3 min-w-[12px]" /> <strong className="text-[var(--accent-neon)]">SIDE(당점)</strong>를 조절하여 회전을 지정하세요.
                      </li>
                      <li className="flex items-center gap-2">
                        <ChevronRight className="w-3 h-3 min-w-[12px]" /> 하단의 <strong className="text-white">Power Bar</strong>를 이용해 정밀한 파워 조절이 가능합니다.
                      </li>
                      <li className="flex items-center gap-2">
                        <ChevronRight className="w-3 h-3 min-w-[12px]" /> 파워 조절 후 <strong className="text-white">SHOOT</strong> 버튼을 눌러 발사하세요.
                      </li>
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-6">
                  <div className="flex flex-row gap-8 justify-between w-full bg-[var(--bg-color)] p-4 rounded-xl border border-white/5">
                    <StatGroup label="연속 득점" value={consecutiveScore.toString()} />
                    <StatGroup label="점수" value={score.toString()} />
                  </div>

                  <div className="hidden lg:flex flex-col gap-4">
                    <div className="bg-white/5 p-4 rounded-lg border border-white/10">
                      <h4 className="font-bold mb-3 flex items-center gap-2 text-sm">
                        <Info className="w-4 h-4 text-[var(--accent-neon)]" />
                        조작 방법
                      </h4>
                      <ul className="text-xs text-[var(--text-secondary)] space-y-3 break-keep">
                        <li className="flex gap-2">
                          <ChevronRight className="w-3 h-3 min-w-[12px] mt-0.5" /> <span className="leading-snug">화면을 드래그하여 <strong className="text-white">조준 방향</strong>을 조절하세요. (<kbd className="bg-white/10 px-1 rounded text-[10px]">화살표</kbd>로 미세조정)</span>
                        </li>
                        <li className="flex gap-2">
                          <ChevronRight className="w-3 h-3 min-w-[12px] mt-0.5" /> <span className="leading-snug"><strong className="text-[var(--accent-neon)]">SIDE(당점)</strong>를 조절하여 공의 회전을 줍니다.</span>
                        </li>
                        <li className="flex gap-2">
                          <ChevronRight className="w-3 h-3 min-w-[12px] mt-0.5" /> <span className="leading-snug">하단의 <strong className="text-white">Power Bar</strong>를 이용해 정밀한 파워 조절이 가능합니다.</span>
                        </li>
                        <li className="flex gap-2">
                          <ChevronRight className="w-3 h-3 min-w-[12px] mt-0.5" /> <span className="leading-snug">파워 조절 후 <strong className="text-white">SHOOT</strong> 버튼을 눌러 발사하세요.</span>
                        </li>
                      </ul>
                    </div>

                    <div className="bg-white/5 p-4 rounded-lg border border-white/10">
                      <h4 className="font-bold mb-3 flex items-center gap-2 text-sm">
                        <Target className="w-4 h-4 text-yellow-400" />
                        전문가 팁: {gameType === '4ball' ? '4구 초구' : gameType === '3ball' ? '3구 초구' : '포켓볼 브레이크'}
                      </h4>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed break-keep">
                        {gameType === '4ball' && "4구 초구는 먼 적구를 얇게 맞혀 상면-우면-하면 쿠션을 태우는 '파이브 앤 하프' 시스템을 활용하세요. 상단 회전과 부드러운 타격이 핵심입니다."}
                        {gameType === '3ball' && "3구 초구는 앞돌려치기 또는 뒤돌려치기가 가장 기본입니다. 목적구들의 두께와 당점을 세밀하게 컨트롤 하세요."}
                        {gameType === '8ball' && "포켓볼 브레이크는 강한 타격이 중요합니다. 중심을 정확히 맞히고 강하게 쳐서 테이블 위 공들을 최대한 넓게 퍼뜨려 놓으세요."}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </aside>
          )}

          {/* Center: Table - Order 1 on Mobile */}
          <div className={`flex flex-col items-center justify-start pt-0 lg:pt-0 order-1 ${mode === 'theory' ? 'lg:col-span-3 w-full' : (isExpanded ? 'lg:order-1 lg:col-start-1 lg:row-span-3' : 'lg:order-2')} relative`}>
            <AnimatePresence mode="wait">
              {mode === 'theory' ? (
                <motion.div key="theory" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="w-full">
                  <TheorySection />
                </motion.div>
              ) : (
                <motion.div key="play" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.05 }} className="w-full flex flex-col items-center relative">
                  <BilliardsTable 
                    key={`${gameType}-${mode}-${resetKey}`}
                    mode={mode} 
                    gameType={gameType}
                    onScore={handleScore}
                    onTurnEnd={handleTurnEnd}
                    onAimUpdate={handleAimUpdate}
                    onStateChange={setGameState}
                    externalForce={aiForce}
                    isExpanded={isExpanded}
                    onToggleExpand={setIsExpanded}
                    currentTurn={currentTurn}
                    aiDifficulty={aiDifficulty}
                    userSpin={userSpin}
                    onUserSpinChange={setUserSpin}
                    manualAimAngle={manualAimAngle}
                  />
                  <AnimatePresence>
                    {matchResult && (
                      <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="absolute inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm rounded-xl p-4">
                        <div className="bg-[#1a1e23] border-4 border-[#2a1a0d] p-10 rounded-2xl shadow-[0_0_50px_rgba(34,197,94,0.3)] flex flex-col items-center text-center">
                          <Trophy className={`w-20 h-20 mb-4 ${matchResult === 'win' ? 'text-[var(--accent-neon)]' : 'text-red-500'}`} />
                          <h2 className={`text-4xl font-extrabold mb-2 ${matchResult === 'win' ? 'text-[var(--accent-neon)]' : 'text-red-500'}`}>
                            {matchResult === 'win' ? 'PLAYER WINS!' : 'DEFEAT!'}
                          </h2>
                          <button onClick={handleReset} className="mt-8 px-8 py-3 bg-[var(--accent-neon)] text-black font-bold rounded-xl transition-all">다시 시작</button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Instructions & Goals - Mobile specific Grid - Order 4 */}
          {mode === 'practice' && (
            <div className="grid lg:hidden col-span-1 w-full order-4 gap-4 grid-cols-1 pb-20">
              <div className="panel p-5">
                <h4 className="font-bold mb-2 flex items-center gap-2 text-sm">
                  <Info className="w-4 h-4 text-[var(--accent-neon)]" />
                  조작 방법
                </h4>
                <ul className="text-sm text-[var(--text-secondary)] space-y-3 break-keep">
                  <li className="flex items-start gap-2">
                    <ChevronRight className="w-3 h-3 min-w-[12px] mt-1" /> <span className="leading-snug">끄는 드래그로 <strong className="text-white text-[13px]">방향</strong>을 조절하세요. (<kbd className="bg-white/10 px-1 rounded text-xs">화살표</kbd>로 미세조정)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ChevronRight className="w-3 h-3 min-w-[12px] mt-1" /> <span className="leading-snug"><strong className="text-[var(--accent-neon)] text-[13px]">SIDE(당점)</strong>로 공의 궤적을 제어하세요.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ChevronRight className="w-3 h-3 min-w-[12px] mt-1" /> <span className="leading-snug">하단의 <strong className="text-white text-[13px]">Power Bar</strong>로 정밀한 세기를 조절하세요.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ChevronRight className="w-3 h-3 min-w-[12px] mt-1" /> <span className="leading-snug">파워 조절 후 <strong className="text-white text-[13px]">SHOOT</strong>버튼으로 발사하세요.</span>
                  </li>
                </ul>
              </div>

              <div className="panel p-5">
                <h4 className="font-bold mb-2 flex items-center gap-2 text-sm">
                  <Target className="w-4 h-4 text-yellow-400" />
                  {mode === 'practice' ? '오늘의 목표' : '게임 승리 조건'}
                </h4>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed break-keep">
                  {mode === 'practice' ? (
                    <>
                      {gameType === '8ball' && "포켓볼: 목적구를 넣으면 1점씩 올라갑니다. 점수를 7점 모은 뒤 검은색 8번 공을 넣으면 승리하며, 그 전에 8번 공을 넣으면 패배(파울)로 처리됩니다."}
                      {gameType === '3ball' && "3구: 연속 득점을 위해 공을 모으는 '모아치기'와 정밀한 쿠션 제어로 쓰리쿠션을 완성하세요."}
                      {gameType === '4ball' && "4구: 적구들을 한데 모으는 포지션 플레이로 고득점 연속 득점에 도전하세요."}
                    </>
                  ) : (
                    <>
                      {gameType === '8ball' && "포켓볼: 7점을 먼저 모으고 8번 공을 넣는 플레이어가 승리합니다."}
                      {gameType === '3ball' && "3구: 먼저 10점을 달성하면 AI를 상대로 승리합니다. (쓰리쿠션 성공 시 1점)"}
                      {gameType === '4ball' && "4구: 먼저 10점을 달성하면 AI를 상대로 승리합니다."}
                    </>
                  )}
                </p>
              </div>
            </div>
          )}

          {/* Game Control Panel - Sidebar 2 - Order 3 on Mobile */}
          {mode !== 'theory' && (
            <aside className={`panel p-5 flex flex-col gap-5 order-3 ${isExpanded ? 'lg:order-3 lg:col-start-2' : 'lg:order-1'} shrink-0`}>
            <div className="text-sm uppercase font-bold text-[var(--accent-neon)] tracking-wider border-b border-[var(--accent-neon)]/20 pb-2">물리 제어 파라미터</div>
            <div className="hidden lg:block py-4">
              <div className="text-xs text-[var(--text-secondary)] uppercase font-bold mb-4 flex items-center gap-2">
                <Target className="w-4 h-4 text-[var(--accent-neon)]" />
                SIDE(당점 SPIN)
              </div>
              <SpinController value={userSpin} onChange={setUserSpin} />
            </div>
            <div className="space-y-4">
              <StatGroup label="현재 입사각" value={`${aimData.angle.toFixed(2)}°`} />
              <StatGroup label="타격 강도" value={`${aimData.power.toFixed(1)}%`} />
            </div>
            {/* Shoot button moved to BilliardsTable component */}
            </aside>
          )}
        </div>

              {/* Comprehensive Educational Publisher Content - Placed strictly at the bottom of the page */}
              <div className="w-full px-4 md:px-8 pb-20 max-w-6xl mx-auto">
                <GameGuideSection 
                  gameType={gameType} 
                  onOpenTheory={() => setMode('theory')} 
                />
              </div>
            </>
          )}
        </motion.main>
      )}
      </AnimatePresence>

      <footer className="h-auto py-5 bg-[#0a0c0f] flex flex-col md:flex-row items-center justify-between px-6 md:px-10 text-[11px] text-[#888] border-t border-white/5 gap-4 shrink-0 select-text">
        <div className="flex flex-wrap gap-4 items-center font-bold">
          <button className="cursor-pointer hover:text-[var(--accent-neon)] transition-colors" onClick={() => setMode('dashboard')}>홈</button>
          <button className="cursor-pointer hover:text-[var(--accent-neon)] transition-colors" onClick={() => setMode('practice')}>실전 당구</button>
          <button className="cursor-pointer hover:text-[var(--accent-neon)] transition-colors" onClick={() => setMode('aimatch')}>AI 대결</button>
          <button className="cursor-pointer hover:text-[var(--accent-neon)] transition-colors" onClick={() => setMode('theory')}>당구 이론 & 시스템</button>
          <button className="cursor-pointer hover:text-[var(--accent-neon)] transition-colors" onClick={() => setMode('about')}>소개 (About)</button>
          <button className="cursor-pointer hover:text-[var(--accent-neon)] transition-colors" onClick={() => setMode('contact')}>문의하기 (Contact)</button>
          <button className="cursor-pointer hover:text-[var(--accent-neon)] transition-colors" onClick={() => setMode('terms')}>이용약관</button>
          <button className="cursor-pointer hover:text-[var(--accent-neon)] transition-colors" onClick={() => setMode('policy')}>개인정보처리방침</button>
        </div>
        <div className="text-[10px] text-white/50 text-center md:text-right">
          © 2026 CUEMASTER • AI & PHYSICS BILLIARDS EDUCATION PLATFORM • ALL RIGHTS RESERVED
        </div>
      </footer>
    </div>
  );
}

function NavItem({ icon, label, active, onClick }: { icon?: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <div onClick={onClick} className={`px-3 py-1.5 rounded-full font-bold text-[11px] cursor-pointer transition-all flex items-center gap-2 whitespace-nowrap shrink-0 ${active ? 'bg-[var(--accent-neon)] text-[var(--bg-color)]' : 'hover:bg-white/5 text-[var(--text-secondary)]'}`}>
      {icon}
      <span>{label}</span>
    </div>
  )
}

function StatGroup({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1.5 min-w-fit items-center">
      <div className="text-[10px] text-[var(--text-secondary)] uppercase font-semibold text-center">
        {label}
      </div>
      <div className="text-xl font-bold font-mono text-center">{value}</div>
    </div>
  );
}

function GameTypeButton({ label, active, onClick }: { label: string, active: boolean, onClick: () => void }) {
  return (
    <button onClick={onClick} className={`px-4 py-2 text-xs font-black uppercase tracking-widest transition-all rounded-md shrink-0 ${active ? 'bg-[var(--accent-neon)] text-black' : 'bg-white/5 text-[var(--text-secondary)]'}`}>
      {label}
    </button>
  )
}
