import React, { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import confetti from 'canvas-confetti';
import { motion } from 'motion/react';
import { 
  TABLE_WIDTH, 
  TABLE_HEIGHT, 
  BALL_RADIUS, 
  POCKET_RADIUS, 
  BALL_COLORS, 
  POCKET_POSITIONS,
  GAME_CONFIGS
} from '../constants';
import { GameState, GameType, AimData } from '../types';

interface BilliardsTableProps {
  mode: 'practice' | 'game';
  gameType?: GameType;
  onScore?: (points: number) => void;
  onTurnEnd?: (scored: boolean) => void;
  onAimUpdate?: (data: AimData) => void;
  externalForce?: { x: number; y: number } | null;
}

const BilliardsTable: React.FC<BilliardsTableProps> = ({ mode, gameType = '8ball', onScore, onTurnEnd, onAimUpdate, externalForce }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scale, setScale] = useState(1);
  const engineRef = useRef<Matter.Engine | null>(null);
  const ballsRef = useRef<Matter.Body[]>([]);
  const shotEventsRef = useRef<{ type: 'ball' | 'cushion', label?: string }[]>([]);
  const scoredThisTurnRef = useRef(false);
  const [gameState, setGameState] = useState<GameState>('idle');
  const gameStateRef = useRef<GameState>('idle');
  const [aimAngle, setAimAngle] = useState(0);
  const [power, setPower] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [reflectionLine, setReflectionLine] = useState<{ x: number, y: number, rx: number, ry: number } | null>(null);

  // Sync ref with state for use in animation loop without triggering effect re-runs
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = Matter.Engine.create({
      gravity: { x: 0, y: 0 },
      enableSleeping: true
    });
    engineRef.current = engine;

    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    // Walls - Thickened to prevent tunneling
    const wallThickness = 100;
    const wallOptions = { 
      isStatic: true, 
      friction: 0.1, 
      restitution: 0.9, // Bouncier cushions for carom
      render: { visible: false } 
    };
    const walls = [
      // Top
      Matter.Bodies.rectangle(TABLE_WIDTH / 2, -wallThickness / 2, TABLE_WIDTH + wallThickness * 2, wallThickness, { ...wallOptions, label: 'wall' }),
      // Bottom
      Matter.Bodies.rectangle(TABLE_WIDTH / 2, TABLE_HEIGHT + wallThickness / 2, TABLE_WIDTH + wallThickness * 2, wallThickness, { ...wallOptions, label: 'wall' }),
      // Left
      Matter.Bodies.rectangle(-wallThickness / 2, TABLE_HEIGHT / 2, wallThickness, TABLE_HEIGHT, { ...wallOptions, label: 'wall' }),
      // Right
      Matter.Bodies.rectangle(TABLE_WIDTH + wallThickness / 2, TABLE_HEIGHT / 2, wallThickness, TABLE_HEIGHT, { ...wallOptions, label: 'wall' }),
    ];

    // Balls
    const balls: Matter.Body[] = [];
    const config = GAME_CONFIGS[gameType];

    if (gameType === '8ball') {
      // Cue ball
      const cueBall = Matter.Bodies.circle(175, TABLE_HEIGHT / 2, BALL_RADIUS, {
        restitution: 0.9,
        friction: 0.05,
        frictionAir: 0.02,
        label: 'cue-ball',
        render: { fillStyle: '#ffffff' }
      });
      balls.push(cueBall);

      // Rack of balls
      const startX = 480;
      const startY = TABLE_HEIGHT / 2;
      let ballIdx = 1;
      for (let i = 0; i < 5; i++) {
        for (let j = 0; j <= i; j++) {
          const b = Matter.Bodies.circle(
            startX + i * (BALL_RADIUS * 2),
            startY - (i * BALL_RADIUS) + (j * BALL_RADIUS * 2),
            BALL_RADIUS,
            {
              restitution: 0.9,
              friction: 0.05,
              frictionAir: 0.02,
              label: `ball-${ballIdx}`,
              render: { fillStyle: BALL_COLORS[ballIdx % BALL_COLORS.length] }
            }
          );
          balls.push(b);
          ballIdx++;
        }
      }
    } else {
      // 3ball or 4ball
      config.balls.forEach(ballConfig => {
        const b = Matter.Bodies.circle(ballConfig.x, ballConfig.y, BALL_RADIUS, {
          restitution: 0.9,
          friction: 0.05,
          frictionAir: 0.02,
          label: ballConfig.label,
          render: { fillStyle: ballConfig.color }
        });
        balls.push(b);
      });
    }

    ballsRef.current = balls;
    Matter.World.add(engine.world, [...walls, ...balls]);

    // Collision Tracking for Carom and 3-Cushion
    Matter.Events.on(engine, 'collisionStart', (event) => {
      event.pairs.forEach(pair => {
        const { bodyA, bodyB } = pair;
        
        // Cushion hit tracking
        if (bodyA.label === 'wall' || bodyB.label === 'wall') {
          const ball = bodyA.label === 'wall' ? bodyB : bodyA;
          if (ball.label === 'cue-ball') {
            shotEventsRef.current.push({ type: 'cushion' });
          }
          return;
        }

        if (gameType === '8ball') return;
        
        if (bodyA.label === 'cue-ball' || bodyB.label === 'cue-ball') {
          const other = bodyA.label === 'cue-ball' ? bodyB : bodyA;
          if (other.label.startsWith('ball-')) {
            // Check if we already hit this ball during this shot
            const alreadyHit = shotEventsRef.current.some(e => e.type === 'ball' && e.label === other.label);
            if (!alreadyHit) {
              shotEventsRef.current.push({ type: 'ball', label: other.label });
            }
          }
        }
      });
    });

    // Custom Render Loop
    const run = () => {
      if (!engineRef.current || !canvasRef.current) return;
      
      // Update engine with sub-steps for better physical stability
      const subSteps = 2;
      for (let i = 0; i < subSteps; i++) {
        Matter.Engine.update(engine, (1000 / 60) / subSteps);
      }

      ctx.clearRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

      // Draw Balls with Gradients and Shadows
      balls.forEach(ball => {
        if (ball.render.visible === false) return;

        const { x, y } = ball.position;

        // Boundary Safety Check: If ball somehow escaped, bring it back
        if (x < -50 || x > TABLE_WIDTH + 50 || y < -50 || y > TABLE_HEIGHT + 50) {
          Matter.Body.setPosition(ball, { x: TABLE_WIDTH / 2, y: TABLE_HEIGHT / 2 });
          Matter.Body.setVelocity(ball, { x: 0, y: 0 });
        }
        
        // Shadow
        ctx.beginPath();
        ctx.ellipse(x + 2, y + 4, BALL_RADIUS, BALL_RADIUS * 0.8, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fill();

        // Ball Body
        const gradient = ctx.createRadialGradient(
          x - BALL_RADIUS / 2.5, 
          y - BALL_RADIUS / 2.5, 
          BALL_RADIUS / 10, 
          x, 
          y, 
          BALL_RADIUS
        );
        
        const baseColor = ball.render.fillStyle || '#fff';
        gradient.addColorStop(0, '#fff');
        gradient.addColorStop(0.3, baseColor);
        gradient.addColorStop(1, 'rgba(0,0,0,0.4)'); // Darker edge for 3D effect

        ctx.beginPath();
        ctx.arc(x, y, BALL_RADIUS, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
      });

      // Pocket Logic - ONLY for 8ball
      if (gameType === '8ball') {
        balls.forEach(ball => {
          POCKET_POSITIONS.forEach(pocket => {
            const dist = Math.hypot(ball.position.x - pocket.x, ball.position.y - pocket.y);
            if (dist < POCKET_RADIUS) {
              if (ball.label === 'cue-ball') {
                Matter.Body.setPosition(ball, { x: 200, y: TABLE_HEIGHT / 2 });
                Matter.Body.setVelocity(ball, { x: 0, y: 0 });
              } else if (ball.render.visible !== false) {
                ball.render.visible = false;
                Matter.Body.setPosition(ball, { x: -1000, y: -1000 }); // Move far away
                Matter.Body.setStatic(ball, true);
                
                // 8-ball scoring: Higher points for higher numbered balls
                const ballNum = parseInt(ball.label.split('-')[1]) || 1;
                const points = ballNum === 8 ? 50 : ballNum * 5;
                onScore?.(points);
                scoredThisTurnRef.current = true;
                
                confetti({
                  particleCount: 50,
                  spread: 60,
                  origin: { 
                    x: (pocket.x + 16) / window.innerWidth, 
                    y: (pocket.y + 16) / window.innerHeight 
                  },
                  colors: [ball.render.fillStyle || '#fff']
                });
              }
            }
          });
        });
      }

      // State Check & Carom Scoring
      const moving = balls.some(b => 
        b.render.visible !== false && 
        (Math.abs(b.velocity.x) > 0.05 || Math.abs(b.velocity.y) > 0.05)
      );

      if (!moving && gameStateRef.current === 'moving') {
        onTurnEnd?.(scoredThisTurnRef.current);
        setGameState('idle');
        
        // Carom Scoring (3-ball / 4-ball)
        if (gameType === '3ball') {
          const events = shotEventsRef.current;
          const hitBalls = events.filter(e => e.type === 'ball');
          
          if (hitBalls.length >= 2) {
            const firstBallIdx = events.findIndex(e => e.type === 'ball');
            const secondBallIdx = events.findIndex((e, idx) => e.type === 'ball' && idx > firstBallIdx);
            
            // Count cushions before the second ball hits
            const cushionsBeforeSecondBall = events.slice(0, secondBallIdx).filter(e => e.type === 'cushion').length;
            const cushionsBeforeFirstBall = events.slice(0, firstBallIdx).filter(e => e.type === 'cushion').length;
            
            // 3-Cushion Rule:
            // 1. Garak-gu (Bank Shot): Cushion first (min 1) AND min 3 cushions total before 2nd ball -> 2 points.
            // 2. Standard: Any sequence that has at least 3 cushions before 2nd ball -> 1 point.
            if (cushionsBeforeSecondBall >= 3) {
              scoredThisTurnRef.current = true;
              if (cushionsBeforeFirstBall >= 1) {
                // Bank shot
                onScore?.(2);
                confetti({
                  particleCount: 200,
                  spread: 120,
                  origin: { y: 0.6 },
                  colors: ['#FFD700', '#ffffff', '#FFA500']
                });
              } else {
                // Standard 3-cushion
                onScore?.(1);
                confetti({
                  particleCount: 100,
                  spread: 80,
                  origin: { y: 0.6 },
                  colors: ['#ffffff', '#ffff00']
                });
              }
            }
          }
        } else if (gameType === '4ball') {
          const hitBalls = shotEventsRef.current.filter(e => e.type === 'ball').map(e => e.label);
          const hitRed1 = hitBalls.includes('ball-red-1');
          const hitRed2 = hitBalls.includes('ball-red-2');
          
          if (hitRed1 && hitRed2) {
            onScore?.(1);
            scoredThisTurnRef.current = true;
            confetti({
              particleCount: 120,
              spread: 90,
              origin: { y: 0.6 },
              colors: ['#ff0000', '#ffffff', '#800000']
            });
          }
        }
        
        shotEventsRef.current = [];
      }

      requestAnimationFrame(run);
    };

    const animId = requestAnimationFrame(run);

    // Responsive scaling
    const handleResize = () => {
      if (containerRef.current) {
        const containerWidth = containerRef.current.offsetWidth;
        const fullTableWidth = TABLE_WIDTH + RAIL_WIDTH_VAL * 2;
        const newScale = Math.min(containerWidth / fullTableWidth, 1);
        setScale(newScale);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animId);
      Matter.Engine.clear(engine);
    };
  }, [onScore, gameType]);

  // Handle external force (AI Gesture)
  useEffect(() => {
    if (externalForce && engineRef.current && ballsRef.current[0]) {
      const cueBall = ballsRef.current[0];
      Matter.Body.applyForce(cueBall, cueBall.position, {
        x: externalForce.x * 0.5,
        y: externalForce.y * 0.5
      });
      setGameState('moving');
      scoredThisTurnRef.current = false;
    }
  }, [externalForce]);

  // Handle pointer events for aiming
  useEffect(() => {
    const handleGlobalPointerMove = (e: PointerEvent) => {
      if (!isDragging || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      // Account for scale when calculating internal coordinates
      const mouseX = (e.clientX - rect.left) / scale;
      const mouseY = (e.clientY - rect.top) / scale;
      
      const cueBall = ballsRef.current[0];
      if (!cueBall) return;
      // Pull-back style (Original behavior)
      const dx = cueBall.position.x - mouseX;
      const dy = cueBall.position.y - mouseY;
      
      const newAngle = Math.atan2(dy, dx);
      const newPower = Math.min(Math.hypot(dx, dy) / 5, 20);
      
      setAimAngle(newAngle);
      setPower(newPower);

      // Reflection Calculation (Incident and Reflection Angles)
      const rayX = Math.cos(newAngle);
      const rayY = Math.sin(newAngle);
      let hitX = cueBall.position.x + rayX * 1000;
      let hitY = cueBall.position.y + rayY * 1000;
      let reflectX = 0;
      let reflectY = 0;
      let hitWall = false;

      // Check boundaries for intersection
      if (rayX > 0) { // Hits right
        const t = (TABLE_WIDTH - cueBall.position.x) / rayX;
        const y = cueBall.position.y + rayY * t;
        if (y >= 0 && y <= TABLE_HEIGHT) { hitX = TABLE_WIDTH; hitY = y; reflectX = -rayX; reflectY = rayY; hitWall = true; }
      } else if (rayX < 0) { // Hits left
        const t = -cueBall.position.x / rayX;
        const y = cueBall.position.y + rayY * t;
        if (y >= 0 && y <= TABLE_HEIGHT) { hitX = 0; hitY = y; reflectX = -rayX; reflectY = rayY; hitWall = true; }
      }
      
      if (rayY > 0) { // Hits bottom
        const t = (TABLE_HEIGHT - cueBall.position.y) / rayY;
        const x = cueBall.position.x + rayX * t;
        if (x >= 0 && x <= TABLE_WIDTH && (!hitWall || t < (hitX - cueBall.position.x) / rayX)) {
           hitX = x; hitY = TABLE_HEIGHT; reflectX = rayX; reflectY = -rayY; hitWall = true;
        }
      } else if (rayY < 0) { // Hits top
        const t = -cueBall.position.y / rayY;
        const x = cueBall.position.x + rayX * t;
        if (x >= 0 && x <= TABLE_WIDTH && (!hitWall || t < (hitX - cueBall.position.x) / rayX)) {
           hitX = x; hitY = 0; reflectX = rayX; reflectY = -rayY; hitWall = true;
        }
      }

      if (hitWall) {
        setReflectionLine({ x: hitX, y: hitY, rx: reflectX, ry: reflectY });
      } else {
        setReflectionLine(null);
      }

      // Convert angle to 0-360 range
      let displayAngle = (newAngle * 180) / Math.PI;
      if (displayAngle < 0) displayAngle += 360;

      // Report aim data to parent
      onAimUpdate?.({
        angle: Math.round(displayAngle),
        power: Math.round((newPower / 20) * 100)
      });
    };

    const handleGlobalPointerUp = () => {
      if (!isDragging) return;
      setIsDragging(false);
      setReflectionLine(null);
      
      const cueBall = ballsRef.current[0];
      if (!cueBall) return;
      
      const force = {
        x: Math.cos(aimAngle) * power * 0.0035,
        y: Math.sin(aimAngle) * power * 0.0035
      };
      
      Matter.Body.applyForce(cueBall, cueBall.position, force);
      setGameState('moving');
      scoredThisTurnRef.current = false;
      setPower(0);
    };

    if (isDragging) {
      window.addEventListener('pointermove', handleGlobalPointerMove);
      window.addEventListener('pointerup', handleGlobalPointerUp);
    }

    return () => {
      window.removeEventListener('pointermove', handleGlobalPointerMove);
      window.removeEventListener('pointerup', handleGlobalPointerUp);
    };
  }, [isDragging, aimAngle, power, onAimUpdate]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (gameState !== 'idle') return;
    setIsDragging(true);
  };

  const RAIL_WIDTH_VAL = 40;

  return (
    <div className="relative flex flex-col items-center w-full max-w-full overflow-hidden" ref={containerRef}>
      {/* Outer Wooden Table Frame */}
      <div 
        className="relative bg-[var(--table-wood)] rounded-xl shadow-[0_40px_100px_rgba(0,0,0,0.8)] border-[2px] border-[#2a1a0d] p-[40px] origin-top"
        style={{ 
          width: TABLE_WIDTH + RAIL_WIDTH_VAL * 2, 
          height: TABLE_HEIGHT + RAIL_WIDTH_VAL * 2,
          transform: `scale(${scale})`,
          marginBottom: (TABLE_HEIGHT + RAIL_WIDTH_VAL * 2) * (scale - 1)
        }}
      >
        {/* Rail Markers (Diamonds) */}
        {/* Top/Bottom Diamonds */}
        {[1, 2, 3, 4, 5, 6, 7].map(i => (
          <React.Fragment key={`h-${i}`}>
            {/* Top */}
            <div 
              className="absolute w-2 h-2 bg-white/80 rounded-full shadow-[0_0_5px_white]"
              style={{ left: RAIL_WIDTH_VAL + (TABLE_WIDTH / 8) * i - 4, top: RAIL_WIDTH_VAL / 2 - 4 }}
            />
            {/* Bottom */}
            <div 
              className="absolute w-2 h-2 bg-white/80 rounded-full shadow-[0_0_5px_white]"
              style={{ left: RAIL_WIDTH_VAL + (TABLE_WIDTH / 8) * i - 4, bottom: RAIL_WIDTH_VAL / 2 - 4 }}
            />
          </React.Fragment>
        ))}
        {/* Left/Right Diamonds */}
        {[1, 2, 3].map(i => (
          <React.Fragment key={`v-${i}`}>
            {/* Left */}
            <div 
              className="absolute w-2 h-2 bg-white/80 rounded-full shadow-[0_0_5px_white]"
              style={{ top: RAIL_WIDTH_VAL + (TABLE_HEIGHT / 4) * i - 4, left: RAIL_WIDTH_VAL / 2 - 4 }}
            />
            {/* Right */}
            <div 
              className="absolute w-2 h-2 bg-white/80 rounded-full shadow-[0_0_5px_white]"
              style={{ top: RAIL_WIDTH_VAL + (TABLE_HEIGHT / 4) * i - 4, right: RAIL_WIDTH_VAL / 2 - 4 }}
            />
          </React.Fragment>
        ))}

        {/* Inner Table (Felt/Slate) */}
        <div 
          className="relative w-full h-full bg-[var(--table-green)] rounded-sm shadow-[inset_0_10px_30px_rgba(0,0,0,0.6)] overflow-hidden cursor-crosshair border-[2px] border-[rgba(0,0,0,0.4)]"
        >
          {/* Pockets - Only for 8ball */}
          {gameType === '8ball' && POCKET_POSITIONS.map((p, i) => (
            <div 
              key={i}
              className="absolute bg-black rounded-full z-10 shadow-[inset_0_4px_8px_rgba(255,255,255,0.1)]"
              style={{ 
                width: POCKET_RADIUS * 2.2, 
                height: POCKET_RADIUS * 2.2, 
                left: p.x - POCKET_RADIUS * 1.1, 
                top: p.y - POCKET_RADIUS * 1.1 
              }}
            />
          ))}

          <canvas 
            ref={canvasRef} 
            width={TABLE_WIDTH} 
            height={TABLE_HEIGHT}
            className="absolute top-0 left-0 z-20 touch-none"
            onPointerDown={handlePointerDown}
          />

          {/* Prediction Lines */}
          {isDragging && ballsRef.current[0] && (
            <svg 
              className="absolute top-0 left-0 w-full h-full pointer-events-none z-30"
              style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT }}
            >
            {/* Primary Aim Line (Incident) */}
            <line 
              x1={ballsRef.current[0].position.x}
              y1={ballsRef.current[0].position.y}
              x2={reflectionLine ? reflectionLine.x : ballsRef.current[0].position.x + Math.cos(aimAngle) * 400}
              y2={reflectionLine ? reflectionLine.y : ballsRef.current[0].position.y + Math.sin(aimAngle) * 400}
              stroke="rgba(255, 255, 255, 0.6)"
              strokeWidth="1.5"
              strokeDasharray="6,4"
            />

            {/* Reflection Line (Calculated Angle) */}
            {reflectionLine && (
              <line 
                x1={reflectionLine.x}
                y1={reflectionLine.y}
                x2={reflectionLine.x + reflectionLine.rx * 2000}
                y2={reflectionLine.y + reflectionLine.ry * 2000}
                stroke="rgba(255, 255, 255, 0.8)"
                strokeWidth="2"
                strokeDasharray="8,4"
              />
            )}
            
            {/* Target Line (Power Indicator) */}
            <line 
              x1={ballsRef.current[0].position.x}
              y1={ballsRef.current[0].position.y}
              x2={ballsRef.current[0].position.x + Math.cos(aimAngle) * (power * 10)}
              y2={ballsRef.current[0].position.y + Math.sin(aimAngle) * (power * 10)}
              stroke="var(--accent-neon)"
              strokeWidth="2"
            />

            {/* Angle Indicator */}
            <g transform={`translate(${ballsRef.current[0].position.x + Math.cos(aimAngle) * 60}, ${ballsRef.current[0].position.y + Math.sin(aimAngle) * 60})`}>
              <circle 
                r="20" 
                fill="none" 
                stroke="var(--accent-neon)" 
                strokeWidth="1"
                style={{ clipPath: 'polygon(50% 50%, 100% 0, 100% 100%)', opacity: 0.6 }}
              />
              <text 
                textAnchor="middle"
                dy=".3em"
                fill="var(--accent-neon)"
                fontSize="10"
                className="font-bold"
                style={{ background: 'rgba(0,0,0,0.6)' }}
              >
                {(() => {
                  let deg = (aimAngle * 180) / Math.PI;
                  if (deg < 0) deg += 360;
                  return Math.round(deg);
                })()}°
              </text>
            </g>
          </svg>
        )}
        </div>
      </div>

      <div className="mt-6 flex gap-6 items-center w-full max-w-2xl">
        <div className="flex-1 panel p-4">
          <div className="flex justify-between mb-2">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)] font-bold">Shot Power</p>
            <p className="text-[10px] font-mono text-[var(--accent-neon)]">{Math.round((power / 20) * 100)}%</p>
          </div>
          <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-[var(--accent-neon)]"
              animate={{ width: `${(power / 20) * 100}%` }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            />
          </div>
        </div>
        
        <div className="panel px-6 py-4 min-w-[140px]">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)] font-bold mb-1">Status</p>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${gameState === 'idle' ? 'bg-[var(--accent-neon)] shadow-[0_0_8px_var(--accent-neon)]' : 'bg-yellow-500 animate-pulse'}`} />
            <p className="font-bold text-xs tracking-widest">{gameState.toUpperCase()}</p>
          </div>
        </div>
      </div>
    </div>
  );
};


export default BilliardsTable;

