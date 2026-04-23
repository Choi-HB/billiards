import React, { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import { motion, AnimatePresence } from 'motion/react';
import { Maximize, Minimize, Target } from 'lucide-react';
import { soundManager } from '../lib/sound';
import { 
  TABLE_WIDTH, 
  TABLE_HEIGHT, 
  POCKET_BALL_RADIUS,
  CAROM_BALL_RADIUS,
  POCKET_RADIUS, 
  BALL_COLORS, 
  POCKET_POSITIONS,
  GAME_CONFIGS,
  WALL_BOUNCE,
  BALL_RESTITUTION,
  MAX_POWER,
  FRICTION
} from '../constants';
import { GameState, GameType, AimData } from '../types';

interface BilliardsTableProps {
  mode: 'practice' | 'aimatch';
  gameType?: GameType;
  onScore?: (points: number, ballLabel?: string) => void;
  onTurnEnd?: (scored: boolean) => void;
  onAimUpdate?: (data: AimData) => void;
  onStateChange?: (state: GameState) => void;
  externalForce?: { id: number; x: number; y: number } | null;
  isExpanded?: boolean;
  onToggleExpand?: (expand: boolean) => void;
  currentTurn?: 'player' | 'ai';
  aiDifficulty?: 'beginner' | 'intermediate' | 'advanced';
  userSpin?: number;
  manualAimAngle?: number;
}

const BilliardsTable: React.FC<BilliardsTableProps> = ({ 
  mode, 
  gameType = '8ball', 
  onScore, 
  onTurnEnd, 
  onAimUpdate, 
  onStateChange,
  externalForce, 
  isExpanded = false, 
  onToggleExpand, 
  currentTurn = 'player', 
  aiDifficulty = 'beginner', 
  userSpin = 0,
  manualAimAngle,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scale, setScale] = useState(1);
  const engineRef = useRef<Matter.Engine | null>(null);
  const ballsRef = useRef<Matter.Body[]>([]);
  const shotEventsRef = useRef<{ type: 'ball' | 'cushion', label?: string }[]>([]);
  const scoredThisTurnRef = useRef(false);
  const isFoulThisTurnRef = useRef(false);
  const lastAimUpdateRef = useRef<number>(0);
  const [gameState, setGameState] = useState<GameState>('idle');
  const gameStateRef = useRef<GameState>('idle');
  const [aimAngle, setAimAngle] = useState(0);
  const [power, setPower] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [trajectory, setTrajectory] = useState<{ x: number, y: number, hitType?: 'wall' | 'ball' }[]>([]);
  const [isStriking, setIsStriking] = useState(false);
  const [isRotated, setIsRotated] = useState(false);
  const [scorePopup, setScorePopup] = useState<{ show: boolean, points: number, id: number, text?: string }>({ show: false, points: 0, id: 0 });

  const lastReportedAngleRef = useRef<number | null>(null);

  // Sync manual aim angle from parent (Only during player turn)
  useEffect(() => {
    // Only update internal state from prop if we are NOT dragging and the prop has actually changed 
    // from what we last reported to the parent. This prevents "snap-back" where the parent's
    // slightly stale throttled state overwrites the final precise drag position.
    if (manualAimAngle !== undefined && !isDragging && (currentTurn === 'player' || mode !== 'aimatch')) {
      if (manualAimAngle !== lastReportedAngleRef.current) {
        const angleRad = (manualAimAngle * Math.PI) / 180;
        setAimAngle(angleRad);
        
        const cueBall = getActiveCueBall();
        if (cueBall && gameState === 'idle') {
          const pts = calculateTrajectoryPoints(cueBall, angleRad, power);
          setTrajectory(pts);
        }
        lastReportedAngleRef.current = manualAimAngle;
      }
    }
  }, [manualAimAngle, isDragging, gameState, power, currentTurn, mode]);

  const [isAiAiming, setIsAiAiming] = useState(false);
  
  useEffect(() => {
    onStateChange?.(gameState);
  }, [gameState, onStateChange]);

  const currentBallRadius = gameType === '8ball' ? POCKET_BALL_RADIUS : CAROM_BALL_RADIUS;

  // Refs for callbacks to prevent unnecessary engine re-creation
  const onScoreRef = useRef(onScore);
  const onTurnEndRef = useRef(onTurnEnd);
  const currentTurnRef = useRef(currentTurn);
  const modeRef = useRef(mode);

  useEffect(() => {
    onScoreRef.current = onScore;
  }, [onScore]);

  useEffect(() => {
    onTurnEndRef.current = onTurnEnd;
  }, [onTurnEnd]);

  useEffect(() => {
    currentTurnRef.current = currentTurn;
  }, [currentTurn]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const getActiveCueBall = () => {
    const balls = ballsRef.current;
    if (!balls || balls.length === 0) return null;

    if (gameType === '8ball') {
      return balls.find(b => b.label === 'cue-ball') || balls[0];
    }
    
    // In Carom (3-ball/4-ball), AI typically uses the yellow ball, Player uses white (cue-ball).
    if (mode === 'aimatch' && currentTurn === 'ai') {
      return balls.find(b => b.label === 'ball-yellow') || balls.find(b => b.label === 'cue-ball') || balls[0];
    }
    
    // Player turn or Practice mode
    return balls.find(b => b.label === 'cue-ball') || balls[0];
  };

  const calculateTrajectoryPoints = (cueBall: Matter.Body, targetAngle: number, customPower?: number) => {
    const pts: { x: number, y: number, hitType?: 'wall' | 'ball' }[] = [{ x: cueBall.position.x, y: cueBall.position.y }];
    let currX = cueBall.position.x;
    let currY = cueBall.position.y;
    
    // If we are just rotating the angle, power might be 0. Set a default to show trajectory length.
    const activePower = customPower !== undefined ? customPower : Math.max(power, MAX_POWER * 0.5);

    // Scale: power 100 -> velocity 28.0 px/frame (Medium-heavy carom power)
    let currentSpeed = activePower * 0.28; 
    let currVX = Math.cos(targetAngle) * currentSpeed;
    let currVY = Math.sin(targetAngle) * currentSpeed;
    
    // Initial spin angular velocity
    let currentSpin = userSpin === 0 ? 0 : userSpin * 0.15;

    const minX = currentBallRadius;
    const maxX = TABLE_WIDTH - currentBallRadius;
    const minY = currentBallRadius;
    const maxY = TABLE_HEIGHT - currentBallRadius;

    const otherBalls = ballsRef.current.filter(b => b !== cueBall && b.render.visible !== false);

    // Show more bounces for carom games
    const maxPredictedBounces = gameType === '8ball' ? 2 : 5;

    for (let bounce = 0; bounce < maxPredictedBounces; bounce++) {
      let t = Infinity;
      let hitType: 'wall' | 'ball' = 'wall';
      let side = '';

      const currRayX = Math.sign(currVX) === 0 ? 0.000001 : currVX / Math.hypot(currVX, currVY);
      const currRayY = Math.sign(currVY) === 0 ? 0.000001 : currVY / Math.hypot(currVX, currVY);

      if (currRayX > 0.0001) {
        const tX = (maxX - currX) / currRayX;
        if (tX > 0.001 && tX < t) { t = tX; side = 'right'; hitType = 'wall'; }
      } else if (currRayX < -0.0001) {
        const tX = (minX - currX) / currRayX;
        if (tX > 0.001 && tX < t) { t = tX; side = 'left'; hitType = 'wall'; }
      }

      if (currRayY > 0.0001) {
        const tY = (maxY - currY) / currRayY;
        if (tY > 0.001 && tY < t) { t = tY; side = 'bottom'; hitType = 'wall'; }
      } else if (currRayY < -0.0001) {
        const tY = (minY - currY) / currRayY;
        if (tY > 0.001 && tY < t) { t = tY; side = 'top'; hitType = 'wall'; }
      }

      for (let idx = 0; idx < otherBalls.length; idx++) {
        const ball = otherBalls[idx];
        const dx = ball.position.x - currX;
        const dy = ball.position.y - currY;
        const b = dx * currRayX + dy * currRayY;
        
        if (b > 0) {
          const c = dx * dx + dy * dy - (currentBallRadius * 2) * (currentBallRadius * 2);
          const disc = b * b - c;
          if (disc >= 0) {
            const tBall = b - Math.sqrt(disc);
            if (tBall > 0.001 && tBall < t) {
              t = tBall;
              hitType = 'ball';
            }
          }
        }
      }

      if (t === Infinity) break;

      // Apply rolling friction along the predicted segment
      const steps = t / Math.max(1, currentSpeed);
      const speedFactor = Math.pow(1 - FRICTION, steps);
      currentSpeed *= speedFactor;
      
      // Stop prediction if speed drops too low
      if (currentSpeed < 0.1) {
         const stopSteps = Math.log(0.08 / (currentSpeed / speedFactor)) / Math.log(1 - FRICTION);
         const stopDist = stopSteps * (currentSpeed / speedFactor);
         currX += currRayX * Math.min(t, stopDist);
         currY += currRayY * Math.min(t, stopDist);
         pts.push({ x: currX, y: currY, hitType });
         break;
      }

      currX += currRayX * t;
      currY += currRayY * t;
      pts.push({ x: currX, y: currY, hitType });

      if (hitType === 'ball') {
        const ball = otherBalls.find(b => Math.hypot(b.position.x - currX, b.position.y - currY) < currentBallRadius * 2.2);
        if (ball) {
          const normalX = (currX - ball.position.x) / (currentBallRadius * 2);
          const normalY = (currY - ball.position.y) / (currentBallRadius * 2);
          const dot = (currRayX * currentSpeed) * normalX + (currRayY * currentSpeed) * normalY;
          currVX = (currRayX * currentSpeed) - 2 * dot * normalX;
          currVY = (currRayY * currentSpeed) - 2 * dot * normalY;
          currentSpeed = Math.hypot(currVX, currVY) * BALL_RESTITUTION;
        }
        if (gameType === '8ball') break; 
      } else {
        // Wall Bounce with Spin
        let wallNormal = { x: 0, y: 0 };
        if (side === 'left') { wallNormal = { x: 1, y: 0 }; currVX = Math.abs(currRayX * currentSpeed) * WALL_BOUNCE; currVY = currRayY * currentSpeed; }
        else if (side === 'right') { wallNormal = { x: -1, y: 0 }; currVX = -Math.abs(currRayX * currentSpeed) * WALL_BOUNCE; currVY = currRayY * currentSpeed; }
        else if (side === 'top') { wallNormal = { x: 0, y: 1 }; currVY = Math.abs(currRayY * currentSpeed) * WALL_BOUNCE; currVX = currRayX * currentSpeed; }
        else if (side === 'bottom') { wallNormal = { x: 0, y: -1 }; currVY = -Math.abs(currRayY * currentSpeed) * WALL_BOUNCE; currVX = currRayX * currentSpeed; }

        if (Math.abs(currentSpin) > 0.005) {
          let tangentX = 0;
          let tangentY = 0;
          if (side === 'top') tangentX = 1;
          else if (side === 'bottom') tangentX = -1;
          else if (side === 'left') tangentY = -1;
          else if (side === 'right') tangentY = 1;
          
          const spinFactor = 0.45;
          const spinEffect = currentSpin * spinFactor * Math.max(1, currentSpeed * 0.1); 
          const dot = (currVX * (tangentX * spinEffect)) + (currVY * (tangentY * spinEffect));
          const isRunning = dot > 0;
          const energyFactor = isRunning ? 1.0 : 0.95; 

          currVX = (currVX + tangentX * spinEffect) * energyFactor;
          currVY = (currVY + tangentY * spinEffect) * energyFactor;
          currentSpin *= 0.85;
        }
        currentSpeed = Math.hypot(currVX, currVY);
      }

      currX += (currVX / Math.max(0.1, currentSpeed)) * 0.1;
      currY += (currVY / Math.max(0.1, currentSpeed)) * 0.1;
    }
    
    // Ensure at least one line segment is visible even if no hits predicted
    if (pts.length < 2) {
       pts.push({
         x: cueBall.position.x + Math.cos(targetAngle) * 100,
         y: cueBall.position.y + Math.sin(targetAngle) * 100
       });
    }
    
    return pts;
  };

  const lastTimeRef = useRef<number | null>(null);

  // Move resize logic out of engine effect to easily bind to isExpanded
  const handleResize = () => {
    if (!containerRef.current) return;
    const fullTableWidth = TABLE_WIDTH + 80; // RAIL_WIDTH_VAL is 40
    const fullTableHeight = TABLE_HEIGHT + 80;
    
    if (isExpanded) {
      const isPortrait = window.innerHeight > window.innerWidth;
      setIsRotated(isPortrait);
      
      // Account for compact SHOOT/Slider row in expanded view (approx 100px buffer)
      const uiBuffer = 100;
      const availableWidth = window.innerWidth - 40;
      const availableHeight = window.innerHeight - uiBuffer;
      
      const scaleX = availableWidth / (isPortrait ? fullTableHeight : fullTableWidth);
      const scaleY = availableHeight / (isPortrait ? fullTableWidth : fullTableHeight);
      
      setScale(Math.min(scaleX, scaleY, 1.5)); // Max scale 1.5 to prevent pixelation
    } else {
      setIsRotated(false);
      const containerWidth = containerRef.current.offsetWidth;
      setScale(Math.min(containerWidth / fullTableWidth, 1));
    }
  };

  useEffect(() => {
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isExpanded]);

  useEffect(() => {
    if (scorePopup.show) {
      const timer = setTimeout(() => {
        setScorePopup(prev => prev.id === scorePopup.id ? { ...prev, show: false } : prev);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [scorePopup.id, scorePopup.show]);

  // Sync ref with state for use in animation loop without triggering effect re-runs
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // Hook to handle snapping cue stick to closest rail after turn passes back to player
  const prevGameStateRef = useRef(gameState);
  useEffect(() => {
    if (prevGameStateRef.current !== 'idle' && gameState === 'idle' && currentTurn === 'player') {
      const cueBall = getActiveCueBall();
      if (cueBall && onAimUpdate) {
        const { x, y } = cueBall.position;
        const distLeft = x;
        const distRight = TABLE_WIDTH - x;
        const distTop = y;
        const distBottom = TABLE_HEIGHT - y;
        const minDist = Math.min(distLeft, distRight, distTop, distBottom);

        let newAngle = 0;
        if (minDist === distLeft) newAngle = 0;
        else if (minDist === distRight) newAngle = Math.PI;
        else if (minDist === distTop) newAngle = Math.PI / 2;
        else if (minDist === distBottom) newAngle = -Math.PI / 2;

        onAimUpdate({ angle: newAngle, power: 0 }); // Provide safe default angle (facing away from closest rail)
      }
    }
    prevGameStateRef.current = gameState;
  }, [gameState, currentTurn, onAimUpdate]);

  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = Matter.Engine.create({
      gravity: { x: 0, y: 0 },
      enableSleeping: false, // Must be false or balls ignore manual velocity application from rest
      positionIterations: 20, 
      velocityIterations: 20  
    });
    engineRef.current = engine;

    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    // Walls - Thickened to prevent tunneling
    const wallThickness = 100;
    const wallOptions = { 
      isStatic: true, 
      friction: 0.15, // Increased from 0.05 to further prevent "sliding" along cushions
      frictionStatic: 0.0, 
      frictionAir: 0.0,
      restitution: WALL_BOUNCE, 
      render: { visible: false },
      slop: 0.01 // Increased slightly to prevent "stuck" physics issues at low speeds
    };
    const walls = [
      // Top
      Matter.Bodies.rectangle(TABLE_WIDTH / 2, -wallThickness / 2, TABLE_WIDTH + wallThickness * 2, wallThickness, { ...wallOptions, label: 'wall-top' }),
      // Bottom
      Matter.Bodies.rectangle(TABLE_WIDTH / 2, TABLE_HEIGHT + wallThickness / 2, TABLE_WIDTH + wallThickness * 2, wallThickness, { ...wallOptions, label: 'wall-bottom' }),
      // Left
      Matter.Bodies.rectangle(-wallThickness / 2, TABLE_HEIGHT / 2, wallThickness, TABLE_HEIGHT, { ...wallOptions, label: 'wall-left' }),
      // Right
      Matter.Bodies.rectangle(TABLE_WIDTH + wallThickness / 2, TABLE_HEIGHT / 2, wallThickness, TABLE_HEIGHT, { ...wallOptions, label: 'wall-right' }),
    ];

    // Balls
    const balls: Matter.Body[] = [];
    const config = GAME_CONFIGS[gameType];
    const ballFriction = 0.01; // Further reduced for "gliding" feel
    const ballRestitution = BALL_RESTITUTION; 
    
    // Low air friction to keep momentum longer
    const engineFriction = FRICTION * 0.8; 

    if (gameType === '8ball') {
      // Cue ball
      const cueBall = Matter.Bodies.circle(175, TABLE_HEIGHT / 2, currentBallRadius, {
        restitution: ballRestitution,
        friction: 0.01,
        frictionStatic: 0.01,
        frictionAir: engineFriction, 
        slop: 0.005,
        label: 'cue-ball',
        render: { fillStyle: '#ffffff' }
      });
      balls.push(cueBall);

      // Rack of balls
      const startX = 480;
      const startY = TABLE_HEIGHT / 2;
      let ballIdx = 1;
      let rackPositionIndex = 0;
      for (let i = 0; i < 5; i++) {
        for (let j = 0; j <= i; j++) {
          let assignedIdx = ballIdx;
          // In standard 8-ball, the 8-ball is in the middle of the 3rd row (index 4 in 0-based layout: 0; 1,2; 3,4,5 => 4th)
          // i=2, j=1 is the middle ball
          if (i === 2 && j === 1) {
             assignedIdx = 8;
          } else if (ballIdx === 8) {
             assignedIdx = 15; // Swap out the one that would have been 8
          }
          const b = Matter.Bodies.circle(
            startX + i * (currentBallRadius * 1.98), // Slightly tighter to ensure touching
            startY - (i * currentBallRadius) + (j * currentBallRadius * 2),
            currentBallRadius,
            {
              restitution: ballRestitution,
              friction: 0.01,
              frictionStatic: 0.01,
              frictionAir: engineFriction, 
              slop: 0.01,
              label: `ball-${assignedIdx}`,
              render: { fillStyle: assignedIdx === 8 ? '#111111' : BALL_COLORS[(assignedIdx - 1) % BALL_COLORS.length] }
            }
          );
          balls.push(b);
          ballIdx++;
          rackPositionIndex++;
        }
      }
    } else {
      // 3ball or 4ball
      config.balls.forEach(ballConfig => {
        const b = Matter.Bodies.circle(ballConfig.x, ballConfig.y, currentBallRadius, {
          restitution: ballRestitution,
          friction: 0.01,
          frictionStatic: 0.01,
          frictionAir: engineFriction, 
          slop: 0.01,
          label: ballConfig.label,
          render: { fillStyle: ballConfig.color }
        });
        balls.push(b);
      });
    }

    ballsRef.current = balls;
    // Boundary Safety Check: Reset if way out of bounds
    balls.forEach(ball => {
      const { x, y } = ball.position;
      if (x < -100 || x > TABLE_WIDTH * 1.5 || y < -100 || y > TABLE_HEIGHT * 1.5) {
          console.warn("Ball escaped boundary, resetting:", ball.label);
          Matter.Body.setPosition(ball, { x: TABLE_WIDTH / 2, y: TABLE_HEIGHT / 2 });
          Matter.Body.setVelocity(ball, { x: 0, y: 0 });
      }
    });

    Matter.World.add(engine.world, [...walls, ...balls]);

    // Consolidated Collision Handler: Logic for Sounds, Scoring, and Spin (English)
    Matter.Events.on(engine, 'collisionStart', (event) => {
      event.pairs.forEach(pair => {
        const { bodyA, bodyB } = pair;
        
        // Compute combined velocity for sound amplitude
        const combinedVelocity = Math.abs(bodyA.velocity.x) + Math.abs(bodyA.velocity.y) + 
                                Math.abs(bodyB.velocity.x) + Math.abs(bodyB.velocity.y);

        // Define active cue ball for tracking based on current turn
        let activeCueLabel = 'cue-ball';
        if (modeRef.current === 'aimatch' && currentTurnRef.current === 'ai' && (gameType === '3ball' || gameType === '4ball')) {
            activeCueLabel = 'ball-yellow';
        }

        // --- 1. WALL COLLISION (Spin & Sound) ---
        if (bodyA.label.startsWith('wall') || bodyB.label.startsWith('wall')) {
          const ball = bodyA.label.startsWith('wall') ? bodyB : bodyA;
          const wall = bodyA.label.startsWith('wall') ? bodyA : bodyB;
          
          // Prevent rapid multi-collision triggering exactly in sub-step loops
          const now = performance.now();
          if ((ball as any)._lastCushionHit && now - (ball as any)._lastCushionHit < 50) {
              return; // Already processed a cushion hit recently, prevent exponential loop
          }
          (ball as any)._lastCushionHit = now;

          soundManager.playWall(combinedVelocity);

          // Track cushion hits for effect
          const hitPos = { x: ball.position.x, y: ball.position.y };
          
          shotEventsRef.current.push({ 
            type: 'cushion', 
            label: wall.label,
            timestamp: now, 
            x: hitPos.x, 
            y: hitPos.y 
          });

          if (wall.label === 'wall-top') {
            hitPos.y = 0;
          }
          else if (wall.label === 'wall-bottom') {
            hitPos.y = TABLE_HEIGHT;
          }
          else if (wall.label === 'wall-left') {
            hitPos.x = 0;
          }
          else if (wall.label === 'wall-right') {
            hitPos.x = TABLE_WIDTH;
          }

          // Push cushion event with coordinates for visual pulse
          shotEventsRef.current.push({ 
            type: 'cushion', 
            timestamp: now, 
            x: hitPos.x, 
            y: hitPos.y 
          });
        }

        // --- 2. BALL COLLISION (Scoring & sound) ---
        soundManager.playCollision(combinedVelocity);

        if (gameType === '8ball') return;
        
        if (bodyA.label === activeCueLabel || bodyB.label === activeCueLabel) {
          const other = bodyA.label === activeCueLabel ? bodyB : bodyA;
          if (other.label.startsWith('ball-') || other.label === 'cue-ball') {
            // Check if we already hit this ball during this specific shot
            const alreadyHit = shotEventsRef.current.some(e => e.type === 'ball' && e.label === other.label);
            if (!alreadyHit) {
              shotEventsRef.current.push({ type: 'ball', label: other.label });
            }
          }
        }
      });
    });

    // Custom Render Loop
    let isLoopActive = true;
    const run = (time: number) => {
      if (!engineRef.current || !canvasRef.current || !isLoopActive) return;
      
      const deltaTime = lastTimeRef.current !== null ? time - lastTimeRef.current : 16.67;
      lastTimeRef.current = time;

      // Cap elapsed time to prevent physics blowup from hidden tabs
      const clampedDelta = Math.min(deltaTime, 33.33);

      try {
        Matter.Engine.update(engine, clampedDelta);
      } catch (e) {
        console.error("Matter.js Engine crashed! Recovering...", e);
      }

      // Pre-check for NaN/Infinity to prevent Canvas from destroying the whole scene
      balls.forEach(ball => {
        let { x, y } = ball.position;
        const vel = ball.velocity;
        
        // If physics breaks, simply clamp to 0 and position roughly in center 
        // to prevent full scene destruction without triggering full simulation resets
        if (!isFinite(x) || !isFinite(y) || !isFinite(vel.x) || !isFinite(vel.y) ||
            x < -800 || x > TABLE_WIDTH + 800 || y < -800 || y > TABLE_HEIGHT + 800) {
            Matter.Body.setPosition(ball, { 
                x: Math.max(currentBallRadius, Math.min(TABLE_WIDTH - currentBallRadius, Number.isFinite(x) ? x : TABLE_WIDTH / 2)), 
                y: Math.max(currentBallRadius, Math.min(TABLE_HEIGHT - currentBallRadius, Number.isFinite(y) ? y : TABLE_HEIGHT / 2)) 
            });
            Matter.Body.setVelocity(ball, { x: 0, y: 0 });
            Matter.Body.setAngularVelocity(ball, 0);
        }
      });

      // Carom visibility enforcement
      balls.forEach(ball => {
        if (gameType !== '8ball' && (ball.render as any).visible === false) {
           (ball.render as any).visible = true;
           Matter.Body.setStatic(ball, false);
        }
      });

      // Apply active damping to ensure balls come to a clean stop smoothly
      balls.forEach(b => {
        const speedSq = b.velocity.x * b.velocity.x + b.velocity.y * b.velocity.y;
        // Even lower threshold (0.001) to prevent "magnet sticking" effect at cushions
        if (speedSq > 0 && speedSq < 0.001) { 
          Matter.Body.setVelocity(b, { x: 0, y: 0 });
          Matter.Body.setAngularVelocity(b, 0);
        }
      });

      ctx.clearRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

      // Draw Cushion Hit Effects
      shotEventsRef.current.filter(e => e.type === 'cushion' && e.timestamp && (time - e.timestamp < 600)).forEach(hit => {
         if (hit.x !== undefined && hit.y !== undefined) {
           const age = Math.max(0, time - hit.timestamp!);
           const progress = age / 600;
           ctx.save();
           ctx.beginPath();
           const radius = Math.max(0.1, 4 + progress * 20);
           ctx.arc(hit.x, hit.y, radius, 0, Math.PI * 2);
           ctx.strokeStyle = `rgba(56, 189, 248, ${0.4 * (1 - progress)})`;
           ctx.lineWidth = 2;
           ctx.stroke();
           ctx.restore();
         }
      });

      // Draw Balls with Gradients and Shadows
      balls.forEach(ball => {
        if (ball.render.visible === false) return;

        const { x, y } = ball.position;
        
        // Shadow
        ctx.beginPath();
        ctx.ellipse(x + 2, y + 4, currentBallRadius, currentBallRadius * 0.8, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fill();

        // Ball Body
        const gradient = ctx.createRadialGradient(
          x - currentBallRadius / 2.5, 
          y - currentBallRadius / 2.5, 
          currentBallRadius / 10, 
          x, 
          y, 
          currentBallRadius
        );
        
        const baseColor = ball.render.fillStyle || '#fff';
        gradient.addColorStop(0, '#fff');
        gradient.addColorStop(0.3, baseColor);
        gradient.addColorStop(1, 'rgba(0,0,0,0.4)'); // Darker edge for 3D effect

        ctx.beginPath();
        ctx.arc(x, y, currentBallRadius, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();

        // Ready indicator for cue ball when idle
        if (gameStateRef.current === 'idle' && (ball.label === 'cue-ball' || (modeRef.current === 'aimatch' && currentTurnRef.current === 'ai' && ball.label === 'ball-yellow'))) {
           ctx.save();
           // Smooth pulsing halo - Optimized: removed shadowBlur for performance
           const pulse = Math.sin(Date.now() / 300) * 0.2 + 0.8; 
           
           ctx.beginPath();
           ctx.arc(x, y, currentBallRadius + 2 + (pulse * 6), 0, Math.PI * 2);
           ctx.strokeStyle = '#22c55e';
           ctx.lineWidth = 2;
           ctx.globalAlpha = (1 - pulse) * 0.4 + 0.1;
           ctx.stroke();
           
           // Inner aura
           ctx.beginPath();
           ctx.arc(x, y, currentBallRadius + 4, 0, Math.PI * 2);
           ctx.strokeStyle = '#22c55e';
           ctx.lineWidth = 1.5;
           ctx.globalAlpha = 0.3 * pulse;
           ctx.stroke();
           
           ctx.restore();
        }
      });

      // Check continuous scoring during movement
      if (gameStateRef.current === 'moving') {
        if (gameType === '8ball') {
           // 8-ball is handled within the pocket logic directly below since we have access to it
        } else if (gameType === '3ball' && !scoredThisTurnRef.current) {
          const events = shotEventsRef.current;
          const hitBalls = events.filter(e => e.type === 'ball');
          
          if (hitBalls.length >= 2) {
            const firstBallIdx = events.findIndex(e => e.type === 'ball');
            const secondBallIdx = events.findIndex((e, idx) => e.type === 'ball' && idx > firstBallIdx);
            
            const cushionsBeforeSecondBall = events.slice(0, secondBallIdx).filter(e => e.type === 'cushion').length;
            const cushionsBeforeFirstBall = events.slice(0, firstBallIdx).filter(e => e.type === 'cushion').length;
            
            if (cushionsBeforeSecondBall >= 3) {
              scoredThisTurnRef.current = true;
              if (cushionsBeforeFirstBall >= 1) {
                onScoreRef.current?.(2);
                setScorePopup(prev => ({ show: true, points: 2, id: prev.id + 1 }));
              } else {
                onScoreRef.current?.(1);
                setScorePopup(prev => ({ show: true, points: 1, id: prev.id + 1 }));
              }
            }
          }
        } else if (gameType === '4ball') {
          const events = shotEventsRef.current.filter(e => e.type === 'ball');
          const hitBalls = events.map(e => e.label);
          const hitRed1 = hitBalls.includes('ball-red-1');
          const hitRed2 = hitBalls.includes('ball-red-2');
          
          const currentCueLabel = (modeRef.current === 'aimatch' && currentTurnRef.current === 'ai') ? 'ball-yellow' : 'cue-ball';
          const opponentLabel = currentCueLabel === 'cue-ball' ? 'ball-yellow' : 'cue-ball';
          const hitOpponentAnytime = hitBalls.includes(opponentLabel);
          
          // FOUL CHECK: Always active until the shot stops
          if (hitOpponentAnytime && !isFoulThisTurnRef.current) {
             const alreadyScored = scoredThisTurnRef.current && !isFoulThisTurnRef.current;
             
             isFoulThisTurnRef.current = true; 
             scoredThisTurnRef.current = true; 

             // If we already added +1 for hitting reds, we must deduct 2 to reach -1 total.
             const pointsToApply = alreadyScored ? -2 : -1;
             onScoreRef.current?.(pointsToApply);
             setScorePopup(prev => ({ show: true, points: 0, text: "파울! (상대 공 타격)", id: prev.id + 1 }));
          }

          // SCORE CHECK: Only if not already fouled and not already scored
          if (hitRed1 && hitRed2 && !hitOpponentAnytime && !scoredThisTurnRef.current) {
            scoredThisTurnRef.current = true;
            isFoulThisTurnRef.current = false;
            onScoreRef.current?.(1);
            setScorePopup(prev => ({ show: true, points: 1, text: "득점 성공!", id: prev.id + 1 }));
          }
        }
      }

      // Pocket Logic - ONLY for 8ball
      if (gameType === '8ball') {
        balls.forEach(ball => {
          if (ball.render.visible === false) return;
          
          POCKET_POSITIONS.forEach(pocket => {
            const dist = Math.hypot(ball.position.x - pocket.x, ball.position.y - pocket.y);
            // Pocket detection: Increased precision. Radius 22 -> 18 to prevent grazing-pockets
            if (dist < 18) {
              if (ball.label === 'cue-ball') {
                soundManager.playPocketDrop();
                Matter.Body.setPosition(ball, { x: 200, y: TABLE_HEIGHT / 2 });
                Matter.Body.setVelocity(ball, { x: 0, y: 0 });
                isFoulThisTurnRef.current = true;
                scoredThisTurnRef.current = true;
                setScorePopup(prev => ({ show: true, points: 0, text: "파울! (흰 공 포켓)", id: prev.id + 1 }));
              } else {
                soundManager.playPocketDrop();
                ball.render.visible = false;
                Matter.Body.setPosition(ball, { x: -1000, y: -1000 });
                Matter.Body.setStatic(ball, true);
                
                // 8-ball scoring
                const points = 1;
                const ballNum = parseInt(ball.label.split('-')[1]) || 1;
                const isBlack = ballNum === 8;
                const popupText = isBlack ? "★ 8번 블랙볼! ★" : `목적구 포켓! (${ballNum}번)`;

                onScoreRef.current?.(points, ball.label);
                scoredThisTurnRef.current = true;
                setScorePopup(prev => ({ show: true, points, text: popupText, id: prev.id + 1 }));
              }
            }
          });
        });
      }

  // State Check: Refined threshold for smoother stops and better turn detection
  const moving = balls.some(b => 
    b.render.visible !== false && 
    (Math.abs(b.velocity.x) > 0.01 || Math.abs(b.velocity.y) > 0.01)
  );

      if (!moving && gameStateRef.current === 'moving') {
        // Force all balls to a complete stop to prevent tiny creeping/vibration
        balls.forEach(b => {
          Matter.Body.setVelocity(b, { x: 0, y: 0 });
          Matter.Body.setAngularVelocity(b, 0);
        });

        gameStateRef.current = 'idle';

        // Additional carom check for "no balls hit" (foul)
        if ((gameType === '4ball' || gameType === '3ball') && !scoredThisTurnRef.current) {
          const events = shotEventsRef.current.filter(e => e.type === 'ball');
          if (events.length === 0) {
            scoredThisTurnRef.current = true;
            isFoulThisTurnRef.current = true;
            onScoreRef.current?.(-1); // Penalty for missing everything
            setScorePopup(prev => ({ show: true, points: 0, text: "파울! (무득점 감점)", id: prev.id + 1 }));
          }
        }

        // Only keep turn if we scored and DID NOT foul
        const shouldKeepTurn = scoredThisTurnRef.current && !isFoulThisTurnRef.current;
        onTurnEndRef.current?.(shouldKeepTurn);
        setGameState('idle');
        shotEventsRef.current = [];
      }

      requestAnimationFrame((t) => {
        if (isLoopActive) run(t);
      });
    };

    lastTimeRef.current = performance.now();
    const animId = requestAnimationFrame(run);

    return () => {
      isLoopActive = false;
      cancelAnimationFrame(animId);
      
      if (engineRef.current) {
        Matter.Composite.clear(engineRef.current.world, false);
        Matter.World.clear(engineRef.current.world, false);
        Matter.Engine.clear(engineRef.current);
        engineRef.current = null;
      }
      ballsRef.current = [];
      lastTimeRef.current = null;
    };
    // --- CLEANUP ---
    return () => {
      isLoopActive = false;
      Matter.Events.off(engine, 'collisionStart');
      Matter.Engine.clear(engine);
      Matter.World.clear(engine.world, false);
      if (engineRef.current === engine) engineRef.current = null;
    };
  }, [gameType, mode]); // Removed resetKey which is handled by component key prop

  const lastAppliedForceId = useRef<number | null>(null);

  // Handle external force (AI Match logic)
  useEffect(() => {
    if (externalForce && engineRef.current && lastAppliedForceId.current !== externalForce.id) {
      lastAppliedForceId.current = externalForce.id;
      const cueBall = getActiveCueBall();
      if (!cueBall) return;
      
      const shotPower = 100; // Use provided power context if necessary

      soundManager.playCueHit(shotPower * 10);
      
      // Use setVelocity for instantaneous shot - more reliable across platforms
      // Direct velocity scaling for better feel and reliability
      // Scale: power 100 -> velocity 100.0 px/frame (Balanced carom feel)
      const vMultiplier = 1.0;
      Matter.Body.setVelocity(cueBall, {
        x: (externalForce.x / 0.012) * vMultiplier, 
        y: (externalForce.y / 0.012) * vMultiplier
      });

      // Apply correct spin using userSpin (Right slider = Right English = CW spin in engine)
      // Exactly 0 at center as per user request
      const sideSpin = userSpin === 0 ? 0 : (userSpin * 0.15);
      Matter.Body.setAngularVelocity(cueBall, sideSpin);

      gameStateRef.current = 'moving';
      setGameState('moving');
      scoredThisTurnRef.current = false;
    }
  }, [externalForce, userSpin]);

  // Refs for real-time aiming values to avoid re-binding listeners every frame
  const aimValuesRef = useRef({ angle: aimAngle, power: power });
  useEffect(() => {
    aimValuesRef.current = { angle: aimAngle, power: power };
  }, [aimAngle, power]);

  // Handle pointer events for aiming
  useEffect(() => {
    const handleGlobalPointerMove = (e: PointerEvent) => {
      if (!isDragging || !canvasRef.current) return;
      
      const cueBall = getActiveCueBall();
      if (!cueBall) return;

      const rect = canvasRef.current.getBoundingClientRect();
      const scaleX = rect.width / TABLE_WIDTH;
      const scaleY = rect.height / TABLE_HEIGHT;

      // Get Cue Ball's current screen position by logic mapping 
      let cueBallScreenX, cueBallScreenY;
      if (isRotated) {
        // In 90deg CW rotation:
        // Table (0,0) is at Rect Top-Right corner.
        // Table width (X) goes Screen DOWN (+Y).
        // Table height (Y) goes Screen LEFT (-X).
        cueBallScreenX = rect.right - (cueBall.position.y * scaleY); 
        cueBallScreenY = rect.top + (cueBall.position.x * scaleX);
      } else {
        cueBallScreenX = rect.left + (cueBall.position.x * scaleX);
        cueBallScreenY = rect.top + (cueBall.position.y * scaleY);
      }

      // Vector from mouse to cue ball center
      const dx_screen = cueBallScreenX - e.clientX;
      const dy_screen = cueBallScreenY - e.clientY;
      
      let newAngle;
      if (isRotated) {
        // Table X axis is Screen Y (+dy)
        // Table Y axis is Screen -X (-dx)
        // atan2(target_y, target_x)
        newAngle = Math.atan2(-dx_screen, dy_screen);
      } else {
        newAngle = Math.atan2(dy_screen, dx_screen);
      }
      
      const newPower = Math.min(Math.hypot(dx_screen, dy_screen) / (4 * scale), MAX_POWER);
      
      setAimAngle(newAngle);
      setPower(newPower);

      const pts = calculateTrajectoryPoints(cueBall, newAngle, newPower);
      setTrajectory(pts);

      let displayAngle = (newAngle * 180) / Math.PI;
      while (displayAngle < 0) displayAngle += 360;
      while (displayAngle >= 360) displayAngle -= 360;

      const now = Date.now();
      if (now - lastAimUpdateRef.current > 32) { 
        const roundedAngle = Math.round(displayAngle);
        onAimUpdate?.({
          angle: roundedAngle,
          power: Math.round((newPower / MAX_POWER) * 100)
        });
        lastReportedAngleRef.current = roundedAngle;
        lastAimUpdateRef.current = now;
      }
    };

    const handleGlobalPointerUp = () => {
      if (!isDragging) return;
      setIsDragging(false);
      
      // Report final aim state to parent explicitly on release
      const cueBall = getActiveCueBall();
      if (cueBall) {
        // Use latest values from ref for final report
        const finalAngle = aimValuesRef.current.angle;
        const finalPower = aimValuesRef.current.power;
        
        let displayAngle = (finalAngle * 180) / Math.PI;
        while (displayAngle < 0) displayAngle += 360;
        while (displayAngle >= 360) displayAngle -= 360;

        const roundedAngle = Math.round(displayAngle);
        onAimUpdate?.({
          angle: roundedAngle,
          power: Math.round((finalPower / MAX_POWER) * 100)
        });
        lastReportedAngleRef.current = roundedAngle;
      }
    };

    if (isDragging) {
      // Use pointer events for cross-platform stability
      window.addEventListener('pointermove', handleGlobalPointerMove);
      window.addEventListener('pointerup', handleGlobalPointerUp);
      
      // Initial calculation if we just started dragging
      const cueBall = getActiveCueBall();
      if (cueBall) {
        const pts = calculateTrajectoryPoints(cueBall, aimValuesRef.current.angle, aimValuesRef.current.power);
        setTrajectory(pts);
      }
    }

    return () => {
      window.removeEventListener('pointermove', handleGlobalPointerMove);
      window.removeEventListener('pointerup', handleGlobalPointerUp);
    };
  }, [isDragging, onAimUpdate, isRotated, scale, gameType]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (gameState !== 'idle' || currentTurn === 'ai') return;
    setIsDragging(true);
  };

  // Sync ref with current state for the shooting logic to ensure we always use the freshest values
  const aimStateRef = useRef({ angle: aimAngle, power: power, userSpin: userSpin });
  useEffect(() => {
    aimStateRef.current = { angle: aimAngle, power: power, userSpin: userSpin };
  }, [aimAngle, power, userSpin]);

  // Unified SHOOT listener using refs for zero-lag and perfect state consistency
  useEffect(() => {
    const handleShoot = () => {
      const cueBall = getActiveCueBall();
      if (!cueBall || gameStateRef.current !== 'idle') return;

      const { angle: currentAngle, power: currentPower, userSpin: currentSpin } = aimStateRef.current;
      
      if (currentPower < 1) return; // Prevent accidental misfires on small taps

      setIsStriking(true);

      // Delayed physics for animation effect
      setTimeout(() => {
        const velocity = {
          x: Math.cos(currentAngle) * currentPower * 0.28,
          y: Math.sin(currentAngle) * currentPower * 0.28
        };
        
        soundManager.playCueHit(currentPower * 10);
        Matter.Body.setVelocity(cueBall, velocity);
        
        // Apply correct spin using userSpin
        const sideSpin = currentSpin === 0 ? 0 : (currentSpin * 0.15);
        Matter.Body.setAngularVelocity(cueBall, sideSpin);
        
        gameStateRef.current = 'moving';
        setGameState('moving');
        scoredThisTurnRef.current = false;
        isFoulThisTurnRef.current = false;
        setPower(0);
        setTrajectory([]);
        setIsStriking(false);
      }, 150);
    };

    window.addEventListener('app-shoot', handleShoot);
    return () => window.removeEventListener('app-shoot', handleShoot);
  }, []); // Re-attached only on mount, uses refs for latest data

  const isAiThinkingRef = useRef(false);

  useEffect(() => {
    let shootTimer: NodeJS.Timeout;

    // Safety check: if we are supposed to be in AI turn but isAiThinking is false and gameState is idle
    // This helps if the effect was interrupted or didn't fire due to race conditions
    if (mode === 'aimatch' && currentTurn === 'ai' && gameState === 'idle' && !isAiThinkingRef.current) {
      
      const thinkTimeout = setTimeout(() => {
        // Double check state after small delay
        if (gameStateRef.current !== 'idle' || currentTurnRef.current !== 'ai') {
          isAiThinkingRef.current = false;
          return;
        }

        // AI Turn Logic start
        isAiThinkingRef.current = true;
        const cueBall = getActiveCueBall();
        if (!cueBall) return;
        
        let targetAngle = 0;
        let powerAmt = 15; // length of aim predictor, 0 to 20

        const errorMargin = Math.PI / 180; // 1 degree
        const randomFactor = aiDifficulty === 'beginner' 
            ? errorMargin * 6.0 // <200
            : aiDifficulty === 'intermediate' 
                ? errorMargin * 1.5 // 200-500
                : errorMargin * 0.05; // 500+

        const targets = ballsRef.current.filter(b => b.render.visible !== false && b !== cueBall);
        
        if (targets.length > 0) {
          const luckFactor = Math.random();
          const skillThreshold = aiDifficulty === 'beginner' ? 0.2 : aiDifficulty === 'intermediate' ? 0.6 : 0.95;
          const isSmartShot = luckFactor < skillThreshold;

          if (gameType === '8ball') {
            // ... 8ball AI ...
            let bestScore = -Infinity;
            let bestAngle = 0;
            let bestPower = 15;
            const numberedTargets = targets.filter(t => t.label.startsWith('ball-'));
            const targetSet = numberedTargets.length > 0 ? numberedTargets : targets;

            targetSet.forEach(target => {
              POCKET_POSITIONS.forEach(pocket => {
                 const dxP = pocket.x - target.position.x;
                 const dyP = pocket.y - target.position.y;
                 const distP = Math.hypot(dxP, dyP);
                 const gx = target.position.x - (dxP / distP) * (currentBallRadius * 2);
                 const gy = target.position.y - (dyP / distP) * (currentBallRadius * 2);
                 const dxC = gx - cueBall.position.x;
                 const dyC = gy - cueBall.position.y;
                 const distC = Math.hypot(dxC, dyC);
                 const angleToGhost = Math.atan2(dyC, dxC);
                 const angleToPocket = Math.atan2(dyP, dxP);
                 let cutAngle = Math.abs(angleToGhost - angleToPocket);
                 while (cutAngle > Math.PI) cutAngle = 2 * Math.PI - cutAngle;

                 if (cutAngle < Math.PI / 2.5) {
                     const score = 1000 - distC - (distP * 1.2) - (cutAngle * 300);
                     if (score > bestScore) {
                         bestScore = score;
                         bestAngle = angleToGhost;
                         bestPower = Math.min(MAX_POWER, Math.max(12, (distC + distP) / MAX_POWER));
                     }
                 }
              });
            });

            if (bestScore !== -Infinity) {
                targetAngle = bestAngle;
                powerAmt = Math.min(bestPower, 25);
            } else {
                const target = targetSet[Math.floor(Math.random() * targetSet.length)];
                targetAngle = Math.atan2(target.position.y - cueBall.position.y, target.position.x - cueBall.position.x);
            }
          } else {
            // 3-ball / 4-ball AI
            let bestScore = -Infinity;
            let bestAngle = 0;
            let bestPower = 15;

            for(let i=0; i<targets.length; i++) {
               for(let j=0; j<targets.length; j++) {
                  if (i===j) continue;
                  const t1 = targets[i];
                  const t2 = targets[j];
                  const dx1 = t1.position.x - cueBall.position.x;
                  const dy1 = t1.position.y - cueBall.position.y;
                  const dist1 = Math.hypot(dx1, dy1);
                  const dx2 = t2.position.x - t1.position.x;
                  const dy2 = t2.position.y - t1.position.y;
                  const dist2 = Math.hypot(dx2, dy2);
                  const angle1 = Math.atan2(dy1, dx1);
                  const angle2 = Math.atan2(dy2, dx2);
                  let diff = angle2 - angle1;
                  while(diff < -Math.PI) diff += Math.PI * 2;
                  while(diff > Math.PI) diff -= Math.PI * 2;
                  const offsetRatio = Math.max(-1, Math.min(1, diff / (Math.PI / 2.5)));
                  const pX = -Math.sin(angle1);
                  const pY = Math.cos(angle1);
                  const contactDist = currentBallRadius * 2;
                  const ghostX = t1.position.x + pX * offsetRatio * contactDist;
                  const ghostY = t1.position.y + pY * offsetRatio * contactDist;
                  const dxGhost = ghostX - cueBall.position.x;
                  const dyGhost = ghostY - cueBall.position.y;
                  const angleToGhost = Math.atan2(dyGhost, dxGhost);
                  let score = 2000 - dist1 - dist2 - (Math.abs(diff) * 100);
                  
                  if (gameType === '4ball') {
                     const isT1Red = t1.label.startsWith('ball-red');
                     const isT2Red = t2.label.startsWith('ball-red');
                     const isT1Opponent = t1.label === 'cue-ball' || t1.label === 'ball-yellow';
                     const isT2Opponent = t2.label === 'cue-ball' || t2.label === 'ball-yellow';
                     if (isT1Red && isT2Red) score += 3000;
                     else if (isT1Red) score += 1000;
                     if (isT1Opponent) score -= 5000;
                     if (isT2Opponent) score -= 1000;
                  }

                  if (score > bestScore) {
                      bestScore = score;
                      bestAngle = angleToGhost;
                      bestPower = Math.min(MAX_POWER, Math.max(16, (dist1 + dist2) / (MAX_POWER * 0.1))); // Adjusted for power calculation
                  }
               }
            }
            if (bestScore !== -Infinity) {
                targetAngle = bestAngle;
                powerAmt = 25; // Standard aim point
            } else {
                targetAngle = Math.atan2(targets[0].position.y - cueBall.position.y, targets[0].position.x - cueBall.position.x);
            }
          }
        }

        targetAngle += (Math.random() - 0.5) * randomFactor;
        let finalPower = powerAmt * (aiDifficulty === 'advanced' ? 3.5 : aiDifficulty === 'intermediate' ? 2.5 : 1.8);
        finalPower = Math.min(MAX_POWER, Math.max(20, finalPower));

        setAimAngle(targetAngle);
        setPower(finalPower);
        const pts = calculateTrajectoryPoints(cueBall, targetAngle, finalPower);
        setTrajectory(pts);
        setIsAiAiming(true);

        shootTimer = setTimeout(() => {
          setIsAiAiming(false);
          setTrajectory([]);
          const velocity = {
            x: Math.cos(targetAngle) * finalPower * 0.28,
            y: Math.sin(targetAngle) * finalPower * 0.28
          };
          let aiSpin = 0;
          if (aiDifficulty === 'advanced') aiSpin = (Math.random() - 0.5) * 0.45; 
          else if (aiDifficulty === 'intermediate') aiSpin = (Math.random() - 0.5) * 0.25;

          soundManager.playCueHit(finalPower * 10);
          Matter.Body.setVelocity(cueBall, velocity);
          Matter.Body.setAngularVelocity(cueBall, aiSpin);
          gameStateRef.current = 'moving';
          setGameState('moving');
          scoredThisTurnRef.current = false;
          setPower(0);
          isAiThinkingRef.current = false;
        }, 1500);

      }, 500); // 500ms think delay

      return () => {
        clearTimeout(thinkTimeout);
        if (shootTimer) clearTimeout(shootTimer);
        isAiThinkingRef.current = false;
      };
    }
  }, [currentTurn, gameState, mode, aiDifficulty, gameType]);

  const RAIL_WIDTH_VAL = 40;

  const wrapperClasses = isExpanded 
    ? "fixed inset-0 z-[120] bg-black/95 flex flex-col items-center justify-center p-4 touch-none overflow-hidden" 
    : "relative flex flex-col items-center w-full max-w-full z-10";

  const fullTableWidth = TABLE_WIDTH + RAIL_WIDTH_VAL * 2;
  const fullTableHeight = TABLE_HEIGHT + RAIL_WIDTH_VAL * 2;

  // Actual visual footprint for layout calculation when scaled
  const displayWidth = isRotated ? fullTableHeight * scale : fullTableWidth * scale;
  const displayHeight = isRotated ? fullTableWidth * scale : fullTableHeight * scale;

  return (
    <div 
      className={wrapperClasses} 
      ref={containerRef}
      style={!isExpanded ? { height: 'auto', minHeight: displayHeight + 120 } : {}}
    >
      <div 
        className="flex items-center justify-center overflow-visible shrink-0"
        style={!isExpanded ? { height: displayHeight, width: displayWidth } : { width: displayWidth, height: displayHeight }}
      >
        {/* Outer Wooden Table Frame */}
        <div 
          className="relative bg-[var(--table-wood)] rounded-xl shadow-[0_40px_100px_rgba(0,0,0,0.8)] border-[2px] border-[#2a1a0d] p-[40px] transition-transform duration-300 pointer-events-auto"
          onPointerDown={handlePointerDown}
          style={{ 
            transformOrigin: 'center',
            width: fullTableWidth, 
            height: fullTableHeight,
            transform: isRotated ? `scale(${scale}) rotate(90deg)` : `scale(${scale})`,
            position: 'absolute'
          }}
        >
        {/* Screen Toggle Button (YouTube Style Corners) */}
        <button
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggleExpand?.(!isExpanded); }}
          className="absolute z-[100] w-[44px] h-[44px] flex items-center justify-center text-white/80 hover:text-white transition-all bg-black/60 hover:bg-black/80 rounded-lg outline-none cursor-pointer border-2 border-white/20 hover:border-white/40 shadow-lg"
          style={{
            ...(isRotated ? { top: -2, left: -2 } : { top: -2, right: -2 }),
            transform: isRotated ? 'rotate(-90deg)' : 'none'
          }}
          title={isExpanded ? "축소" : "전체화면"}
        >
          {isExpanded ? <Minimize className="w-7 h-7 shrink-0 stroke-[2.5]" /> : <Maximize className="w-7 h-7 shrink-0 stroke-[2.5]" />}
        </button>

        {/* Score Popup Overlay */}
        <AnimatePresence>
          {scorePopup.show && (
            <motion.div
              initial={{ opacity: 0, y: 50, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -50, scale: 1.2 }}
              className="absolute inset-0 m-auto flex flex-col items-center justify-center pointer-events-none z-[150]"
            >
              <div className="bg-black/90 text-[var(--accent-neon)] px-12 py-8 rounded-3xl border border-[var(--accent-neon)] shadow-[0_0_50px_rgba(34,197,94,0.4)] flex flex-col items-center backdrop-blur-sm whitespace-nowrap">
                {scorePopup.text ? (
                  <span className="text-4xl md:text-5xl font-black shadow-black drop-shadow-md text-yellow-300">
                    {scorePopup.text}
                  </span>
                ) : (
                  <>
                    <span className="text-3xl font-bold mb-3 tracking-widest shadow-black drop-shadow-md">점수</span>
                    <span className="text-7xl font-black italic shadow-black drop-shadow-lg">+{scorePopup.points}</span>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Rail Markers (Professional Diamonds) */}
        {/* Top/Bottom Diamonds */}
        {[1, 2, 3, 4, 5, 6, 7].map(i => (
          <React.Fragment key={`h-${i}`}>
            {/* Top Diamonds */}
            <div 
              className="absolute w-2 h-2 bg-yellow-100/90 shadow-[0_0_8px_rgba(255,255,255,0.6)] z-[5] pointer-events-none"
              style={{ 
                left: RAIL_WIDTH_VAL + (TABLE_WIDTH / 8) * i - 4, 
                top: RAIL_WIDTH_VAL / 2 - 4,
                clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)'
              }}
            />
            {/* Bottom Diamonds */}
            <div 
              className="absolute w-2 h-2 bg-yellow-100/90 shadow-[0_0_8px_rgba(255,255,255,0.6)] z-[5] pointer-events-none"
              style={{ 
                left: RAIL_WIDTH_VAL + (TABLE_WIDTH / 8) * i - 4, 
                bottom: RAIL_WIDTH_VAL / 2 - 4,
                clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)'
              }}
            />
          </React.Fragment>
        ))}
        {/* Left/Right Diamonds */}
        {[1, 2, 3].map(i => (
          <React.Fragment key={`v-${i}`}>
            {/* Left Diamonds */}
            <div 
              className="absolute w-2 h-2 bg-yellow-100/90 shadow-[0_0_8px_rgba(255,255,255,0.6)] z-[5] pointer-events-none"
              style={{ 
                top: RAIL_WIDTH_VAL + (TABLE_HEIGHT / 4) * i - 4, 
                left: RAIL_WIDTH_VAL / 2 - 4,
                clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)'
              }}
            />
            {/* Right Diamonds */}
            <div 
              className="absolute w-2 h-2 bg-yellow-100/90 shadow-[0_0_8px_rgba(255,255,255,0.6)] z-[5] pointer-events-none"
              style={{ 
                top: RAIL_WIDTH_VAL + (TABLE_HEIGHT / 4) * i - 4, 
                right: RAIL_WIDTH_VAL / 2 - 4,
                clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)'
              }}
            />
          </React.Fragment>
        ))}

        {/* Inner Table (Felt/Slate) */}
        <div 
          className="relative w-full h-full bg-[#1b4d32] rounded-lg shadow-[inset_0_20px_50px_rgba(0,0,0,0.8),inset_0_-10px_40px_rgba(0,0,0,0.6)] cursor-crosshair overflow-hidden border border-black/30"
          style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT }}
        >
          {/* Pockets - Only for 8ball */}
          {gameType === '8ball' && POCKET_POSITIONS.map((p, i) => (
            <div 
              key={i}
              className="absolute z-[40] rounded-full bg-gradient-to-br from-black via-[#0a0a0a] to-[#1a1a1a] shadow-[inset_0_8px_15px_rgba(0,0,0,1),0_0_8px_rgba(0,0,0,0.8)] border-[3px] border-[#311f12]"
              style={{ 
                width: POCKET_RADIUS * 2.1, 
                height: POCKET_RADIUS * 2.1, 
                left: p.x - POCKET_RADIUS * 1.05, 
                top: p.y - POCKET_RADIUS * 1.05 
              }}
            >
              {/* Deeper hole illusion */}
              <div className="absolute inset-[3px] rounded-full bg-black shadow-[inset_0_4px_10px_rgba(0,0,0,1)]" />
            </div>
          ))}

          <canvas 
            ref={canvasRef} 
            width={TABLE_WIDTH} 
            height={TABLE_HEIGHT}
            className="absolute top-0 left-0 z-40 touch-none"
          />

          {/* Rubber Cushion Visuals (moved to background z-10 so balls appear ON TOP) */}
          <div className="absolute top-0 left-0 w-full h-[8px] bg-gradient-to-b from-[#0a1e12] to-[#123620] z-10 pointer-events-none opacity-80" />
          <div className="absolute bottom-0 left-0 w-full h-[8px] bg-gradient-to-t from-[#0a1e12] to-[#123620] z-10 pointer-events-none opacity-80" />
          <div className="absolute top-0 left-0 h-full w-[8px] bg-gradient-to-r from-[#0a1e12] to-[#123620] z-10 pointer-events-none opacity-80" />
          <div className="absolute top-0 right-0 h-full w-[8px] bg-gradient-to-l from-[#0a1e12] to-[#123620] z-10 pointer-events-none opacity-80" />

        </div>

        {/* Aim UI Overlay Container - Moved outside Inner Table to prevent clipping by overflow-hidden and allow overlap onto rails */}
        <div 
          className="absolute z-[100] pointer-events-none"
          style={{ 
            top: RAIL_WIDTH_VAL, 
            left: RAIL_WIDTH_VAL,
            width: TABLE_WIDTH,
            height: TABLE_HEIGHT
          }}
        >
          {/* Active Ball Indicator (Ready to shoot signal) - Stays inside usually, but moved here for consistent layering */}
          {gameState === 'idle' && getActiveCueBall() && (
            <svg 
              className="absolute top-0 left-0 w-full h-full pointer-events-none z-30"
              style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT }}
            >
              <motion.circle
                cx={getActiveCueBall()!.position.x}
                cy={getActiveCueBall()!.position.y}
                r={currentBallRadius * 2.5}
                fill="none"
                stroke={currentTurn === 'ai' ? "rgba(255, 68, 68, 0.5)" : "rgba(34, 197, 94, 0.5)"}
                strokeWidth="2"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ 
                  scale: [1, 1.4], 
                  opacity: [0.5, 0] 
                }}
                transition={{ 
                  duration: 2, 
                  repeat: Infinity,
                  ease: "easeOut" 
                }}
              />
              <motion.circle
                cx={getActiveCueBall()!.position.x}
                cy={getActiveCueBall()!.position.y}
                r={currentBallRadius + 4}
                fill="none"
                stroke={currentTurn === 'ai' ? "rgba(255, 68, 68, 0.8)" : "rgba(34, 197, 94, 0.8)"}
                strokeWidth="2"
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
            </svg>
          )}

          {/* Cue Stick Visualization - High Z-index with shadow for 3D depth */}
          {(gameState === 'idle' || isStriking) && getActiveCueBall() && (isDragging || manualAimAngle !== undefined || isStriking) && (
            <div 
              className="absolute pointer-events-none z-50"
              style={{
                left: getActiveCueBall()?.position.x || 0,
                top: getActiveCueBall()?.position.y || 0,
                width: 500, // Slightly longer cue
                height: 14, // Slightly thicker for realism
                marginTop: -7,  
                marginLeft: -500 - (currentBallRadius + 6) + (isStriking ? 12 : 0),
                transformOrigin: `calc(100% + ${currentBallRadius + 6 - (isStriking ? 12 : 0)}px) 50%`,
                transform: `rotate(${aimAngle * (180 / Math.PI)}deg)`,
                transition: isStriking ? 'margin-left 0.1s cubic-bezier(0.4, 0, 1, 1)' : 'none',
                filter: 'drop-shadow(0 15px 15px rgba(0,0,0,0.6))' // Bigger shadow for height illusion
              }}
            >
              <svg width="500" height="14" viewBox="0 0 500 14" className="drop-shadow-xl">
                <defs>
                  <linearGradient id="cue-grad-better" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#0a0a0a" />
                    <stop offset="35%" stopColor="#2c1b0e" />
                    <stop offset="50%" stopColor="#5d4037" />
                    <stop offset="85%" stopColor="#8d6e63" />
                    <stop offset="100%" stopColor="#bcaaa4" />
                  </linearGradient>
                </defs>
                <path d="M8,0 L492,4 L492,10 L8,14 Q0,14 0,7 Q0,0 8,0 Z" fill="url(#cue-grad-better)" stroke="#3e2723" strokeWidth="0.5"/>
                <rect x="492" y="4" width="6" height="6" fill="#f8f8f8"/>
                <path d="M498,4 Q504,7 498,10 Z" fill="#1e88e5"/>
              </svg>
            </div>
          )}

          {/* Prediction Lines & Indicators */}
          {gameState === 'idle' && getActiveCueBall() && (isDragging || power > 0 || isAiAiming) && trajectory.length > 1 && (
            <svg 
              className="absolute top-0 left-0 w-full h-full pointer-events-none z-30"
              style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT }}
            >
              <defs>
                <marker id="arrowhead" markerWidth="6" markerHeight="4" refX="5" refY="2" orient="auto">
                  <polygon points="0 0, 6 2, 0 4" fill="white" />
                </marker>
                <marker id="arrowhead-red" markerWidth="6" markerHeight="4" refX="5" refY="2" orient="auto">
                  <polygon points="0 0, 6 2, 0 4" fill="#ff4444" />
                </marker>
              </defs>
              
              {/* Ghost Ball */}
              {trajectory.length > 1 && trajectory[1].hitType === 'ball' && (
                <circle 
                  cx={trajectory[1].x} 
                  cy={trajectory[1].y} 
                  r={currentBallRadius} 
                  fill="rgba(255, 255, 255, 0.1)"
                  stroke="rgba(255, 255, 255, 0.3)"
                  strokeWidth="1.5"
                  strokeDasharray="4,2"
                />
              )}

              {/* Trajectory Path */}
              {trajectory.slice(0, -1).map((p, i) => {
                const p2 = trajectory[i + 1];
                const opacity = Math.max(0.1, 0.8 - (i * 0.15));
                const color = currentTurn === 'ai' ? `rgba(239, 68, 68, ${opacity})` : `rgba(224, 242, 254, ${opacity})`;
                const marker = i === trajectory.length - 2 ? (currentTurn === 'ai' ? "url(#arrowhead-red)" : "url(#arrowhead)") : undefined;

                return (
                  <line
                    key={i}
                    x1={p.x}
                    y1={p.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={color}
                    strokeWidth={i === 0 ? 3 : 2}
                    strokeDasharray={i === 0 ? "none" : "5,3"}
                    markerEnd={marker}
                  />
                );
              })}

              {/* Angle/Power Badge */}
              {mode !== 'aimatch' && (
                <g transform={`translate(${getActiveCueBall()!.position.x}, ${getActiveCueBall()!.position.y - 65})`}>
                  <rect x="-45" y="-24" width="90" height="48" rx="8" fill="rgba(15, 23, 42, 0.92)" stroke="rgba(34, 197, 94, 0.5)" strokeWidth="2" />
                  <text textAnchor="middle" fill="white" fontSize="14" fontWeight="black" className="font-mono" x="0" y="-4">
                    {Math.round(((aimAngle * 180) / Math.PI + 360) % 360)}.0°
                  </text>
                  <text textAnchor="middle" fill="#22c55e" fontSize="12" fontWeight="black" className="font-mono" x="0" y="14">
                    POW: {Math.round((power / MAX_POWER) * 100)}%
                  </text>
                </g>
              )}
            </svg>
          )}
        </div>

        {/* Compact Expanded View Controls (Side-by-Side) */}
        {isExpanded && (
          <div 
            className="flex items-center justify-center gap-3 mt-4 w-full max-w-xl px-2 pointer-events-auto"
            onPointerDown={(e) => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); }}
          >
            {/* Manual Power Slider - Compact Row version */}
            <div className="flex-1 panel py-2 px-4 bg-black/60 border-white/10 flex items-center gap-3">
              <div className="shrink-0 flex flex-col">
                <span className="text-[8px] uppercase tracking-tighter text-[var(--text-secondary)] font-bold">POWER</span>
                <span className="text-[10px] font-mono text-[var(--accent-neon)] font-bold leading-none">
                  {Math.round((power / MAX_POWER) * 100)}%
                </span>
              </div>
              <input 
                type="range"
                min="0.1"
                max={MAX_POWER}
                step="0.1"
                value={power}
                onPointerDown={(e) => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); }}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setPower(val);
                  const cueBall = getActiveCueBall();
                  if (cueBall) {
                    setTrajectory(calculateTrajectoryPoints(cueBall, aimAngle, val));
                  }
                }}
                className="flex-1 accent-[var(--accent-neon)] h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <button
              onPointerDown={(e) => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); }}
              onClick={(e) => {
                e.stopPropagation();
                soundManager.playClick();
                const event = new CustomEvent('app-shoot');
                window.dispatchEvent(event);
              }}
              disabled={gameState !== 'idle' || currentTurn === 'ai'}
              className={`px-6 py-2.5 rounded-xl font-black text-sm tracking-widest transition-all flex items-center justify-center gap-2 shadow-xl shrink-0
                ${gameState === 'idle' && currentTurn === 'player'
                  ? 'bg-[var(--accent-neon)] text-black hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(34,197,94,0.3)]'
                  : 'bg-white/5 text-white/5 cursor-not-allowed border border-white/5'
                }`}
            >
              <Target className="w-4 h-4" />
              SHOOT
            </button>
          </div>
        )}
      </div>
    </div>

      {!isExpanded && (
        <div className="mt-8 flex flex-col gap-4 items-center w-full max-w-2xl px-4">
          <div className="w-full panel p-4 bg-black/20 border-white/5">
            <div className="flex justify-between mb-3">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)] font-bold">Manual Power Control</p>
              <p className="text-[10px] font-mono text-[var(--accent-neon)] font-bold">
                {Math.round((power / MAX_POWER) * 100)}%
              </p>
            </div>
            <input 
              type="range"
              min="0.1"
              max={MAX_POWER}
              step="0.1"
              value={power}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setPower(val);
                const cueBall = getActiveCueBall();
                if (cueBall) {
                  setTrajectory(calculateTrajectoryPoints(cueBall, aimAngle, val));
                }
              }}
              className="w-full accent-[var(--accent-neon)] h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <div className="flex gap-6 items-center w-full">
            <div className="panel px-6 py-4 flex-1">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)] font-bold mb-1">Current Power</p>
              <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden mt-2">
                <motion.div 
                  className="h-full bg-[var(--accent-neon)] shadow-[0_0_8px_var(--accent-neon)]"
                  animate={{ width: `${(power / MAX_POWER) * 100}%` }}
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
      )}
    </div>
  );
};


export default BilliardsTable;

