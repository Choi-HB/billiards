import React, { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import { motion, AnimatePresence } from 'motion/react';
import { Maximize, Minimize } from 'lucide-react';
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
  MAX_POWER,
  FRICTION
} from '../constants';
import { GameState, GameType, AimData } from '../types';

interface BilliardsTableProps {
  mode: 'practice' | 'game' | 'aimatch';
  gameType?: GameType;
  onScore?: (points: number, ballLabel?: string) => void;
  onTurnEnd?: (scored: boolean) => void;
  onAimUpdate?: (data: AimData) => void;
  externalForce?: { id: number; x: number; y: number } | null;
  isExpanded?: boolean;
  onToggleExpand?: (expand: boolean) => void;
  currentTurn?: 'player' | 'ai';
  aiDifficulty?: 'beginner' | 'intermediate' | 'advanced';
  userSpin?: number;
  manualAimAngle?: number;
  aiCustomPower?: number;
  isGestureActive?: boolean;
}

const BilliardsTable: React.FC<BilliardsTableProps> = ({ 
  mode, 
  gameType = '8ball', 
  onScore, 
  onTurnEnd, 
  onAimUpdate, 
  externalForce, 
  isExpanded = false, 
  onToggleExpand, 
  currentTurn = 'player', 
  aiDifficulty = 'beginner', 
  userSpin = 0,
  manualAimAngle,
  aiCustomPower = 100,
  isGestureActive = false
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scale, setScale] = useState(1);
  const engineRef = useRef<Matter.Engine | null>(null);
  const ballsRef = useRef<Matter.Body[]>([]);
  const shotEventsRef = useRef<{ type: 'ball' | 'cushion', label?: string }[]>([]);
  const scoredThisTurnRef = useRef(false);
  const isFoulThisTurnRef = useRef(false);
  const [gameState, setGameState] = useState<GameState>('idle');
  const gameStateRef = useRef<GameState>('idle');
  const [aimAngle, setAimAngle] = useState(0);
  const [power, setPower] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [trajectory, setTrajectory] = useState<{ x: number, y: number }[]>([]);
  const [isRotated, setIsRotated] = useState(false);
  const [scorePopup, setScorePopup] = useState<{ show: boolean, points: number, id: number, text?: string }>({ show: false, points: 0, id: 0 });

  // Sync manual aim angle from parent
  useEffect(() => {
    if (manualAimAngle !== undefined && !isDragging) {
      const angleRad = (manualAimAngle * Math.PI) / 180;
      setAimAngle(angleRad);
      
      const cueBall = getActiveCueBall();
      if (cueBall && gameState === 'idle') {
        // Pass aiCustomPower if we are in game mode playing with gestures
        const customActivePower = (mode === 'game') ? aiCustomPower : power;
        const pts = calculateTrajectoryPoints(cueBall, angleRad, customActivePower);
        setTrajectory(pts);
      }
    }
  }, [manualAimAngle, isDragging, gameState, mode, aiCustomPower, power]);
  const [isAiAiming, setIsAiAiming] = useState(false);
  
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
    if (gameType === '8ball') return ballsRef.current[0];
    if (currentTurn === 'ai' && mode === 'aimatch') {
      return ballsRef.current.find(b => b.label === 'ball-yellow') || ballsRef.current[0];
    }
    return ballsRef.current[0];
  };

  const calculateTrajectoryPoints = (cueBall: Matter.Body, targetAngle: number, customPower?: number) => {
    const pts: { x: number, y: number }[] = [{ x: cueBall.position.x, y: cueBall.position.y }];
    let currX = cueBall.position.x;
    let currY = cueBall.position.y;
    
    // If we are just rotating the angle, power might be 0. Set a default to show trajectory length.
    const activePower = customPower !== undefined ? customPower : Math.max(power, MAX_POWER * 0.5);

    // Scale: power 100 -> velocity 100.0 px/frame (Balanced carom feel)
    let currentSpeed = (activePower / MAX_POWER) * 100; 
    let currVX = Math.cos(targetAngle) * currentSpeed;
    let currVY = Math.sin(targetAngle) * currentSpeed;
    
    // Initial spin angular velocity
    // Standard mapping: Right English (+userSpin) results in Rightward deflection on cushions.
    // 0.15 rad/frame is a strong but realistic visible spin effect
    let currentSpin = userSpin === 0 ? 0 : userSpin * 0.15;

    const minX = currentBallRadius;
    const maxX = TABLE_WIDTH - currentBallRadius;
    const minY = currentBallRadius;
    const maxY = TABLE_HEIGHT - currentBallRadius;

    const otherBalls = ballsRef.current.filter(b => b !== cueBall && b.render.visible !== false);

    // Show more bounces for carom games
    const maxPredictedBounces = gameType === '8ball' ? 2 : 4;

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
         pts.push({ x: currX, y: currY });
         break;
      }

      currX += currRayX * t;
      currY += currRayY * t;
      pts.push({ x: currX, y: currY });

      if (hitType === 'ball') {
        // Simple ball reflection for guide line
        const ball = otherBalls.find(b => Math.hypot(b.position.x - currX, b.position.y - currY) < currentBallRadius * 2.2);
        if (ball) {
          const normalX = (currX - ball.position.x) / (currentBallRadius * 2);
          const normalY = (currY - ball.position.y) / (currentBallRadius * 2);
          const dot = (currRayX * currentSpeed) * normalX + (currRayY * currentSpeed) * normalY;
          currVX = (currRayX * currentSpeed) - 2 * dot * normalX;
          currVY = (currRayY * currentSpeed) - 2 * dot * normalY;
          // Energy loss on collision
          currentSpeed = Math.hypot(currVX, currVY) * 0.9;
        }
        if (gameType === '8ball') break; // Only 1 ball bounce in 8-ball guide
      } else {
        // Wall Bounce with Spin
        let wallNormal = { x: 0, y: 0 };
        if (side === 'left') { wallNormal = { x: 1, y: 0 }; currVX = Math.abs(currRayX * currentSpeed) * WALL_BOUNCE; currVY = currRayY * currentSpeed; }
        else if (side === 'right') { wallNormal = { x: -1, y: 0 }; currVX = -Math.abs(currRayX * currentSpeed) * WALL_BOUNCE; currVY = currRayY * currentSpeed; }
        else if (side === 'top') { wallNormal = { x: 0, y: 1 }; currVY = Math.abs(currRayY * currentSpeed) * WALL_BOUNCE; currVX = currRayX * currentSpeed; }
        else if (side === 'bottom') { wallNormal = { x: 0, y: -1 }; currVY = -Math.abs(currRayY * currentSpeed) * WALL_BOUNCE; currVX = currRayX * currentSpeed; }

        // Transfer spin to linear velocity (Simplified and subtle)
        if (Math.abs(currentSpin) > 0.005) {
          let tangentX = 0;
          let tangentY = 0;
          if (side === 'top') tangentX = 1;
          else if (side === 'bottom') tangentX = -1;
          else if (side === 'left') tangentY = -1;
          else if (side === 'right') tangentY = 1;
          
          // Moderate deflection (Subtle side spin effect)
          const baseEffect = 0.5;
          const spinEffect = currentSpin * baseEffect * currentSpeed; 
          
          // Subtle energy mechanics: Running vs Reverse impact reduced for consistency
          const dot = (currVX * (tangentX * spinEffect)) + (currVY * (tangentY * spinEffect));
          const isRunning = dot > 0;
          const energyFactor = isRunning ? 1.02 : 0.98; // Much subtle boost/dampening

          currVX = (currVX + tangentX * spinEffect) * energyFactor;
          currVY = (currVY + tangentY * spinEffect) * energyFactor;
          
          currentSpin *= 0.9;
        }
        currentSpeed = Math.hypot(currVX, currVY);
      }

      // Small epsilon shift
      currX += (currVX / Math.max(0.1, currentSpeed)) * 0.1;
      currY += (currVY / Math.max(0.1, currentSpeed)) * 0.1;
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
      
      const scaleX = window.innerWidth / (isPortrait ? fullTableHeight : fullTableWidth);
      const scaleY = window.innerHeight / (isPortrait ? fullTableWidth : fullTableHeight);
      
      // Leave a small margin (0.95 factor) so it doesn't clip exact edges on some screens
      setScale(Math.min(scaleX, scaleY) * 0.95);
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

  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = Matter.Engine.create({
      gravity: { x: 0, y: 0 },
      enableSleeping: false
    });
    engineRef.current = engine;

    // VERY IMPORTANT: Modify Matter's internal resting threshold so low-speed balls bounce instead of stick
    (Matter.Resolver as any)._restingThresh = 0.001;

    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    // Walls - Thickened to prevent tunneling
    const wallThickness = 100;
    const wallOptions = { 
      isStatic: true, 
      friction: 0, // Set to 0 to prevent redundant/conflicting friction-based spin logic
      frictionStatic: 0, 
      restitution: WALL_BOUNCE, 
      render: { visible: false } 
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
    const ballFriction = 0; // Set to 0 to let custom English logic handle tangential energy perfectly
    const ballRestitution = 0.98; // High restitution for carom

    if (gameType === '8ball') {
      // Cue ball
      const cueBall = Matter.Bodies.circle(175, TABLE_HEIGHT / 2, currentBallRadius, {
        restitution: ballRestitution,
        friction: ballFriction,
        frictionStatic: 0,
        frictionAir: FRICTION, // Synced with constants for trajectory calculation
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
              friction: ballFriction,
              frictionStatic: 0,
              frictionAir: FRICTION, // Synced with constants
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
          friction: ballFriction,
          frictionStatic: 0,
          frictionAir: FRICTION, // Synced with constants
          label: ballConfig.label,
          render: { fillStyle: ballConfig.color }
        });
        balls.push(b);
      });
    }

    ballsRef.current = balls;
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
          
          soundManager.playWall(combinedVelocity);

          // Track cushion hits for carom rules
          if (ball.label === activeCueLabel) {
            shotEventsRef.current.push({ type: 'cushion' });
          }

          // Apply English/Spin (시네루) physics (Simplified and subtle)
          const spinValue = ball.angularVelocity || 0;
          if (Math.abs(spinValue) > 0.005) {
                let tangent = { x: 0, y: 0 };
                if (wall.label === 'wall-top') { tangent = { x: 1, y: 0 }; }
                else if (wall.label === 'wall-bottom') { tangent = { x: -1, y: 0 }; }
                else if (wall.label === 'wall-left') { tangent = { x: 0, y: -1 }; }
                else if (wall.label === 'wall-right') { tangent = { x: 0, y: 1 }; }

                if (tangent.x !== 0 || tangent.y !== 0) {
                  const ballSpeed = Math.hypot(ball.velocity.x, ball.velocity.y);
                  
                  // baseEffect 0.5: Subtly change the angle
                  const baseEffect = 0.5; 
                  const spinEffect = spinValue * baseEffect * ballSpeed;
                  
                  // Running vs Reverse: Subtle influence on bounce power (2% change)
                  const dot = (ball.velocity.x * (tangent.x * spinEffect)) + 
                              (ball.velocity.y * (tangent.y * spinEffect));
                  const isRunning = dot > 0;
                  const energyFactor = isRunning ? 1.02 : 0.98;

                  Matter.Body.setVelocity(ball, {
                      x: (ball.velocity.x + tangent.x * spinEffect) * energyFactor,
                      y: (ball.velocity.y + tangent.y * spinEffect) * energyFactor
                  });
                  
                  Matter.Body.setAngularVelocity(ball, ball.angularVelocity * 0.9);
                }
          }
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

      // Limit deltaTime to maintain stability (max 100ms)
      const clampedDelta = Math.min(deltaTime, 100);

      // Update engine with sub-steps for better physical stability
      // compensate for sub-steps by using consistent integration
      const subSteps = 4;
      for (let i = 0; i < subSteps; i++) {
        Matter.Engine.update(engine, clampedDelta / subSteps);
      }

      // Apply active damping to help balls settle and prevent infinite moving states
      balls.forEach(b => {
        const speedSq = b.velocity.x * b.velocity.x + b.velocity.y * b.velocity.y;
        if (speedSq < 0.16) { // Moderate threshold (0.4px/frame)
          Matter.Body.setVelocity(b, { 
            x: b.velocity.x * 0.93, 
            y: b.velocity.y * 0.93 
          });
        }
        if (Math.abs(b.angularVelocity) < 0.01) {
          Matter.Body.setAngularVelocity(b, b.angularVelocity * 0.9);
        }
      });

      ctx.clearRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

      // Draw Balls with Gradients and Shadows
      balls.forEach(ball => {
        if (ball.render.visible === false) return;

        const { x, y } = ball.position;

        // Boundary Safety Check: If ball somehow escaped, bring it back
        if (x < -100 || x > TABLE_WIDTH + 100 || y < -100 || y > TABLE_HEIGHT + 100) {
          console.warn("Ball escaped boundary, resetting:", ball.label);
          Matter.Body.setPosition(ball, { x: TABLE_WIDTH / 2, y: TABLE_HEIGHT / 2 });
          Matter.Body.setVelocity(ball, { x: 0, y: 0 });
        }
        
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
           // Smooth pulsing halo
           const pulse = Math.sin(Date.now() / 300) * 0.2 + 0.8; // Oscillation between 0.6 and 1.0
           
           ctx.beginPath();
           ctx.arc(x, y, currentBallRadius + 2 + (pulse * 4), 0, Math.PI * 2);
           ctx.strokeStyle = '#22c55e';
           ctx.lineWidth = 2;
           ctx.globalAlpha = (1 - pulse) + 0.2; // Inverse alpha for fade out effect
           ctx.shadowBlur = 10 * pulse;
           ctx.shadowColor = '#22c55e';
           ctx.stroke();
           
           // Inner glow
           ctx.beginPath();
           ctx.arc(x, y, currentBallRadius + 2, 0, Math.PI * 2);
           ctx.strokeStyle = '#22c55e';
           ctx.lineWidth = 1;
           ctx.globalAlpha = 0.5 * pulse;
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
    (Math.abs(b.velocity.x) > 0.05 || Math.abs(b.velocity.y) > 0.05)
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
      Matter.Composite.clear(engine.world, false);
      Matter.World.clear(engine.world, false);
      Matter.Engine.clear(engine);
      lastTimeRef.current = null;
    };
  }, [gameType, mode]);

  const lastAppliedForceId = useRef<number | null>(null);

  // Handle external force (AI Gesture)
  useEffect(() => {
    if (externalForce && engineRef.current && lastAppliedForceId.current !== externalForce.id) {
      lastAppliedForceId.current = externalForce.id;
      const cueBall = getActiveCueBall();
      if (!cueBall) return;
      
      const power = 100; // Assuming Max power for AI currently

      soundManager.playCueHit(aiCustomPower * 10);
      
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

  // Handle pointer events for aiming
  useEffect(() => {
    const handleGlobalPointerMove = (e: PointerEvent) => {
      if (!isDragging || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      
      let mouseX, mouseY;
      if (isRotated) {
        // Map portrait screen coordinates to landscape canvas coordinates
        mouseX = (e.clientY - rect.top) / scale;
        mouseY = (rect.right - e.clientX) / scale;
      } else {
        mouseX = (e.clientX - rect.left) / scale;
        mouseY = (e.clientY - rect.top) / scale;
      }
      
      const cueBall = getActiveCueBall();
      if (!cueBall) return;
      // Pull-back style (Original behavior)
      const dx = cueBall.position.x - mouseX;
      const dy = cueBall.position.y - mouseY;
      
      const newAngle = Math.atan2(dy, dx);
      const newPower = Math.min(Math.hypot(dx, dy) / 4, MAX_POWER);
      
      setAimAngle(newAngle);
      setPower(newPower);

      // Multi-Cushion & Ball Collision Trajectory Calculation
      const pts = calculateTrajectoryPoints(cueBall, newAngle);
      setTrajectory(pts);

      // Convert angle to 0-360 range
      let displayAngle = (newAngle * 180) / Math.PI;
      if (displayAngle < 0) displayAngle += 360;

      // Report aim data to parent
      onAimUpdate?.({
        angle: Math.round(displayAngle),
        power: Math.round((newPower / MAX_POWER) * 100)
      });
    };

    const handleGlobalPointerUp = () => {
      if (!isDragging) return;
      setIsDragging(false);
      setTrajectory([]);
      
      const cueBall = getActiveCueBall();
      if (!cueBall) return;
      
      const force = {
        x: Math.cos(aimAngle) * power * 0.012,
        y: Math.sin(aimAngle) * power * 0.012
      };
      
      soundManager.playCueHit(power * 10);
      
      // Use setVelocity for instantaneous shot - more reliable across platforms
      const vMultiplier = 1.0;
      Matter.Body.setVelocity(cueBall, {
        x: (force.x / 0.012) * vMultiplier,
        y: (force.y / 0.012) * vMultiplier
      });

      // Apply correct spin using userSpin (Exactly 0 at center as per user request)
      const sideSpin = userSpin === 0 ? 0 : (userSpin * 0.15);
      Matter.Body.setAngularVelocity(cueBall, sideSpin);
      
      gameStateRef.current = 'moving';
      setGameState('moving');
      scoredThisTurnRef.current = false;
      isFoulThisTurnRef.current = false;
      setPower(0);
    };

    if (isDragging) {
      window.addEventListener('pointermove', handleGlobalPointerMove);
      window.addEventListener('pointerup', handleGlobalPointerUp);
      
      // Initial calculation if we just started dragging
      const cueBall = getActiveCueBall();
      if (cueBall) {
        const pts = calculateTrajectoryPoints(cueBall, aimAngle);
        setTrajectory(pts);
      }
    }

    return () => {
      window.removeEventListener('pointermove', handleGlobalPointerMove);
      window.removeEventListener('pointerup', handleGlobalPointerUp);
    };
  }, [isDragging, aimAngle, power, onAimUpdate, userSpin]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (gameState !== 'idle' || currentTurn === 'ai') return;
    setIsDragging(true);
  };

  useEffect(() => {
    if (currentTurn === 'ai' && gameState === 'idle' && mode === 'aimatch') {
      // AI Turn Logic
      const cueBall = getActiveCueBall();
      if (!cueBall) return;
      
      let targetAngle = 0;
      let powerAmt = 15; // length of aim predictor, 0 to 20
      let forceAmt = 0.04 + Math.random() * 0.02;

      const errorMargin = Math.PI / 180; // 1 degree
      const randomFactor = aiDifficulty === 'beginner' 
          ? errorMargin * 6.0 // <200
          : aiDifficulty === 'intermediate' 
              ? errorMargin * 1.5 // 200-500
              : errorMargin * 0.05; // 500+

      const targets = ballsRef.current.filter(b => b.render.visible !== false && b !== cueBall);
      
      if (targets.length > 0) {
        // Difficulty Calibration (matching user request)
        // Beginner: ~20% chance of great shot choice, high noise (Equivalent to < 200 skill)
        // Intermediate: ~60% chance of great shot, moderate noise (Equivalent to 200-500 skill)
        // Advanced: ~95% chance of great shot, near-zero noise (Equivalent to 500+ skill)
        const luckFactor = Math.random();
        const skillThreshold = aiDifficulty === 'beginner' ? 0.2 : aiDifficulty === 'intermediate' ? 0.6 : 0.95;
        const isSmartShot = luckFactor < skillThreshold;

        if (gameType === '8ball') {
          // 8-ball AI: Aim for Pockets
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
               
               // Ghost ball position for potting into pocket
               const gx = target.position.x - (dxP / distP) * (currentBallRadius * 2);
               const gy = target.position.y - (dyP / distP) * (currentBallRadius * 2);

               const dxC = gx - cueBall.position.x;
               const dyC = gy - cueBall.position.y;
               const distC = Math.hypot(dxC, dyC);

               const angleToGhost = Math.atan2(dyC, dxC);
               const angleToPocket = Math.atan2(dyP, dxP);

               let cutAngle = Math.abs(angleToGhost - angleToPocket);
               if (cutAngle > Math.PI) cutAngle = 2 * Math.PI - cutAngle;

               // Much stricter cut angle tolerance for better AI
               if (cutAngle < Math.PI / 2.5) {
                   // Prefer closer distance and smaller cut angle
                   const score = 1000 - distC - (distP * 1.2) - (cutAngle * 300);
                   if (score > bestScore) {
                       bestScore = score;
                       bestAngle = angleToGhost;
                       // Better power scaling based on distance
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
          // 3-ball / 4-ball AI: Carom Hit aiming
          
          let bestScore = -Infinity;
          let bestAngle = 0;
          let bestPower = 15;

          // Find pair of remaining targets
          for(let i=0; i<targets.length; i++) {
             for(let j=0; j<targets.length; j++) {
                if (i===j) continue;
                const t1 = targets[i];
                const t2 = targets[j];

                // Calculate angle from cueball to t1
                const dx1 = t1.position.x - cueBall.position.x;
                const dy1 = t1.position.y - cueBall.position.y;
                const dist1 = Math.hypot(dx1, dy1);
                
                // Angle from t1 to t2
                const dx2 = t2.position.x - t1.position.x;
                const dy2 = t2.position.y - t1.position.y;
                const dist2 = Math.hypot(dx2, dy2);

                const angle1 = Math.atan2(dy1, dx1);
                const angle2 = Math.atan2(dy2, dx2);

                let diff = angle2 - angle1;
                while(diff < -Math.PI) diff += Math.PI * 2;
                while(diff > Math.PI) diff -= Math.PI * 2;
                
                // Advanced carom ghost point shift calculation
                // For a 90 degree cut, we'd aim at edge. We map the angle difference to an offset ratio.
                const offsetRatio = Math.max(-1, Math.min(1, diff / (Math.PI / 2.5)));
                
                // Vector perpendicular to cue-target1 line
                const pX = -Math.sin(angle1);
                const pY = Math.cos(angle1);
                
                // Target the ghost ball surface
                const ghostX = t1.position.x + pX * offsetRatio * (currentBallRadius * 1.5);
                const ghostY = t1.position.y + pY * offsetRatio * (currentBallRadius * 1.5);

                const dxGhost = ghostX - cueBall.position.x;
                const dyGhost = ghostY - cueBall.position.y;
                const angleToGhost = Math.atan2(dyGhost, dxGhost);

                let score = 2000 - dist1 - dist2 - (Math.abs(diff) * 100);
                
                // 4-ball AI logic: Strictly prioritize hitting both red balls (t1 and t2)
                // Hitting the opponent's ball first is a foul. Hitting it second is not a score.
                if (gameType === '4ball') {
                   const isT1Red = t1.label.startsWith('ball-red');
                   const isT2Red = t2.label.startsWith('ball-red');
                   const isT1Opponent = t1.label === 'cue-ball' || t1.label === 'ball-yellow';
                   const isT2Opponent = t2.label === 'cue-ball' || t2.label === 'ball-yellow';

                   if (isT1Red && isT2Red) {
                      score += 3000; // Jackpot: Perfect carom path on two reds
                   } else if (isT1Red) {
                      score += 1000; // Good: Hitting a red first
                   }
                   
                   if (isT1Opponent) {
                      score -= 5000; // Forbidden: Primary target is opponent
                   }
                   if (isT2Opponent) {
                      score -= 1000; // Undesirable: Secondary target is opponent
                   }
                }

                if (score > bestScore) {
                    bestScore = score;
                    bestAngle = angleToGhost;
                    bestPower = Math.min(MAX_POWER, Math.max(16, (dist1 + dist2) / MAX_POWER));
                }
             }
          }

          if (bestScore !== -Infinity) {
              targetAngle = bestAngle;
              powerAmt = Math.min(bestPower, 25);
          } else {
              targetAngle = Math.atan2(targets[0].position.y - cueBall.position.y, targets[0].position.x - cueBall.position.x);
          }
        }
      }

      // Apply difficulty-based aiming noise
      targetAngle += (Math.random() - 0.5) * randomFactor;
      // Precision mapping forceAmt based on powerAmt to match player physics (power * 0.012)
      forceAmt = powerAmt * 0.012;

      setAimAngle(targetAngle);
      setPower(powerAmt);
      
      // Calculate display trajectory
      const pts = calculateTrajectoryPoints(cueBall, targetAngle);
      setTrajectory(pts);
      setIsAiAiming(true);

      const shootTimer = setTimeout(() => {
        setIsAiAiming(false);
        setTrajectory([]);
        
        const force = {
          x: Math.cos(targetAngle) * forceAmt,
          y: Math.sin(targetAngle) * forceAmt
        };
        
        // AI Spin Strategy: Advanced AI uses more spin (English)
        // Note: Sign matches the corrected player-mode English direction
        let aiSpin = 0;
        if (aiDifficulty === 'advanced') {
            aiSpin = (Math.random() - 0.5) * 0.45; 
        } else if (aiDifficulty === 'intermediate') {
            aiSpin = (Math.random() - 0.5) * 0.25;
        }

        soundManager.playCueHit(forceAmt * 200);
        Matter.Body.applyForce(cueBall, cueBall.position, force);
        Matter.Body.setAngularVelocity(cueBall, aiSpin);

        gameStateRef.current = 'moving';
        setGameState('moving');
        scoredThisTurnRef.current = false;
        setPower(0);
      }, 1500);

      return () => clearTimeout(shootTimer);
    }
  }, [currentTurn, gameState, mode, aiDifficulty, gameType]);

  const RAIL_WIDTH_VAL = 40;

  const wrapperClasses = isExpanded 
    ? "fixed inset-0 z-[120] bg-black/95 flex flex-col items-center justify-center w-screen h-screen overflow-hidden touch-none" 
    : "relative flex flex-col items-center w-full max-w-full overflow-hidden";

  return (
    <div className={wrapperClasses} ref={containerRef}>
      {/* Outer Wooden Table Frame */}
      <div 
        className="relative bg-[var(--table-wood)] rounded-xl shadow-[0_40px_100px_rgba(0,0,0,0.8)] border-[2px] border-[#2a1a0d] p-[40px] transition-transform duration-300"
        style={{ 
          transformOrigin: isExpanded ? 'center' : 'top center',
          width: TABLE_WIDTH + RAIL_WIDTH_VAL * 2, 
          height: TABLE_HEIGHT + RAIL_WIDTH_VAL * 2,
          transform: isRotated ? `scale(${scale}) rotate(90deg)` : `scale(${scale})`,
          marginBottom: isExpanded ? 0 : (TABLE_HEIGHT + RAIL_WIDTH_VAL * 2) * (scale - 1)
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

          {/* Active Ball Indicator (Ready to shoot signal) */}
          {gameState === 'idle' && getActiveCueBall() && (currentTurn === 'player' || mode !== 'aimatch') && (
            <svg 
              className="absolute top-0 left-0 w-full h-full pointer-events-none z-30"
              style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT }}
            >
              <motion.circle
                cx={getActiveCueBall()!.position.x}
                cy={getActiveCueBall()!.position.y}
                r={currentBallRadius * 2.5}
                fill="none"
                stroke={currentTurn === 'ai' ? "rgba(255, 68, 68, 0.5)" : "rgba(0, 255, 157, 0.5)"}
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
                stroke={currentTurn === 'ai' ? "rgba(255, 68, 68, 0.8)" : "rgba(0, 255, 157, 0.8)"}
                strokeWidth="2"
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
            </svg>
          )}

          {/* Prediction Lines & Indicators */}
          {gameState === 'idle' && (isDragging || isAiAiming || mode === 'game') && getActiveCueBall() && trajectory.length > 1 && (
            <svg 
              className="absolute top-0 left-0 w-full h-full pointer-events-none z-30"
              style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT }}
            >
            <defs>
              <marker id="arrowhead" markerWidth="6" markerHeight="4" refX="5" refY="2" orient="auto">
                <polygon points="0 0, 6 2, 0 4" fill="rgba(255,255,255,0.8)" />
              </marker>
            </defs>
            {/* Multi-Cushion Trajectory Path - Hide in Match Mode */}
            {mode !== 'aimatch' && trajectory.slice(0, -1).map((p, i) => {
              const p2 = trajectory[i + 1];
              // Thickness and opacity decrease as bounces increase
              const strokeWidth = i === 0 ? 2.5 : i === 1 ? 2.0 : i === 2 ? 1.5 : 1.2;
              const strokeDasharray = i === 0 ? "" : i === 1 ? "10,5" : i === 2 ? "8,5" : "6,4";
              const isLast = i === trajectory.length - 2;
              
              // Fade out based on i and power, but ensure some minimum visibility
              const baseOpacity = Math.max(0.2, 0.9 - (i * 0.15));
              // Ensure visibility is high if we're not dragging (e.g. AI gesture active)
              const activePower = (!isDragging && !isAiAiming && mode === 'game') ? aiCustomPower : power;
              const powerFactor = (activePower / 20) * 0.7 + 0.3; // 0.3 to 1.0 range
              const opacity = baseOpacity * powerFactor;
              
              return (
                <g key={i}>
                  <line
                    x1={p.x}
                    y1={p.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={`rgba(255, 255, 255, ${opacity})`}
                    strokeWidth={strokeWidth}
                    strokeDasharray={strokeDasharray}
                    markerEnd={isLast ? "url(#arrowhead)" : ""}
                  />
                  {/* Small arrowhead/dot at the end of each cushion segment */}
                  {i < trajectory.length - 2 && (
                    <circle 
                      cx={p2.x} 
                      cy={p2.y} 
                      r={strokeWidth * 0.8} 
                      fill={`rgba(255, 255, 255, ${opacity})`} 
                    />
                  )}
                </g>
              );
            })}

            {/* Target Line (Power Indicator) */}
            {(() => {
              const activePower = (!isDragging && !isAiAiming && mode === 'game') ? aiCustomPower : power;
              const powerPercent = Math.min(100, Math.round((activePower / MAX_POWER) * 100));
              const cuePos = getActiveCueBall()!.position;
              
              return (
                <g>
                  {mode === 'aimatch' ? (
                    <line 
                      x1={trajectory[0].x}
                      y1={trajectory[0].y}
                      x2={trajectory[1].x}
                      y2={trajectory[1].y}
                      stroke={currentTurn === 'ai' ? "var(--error-color, #ff4444)" : "var(--accent-neon)"}
                      strokeWidth="2.5"
                      markerEnd="url(#arrowhead)"
                      style={{ opacity: 0.9 }}
                    />
                  ) : (
                    <line 
                      x1={cuePos.x}
                      y1={cuePos.y}
                      x2={cuePos.x + Math.cos(aimAngle) * (activePower * 10)}
                      y2={cuePos.y + Math.sin(aimAngle) * (activePower * 10)}
                      stroke={currentTurn === 'ai' ? "var(--error-color, #ff4444)" : "var(--accent-neon)"}
                      strokeWidth="2"
                    />
                  )}
                  {/* Power text reading overlay near cue ball - adjusting position if near edge */}
                  {activePower > 0 && (
                    <text
                      x={cuePos.x}
                      y={cuePos.y < 60 ? cuePos.y + 40 : cuePos.y - 25}
                      fill={currentTurn === 'ai' ? "var(--error-color, #ff4444)" : "var(--accent-neon)"}
                      fontSize="14"
                      fontWeight="bold"
                      textAnchor="middle"
                      style={{ textShadow: "0px 1px 3px rgba(0,0,0,0.9), 0px 0px 6px rgba(0,0,0,0.8)" }}
                    >
                      {powerPercent}%
                    </text>
                  )}
                </g>
              );
            })()}

            {/* Angle Indicator - Hide in Match Mode */}
            {mode !== 'aimatch' && (
              <g transform={`translate(${getActiveCueBall()!.position.x + Math.cos(aimAngle) * 60}, ${getActiveCueBall()!.position.y + Math.sin(aimAngle) * 60})`}>
                <circle 
                  r="20" 
                  fill="none" 
                  stroke={currentTurn === 'ai' ? "var(--error-color, #ff4444)" : "var(--accent-neon)"} 
                  strokeWidth="1"
                  style={{ clipPath: 'polygon(50% 50%, 100% 0, 100% 100%)', opacity: 0.6 }}
                />
                <text 
                  textAnchor="middle"
                  dy=".3em"
                  fill={currentTurn === 'ai' ? "var(--error-color, #ff4444)" : "var(--accent-neon)"}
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
            )}
          </svg>
        )}
        </div>
      </div>

      {!isExpanded && (
        <div className="mt-6 flex gap-6 items-center w-full max-w-2xl">
          <div className="flex-1 panel p-4">
            <div className="flex justify-between mb-2">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)] font-bold">Shot Power</p>
              <p className="text-[10px] font-mono text-[var(--accent-neon)]">
                {Math.round((((!isDragging && mode === 'game') ? aiCustomPower : power) / MAX_POWER) * 100)}%
              </p>
            </div>
            <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-[var(--accent-neon)]"
                animate={{ width: `${(((!isDragging && mode === 'game') ? aiCustomPower : power) / MAX_POWER) * 100}%` }}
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
      )}
    </div>
  );
};


export default BilliardsTable;

