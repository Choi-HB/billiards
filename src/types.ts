export interface Ball {
  id: number;
  x: number;
  y: number;
  color: string;
  isCue?: boolean;
  isPocketed?: boolean;
}

export interface PredictionLine {
  from: { x: number; y: number };
  to: { x: number; y: number };
  type: 'aim' | 'reflection';
}

export type GameState = 'idle' | 'aiming' | 'shooting' | 'moving' | 'pocketed';
export type AppMode = 'dashboard' | 'theory' | 'practice' | 'aimatch' | 'policy' | 'terms' | 'about' | 'contact';
export type GameType = '8ball' | '3ball' | '4ball';
export type AIDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface AimData {
  angle: number;
  power: number;
}
