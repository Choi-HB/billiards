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
  Minimize,
  Camera,
  Sparkles,
  MapPin,
  Palette,
  ExternalLink,
  Globe
} from 'lucide-react';
import BilliardsTable from './components/BilliardsTable';
import TheorySection from './components/TheorySection';
import { GameGuideSection } from './components/GameGuideSection';
import { GuideLinksSection } from './components/GuideLinksSection';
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
    <div className="min-h-screen bg-[var(--bg-color)] text-[var(--text-primary)] selection:bg-[var(--accent-neon)]/30 flex flex-col w-full max-w-full overflow-x-clip">
      {/* Header */}
      {!isExpanded && (
        <header className="h-[52px] md:h-[60px] px-3 md:px-10 flex items-center justify-between bg-[#1a1e23] border-b border-[var(--border-color)] z-50 w-full max-w-full shrink-0">
          <h1 className="text-lg md:text-xl font-extrabold tracking-[2px] text-[var(--accent-neon)] shrink-0 mr-4 md:mr-8">
            CUEMASTER
          </h1>
          
          <div className="hidden md:flex gap-1 md:gap-4 items-center mr-auto overflow-x-auto no-scrollbar scroll-smooth py-1 px-1">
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
            <NavAnchor 
              icon={<BookOpen className="w-4 h-4" />}
              label="이론 학습" 
              href="/guide/" 
            />
            <NavAnchor 
              icon={<Info className="w-4 h-4" />}
              label="소개" 
              href="/about/" 
            />
            <NavAnchor 
              icon={<ScrollText className="w-4 h-4" />}
              label="문의" 
              href="/contact/" 
            />
          </div>

          <div className="flex md:hidden items-center gap-2 ml-auto">
            <button 
              onClick={handleMuteToggle} 
              className="p-2 rounded-full bg-[#2a2e33] border border-white/10 text-[var(--text-secondary)] hover:text-white transition-colors outline-none"
              title={isMuted ? "소리 켜기" : "소리 끄기"}
              aria-label={isMuted ? "소리 켜기" : "소리 끄기"}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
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
            className="flex-1 w-full max-w-full overflow-x-clip relative"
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
                <div className="flex flex-col gap-6 min-w-0">
                  <motion.div
                    initial={{ opacity: 0, x: -50 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.8 }}
                  >
                    <span className="text-sm font-mono tracking-[0.4em] text-[var(--accent-neon)] uppercase mb-2 block">Premium Billiards Engine</span>
                    <h1 className="text-5xl sm:text-6xl md:text-8xl font-black italic tracking-tight leading-[0.85] mb-6">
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
               <GuideLinksSection />
            </div>
          </motion.main>
      ) : mode === 'policy' || mode === 'terms' || mode === 'about' || mode === 'contact' ? (
        <motion.main 
          key="legal-section"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="flex-1 p-4 lg:p-8 w-full max-w-full overflow-x-clip"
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
          className="flex-1 w-full max-w-full flex flex-col overflow-x-clip"
        >
          {mode === 'theory' ? (
            <div className="w-full flex flex-col items-center">
              <div className="w-full p-4 lg:p-8 flex items-center justify-center">
                <TheorySection />
              </div>
              <GuideLinksSection />
            </div>
          ) : (
            <>
              {/* Game Table Arena */}
              <div className={`w-full max-w-full px-2.5 pt-1.5 pb-3 lg:pt-4 lg:pb-8 lg:px-8 flex flex-col ${isExpanded ? 'lg:grid lg:grid-cols-[1fr_350px] lg:grid-rows-[auto_1fr_auto]' : 'lg:grid lg:grid-cols-[260px_1fr_300px]'} gap-2 lg:gap-6 relative select-none transition-all duration-500`}>
                
                {/* Top Game Navigation Bar (Mobile) - Order 0 */}
                {!isExpanded && (
            <div className="col-span-1 lg:col-span-3 order-0 w-full min-w-0 bg-white/5 backdrop-blur-md rounded-xl border border-white/10 p-1.5 lg:p-2 flex flex-wrap lg:flex-nowrap items-center gap-1.5 lg:gap-2 overflow-x-auto no-scrollbar">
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
            <aside className={`panel p-2.5 lg:p-5 flex flex-col gap-3 lg:gap-4 order-2 w-full min-w-0 ${isExpanded ? 'lg:order-2 lg:col-start-2' : 'lg:order-3'} shrink-0`}>
              {mode === 'aimatch' ? (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-2 divide-x divide-white/10 bg-[var(--bg-color)] py-2.5 px-3 rounded-xl border border-white/10">
                    <StatGroup label="목표 (TARGET)" value={gameType === '8ball' ? '8번 볼(8)' : '10 Pts'} size="sm" />
                    <StatGroup label="현재 턴 (TURN)" value={currentTurn === 'player' ? 'PLAYER' : 'AI'} size="sm" />
                  </div>
                  <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center text-center">
                    <div className={`p-3 rounded-xl flex flex-col items-center border ${currentTurn === 'player' ? 'bg-[var(--accent-neon)]/15 border-[var(--accent-neon)]' : 'bg-black/30 border-white/10'}`}>
                      <span className="text-xs font-bold text-slate-300">PLAYER</span>
                      <span className="text-2xl font-black font-mono text-[var(--accent-neon)]">{playerGameScore}</span>
                    </div>
                    <span className="text-lg font-black text-white/40 px-1">VS</span>
                    <div className={`p-3 rounded-xl flex flex-col items-center border ${currentTurn === 'ai' ? 'bg-red-500/15 border-red-500' : 'bg-black/30 border-white/10'}`}>
                      <span className="text-xs font-bold text-slate-300">AI</span>
                      <span className="text-2xl font-black font-mono text-red-400">{aiGameScore}</span>
                    </div>
                  </div>

                  {/* 게임 규칙 안내 */}
                  <div className="bg-white/[0.04] p-4 rounded-xl border border-white/15">
                    <h4 className="font-bold mb-2.5 flex items-center gap-2 text-sm text-white">
                      <ScrollText className="w-4 h-4 text-emerald-400 shrink-0" />
                      게임 규칙 안내
                    </h4>
                    <div className="text-[13px] lg:text-xs text-slate-200 leading-relaxed space-y-2 break-keep">
                      {gameType === '8ball' && (
                        <div className="animate-in fade-in duration-300">
                          <p className="font-bold text-[var(--accent-neon)] mb-1.5">포켓볼 규칙</p>
                          <ul className="list-disc pl-4 space-y-1.5">
                            <li>목적구들을 포켓에 넣으세요. 모든 공은 1점입니다.</li>
                            <li>7점을 모은 후 <strong className="text-white">8번 공</strong>을 넣으면 승리합니다!</li>
                          </ul>
                        </div>
                      )}
                      {(gameType === '3ball' || gameType === '4ball') && (
                        <div className="animate-in fade-in duration-300">
                          <p className="font-bold text-[var(--accent-neon)] mb-1.5">{gameType === '3ball' ? '3구' : '4구'} 규칙</p>
                          <ul className="list-disc pl-4 space-y-1.5">
                            <li>{gameType === '3ball' ? '두 개의 목적구를 모두 맞춰야 합니다. (쓰리쿠션 필요)' : '목적구 2개를 연달아 맞추면 1점입니다.'}</li>
                            <li>먼저 <strong className="text-white">10점</strong>을 달성하면 승리합니다!</li>
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 조작 방법 */}
                  <div className="bg-white/[0.04] p-4 rounded-xl border border-white/15">
                    <h4 className="font-bold mb-3 flex items-center gap-2 text-sm text-white">
                      <Info className="w-4 h-4 text-[var(--accent-neon)] shrink-0" />
                      조작 방법
                    </h4>
                    <ul className="text-[13px] lg:text-xs text-slate-200 space-y-2.5 break-keep">
                      <li className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-[var(--accent-neon)]/15 text-[var(--accent-neon)] text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5">1</span>
                        <span className="leading-snug">화면을 드래그하여 <strong className="text-white">조준 방향</strong>을 조절하세요. (<kbd className="bg-white/15 px-1.5 py-0.5 rounded text-[11px] text-white">화살표</kbd> 미세조정)</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-[var(--accent-neon)]/15 text-[var(--accent-neon)] text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5">2</span>
                        <span className="leading-snug"><strong className="text-[var(--accent-neon)]">SIDE(당점)</strong>를 조절하여 공의 회전을 지정하세요.</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-[var(--accent-neon)]/15 text-[var(--accent-neon)] text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5">3</span>
                        <span className="leading-snug">상단의 <strong className="text-white">Power Bar</strong>로 세기를 정밀하게 조절하세요.</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-[var(--accent-neon)]/15 text-[var(--accent-neon)] text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5">4</span>
                        <span className="leading-snug">조준과 파워 설정 후 <strong className="text-white">SHOOT</strong> 버튼으로 발사하세요.</span>
                      </li>
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-2 divide-x divide-white/10 w-full bg-[var(--bg-color)] py-2 px-3 lg:p-4 rounded-xl border border-white/10">
                    <StatGroup label="연속 득점" value={consecutiveScore.toString()} accent />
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
          <div className={`flex flex-col items-center justify-start pt-0 lg:pt-0 order-1 w-full min-w-0 max-w-full ${mode === 'theory' ? 'lg:col-span-3 w-full' : (isExpanded ? 'lg:order-1 lg:col-start-1 lg:row-span-3' : 'lg:order-2')} relative`}>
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
            <div className="grid lg:hidden col-span-1 w-full min-w-0 order-4 gap-3 grid-cols-1 pb-2">
              <div className="panel p-4 border-white/15">
                <h4 className="font-bold mb-3 flex items-center gap-2 text-sm text-white">
                  <Info className="w-4 h-4 text-[var(--accent-neon)] shrink-0" />
                  조작 방법
                </h4>
                <ul className="text-[13px] text-slate-200 space-y-2.5 break-keep">
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[var(--accent-neon)]/15 text-[var(--accent-neon)] text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5">1</span>
                    <span className="leading-snug">테이블을 드래그해 <strong className="text-white">조준 방향</strong>을 조절하세요. (<kbd className="bg-white/15 px-1.5 py-0.5 rounded text-[11px] text-white">화살표</kbd> 미세조정)</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[var(--accent-neon)]/15 text-[var(--accent-neon)] text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5">2</span>
                    <span className="leading-snug"><strong className="text-[var(--accent-neon)]">SIDE(당점)</strong>의 빨간 점을 움직여 회전 궤적을 제어하세요.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[var(--accent-neon)]/15 text-[var(--accent-neon)] text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5">3</span>
                    <span className="leading-snug">위쪽 <strong className="text-white">Power Bar</strong>로 타격 세기를 정밀하게 맞추세요.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[var(--accent-neon)]/15 text-[var(--accent-neon)] text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5">4</span>
                    <span className="leading-snug">파워 조절 후 <strong className="text-white">SHOOT</strong> 버튼을 눌러 발사하세요.</span>
                  </li>
                </ul>
              </div>

              <div className="panel p-4 border-white/15">
                <h4 className="font-bold mb-2.5 flex items-center gap-2 text-sm text-white">
                  <Target className="w-4 h-4 text-yellow-400 shrink-0" />
                  오늘의 목표
                </h4>
                <p className="text-[13px] text-slate-200 leading-relaxed break-keep">
                  {gameType === '8ball' && "포켓볼: 목적구를 넣으면 1점씩 올라갑니다. 점수를 7점 모은 뒤 검은색 8번 공을 넣으면 승리하며, 그 전에 8번 공을 넣으면 패배(파울)로 처리됩니다."}
                  {gameType === '3ball' && "3구: 연속 득점을 위해 공을 모으는 '모아치기'와 정밀한 쿠션 제어로 쓰리쿠션을 완성하세요."}
                  {gameType === '4ball' && "4구: 적구들을 한데 모으는 포지션 플레이로 고득점 연속 득점에 도전하세요."}
                </p>
              </div>
            </div>
          )}

          {/* Game Control Panel - Sidebar 2 - Order 3 on Mobile */}
          {mode !== 'theory' && (
            <aside className={`panel p-4 lg:p-5 flex flex-col gap-4 order-3 w-full min-w-0 ${isExpanded ? 'lg:order-3 lg:col-start-2' : 'lg:order-1'} shrink-0`}>
            <div className="text-xs lg:text-sm uppercase font-bold text-[var(--accent-neon)] tracking-wider border-b border-[var(--accent-neon)]/20 pb-2">물리 제어 파라미터</div>
            <div className="hidden lg:block py-4">
              <div className="text-xs text-[var(--text-secondary)] uppercase font-bold mb-4 flex items-center gap-2">
                <Target className="w-4 h-4 text-[var(--accent-neon)]" />
                SIDE(당점 SPIN)
              </div>
              <SpinController value={userSpin} onChange={setUserSpin} />
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-3">
              <div className="bg-[var(--bg-color)] py-2.5 px-3 rounded-xl border border-white/10">
                <StatGroup label="현재 입사각" value={`${aimData.angle.toFixed(2)}°`} size="sm" />
              </div>
              <div className="bg-[var(--bg-color)] py-2.5 px-3 rounded-xl border border-white/10">
                <StatGroup label="타격 강도" value={`${aimData.power.toFixed(1)}%`} accent size="sm" />
              </div>
            </div>
            {/* Shoot button moved to BilliardsTable component */}
            </aside>
          )}
        </div>

              {/* Comprehensive Educational Publisher Content - Placed strictly at the bottom of the page */}
              <div className="w-full max-w-6xl mx-auto px-3 md:px-8 pt-2 pb-10">
                <GameGuideSection 
                  gameType={gameType} 
                  onOpenTheory={() => setMode('theory')} 
                />
              </div>
              <GuideLinksSection className="pb-14" />
            </>
          )}
        </motion.main>
      )}
      </AnimatePresence>

      {/* Recommended Family Sites Section */}
      {!isExpanded && (
        <section
          aria-label="추천 패밀리 사이트"
          className="w-full bg-[#0e1319] border-t border-white/10 py-6 px-4 md:px-10 shrink-0"
        >
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center gap-2 mb-4">
              <Globe className="w-4 h-4 text-[var(--accent-neon)] shrink-0" />
              <h2 className="text-sm font-extrabold tracking-wide text-white">
                추천 패밀리 사이트
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {FAMILY_SITES.map((site) => (
                <a
                  key={site.url}
                  href={site.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-[var(--accent-neon)]/50 transition-all"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-[var(--accent-neon)]/10 text-[var(--accent-neon)] flex items-center justify-center shrink-0">
                      {site.icon}
                    </span>
                    <span className="text-[13px] font-bold text-slate-100 group-hover:text-[var(--accent-neon)] transition-colors truncate">
                      {site.name}
                    </span>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-white/40 group-hover:text-[var(--accent-neon)] shrink-0 transition-colors" />
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      <footer className={`h-auto py-5 ${!isExpanded ? 'pb-24 md:pb-5' : ''} bg-[#0a0c0f] flex flex-col md:flex-row items-center justify-between px-4 md:px-10 text-[11px] text-[#888] border-t border-white/5 gap-4 shrink-0 select-text`}>
        <div className="flex flex-wrap justify-center md:justify-start gap-x-4 gap-y-2 items-center font-bold">
          <button className="cursor-pointer hover:text-[var(--accent-neon)] transition-colors" onClick={() => setMode('dashboard')}>홈</button>
          <button className="cursor-pointer hover:text-[var(--accent-neon)] transition-colors" onClick={() => setMode('practice')}>실전 당구</button>
          <button className="cursor-pointer hover:text-[var(--accent-neon)] transition-colors" onClick={() => setMode('aimatch')}>AI 대결</button>
          <a className="cursor-pointer hover:text-[var(--accent-neon)] transition-colors" href="/guide/">당구 이론 &amp; 시스템</a>
          <a className="cursor-pointer hover:text-[var(--accent-neon)] transition-colors" href="/about/">소개 (About)</a>
          <a className="cursor-pointer hover:text-[var(--accent-neon)] transition-colors" href="/contact/">문의하기 (Contact)</a>
          <a className="cursor-pointer hover:text-[var(--accent-neon)] transition-colors" href="/terms/">이용약관</a>
          <a className="cursor-pointer hover:text-[var(--accent-neon)] transition-colors" href="/privacy/">개인정보처리방침</a>
        </div>
        <div className="text-[10px] text-white/50 text-center md:text-right">
          © 2026 CUEMASTER • AI & PHYSICS BILLIARDS EDUCATION PLATFORM • ALL RIGHTS RESERVED
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar - Hidden when playing in Expanded (Large Screen) mode */}
      {!isExpanded && (
        <nav
          aria-label="모바일 하단 메뉴"
          className="fixed bottom-0 inset-x-0 z-[110] md:hidden bg-[#13171c]/95 backdrop-blur-lg border-t border-white/15 shadow-[0_-8px_30px_rgba(0,0,0,0.65)] pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-5 h-[62px] items-center px-1">
            <MobileBottomNavItem
              icon={<LayoutDashboard className="w-5 h-5" />}
              label="홈"
              active={mode === 'dashboard'}
              onClick={() => setMode('dashboard')}
            />
            <MobileBottomNavItem
              icon={<Target className="w-5 h-5" />}
              label="실전 연습"
              active={mode === 'practice'}
              onClick={() => setMode('practice')}
            />
            <MobileBottomNavItem
              icon={<Trophy className="w-5 h-5" />}
              label="AI 매치"
              active={mode === 'aimatch'}
              onClick={() => setMode('aimatch')}
            />
            <MobileBottomNavLink
              icon={<BookOpen className="w-5 h-5" />}
              label="이론 학습"
              href="/guide/"
            />
            <MobileBottomNavLink
              icon={<Info className="w-5 h-5" />}
              label="소개"
              href="/about/"
            />
          </div>
        </nav>
      )}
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

function NavAnchor({ icon, label, href }: { icon?: React.ReactNode; label: string; href: string }) {
  return (
    <a
      href={href}
      className="px-3 py-1.5 rounded-full font-bold text-[11px] cursor-pointer transition-all flex items-center gap-2 whitespace-nowrap shrink-0 hover:bg-white/5 text-[var(--text-secondary)] hover:text-white"
    >
      {icon}
      <span>{label}</span>
    </a>
  )
}

function MobileBottomNavLink({ icon, label, href }: { icon: React.ReactNode; label: string; href: string }) {
  return (
    <a
      href={href}
      className="flex flex-col items-center justify-center gap-1 h-full py-1.5 px-1 rounded-xl transition-all cursor-pointer select-none text-[var(--text-secondary)] hover:text-white active:bg-white/5"
    >
      <span className="transition-transform duration-150">
        {icon}
      </span>
      <span className="text-[11px] font-bold leading-none whitespace-nowrap">
        {label}
      </span>
    </a>
  );
}

function MobileBottomNavItem({ icon, label, active, onClick }: { icon: React.ReactNode; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-1 h-full py-1.5 px-1 rounded-xl transition-all cursor-pointer select-none ${
        active
          ? 'text-[var(--accent-neon)] bg-[var(--accent-neon)]/10'
          : 'text-[var(--text-secondary)] hover:text-white active:bg-white/5'
      }`}
    >
      <span className={`transition-transform duration-150 ${active ? 'scale-110' : ''}`}>
        {icon}
      </span>
      <span className="text-[11px] font-bold leading-none whitespace-nowrap">
        {label}
      </span>
    </button>
  );
}

function StatGroup({ label, value, accent = false, size = 'md' }: { label: string; value: string; accent?: boolean; size?: 'sm' | 'md' }) {
  return (
    <div className="flex flex-col gap-1 min-w-0 items-center text-center">
      <div className="text-[11px] text-slate-300 uppercase font-bold tracking-wide">
        {label}
      </div>
      <div className={`${size === 'sm' ? 'text-sm font-bold' : 'text-lg lg:text-xl font-black'} font-mono ${accent ? 'text-[var(--accent-neon)]' : 'text-white'}`}>
        {value}
      </div>
    </div>
  );
}

const FAMILY_SITES = [
  {
    name: '해외배경 사진찍기',
    url: 'https://product-bakone.pages.dev/',
    icon: <Camera className="w-4 h-4" />,
  },
  {
    name: '고양이 소리번역실',
    url: 'https://yaongtrans.pages.dev/',
    icon: <Volume2 className="w-4 h-4" />,
  },
  {
    name: '무료 로또 자동 생성기',
    url: 'https://lottograe.pages.dev/',
    icon: <Sparkles className="w-4 h-4" />,
  },
  {
    name: '서울전통시장 구경하기',
    url: 'https://seoulmarket-es1.pages.dev/',
    icon: <MapPin className="w-4 h-4" />,
  },
  {
    name: 'AI진단 퍼스널컬러',
    url: 'https://personalcolor-ao0.pages.dev/',
    icon: <Palette className="w-4 h-4" />,
  },
];

function GameTypeButton({ label, active, onClick }: { label: string, active: boolean, onClick: () => void }) {
  return (
    <button onClick={onClick} className={`px-3.5 py-1.5 lg:px-4 lg:py-2 text-xs font-black uppercase tracking-widest transition-all rounded-md shrink-0 ${active ? 'bg-[var(--accent-neon)] text-black' : 'bg-white/5 text-[var(--text-secondary)]'}`}>
      {label}
    </button>
  )
}
