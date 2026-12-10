import React, { useEffect, useRef, useState } from "react";
import Matter from "matter-js";
import { motion, AnimatePresence } from "motion/react";
import {
  Maximize2,
  Minimize2,
  Target,
  Mouse,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { soundManager } from "../lib/sound";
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
  FRICTION,
} from "../constants";
import { GameState, GameType, AimData } from "../types";
import { SpinController } from "./SpinController";

interface BilliardsTableProps {
  mode: "practice" | "aimatch";
  gameType?: GameType;
  onScore?: (points: number, ballLabel?: string) => void;
  onTurnEnd?: (scored: boolean) => void;
  onAimUpdate?: (data: AimData) => void;
  onStateChange?: (state: GameState) => void;
  externalForce?: { id: number; x: number; y: number } | null;
  isExpanded?: boolean;
  onToggleExpand?: (expand: boolean) => void;
  currentTurn?: "player" | "ai";
  aiDifficulty?: "beginner" | "intermediate" | "advanced";
  userSpin?: { x: number; y: number };
  onUserSpinChange?: (spin: { x: number; y: number }) => void;
  manualAimAngle?: number;
}

const BilliardsTable: React.FC<BilliardsTableProps> = ({
  mode,
  gameType = "8ball",
  onScore,
  onTurnEnd,
  onAimUpdate,
  onStateChange,
  externalForce,
  isExpanded = false,
  onToggleExpand,
  currentTurn = "player",
  aiDifficulty = "advanced",
  userSpin = { x: 0, y: 0 },
  onUserSpinChange,
  manualAimAngle,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scale, setScale] = useState(1);
  const engineRef = useRef<Matter.Engine | null>(null);
  const ballsRef = useRef<Matter.Body[]>([]);
  const shotEventsRef = useRef<
    {
      type: "ball" | "cushion";
      label?: string;
      timestamp?: number;
      x?: number;
      y?: number;
      isCueBall?: boolean;
    }[]
  >([]);
  const scoredThisTurnRef = useRef(false);
  const isFoulThisTurnRef = useRef(false);
  const lastAimUpdateRef = useRef<number>(0);
  const [gameState, setGameState] = useState<GameState>("idle");
  const gameStateRef = useRef<GameState>("idle");
  const [aimAngle, setAimAngle] = useState(0);
  const [power, setPower] = useState(MAX_POWER);
  const [isDragging, setIsDragging] = useState(false);
  const [trajectory, setTrajectory] = useState<
    { x: number; y: number; hitType?: "wall" | "ball" }[]
  >([]);
  const [isStriking, setIsStriking] = useState(false);
  const [isRotated, setIsRotated] = useState(false);
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 1024 : false,
  );
  const [isShiftPressed, setIsShiftPressed] = useState(false);

  const aimStateRef = useRef({
    angle: aimAngle,
    power: power,
    userSpin: userSpin,
  });
  useEffect(() => {
    aimStateRef.current = { angle: aimAngle, power: power, userSpin: userSpin };
  }, [aimAngle, power, userSpin]);

  const handleShoot = () => {
    const cueBall = getActiveCueBall();
    if (!cueBall || gameStateRef.current !== "idle") return;

    const {
      angle: currentAngle,
      power: currentPower,
      userSpin: currentSpin,
    } = aimStateRef.current;

    if (currentPower < 1) return; // Prevent accidental misfires on small taps

    setIsStriking(true);
    setGameState("shooting");

    // Delayed physics for animation effect
    setTimeout(() => {
      const velocity = {
        x: Math.cos(currentAngle) * currentPower * 0.24,
        y: Math.sin(currentAngle) * currentPower * 0.24,
      };

      soundManager.playCueHit(currentPower * 10);
      Matter.Body.setVelocity(cueBall, velocity);

      // Apply correct spin using userSpin (Negative for Right English to produce CCW rotation)
      const sideSpin = currentSpin.x === 0 ? 0 : -currentSpin.x * 0.4;
      Matter.Body.setAngularVelocity(cueBall, sideSpin);
      (cueBall as any).userSpinY = currentSpin.y;

      gameStateRef.current = "moving";
      setGameState("moving");
      scoredThisTurnRef.current = false;
      isFoulThisTurnRef.current = false;
      setPower(MAX_POWER);
      setTrajectory([]);
      setIsStriking(false);
    }, 150);
  };

  const keysPressed = useRef<Set<string>>(new Set());

  useEffect(() => {
    let animationFrameId: number;

    const updateKeyboardAim = () => {
      // Direct access to state via refs for the animation loop
      if (gameStateRef.current !== "idle") {
        animationFrameId = requestAnimationFrame(updateKeyboardAim);
        return;
      }
      if (currentTurn === "ai" && mode === "aimatch") {
        animationFrameId = requestAnimationFrame(updateKeyboardAim);
        return;
      }

      const left =
        keysPressed.current.has("ArrowLeft") || keysPressed.current.has("Left");
      const right =
        keysPressed.current.has("ArrowRight") ||
        keysPressed.current.has("Right");

      if (left || right) {
        const angleStep = isShiftPressed ? 0.0001 : 0.0006;

        if (left || right) {
          const direction = left ? -1 : 1;
          const newAngle = aimStateRef.current.angle + direction * angleStep;
          setAimAngle(newAngle);
          aimStateRef.current.angle = newAngle;

          const cueBall = getActiveCueBall();
          if (cueBall) {
            setTrajectory(
              calculateTrajectoryPoints(
                cueBall,
                newAngle,
                aimStateRef.current.power,
              ),
            );

            let displayAngle = (newAngle * 180) / Math.PI;
            while (displayAngle < 0) displayAngle += 360;
            while (displayAngle >= 360) displayAngle -= 360;
            const preciseAngle = Number(displayAngle.toFixed(3));

            if (preciseAngle !== lastReportedAngleRef.current) {
              onAimUpdate?.({
                angle: preciseAngle,
                power: Number(aimStateRef.current.power.toFixed(2)),
              });
              lastReportedAngleRef.current = preciseAngle;
            }
          }
        }
      }
      animationFrameId = requestAnimationFrame(updateKeyboardAim);
    };

    animationFrameId = requestAnimationFrame(updateKeyboardAim);
    return () => cancelAnimationFrame(animationFrameId);
  }, [mode, currentTurn, isShiftPressed, onAimUpdate]);

  const adjustIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Helper for micro-adjustment via UI buttons
  const adjustAim = (direction: number, isFine: boolean = false) => {
    if (gameState !== "idle") return;
    // Ultra-fine steps for absolute precision
    const step = isFine ? 0.002 : 0.01;
    // Use the ref value to ensure synchronization with physics loop
    const currentAngle = aimStateRef.current.angle;

    // Safety check for NaN
    if (isNaN(currentAngle)) {
      aimStateRef.current.angle = 0;
      setAimAngle(0);
      return;
    }

    let newAngle = currentAngle + direction * step;
    // Normalize to keep within 0-2PI range
    newAngle = newAngle % (Math.PI * 2);
    if (newAngle < 0) newAngle += Math.PI * 2;

    setLastAimAdjustTime(Date.now());

    // Update both ref and state immediately
    aimStateRef.current.angle = newAngle;
    setAimAngle(newAngle);

    const cueBall = getActiveCueBall();
    if (cueBall) {
      // Use current power from ref for consistency
      const currentPower = aimStateRef.current.power;
      setTrajectory(calculateTrajectoryPoints(cueBall, newAngle, currentPower));

      let displayAngle = (newAngle * 180) / Math.PI;
      while (displayAngle < 0) displayAngle += 360;
      while (displayAngle >= 360) displayAngle -= 360;

      if (isNaN(displayAngle)) displayAngle = 0;

      const roundedAngle = Number(displayAngle.toFixed(3));
      lastReportedAngleRef.current = roundedAngle;
      onAimUpdate?.({
        angle: roundedAngle,
        power: Number(currentPower.toFixed(2)),
      });
    }
  };

  const startAdjustAim = (direction: number, isFine: boolean = false) => {
    adjustAim(direction, isFine); // Initial tap
    if (adjustIntervalRef.current) clearInterval(adjustIntervalRef.current);
    adjustIntervalRef.current = setInterval(() => {
      adjustAim(direction, isFine);
    }, 50); // Fast continuous adjustment
  };

  const stopAdjustAim = () => {
    if (adjustIntervalRef.current) {
      clearInterval(adjustIntervalRef.current);
      adjustIntervalRef.current = null;
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current.add(e.key);
      if (e.key === "Shift") setIsShiftPressed(true);

      // Always prevent default for game controls to avoid browser scrolling/actions
      if (e.key.startsWith("Arrow") || e.code === "Space") {
        e.preventDefault();
      }

      if (
        gameState === "idle" &&
        (currentTurn === "player" || mode !== "aimatch")
      ) {
        if (e.code === "Space") {
          handleShoot();
          return;
        }
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current.delete(e.key);
      if (e.key === "Shift") setIsShiftPressed(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [gameState, currentTurn, mode]);
  const [scorePopup, setScorePopup] = useState<{
    show: boolean;
    points: number;
    id: number;
    text?: string;
  }>({ show: false, points: 0, id: 0 });

  const lastReportedAngleRef = useRef<number | null>(null);

  // Sync manual aim angle from parent (Only during player turn)
  useEffect(() => {
    // Only update internal state from prop if we are NOT dragging and the prop has actually changed
    if (
      manualAimAngle !== undefined &&
      !isDragging &&
      (currentTurn === "player" || mode !== "aimatch")
    ) {
      // Check if it's a truly new value from parent, not just an echo of what we recently reported
      if (manualAimAngle !== lastReportedAngleRef.current) {
        const angleRad = (manualAimAngle * Math.PI) / 180;

        // Simple radial difference check to see if we really need to sync
        const currentRad = aimStateRef.current.angle;
        let diff = Math.abs(angleRad - currentRad) % (Math.PI * 2);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;

        if (diff > 0.0001) {
          setAimAngle(angleRad);
          aimStateRef.current.angle = angleRad;

          const cueBall = getActiveCueBall();
          if (cueBall && gameState === "idle") {
            const pts = calculateTrajectoryPoints(cueBall, angleRad, power);
            setTrajectory(pts);
          }
        }
        lastReportedAngleRef.current = manualAimAngle;
      }
    }
  }, [manualAimAngle, isDragging, gameState, power, currentTurn, mode]);

  const [isAiAiming, setIsAiAiming] = useState(false);

  useEffect(() => {
    onStateChange?.(gameState);
  }, [gameState, onStateChange]);

  const currentBallRadius =
    gameType === "8ball" ? POCKET_BALL_RADIUS : CAROM_BALL_RADIUS;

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

    if (gameType === "8ball") {
      return balls.find((b) => b.label === "cue-ball") || balls[0];
    }

    // In Carom (3-ball/4-ball), AI typically uses the yellow ball, Player uses white (cue-ball).
    if (mode === "aimatch" && currentTurn === "ai") {
      return (
        balls.find((b) => b.label === "ball-yellow") ||
        balls.find((b) => b.label === "cue-ball") ||
        balls[0]
      );
    }

    // Player turn or Practice mode
    return balls.find((b) => b.label === "cue-ball") || balls[0];
  };

  const applyCushionSpin = (
    ball: Matter.Body,
    nx: number,
    ny: number,
    ballRadius: number,
  ) => {
    const spinFriction = 0.9; // Professional cloth spin transfer
    const naturalEnglish = 0.015; // Natural spin transfer from tangent velocity

    // 1. English changing bounce angle (Running English)
    // v_spin is the peripheral velocity at the contact point that induces "kick"
    const v_spin_x = -ball.angularVelocity * ballRadius * ny;
    const v_spin_y = ball.angularVelocity * ballRadius * nx;

    const vDotN_current = ball.velocity.x * nx + ball.velocity.y * ny;

    // Calculate tangential component
    const v_trans_x = ball.velocity.x - vDotN_current * nx;
    const v_trans_y = ball.velocity.y - vDotN_current * ny;

    const english_dx = v_spin_x * spinFriction;
    const english_dy = v_spin_y * spinFriction;

    // Artificial Wide Angle Boost: Forcefully widen the exit angle to match carom play
    // We boost the tangential velocity (Opening the "V" shape)
    // Use WALL_BOUNCE for normal dampen for 1:1 consistency with constants
    const angleBoostFact = 1.15;
    const normalDampen = WALL_BOUNCE;

    Matter.Body.setVelocity(ball, {
      x:
        v_trans_x * angleBoostFact +
        vDotN_current * nx * normalDampen +
        english_dx * 2.5,
      y:
        v_trans_y * angleBoostFact +
        vDotN_current * ny * normalDampen +
        english_dy * 2.5,
    });
    // Decay angular velocity slightly on cushion impact
    const torqueDir = nx * v_trans_y - ny * v_trans_x;
    const addedSpin = torqueDir * naturalEnglish;
    Matter.Body.setAngularVelocity(
      ball,
      ball.angularVelocity * 0.85 + addedSpin,
    );
  };

  const calculateTrajectoryPoints = (
    cueBall: Matter.Body,
    targetAngle: number,
    customPower?: number,
  ) => {
    if (gameStateRef.current !== "idle") {
      return [
        { x: cueBall.position.x, y: cueBall.position.y },
        {
          x: cueBall.position.x + Math.cos(targetAngle) * 100,
          y: cueBall.position.y + Math.sin(targetAngle) * 100,
        },
      ];
    }

    // Create a pristine ghost engine for 100% deterministic prediction
    const pEngine = Matter.Engine.create({
      gravity: { x: 0, y: 0 },
      enableSleeping: false,
      positionIterations: 24, // Matches main engine
      velocityIterations: 24, // Matches main engine
    });

    // Sync global Matter.js resolver settings (affects all engines)
    (Matter.Resolver as any)._restingThresh = 0.001;
    (Matter.Resolver as any)._restingThreshTangent = 0.001;

    // Track prediction state
    let collisionOccurred = false;
    let collisionType: "wall" | "ball" | undefined = undefined;
    let virtualTime = 0;
    const pSpinEffectsQueue: { body: Matter.Body; deltaV: { x: number; y: number }, duration: number, delay: number }[] = [];

    Matter.Events.on(pEngine, "collisionStart", (event) => {
      event.pairs.forEach((pair) => {
        const { bodyA, bodyB } = pair;
        const isCue =
          bodyA.label === pCueBall?.label || bodyB.label === pCueBall?.label;

        const ball = bodyA.label.includes("ball")
          ? bodyA
          : bodyB.label.includes("ball")
            ? bodyB
            : null;
        const other = ball === bodyA ? bodyB : bodyA;

        if (ball) {
          const isWall = other.label.startsWith("wall");
          if (isCue) {
            collisionOccurred = true;
            collisionType = isWall ? "wall" : "ball";
          }

          // --- 1. Cushion Physics (Applied to ANY ball hitting manual walls in prediction) ---
          if (isWall) {
            // Debounce cushion hits in prediction (200ms virtual time)
            if (
              (ball as any)._lastCushionHit &&
              virtualTime - (ball as any)._lastCushionHit < 200 &&
              (ball as any)._lastCushionLabel === other.label
            ) {
              return;
            }
            (ball as any)._lastCushionHit = virtualTime;
            (ball as any)._lastCushionLabel = other.label;

            const side = other.label.split("-")[1];
            let nx = 0,
              ny = 0;
            if (side === "top") ny = 1;
            else if (side === "bottom") ny = -1;
            else if (side === "left") nx = 1;
            else if (side === "right") nx = -1;

            if (nx !== 0 || ny !== 0) {
              applyCushionSpin(ball, nx, ny, br);
            }
          }
          // --- 2. Ball-Ball Physics ---
          else if (isCue) {
            // Only cue-involved ball-ball effects for aim line swerve
            const cue = pCueBall!;
            const otherBall = other;
            const spinY = (cue as any).userSpinY || 0;
            const collisionVector = Matter.Vector.sub(
              otherBall.position,
              cue.position,
            );
            const normal = Matter.Vector.normalise(collisionVector);

            // Follow/Draw
            if (Math.abs(spinY) > 0.1) {
              const combinedVelocity = Math.max(
                1.0,
                Math.hypot(
                  cue.velocity.x - otherBall.velocity.x,
                  cue.velocity.y - otherBall.velocity.y,
                ),
              );
              // Queue velocity adjustment for realistic draw/follow effect
              const drawVelocityEffect = Matter.Vector.mult(normal, -spinY * combinedVelocity * 0.7);
              // Apply over 15 frames, after a 5 frame delay, for a curved follow/draw effect
              const duration = 15;
              const delay = 5;
              pSpinEffectsQueue.push({ 
                body: cue, 
                deltaV: { x: drawVelocityEffect.x / duration, y: drawVelocityEffect.y / duration },
                duration,
                delay
              });
              
              // Decrease spin energy upon ball contact
              (cue as any).userSpinY = spinY * 0.3;
            }

            // Side spin Throw
            if (Math.abs(cue.angularVelocity) > 0.1) {
              const tangent = { x: -normal.y, y: normal.x };
              const throwMagnitude = cue.angularVelocity * 0.45; // Increased to be physically meaningful
              Matter.Body.applyForce(
                cue,
                cue.position,
                Matter.Vector.mult(tangent, throwMagnitude),
              );
              
              // Decrease side spin energy upon ball contact
              Matter.Body.setAngularVelocity(cue, cue.angularVelocity * 0.5);
            }
          }
        }
      });
    });

    const wallOptions = {
      isStatic: true,
      restitution: 0, // Set to 0 to let applyCushionSpin handle it exclusively
      friction: 0.0,
      frictionStatic: 0.0,
      slop: 0.001,
      render: { visible: false },
    };
    const wallThickness = 100; // Match main engine
    const pWalls = [
      Matter.Bodies.rectangle(
        TABLE_WIDTH / 2,
        -wallThickness / 2,
        TABLE_WIDTH + wallThickness * 2,
        wallThickness,
        { ...wallOptions, label: "wall-top" },
      ),
      Matter.Bodies.rectangle(
        TABLE_WIDTH / 2,
        TABLE_HEIGHT + wallThickness / 2,
        TABLE_WIDTH + wallThickness * 2,
        wallThickness,
        { ...wallOptions, label: "wall-bottom" },
      ),
      Matter.Bodies.rectangle(
        -wallThickness / 2,
        TABLE_HEIGHT / 2,
        wallThickness,
        TABLE_HEIGHT + wallThickness * 2,
        { ...wallOptions, label: "wall-left" },
      ),
      Matter.Bodies.rectangle(
        TABLE_WIDTH + wallThickness / 2,
        TABLE_HEIGHT / 2,
        wallThickness,
        TABLE_HEIGHT + wallThickness * 2,
        { ...wallOptions, label: "wall-right" },
      ),
    ];

    const pBalls: Matter.Body[] = [];
    let pCueBall: Matter.Body | null = null;

    for (let i = 0; i < ballsRef.current.length; i++) {
      const b = ballsRef.current[i];
      if ((b.render as any).visible === false) continue;

      const pB = Matter.Bodies.circle(
        b.position.x,
        b.position.y,
        b.circleRadius || currentBallRadius,
        {
          restitution: BALL_RESTITUTION,
          friction: 0.0,
          frictionStatic: 0.0,
          frictionAir: b.frictionAir, // Use actual ball friction air
          slop: 0.001, // Matched with main engine
          label: b.label,
          angle: b.angle,
        },
      );
      // Sync velocities for moving balls (though usually they are stationary during aim)
      Matter.Body.setVelocity(pB, { x: b.velocity.x, y: b.velocity.y });
      Matter.Body.setAngularVelocity(pB, b.angularVelocity);
      pBalls.push(pB);
      if (b.label === cueBall.label) {
        pCueBall = pB;
      }
    }

    Matter.World.add(pEngine.world, [...pWalls, ...pBalls]);

    if (!pCueBall) return [];

    // Scale power carefully for prediction
    // 0.24 * 100 power = 24 max velocity per tick
    const activePower = customPower !== undefined ? customPower : power;
    // For visual guidance, use at least a minimum power so the line is visible even at 0 power
    const minPowerForPrediction = 15;
    const appliedVelocity = Math.max(minPowerForPrediction, activePower) * 0.24;

    Matter.Body.setVelocity(pCueBall, {
      x: Math.cos(targetAngle) * appliedVelocity,
      y: Math.sin(targetAngle) * appliedVelocity,
    });

    const sideSpin = userSpin.x === 0 ? 0 : -userSpin.x * 0.4;
    Matter.Body.setAngularVelocity(pCueBall, sideSpin);
    (pCueBall as any).userSpinY = userSpin.y;

    // Run prediction loop
    const pts: { x: number; y: number; hitType?: "wall" | "ball" }[] = [];
    pts.push({ x: pCueBall.position.x, y: pCueBall.position.y });

    let lastVx = pCueBall.velocity.x;
    let lastVy = pCueBall.velocity.y;
    const br = currentBallRadius;

    // Fixed timestep for trajectory alignment
    const timeStep = 16.666;
    let bounceCount = 0;
    const MAX_PREDICTION_BOUNCES = 7; // Realistic limit for aim line

    for (let step = 0; step < 800; step++) {
      // Optimized: reduced steps for preview fidelity/performance
      // Reset collision at start of step segment if we want precise hit points
      // But for path recording, we check if one happened since last point
      collisionOccurred = false;

      // 1. Apply Curve (Swerve) simulation (Matches main loop order)
      pBalls.forEach((ball) => {
        if (Math.abs(ball.angularVelocity) > 0.01) {
          const v = ball.velocity;
          const speed = Math.hypot(v.x, v.y);
          const baseCurve = 0.0000005;
          const speedModifier = Math.max(0.2, 1 - speed / 15);
          const curveFactor = baseCurve * speedModifier;

          Matter.Body.applyForce(ball, ball.position, {
            x: -v.y * ball.angularVelocity * curveFactor,
            y: v.x * ball.angularVelocity * curveFactor,
          });
        }
        // 2. Decay angular velocity (Matches main loop order)
        if (Math.abs(ball.angularVelocity) > 0.0001) {
          Matter.Body.setAngularVelocity(ball, ball.angularVelocity * 0.97);
        }
      });

      // 3. Update Engine
      Matter.Engine.update(pEngine, timeStep);
      
      if (pSpinEffectsQueue.length > 0) {
        for (let i = pSpinEffectsQueue.length - 1; i >= 0; i--) {
          const effect = pSpinEffectsQueue[i];
          if (effect.delay > 0) {
            effect.delay--;
          } else if (effect.duration > 0) {
            Matter.Body.setVelocity(effect.body, {
              x: effect.body.velocity.x + effect.deltaV.x,
              y: effect.body.velocity.y + effect.deltaV.y,
            });
            effect.duration--;
          } else {
            pSpinEffectsQueue.splice(i, 1);
          }
        }
      }
      
      virtualTime += timeStep;

      const speed = Math.hypot(pCueBall.velocity.x, pCueBall.velocity.y);

      // Stop if ball is virtually stopped
      if (speed < 0.05) {
        pts.push({ x: pCueBall.position.x, y: pCueBall.position.y });
        break;
      }

      // Record point if collision occurred OR every step for maximum curve fidelity
      // Using every step instead of modulo prevents the "broken" line look on sharp curves
      if (collisionOccurred) {
        pts.push({
          x: pCueBall.position.x,
          y: pCueBall.position.y,
          hitType: collisionType,
        });

        if (collisionType === "wall") {
          bounceCount++;
          if (bounceCount > MAX_PREDICTION_BOUNCES) break;
        }
      } else {
        pts.push({ x: pCueBall.position.x, y: pCueBall.position.y });
      }
    }

    // Cleanup logic
    return pts;
  };

  const lastTimeRef = useRef<number | null>(null);

  // Move resize logic out of engine effect to easily bind to isExpanded
  const handleResize = () => {
    if (!containerRef.current) return;
    const fullTableWidth = TABLE_WIDTH + 80; // RAIL_WIDTH_VAL is 40
    const fullTableHeight = TABLE_HEIGHT + 80;

    const isPortrait = window.innerHeight > window.innerWidth;
    const mobileStatus = window.innerWidth < 1024;
    setIsMobile(mobileStatus);

    if (isExpanded) {
      setIsRotated(isPortrait);

      const uiBufferX = isPortrait ? 80 : 60;
      const uiBufferY = isPortrait ? 60 : 60;
      const availableWidth = Math.max(200, window.innerWidth - uiBufferX);
      const availableHeight = Math.max(200, window.innerHeight - uiBufferY);

      const scaleX =
        availableWidth / (isPortrait ? fullTableHeight : fullTableWidth);
      const scaleY =
        availableHeight / (isPortrait ? fullTableWidth : fullTableHeight);

      const multiplier = isPortrait ? 0.85 : 0.92; // Reverted and increased table size
      setScale(Math.max(0.1, Math.min(scaleX, scaleY, 2.5) * multiplier));
    } else {
      setIsRotated(false);
      const containerWidth =
        containerRef.current?.parentElement?.offsetWidth || window.innerWidth;

      const paddingBottom = mobileStatus ? 185 : 130;
      const availableHeight = Math.max(
        300,
        window.innerHeight - paddingBottom - 52,
      ); // 52 for top header
      // Fit snugly across container width on mobile
      const scaleX = (containerWidth - (mobileStatus ? 8 : 40)) / fullTableWidth;
      const scaleY = availableHeight / fullTableHeight;

      setScale(Math.max(0.1, Math.min(scaleX, scaleY, 1)));
    }
  };

  useEffect(() => {
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isExpanded]);

  useEffect(() => {
    if (scorePopup.show) {
      const timer = setTimeout(() => {
        setScorePopup((prev) =>
          prev.id === scorePopup.id ? { ...prev, show: false } : prev,
        );
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [scorePopup.id, scorePopup.show]);

  // State for initial aim alignment (Break Shot/초구)
  const [initialAimSet, setInitialAimSet] = useState(false);
  const [ballsReady, setBallsReady] = useState(false);
  const [lastAimAdjustTime, setLastAimAdjustTime] = useState(0);

  // Sync ref with state for use in animation loop without triggering effect re-runs
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // Prevent page scroll when dragging (aiming) or expanded
  useEffect(() => {
    if (isDragging || isExpanded) {
      const originalStyle = window.getComputedStyle(document.body).overflow;
      document.body.style.overflow = "hidden";
      // Prevent pull-to-refresh and other gestures
      document.body.style.touchAction = "none";
      
      const preventTouchScroll = (e: TouchEvent) => {
        // Prevent all touch scrolling while aiming or in full-screen
        if (e.cancelable) {
          e.preventDefault();
        }
      };
      
      window.addEventListener("touchmove", preventTouchScroll, { passive: false });

      return () => {
        document.body.style.overflow = originalStyle;
        document.body.style.touchAction = "auto";
        window.removeEventListener("touchmove", preventTouchScroll);
      };
    }
  }, [isExpanded, isDragging]);

  // Hook to handle snapping cue stick (both for first shot and after turn passes)
  const prevGameStateRef = useRef(gameState);
  useEffect(() => {
    // Condition 1: Turn just became idle (after a shot)
    const turnJustBecameIdle =
      prevGameStateRef.current !== "idle" &&
      gameState === "idle" &&
      currentTurn === "player";

    // Condition 2: Initial load (first shot/초구)
    const isInitialLoad =
      !initialAimSet && gameState === "idle" && ballsReady;

    if (turnJustBecameIdle || isInitialLoad) {
      const cueBall = getActiveCueBall();
      if (cueBall && onAimUpdate) {
        const { x, y } = cueBall.position;

        // Find best target for the current game state
        let targets = ballsRef.current.filter(
          (b) => b !== cueBall && b.render.visible !== false,
        );

        let defaultAngle = 0;

        if (targets.length > 0) {
          let selectedTarget = targets[0];

          if (gameType === "8ball") {
            // For 8-ball break, target the apex ball (the one closest to the cue ball horizontally)
            let minX = Infinity;
            targets.forEach((t) => {
              if (t.position.x < minX) {
                minX = t.position.x;
                selectedTarget = t;
              }
            });
          } else if (gameType === "3ball" || gameType === "4ball") {
            // For Carom break, prioritize the red ball that is furthest (classic break shot)
            const redBalls = targets.filter((b) => b.label.includes("red"));
            if (redBalls.length > 0) {
              let maxDist = 0;
              redBalls.forEach((t) => {
                const d = Math.hypot(t.position.x - x, t.position.y - y);
                if (d > maxDist) {
                  maxDist = d;
                  selectedTarget = t;
                }
              });
            }
          }

          const currentBallRadius =
            gameType === "8ball" ? POCKET_BALL_RADIUS : CAROM_BALL_RADIUS;
          const bDx = selectedTarget.position.x - x;
          const bDy = selectedTarget.position.y - y;
          const baseAngle = Math.atan2(bDy, bDx);
          const bDist = Math.hypot(bDx, bDy);

          let offsetAngle = 0;
          if (bDist > 0) {
            // "한가운데와 좌측 나미의 중간" -> Halfway between dead center and the edge
            // A negative offset rotates towards the 'left' from the perspective of the shooter line
            const ratio = -currentBallRadius / 2 / bDist;
            if (ratio >= -1 && ratio <= 1) {
              offsetAngle = Math.asin(ratio);
            }
          }
          defaultAngle = baseAngle + offsetAngle;
        } else {
          // Fallback to rail snapping
          const distLeft = x;
          const distRight = TABLE_WIDTH - x;
          const distTop = y;
          const distBottom = TABLE_HEIGHT - y;
          const minDist = Math.min(distLeft, distRight, distTop, distBottom);
          if (minDist === distLeft) defaultAngle = 0;
          else if (minDist === distRight) defaultAngle = Math.PI;
          else if (minDist === distTop) defaultAngle = Math.PI / 2;
          else if (minDist === distBottom) defaultAngle = -Math.PI / 2;
        }

        setAimAngle(defaultAngle);
        setPower(MAX_POWER);
        const pts = calculateTrajectoryPoints(cueBall, defaultAngle, MAX_POWER);
        setTrajectory(pts);
        setInitialAimSet(true);

        const displayAngle = Number(
          (((defaultAngle * 180) / Math.PI + 360) % 360).toFixed(2),
        );
        onAimUpdate({ angle: displayAngle, power: 100 });
        lastReportedAngleRef.current = displayAngle;
      }
    }
    prevGameStateRef.current = gameState;
  }, [gameState, currentTurn, onAimUpdate, initialAimSet, ballsReady]);

  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = Matter.Engine.create({
      gravity: { x: 0, y: 0 },
      enableSleeping: false,
      positionIterations: 24,
      velocityIterations: 24,
    });
    engineRef.current = engine;

    // Lower resting thresholds to allow very weak balls to bounce off cushions properly instead of sticking/rolling
    (Matter.Resolver as any)._restingThresh = 0.001;
    (Matter.Resolver as any)._restingThreshTangent = 0.001;

    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;

    // Walls - Thickened to prevent tunneling
    const wallThickness = 100;
    const wallOptions = {
      isStatic: true,
      friction: 0.0, // Prevent tripping
      frictionStatic: 0.0,
      frictionAir: 0.0,
      restitution: 0, // Set to 0 to let applyCushionSpin handle it exclusively
      render: { visible: false },
      slop: 0.001,
    };
    const walls = [
      // Top
      Matter.Bodies.rectangle(
        TABLE_WIDTH / 2,
        -wallThickness / 2,
        TABLE_WIDTH + wallThickness * 2,
        wallThickness,
        { ...wallOptions, label: "wall-top" },
      ),
      // Bottom
      Matter.Bodies.rectangle(
        TABLE_WIDTH / 2,
        TABLE_HEIGHT + wallThickness / 2,
        TABLE_WIDTH + wallThickness * 2,
        wallThickness,
        { ...wallOptions, label: "wall-bottom" },
      ),
      // Left
      Matter.Bodies.rectangle(
        -wallThickness / 2,
        TABLE_HEIGHT / 2,
        wallThickness,
        TABLE_HEIGHT,
        { ...wallOptions, label: "wall-left" },
      ),
      // Right
      Matter.Bodies.rectangle(
        TABLE_WIDTH + wallThickness / 2,
        TABLE_HEIGHT / 2,
        wallThickness,
        TABLE_HEIGHT,
        { ...wallOptions, label: "wall-right" },
      ),
    ];

    // Balls
    const balls: Matter.Body[] = [];
    const config = GAME_CONFIGS[gameType];
    const ballFriction = 0.01;
    const ballRestitution = BALL_RESTITUTION;

    // Air friction for carom "heated slate" effect - Professional fast cloth
    const engineFriction = gameType === "8ball" ? FRICTION : FRICTION * 0.65;

    if (gameType === "8ball") {
      // Cue ball
      const cueBall = Matter.Bodies.circle(
        175,
        TABLE_HEIGHT / 2,
        currentBallRadius,
        {
          restitution: ballRestitution,
          friction: 0.0,
          frictionStatic: 0.0,
          frictionAir: engineFriction,
          slop: 0.001,
          label: "cue-ball",
          render: { fillStyle: "#ffffff" },
        },
      );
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
            startY - i * currentBallRadius + j * currentBallRadius * 2,
            currentBallRadius,
            {
              restitution: ballRestitution,
              friction: 0.0,
              frictionStatic: 0.0,
              frictionAir: engineFriction,
              slop: 0.001,
              label: `ball-${assignedIdx}`,
              render: {
                fillStyle:
                  assignedIdx === 8
                    ? "#111111"
                    : BALL_COLORS[(assignedIdx - 1) % BALL_COLORS.length],
              },
            },
          );
          balls.push(b);
          ballIdx++;
          rackPositionIndex++;
        }
      }
    } else {
      // 3ball or 4ball
      config.balls.forEach((ballConfig) => {
        const b = Matter.Bodies.circle(
          ballConfig.x,
          ballConfig.y,
          currentBallRadius,
          {
            restitution: ballRestitution,
            friction: 0.0,
            frictionStatic: 0.0,
            frictionAir: engineFriction,
            slop: 0.001,
            label: ballConfig.label,
            render: { fillStyle: ballConfig.color },
          },
        );
        balls.push(b);
      });
    }

    ballsRef.current = balls;
    setBallsReady(true);
    // Boundary Safety Check: Reset if way out of bounds
    balls.forEach((ball) => {
      const { x, y } = ball.position;
      if (
        x < -100 ||
        x > TABLE_WIDTH * 1.5 ||
        y < -100 ||
        y > TABLE_HEIGHT * 1.5
      ) {
        console.warn("Ball escaped boundary, resetting:", ball.label);
        Matter.Body.setPosition(ball, {
          x: TABLE_WIDTH / 2,
          y: TABLE_HEIGHT / 2,
        });
        Matter.Body.setVelocity(ball, { x: 0, y: 0 });
      }
    });

    Matter.World.add(engine.world, [...walls, ...balls]);

    // Consolidated Collision Handler: Logic for Sounds, Scoring, and Spin (English)
    const spinEffectsQueue: { body: Matter.Body; deltaV: { x: number; y: number }, duration: number, delay: number }[] = [];

    Matter.Events.on(engine, "collisionStart", (event) => {
      event.pairs.forEach((pair) => {
        const { bodyA, bodyB } = pair;

        // Compute combined velocity for sound amplitude
        const combinedVelocity =
          Math.abs(bodyA.velocity.x) +
          Math.abs(bodyA.velocity.y) +
          Math.abs(bodyB.velocity.x) +
          Math.abs(bodyB.velocity.y);

        // Define active cue ball for tracking based on current turn
        let activeCueLabel = "cue-ball";
        if (
          modeRef.current === "aimatch" &&
          currentTurnRef.current === "ai" &&
          (gameType === "3ball" || gameType === "4ball")
        ) {
          activeCueLabel = "ball-yellow";
        }

        // --- 1. WALL COLLISION (Spin & Sound) ---
        if (bodyA.label.startsWith("wall") || bodyB.label.startsWith("wall")) {
          const ball = bodyA.label.startsWith("wall") ? bodyB : bodyA;
          const wall = bodyA.label.startsWith("wall") ? bodyA : bodyB;

          // Prevent rapid multi-collision triggering exactly in sub-step loops on the same wall
          const now = performance.now();
          if (
            (ball as any)._lastCushionHit &&
            now - (ball as any)._lastCushionHit < 200 &&
            (ball as any)._lastCushionLabel === wall.label
          ) {
            return;
          }
          (ball as any)._lastCushionHit = now;
          (ball as any)._lastCushionLabel = wall.label;

          // Identifiy the wall side for calculations
          let side = "";
          if (wall.label === "wall-top") side = "top";
          else if (wall.label === "wall-bottom") side = "bottom";
          else if (wall.label === "wall-left") side = "left";
          else if (wall.label === "wall-right") side = "right";

          if (side) {
            let nx = 0,
              ny = 0;
            if (side === "left") nx = 1;
            else if (side === "right") nx = -1;
            else if (side === "top") ny = 1;
            else if (side === "bottom") ny = -1;

            // Apply english spin effects
            applyCushionSpin(ball, nx, ny, currentBallRadius);
          }

          // Compute velocity before modification for sound
          const speed = Math.hypot(ball.velocity.x, ball.velocity.y);
          soundManager.playWall(speed * 1.5); // Increase volume factor

          // Calculate hit position for visual effect
          const hitPos = { x: ball.position.x, y: ball.position.y };
          if (side === "top") hitPos.y = 0;
          else if (side === "bottom") hitPos.y = TABLE_HEIGHT;
          else if (side === "left") hitPos.x = 0;
          else if (side === "right") hitPos.x = TABLE_WIDTH;

          // Push cushion event with coordinates for visual pulse and scoring logic
          shotEventsRef.current.push({
            type: "cushion",
            label: wall.label,
            timestamp: now,
            x: hitPos.x,
            y: hitPos.y,
            isCueBall: ball.label === activeCueLabel,
          });

          return; // Skip standard ball collision logic for walls
        }

        // --- 2. BALL COLLISION (Scoring & sound & follow/draw spin) ---
        soundManager.playCollision(combinedVelocity);

        // Apply follow/draw effect based on userSpinY
        if (bodyA.label.includes("ball") && bodyB.label.includes("ball")) {
          const cue =
            bodyA.label === activeCueLabel
              ? bodyA
              : bodyB.label === activeCueLabel
                ? bodyB
                : null;
          if (cue) {
            const other = cue === bodyA ? bodyB : bodyA;
            const spinY = (cue as any).userSpinY || 0;
            const collisionVector = Matter.Vector.sub(
              other.position,
              cue.position,
            );
            const normal = Matter.Vector.normalise(collisionVector);

            // 1. Follow/Draw
            if (Math.abs(spinY) > 0.1) {
              const impactVel = Math.max(1.0, combinedVelocity);
              // Queue velocity adjustment for reliable and robust follow/draw physics
              const drawVelocityEffect = Matter.Vector.mult(normal, -spinY * impactVel * 0.7);
              // Apply over 15 frames, after a 5 frame delay, for realistic follow/draw delay
              const duration = 15;
              const delay = 5;
              spinEffectsQueue.push({ 
                body: cue, 
                deltaV: { x: drawVelocityEffect.x / duration, y: drawVelocityEffect.y / duration },
                duration,
                delay
              });
              
              // Decrease spin energy significantly upon first ball contact
              (cue as any).userSpinY = spinY * 0.3;
            }

            // 2. Side spin Throw (Horizontal)
            if (Math.abs(cue.angularVelocity) > 0.1) {
              const tangent = { x: -normal.y, y: normal.x };
              // Increase the force to make collision throw actually noticeable
              const throwMagnitude = cue.angularVelocity * 0.45;
              Matter.Body.applyForce(
                cue,
                cue.position,
                Matter.Vector.mult(tangent, throwMagnitude),
              );
              
              // Decrease side spin energy upon ball contact
              Matter.Body.setAngularVelocity(cue, cue.angularVelocity * 0.5);
            }
          }
        }

        if (gameType === "8ball") return;

        if (bodyA.label === activeCueLabel || bodyB.label === activeCueLabel) {
          const other = bodyA.label === activeCueLabel ? bodyB : bodyA;
          if (other.label.startsWith("ball-") || other.label === "cue-ball") {
            // Check if we already hit this ball during this specific shot
            const alreadyHit = shotEventsRef.current.some(
              (e) => e.type === "ball" && e.label === other.label,
            );
            if (!alreadyHit) {
              shotEventsRef.current.push({ type: "ball", label: other.label });
            }
          }
        }
      });
    });

    // Custom Render Loop
    let isLoopActive = true;
    const run = (time: number) => {
      if (!engineRef.current || !canvasRef.current || !isLoopActive) return;

      if (lastTimeRef.current === null) {
        lastTimeRef.current = time;
      }

      let deltaTime = time - lastTimeRef.current;

      // Cap elapsed time to prevent physics blowup from hidden tabs
      if (deltaTime > 100) {
        deltaTime = 16.666;
        lastTimeRef.current = time - 16.666;
      }

      try {
        const timeStep = 16.666;

        while (deltaTime >= timeStep) {
          // Apply Magnus Effect (Curve) if ball has angular velocity
          balls.forEach((ball) => {
            if (Math.abs(ball.angularVelocity) > 0.01) {
              const v = ball.velocity;
              const speed = Math.hypot(v.x, v.y);
              // Curve factor should be much smaller and decrease at higher speeds
              // In Carom, side spin curve is subtler than follow/draw curve
              const baseCurve = 0.0000005;
              const speedModifier = Math.max(0.2, 1 - speed / 15);
              const curveFactor = baseCurve * speedModifier;

              Matter.Body.applyForce(ball, ball.position, {
                x: -v.y * ball.angularVelocity * curveFactor,
                y: v.x * ball.angularVelocity * curveFactor,
              });
            }
            // Decay angular velocity continuously to prevent infinite spin
            if (Math.abs(ball.angularVelocity) > 0.0001) {
              Matter.Body.setAngularVelocity(ball, ball.angularVelocity * 0.97);
            }
          });

          Matter.Engine.update(engine, timeStep);
          
          if (spinEffectsQueue.length > 0) {
            for (let i = spinEffectsQueue.length - 1; i >= 0; i--) {
              const effect = spinEffectsQueue[i];
              if (effect.delay > 0) {
                effect.delay--;
              } else if (effect.duration > 0) {
                Matter.Body.setVelocity(effect.body, {
                  x: effect.body.velocity.x + effect.deltaV.x,
                  y: effect.body.velocity.y + effect.deltaV.y,
                });
                effect.duration--;
              } else {
                spinEffectsQueue.splice(i, 1);
              }
            }
          }

          deltaTime -= timeStep;
          lastTimeRef.current += timeStep;
        }
      } catch (e) {
        console.error("Matter.js Engine crashed! Recovering...", e);
      }

      // Pre-check for NaN/Infinity to prevent Canvas from destroying the whole scene
      balls.forEach((ball) => {
        let { x, y } = ball.position;
        const vel = ball.velocity;

        // If physics breaks, simply clamp to 0 and position roughly in center
        // to prevent full scene destruction without triggering full simulation resets
        if (
          !isFinite(x) ||
          !isFinite(y) ||
          !isFinite(vel.x) ||
          !isFinite(vel.y) ||
          x < -800 ||
          x > TABLE_WIDTH + 800 ||
          y < -800 ||
          y > TABLE_HEIGHT + 800
        ) {
          Matter.Body.setPosition(ball, {
            x: Math.max(
              currentBallRadius,
              Math.min(
                TABLE_WIDTH - currentBallRadius,
                Number.isFinite(x) ? x : TABLE_WIDTH / 2,
              ),
            ),
            y: Math.max(
              currentBallRadius,
              Math.min(
                TABLE_HEIGHT - currentBallRadius,
                Number.isFinite(y) ? y : TABLE_HEIGHT / 2,
              ),
            ),
          });
          Matter.Body.setVelocity(ball, { x: 0, y: 0 });
          Matter.Body.setAngularVelocity(ball, 0);
        }
      });

      // Carom visibility enforcement
      balls.forEach((ball) => {
        if (gameType !== "8ball" && (ball.render as any).visible === false) {
          (ball.render as any).visible = true;
          Matter.Body.setStatic(ball, false);
        }
      });

      // Apply active damping to ensure balls come to a clean stop smoothly
      balls.forEach((b) => {
        const speedSq =
          b.velocity.x * b.velocity.x + b.velocity.y * b.velocity.y;
        // Even lower threshold (0.001) to prevent "magnet sticking" effect at cushions
        if (speedSq > 0 && speedSq < 0.001) {
          Matter.Body.setVelocity(b, { x: 0, y: 0 });
          Matter.Body.setAngularVelocity(b, 0);
        }
      });

      ctx.clearRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

      // Draw Cushion Hit Effects
      shotEventsRef.current
        .filter(
          (e) =>
            e.type === "cushion" && e.timestamp && time - e.timestamp < 600,
        )
        .forEach((hit) => {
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
      balls.forEach((ball) => {
        if (ball.render.visible === false) return;

        const { x, y } = ball.position;

        // Shadow
        ctx.beginPath();
        ctx.ellipse(
          x + 2,
          y + 4,
          currentBallRadius,
          currentBallRadius * 0.8,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
        ctx.fill();

        // Ball Body
        const gradient = ctx.createRadialGradient(
          x - currentBallRadius / 2.5,
          y - currentBallRadius / 2.5,
          currentBallRadius / 10,
          x,
          y,
          currentBallRadius,
        );

        const baseColor = ball.render.fillStyle || "#fff";
        gradient.addColorStop(0, "#fff");
        gradient.addColorStop(0.3, baseColor);
        gradient.addColorStop(1, "rgba(0,0,0,0.4)"); // Darker edge for 3D effect

        ctx.beginPath();
        ctx.arc(x, y, currentBallRadius, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();

        // Ready indicator for cue ball when idle
        if (
          gameStateRef.current === "idle" &&
          (ball.label === "cue-ball" ||
            (modeRef.current === "aimatch" &&
              currentTurnRef.current === "ai" &&
              ball.label === "ball-yellow"))
        ) {
          ctx.save();
          // Smooth pulsing halo - Optimized: removed shadowBlur for performance
          const pulse = Math.sin(Date.now() / 300) * 0.2 + 0.8;

          ctx.beginPath();
          ctx.arc(x, y, currentBallRadius + 2 + pulse * 6, 0, Math.PI * 2);
          ctx.strokeStyle = "#22c55e";
          ctx.lineWidth = 2;
          ctx.globalAlpha = (1 - pulse) * 0.4 + 0.1;
          ctx.stroke();

          // Inner aura
          ctx.beginPath();
          ctx.arc(x, y, currentBallRadius + 4, 0, Math.PI * 2);
          ctx.strokeStyle = "#22c55e";
          ctx.lineWidth = 1.5;
          ctx.globalAlpha = 0.3 * pulse;
          ctx.stroke();

          ctx.restore();
        }
      });

      // Check continuous scoring during movement
      if (gameStateRef.current === "moving") {
        if (gameType === "8ball") {
          // 8-ball is handled within the pocket logic directly below since we have access to it
        } else if (gameType === "3ball" && !scoredThisTurnRef.current) {
          const events = shotEventsRef.current;
          const hitBalls = events.filter((e) => e.type === "ball");

          if (hitBalls.length >= 2) {
            const firstBallIdx = events.findIndex((e) => e.type === "ball");
            const secondBallIdx = events.findIndex(
              (e, idx) => e.type === "ball" && idx > firstBallIdx,
            );

            const cushionsBeforeSecondBall = events
              .slice(0, secondBallIdx)
              .filter((e) => e.type === "cushion" && e.isCueBall).length;
            const cushionsBeforeFirstBall = events
              .slice(0, firstBallIdx)
              .filter((e) => e.type === "cushion" && e.isCueBall).length;

            if (cushionsBeforeSecondBall >= 3) {
              scoredThisTurnRef.current = true;
              if (cushionsBeforeFirstBall >= 1) {
                onScoreRef.current?.(2);
                setScorePopup((prev) => ({
                  show: true,
                  points: 2,
                  id: prev.id + 1,
                }));
              } else {
                onScoreRef.current?.(1);
                setScorePopup((prev) => ({
                  show: true,
                  points: 1,
                  id: prev.id + 1,
                }));
              }
            }
          }
        } else if (gameType === "4ball") {
          const events = shotEventsRef.current.filter((e) => e.type === "ball");
          const hitBalls = events.map((e) => e.label);
          const hitRed1 = hitBalls.includes("ball-red-1");
          const hitRed2 = hitBalls.includes("ball-red-2");

          const currentCueLabel =
            modeRef.current === "aimatch" && currentTurnRef.current === "ai"
              ? "ball-yellow"
              : "cue-ball";
          const opponentLabel =
            currentCueLabel === "cue-ball" ? "ball-yellow" : "cue-ball";
          const hitOpponentAnytime = hitBalls.includes(opponentLabel);

          // FOUL CHECK: Always active until the shot stops
          if (hitOpponentAnytime && !isFoulThisTurnRef.current) {
            const alreadyScored =
              scoredThisTurnRef.current && !isFoulThisTurnRef.current;

            isFoulThisTurnRef.current = true;
            scoredThisTurnRef.current = true;

            // If we already added +1 for hitting reds, we must deduct 2 to reach -1 total.
            const pointsToApply = alreadyScored ? -2 : -1;
            onScoreRef.current?.(pointsToApply);
            setScorePopup((prev) => ({
              show: true,
              points: 0,
              text: "파울! (상대 공 타격)",
              id: prev.id + 1,
            }));
          }

          // SCORE CHECK: Only if not already fouled and not already scored
          if (
            hitRed1 &&
            hitRed2 &&
            !hitOpponentAnytime &&
            !scoredThisTurnRef.current
          ) {
            scoredThisTurnRef.current = true;
            isFoulThisTurnRef.current = false;
            onScoreRef.current?.(1);
            setScorePopup((prev) => ({
              show: true,
              points: 1,
              text: "득점 성공!",
              id: prev.id + 1,
            }));
          }
        }
      }

      // Pocket Logic - ONLY for 8ball
      if (gameType === "8ball") {
        balls.forEach((ball) => {
          if (ball.render.visible === false) return;

          POCKET_POSITIONS.forEach((pocket) => {
            const dist = Math.hypot(
              ball.position.x - pocket.x,
              ball.position.y - pocket.y,
            );
            // Pocket detection: Increased precision. Radius 22 -> 18 to prevent grazing-pockets
            if (dist < 18) {
              if (ball.label === "cue-ball") {
                soundManager.playPocketDrop();
                Matter.Body.setPosition(ball, { x: 200, y: TABLE_HEIGHT / 2 });
                Matter.Body.setVelocity(ball, { x: 0, y: 0 });
                isFoulThisTurnRef.current = true;
                scoredThisTurnRef.current = true;
                setScorePopup((prev) => ({
                  show: true,
                  points: 0,
                  text: "파울! (흰 공 포켓)",
                  id: prev.id + 1,
                }));
              } else {
                soundManager.playPocketDrop();
                ball.render.visible = false;
                Matter.Body.setPosition(ball, { x: -1000, y: -1000 });
                Matter.Body.setStatic(ball, true);

                // 8-ball scoring
                const points = 1;
                const ballNum = parseInt(ball.label.split("-")[1]) || 1;
                const isBlack = ballNum === 8;
                const popupText = isBlack
                  ? "★ 8번 블랙볼! ★"
                  : `목적구 포켓! (${ballNum}번)`;

                onScoreRef.current?.(points, ball.label);
                scoredThisTurnRef.current = true;
                setScorePopup((prev) => ({
                  show: true,
                  points,
                  text: popupText,
                  id: prev.id + 1,
                }));
              }
            }
          });
        });
      }

      // State Check: Refined threshold for smoother stops and better turn detection
      const moving = balls.some(
        (b) =>
          b.render.visible !== false &&
          (Math.abs(b.velocity.x) > 0.01 || Math.abs(b.velocity.y) > 0.01),
      );

      if (!moving && gameStateRef.current === "moving") {
        // Force all balls to a complete stop to prevent tiny creeping/vibration
        balls.forEach((b) => {
          Matter.Body.setVelocity(b, { x: 0, y: 0 });
          Matter.Body.setAngularVelocity(b, 0);
        });

        gameStateRef.current = "idle";

        // Additional carom check for "no balls hit" (foul)
        if (
          (gameType === "4ball" || gameType === "3ball") &&
          !scoredThisTurnRef.current
        ) {
          const events = shotEventsRef.current.filter((e) => e.type === "ball");
          if (events.length === 0) {
            scoredThisTurnRef.current = true;
            isFoulThisTurnRef.current = true;
            onScoreRef.current?.(-1); // Penalty for missing everything
            setScorePopup((prev) => ({
              show: true,
              points: 0,
              text: "파울! (무득점 감점)",
              id: prev.id + 1,
            }));
          }
        }

        // Only keep turn if we scored and DID NOT foul
        const shouldKeepTurn =
          scoredThisTurnRef.current && !isFoulThisTurnRef.current;
        onTurnEndRef.current?.(shouldKeepTurn);
        setGameState("idle");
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
      Matter.Events.off(engine, "collisionStart");

      if (engineRef.current) {
        Matter.Composite.clear(engineRef.current.world, false);
        Matter.World.clear(engineRef.current.world, false);
        Matter.Engine.clear(engineRef.current);
        engineRef.current = null;
      }
      ballsRef.current = [];
      lastTimeRef.current = null;
    };
  }, [gameType, mode]); // Removed resetKey which is handled by component key prop

  const lastAppliedForceId = useRef<number | null>(null);

  // Handle external force (AI Match logic)
  useEffect(() => {
    if (
      externalForce &&
      engineRef.current &&
      lastAppliedForceId.current !== externalForce.id
    ) {
      lastAppliedForceId.current = externalForce.id;
      const cueBall = getActiveCueBall();
      if (!cueBall) return;

      const shotPower = 100; // Use provided power context if necessary

      soundManager.playCueHit(shotPower * 10);

      // Use setVelocity for instantaneous shot - more reliable across platforms
      // Direct velocity scaling for better feel and reliability
      // Scale: 0.24 multiplier yields ~24px/frame at max power
      const vMultiplier = 0.24;
      Matter.Body.setVelocity(cueBall, {
        x: (externalForce.x / 0.012) * vMultiplier,
        y: (externalForce.y / 0.012) * vMultiplier,
      });

      // Apply correct spin using userSpin (Right slider = Right English = CW spin in engine)
      const sideSpin = userSpin.x === 0 ? 0 : userSpin.x * 0.35;
      Matter.Body.setAngularVelocity(cueBall, sideSpin);
      (cueBall as any).userSpinY = userSpin.y;

      gameStateRef.current = "moving";
      setGameState("moving");
      scoredThisTurnRef.current = false;
      isFoulThisTurnRef.current = false;
    }
  }, [externalForce, userSpin]);

  // Refs for real-time aiming values to avoid re-binding listeners every frame
  const aimValuesRef = useRef({ angle: aimAngle, power: power });
  useEffect(() => {
    aimValuesRef.current = { angle: aimAngle, power: power };
  }, [aimAngle, power]);

  useEffect(() => {
    const cueBall = getActiveCueBall();
    if (cueBall && gameState === "idle") {
      const pts = calculateTrajectoryPoints(cueBall, aimAngle, power);
      setTrajectory(pts);
    }
  }, [userSpin, gameState, aimAngle, power]);

  // Handle pointer events for aiming
  useEffect(() => {
    const handleGlobalPointerMove = (e: PointerEvent) => {
      if (!isDragging || !canvasRef.current) return;

      // Prevent page scrolling and jitter during mouse/touch aiming
      if (e.cancelable) e.preventDefault();

      const cueBall = getActiveCueBall();
      if (!cueBall) return;

      const rect = canvasRef.current.getBoundingClientRect();
      // When rotated 90deg, the screen dimensions swap their relationship to table dimensions
      // Table X axis corresponds to Screen height when rotated 90deg
      // Table Y axis corresponds to Screen width when rotated 90deg
      const sX = isRotated
        ? rect.height / TABLE_WIDTH
        : rect.width / TABLE_WIDTH;
      const sY = isRotated
        ? rect.width / TABLE_HEIGHT
        : rect.height / TABLE_HEIGHT;

      // Get Cue Ball's current screen position by logic mapping
      let cueBallScreenX, cueBallScreenY;
      if (isRotated) {
        // In 90deg CW rotation:
        // Table X maps to Screen Y (+Y)
        // Table Y maps to Screen -X (relative to right)
        cueBallScreenX = rect.right - cueBall.position.y * sY;
        cueBallScreenY = rect.top + cueBall.position.x * sX;
      } else {
        cueBallScreenX = rect.left + cueBall.position.x * sX;
        cueBallScreenY = rect.top + cueBall.position.y * sY;
      }

      // Vector from mouse to cue ball center
      const dx_screen = cueBallScreenX - e.clientX;
      const dy_screen = cueBallScreenY - e.clientY;

      // distance check for stability
      const distSq = dx_screen * dx_screen + dy_screen * dy_screen;
      const dist = Math.sqrt(distSq) / scale;
      if (dist < 10) return; // Tiny deadzone

      let newAngle;
      if (isRotated) {
        // Precise relative mapping for 90deg CW rotation
        // Table X -> Screen Y, Table Y -> Screen -X
        // Vt_x = Mouse_s.y - Ball_s.y = -dy_screen
        // Vt_y = Ball_s.x - Mouse_s.x = dx_screen
        // angle = atan2(Vt_y, Vt_x) = atan2(dx_screen, -dy_screen)
        newAngle = Math.atan2(dx_screen, -dy_screen);
      } else {
        newAngle = Math.atan2(dy_screen, dx_screen);
      }

      const newPower = Math.min(dist / 4, MAX_POWER);

      let angleToUse = newAngle;

      // Magnetic Snapping Logic: Find 5 basic hit points on balls
      // Disable snapping in expanded view if user wants manual precision
      if (!isShiftPressed && !isExpanded) {
        // Only snap if shift is NOT pressed and NOT in expanded mode
        const currentWorld = engineRef.current?.world;
        if (currentWorld) {
          const allBalls = Matter.Composite.allBodies(currentWorld).filter(
            (b) => b.label === "ball",
          );
          let targetBall = null;
          let minDist = Infinity;

          // Find ball we are roughly aiming at
          for (const ball of allBalls) {
            if (ball.id === cueBall.id) continue;
            const bDx = ball.position.x - cueBall.position.x;
            const bDy = ball.position.y - cueBall.position.y;
            const bAngle = Math.atan2(bDy, bDx);
            const bDist = Math.sqrt(bDx * bDx + bDy * bDy);

            // Normalize diff to -PI, PI
            let aDiff = newAngle - bAngle;
            while (aDiff > Math.PI) aDiff -= Math.PI * 2;
            while (aDiff < -Math.PI) aDiff += Math.PI * 2;

            if (Math.abs(aDiff) < 0.15 && bDist < minDist) {
              targetBall = ball;
              minDist = bDist;
            }
          }

          if (targetBall) {
            const bDx = targetBall.position.x - cueBall.position.x;
            const bDy = targetBall.position.y - cueBall.position.y;
            const bAngle = Math.atan2(bDy, bDx);
            const bDist = Math.sqrt(bDx * bDx + bDy * bDy);
            const ballRadius = currentBallRadius;

            // Geometry: Offset for 5 parts
            // Full (0 offset), Half (offset ballRadius), Thin (offset 2*ballRadius)
            const offsets = [
              -2 * ballRadius,
              -ballRadius,
              0,
              ballRadius,
              2 * ballRadius,
            ];
            const snapThreshold = 0.025; // Slightly wider magnetic threshold for better feel

            for (const offset of offsets) {
              // angleOffset = asin(offset / bDist)
              if (bDist <= 0) continue;
              const ratio = offset / bDist;
              if (Math.abs(ratio) > 1 || isNaN(ratio)) continue;

              const angleOffset = Math.asin(ratio);
              const snapAngle = bAngle + angleOffset;

              let diff = newAngle - snapAngle;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;

              if (Math.abs(diff) < snapThreshold) {
                angleToUse = snapAngle;
                break;
              }
            }
          }
        }
      }

      const currentAngle = aimAngle;
      const diff = angleToUse - currentAngle;
      const normalizedDiff = Math.atan2(Math.sin(diff), Math.cos(diff));

      // Precision mode logic
      if (isShiftPressed) {
        // High Precision Mode: Relative rotation based on mouse delta
        // The further the mouse, the more movement is required for the same angle change
        const sensitivity = Math.max(0.005, 0.02 * (150 / dist));
        angleToUse = currentAngle + normalizedDiff * sensitivity;
      } else {
        // Direct Mode: Follow the mouse exactly for intuition
        // We use a high damping to prevent jitter while maintaining responsiveness
        angleToUse = currentAngle + normalizedDiff * 0.95;
      }

      setAimAngle(angleToUse);
      // setPower(newPower); // Power is now only adjustable via the power bar
      aimStateRef.current.angle = angleToUse;
      // aimStateRef.current.power = newPower;

      const pts = calculateTrajectoryPoints(cueBall, angleToUse, power);
      setTrajectory(pts);

      let displayAngle = (angleToUse * 180) / Math.PI;
      while (displayAngle < 0) displayAngle += 360;
      while (displayAngle >= 360) displayAngle -= 360;

      const now = Date.now();
      if (now - lastAimUpdateRef.current > 16) {
        // Use 3 decimal places for smoother interpolation and finer control increments
        const preciseAngle = Number(displayAngle.toFixed(3));
        onAimUpdate?.({
          angle: preciseAngle,
          power: Number(newPower.toFixed(2)),
        });
        lastReportedAngleRef.current = preciseAngle;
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

        const preciseAngle = Number(displayAngle.toFixed(3));
        onAimUpdate?.({
          angle: preciseAngle,
          power: Number(finalPower.toFixed(2)),
        });
        lastReportedAngleRef.current = preciseAngle;
      }
    };

    const handleWheel = (e: WheelEvent) => {
      if (gameState !== "idle") return;
      if (currentTurn === "ai" && mode === "aimatch") return;

      const cueBall = getActiveCueBall();
      if (!cueBall) return;

      // Prevent page scroll when aiming
      e.preventDefault();

      const sensitivity = e.shiftKey ? 0.0001 : 0.0004;
      const delta = e.deltaY > 0 ? 1 : -1;

      setAimAngle((prev) => {
        const newAngle = prev + delta * sensitivity;
        aimStateRef.current.angle = newAngle;
        const pts = calculateTrajectoryPoints(cueBall, newAngle, power);
        setTrajectory(pts);

        let displayAngle = (newAngle * 180) / Math.PI;
        while (displayAngle < 0) displayAngle += 360;
        while (displayAngle >= 360) displayAngle -= 360;
        const preciseAngle = Number(displayAngle.toFixed(3));

        onAimUpdate?.({
          angle: preciseAngle,
          power: Number(power.toFixed(2)),
        });
        lastReportedAngleRef.current = preciseAngle;
        return newAngle;
      });
    };

    if (isDragging) {
      // Use pointer events for cross-platform stability
      window.addEventListener("pointermove", handleGlobalPointerMove);
      window.addEventListener("pointerup", handleGlobalPointerUp);

      // Initial calculation if we just started dragging
      const cueBall = getActiveCueBall();
      if (cueBall) {
        const pts = calculateTrajectoryPoints(
          cueBall,
          aimValuesRef.current.angle,
          aimValuesRef.current.power,
        );
        setTrajectory(pts);
      }
    }

    window.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      window.removeEventListener("pointermove", handleGlobalPointerMove);
      window.removeEventListener("pointerup", handleGlobalPointerUp);
      window.removeEventListener("wheel", handleWheel);
    };
  }, [isDragging, onAimUpdate, isRotated, scale, gameType]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (gameState !== "idle" || currentTurn === "ai") return;

    // Safety: Ignore if clicking near known UI elements or buttons
    const target = e.target as HTMLElement;
    if (target.closest("button") || target.closest(".panel")) {
      return;
    }

    // Prevent default to stop scrolling/selection starts
    if (e.cancelable) e.preventDefault();

    setIsDragging(true);
  };

  // Unified SHOOT listener using refs for zero-lag and perfect state consistency
  useEffect(() => {
    window.addEventListener("app-shoot", handleShoot);
    return () => window.removeEventListener("app-shoot", handleShoot);
  }, []); // Uses the handleShoot defined above

  const isAiThinkingRef = useRef(false);

  useEffect(() => {
    let shootTimer: NodeJS.Timeout;

    // Safety check: if we are supposed to be in AI turn but isAiThinking is false and gameState is idle
    // This helps if the effect was interrupted or didn't fire due to race conditions
    if (
      mode === "aimatch" &&
      currentTurn === "ai" &&
      gameState === "idle" &&
      !isAiThinkingRef.current
    ) {
      const thinkTimeout = setTimeout(() => {
        // Double check state after small delay
        if (
          gameStateRef.current !== "idle" ||
          currentTurnRef.current !== "ai"
        ) {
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
        const randomFactor =
          aiDifficulty === "beginner"
            ? errorMargin * 2.0 // Reduced from 3.0
            : aiDifficulty === "intermediate"
              ? errorMargin * 0.4 // Reduced from 0.8
              : 0; // Extremely precise for advanced

        let targets = ballsRef.current.filter(
          (b) => b.render.visible !== false && b !== cueBall,
        );

        if (gameType === "4ball") {
          targets = targets.filter((b) => b.label.includes("ball-red"));
        }

        if (targets.length > 0) {
          const luckFactor = Math.random();
          const skillThreshold =
            aiDifficulty === "beginner"
              ? 0.3
              : aiDifficulty === "intermediate"
                ? 0.7
                : 0.98;
          const isSmartShot = luckFactor < skillThreshold;

          if (gameType === "8ball") {
            // ... 8ball AI ...
            let bestScore = -Infinity;
            let bestAngle = 0;
            let bestPower = 15;
            const numberedTargets = targets.filter((t) =>
              t.label.startsWith("ball-"),
            );
            const targetSet =
              numberedTargets.length > 0 ? numberedTargets : targets;

            targetSet.forEach((target) => {
              POCKET_POSITIONS.forEach((pocket) => {
                const dxP = pocket.x - target.position.x;
                const dyP = pocket.y - target.position.y;
                const distP = Math.hypot(dxP, dyP);
                const gx =
                  target.position.x - (dxP / distP) * (currentBallRadius * 2);
                const gy =
                  target.position.y - (dyP / distP) * (currentBallRadius * 2);
                const dxC = gx - cueBall.position.x;
                const dyC = gy - cueBall.position.y;
                const distC = Math.hypot(dxC, dyC);
                const angleToGhost = Math.atan2(dyC, dxC);
                const angleToPocket = Math.atan2(dyP, dxP);
                let cutAngle = Math.abs(angleToGhost - angleToPocket);
                while (cutAngle > Math.PI) cutAngle = 2 * Math.PI - cutAngle;

                if (cutAngle < Math.PI / 2.5) {
                  const score = 1000 - distC - distP * 1.2 - cutAngle * 300;
                  if (score > bestScore) {
                    bestScore = score;
                    bestAngle = angleToGhost;
                    bestPower = Math.min(
                      MAX_POWER,
                      Math.max(12, (distC + distP) / 8),
                    );
                  }
                }
              });
            });

            if (bestScore !== -Infinity) {
              targetAngle = bestAngle;
              powerAmt = bestPower;
            } else {
              const target =
                targets[Math.floor(Math.random() * targets.length)];
              targetAngle = Math.atan2(
                target.position.y - cueBall.position.y,
                target.position.x - cueBall.position.x,
              );
              powerAmt = 20;
            }
          } else {
            // 3-ball / 4-ball AI
            let bestScore = -Infinity;
            let bestAngle = 0;
            let bestPower = 20;

            // Define evaluatePath to be shared across targets and bank shots
            const evaluatePath = (
              t1: any,
              t2: any,
              targetX: number,
              targetY: number,
              label: string,
              startObj: { x: number; y: number } = cueBall.position,
              useActualCue: boolean = true,
            ) => {
              const dx1 = t1.position.x - startObj.x;
              const dy1 = t1.position.y - startObj.y;
              const dist1 = Math.hypot(dx1, dy1);

              const dx2 = targetX - t1.position.x;
              const dy2 = targetY - t1.position.y;
              const dist2 = Math.hypot(dx2, dy2);
              const angle1 = Math.atan2(dy1, dx1);
              const angle2 = Math.atan2(dy2, dx2);
              let diff = angle2 - angle1;
              while (diff < -Math.PI) diff += Math.PI * 2;
              while (diff > Math.PI) diff -= Math.PI * 2;

              const hitThickness = Math.abs(diff) / (Math.PI / 2);
              const offsetRatio = Math.max(
                -0.98,
                Math.min(0.98, Math.sin(diff) * 1.05),
              );
              const pX = -Math.sin(angle1);
              const pY = Math.cos(angle1);
              const contactDist = currentBallRadius * 2;
              const ghostX = t1.position.x + pX * offsetRatio * contactDist;
              const ghostY = t1.position.y + pY * offsetRatio * contactDist;

              const dxToGhost = ghostX - startObj.x;
              const dyToGhost = ghostY - startObj.y;
              let angleToGhost = Math.atan2(dyToGhost, dxToGhost);

              let score = 2500 - dist1 - dist2 - Math.abs(diff) * 500;

              if (dist1 < contactDist * 1.5) {
                if (Math.abs(diff) > Math.PI / 6) {
                  score -= 5000; // Impossible cut shot if balls are too close
                }
                if (dist1 < contactDist * 1.05) {
                  angleToGhost = angle1; // Prevent NaN/erratic angles from ghost ball overlap
                }
              }

              let currentPower = Math.min(
                MAX_POWER,
                Math.max(35, (dist1 + dist2) / 1.5),
              );

              // Obstacle check for all balls in play
              ballsRef.current.forEach((ball) => {
                if (ball.render.visible === false) return;
                if (ball === cueBall) return;

                const bx = ball.position.x;
                const by = ball.position.y;

                const distToSegment = (
                  x: number,
                  y: number,
                  x1: number,
                  y1: number,
                  x2: number,
                  y2: number,
                ) => {
                  const A = x - x1;
                  const B = y - y1;
                  const C = x2 - x1;
                  const D = y2 - y1;

                  const dot = A * C + B * D;
                  const len_sq = C * C + D * D;
                  let param = -1;
                  if (len_sq != 0) param = dot / len_sq;

                  let xx, yy;
                  if (param < 0) {
                    xx = x1;
                    yy = y1;
                  } else if (param > 1) {
                    xx = x2;
                    yy = y2;
                  } else {
                    xx = x1 + param * C;
                    yy = y1 + param * D;
                  }
                  const dx = x - xx;
                  const dy = y - yy;
                  return Math.hypot(dx, dy);
                };

                const isOpponent =
                  gameType === "4ball" &&
                  ball.label ===
                    (cueBall.label === "cue-ball" ? "ball-yellow" : "cue-ball");
                const penaltyAmount = isOpponent ? 20000 : 10000;

                // Obstacle on path 1: Cue -> T1
                if (ball !== t1) {
                  const d1 = distToSegment(
                    bx,
                    by,
                    startObj.x,
                    startObj.y,
                    t1.position.x,
                    t1.position.y,
                  );
                  if (d1 < currentBallRadius * 2.2) {
                    score -= penaltyAmount;
                  }
                }

                // Obstacle on path 2: T1 -> T2 (or intermediate target point)
                if (ball !== t1 && ball !== t2) {
                  const d2 = distToSegment(
                    bx,
                    by,
                    t1.position.x,
                    t1.position.y,
                    targetX,
                    targetY,
                  );
                  if (d2 < currentBallRadius * 2.2) {
                    score -= penaltyAmount;
                  }
                }
              });

              if (gameType === "3ball" || gameType === "4ball") {
                const distT1T2 = Math.hypot(
                  t1.position.x - t2.position.x,
                  t1.position.y - t2.position.y,
                );
                const naturalAngle = Math.abs(diff);

                if (!label.includes("bank")) {
                  if (gameType === "3ball") {
                    if (!label.includes("cushion")) {
                      score -= 8000; // Nuclear penalty for direct "Al-dama" in 3-ball
                    } else {
                      if (label.includes("3-cushion")) {
                        score += 6000; // High priority for 3C
                        currentPower = Math.min(
                          MAX_POWER,
                          Math.max(50, (dist1 + dist2) / 1.2),
                        ); // Strong for 3C
                      } else if (label.includes("2-cushion")) score += 3000;
                      else score += 1500;
                    }
                  } else {
                    if (naturalAngle < Math.PI / 6) score += 3500;
                    else if (naturalAngle < Math.PI / 3) score += 2000;

                    // In 4-ball, if balls are clustered, direct hit is highly rewarded!
                    if (distT1T2 < 140) {
                      score += 8000; // Priority 1: Direct hit on clustered balls in 4-ball
                      // Use soft power to keep them gathered ("모아치기") - roughly 1.0 to 1.5 multiplier, which translates to 35-40 power output
                      currentPower = 38;
                    }
                  }

                  if (
                    aiDifficulty === "advanced" &&
                    label.includes("cushion")
                  ) {
                    score += 2500;
                    currentPower += 15; // Cushion shots need more travel power
                  }
                  if (hitThickness > 0.85) score -= 1500;
                } else {
                  // Bank Shots
                  currentPower = Math.min(
                    MAX_POWER,
                    Math.max(55, (dist1 + dist2) / 1.0),
                  ); // Banks need lots of power
                  if (gameType === "3ball") {
                    if (distT1T2 < 140) {
                      score += 7000; // Priority 1: Cluster Bank in 3-ball
                    } else if (dist1 < 450 && naturalAngle < Math.PI / 3.5) {
                      score += 2000;
                    } else {
                      score -= 1000;
                    }
                  } else {
                    // 4ball bank
                    if (distT1T2 < 140) {
                      score -= 5000; // Do NOT bank shot clustered balls in 4-ball (might scatter them)
                    } else if (dist1 < 450 && naturalAngle < Math.PI / 3.5) {
                      score += 1500;
                    } else {
                      score -= 1000;
                    }
                  }
                }
                if (dist1 + dist2 > 2100) score -= 2500;
              } else if (label.includes("bank")) {
                score += 500;
              }

              if (gameType === "4ball") {
                const isT1Red = t1.label.startsWith("ball-red");
                const isT2Red = t2.label.startsWith("ball-red");
                const isT1Opponent =
                  t1.label === "cue-ball" || t1.label === "ball-yellow";
                const isT2Opponent =
                  t2.label === "cue-ball" || t2.label === "ball-yellow";

                if (isT1Red && isT2Red) {
                  score += 6000;
                } else {
                  score -= 2000; // Strongly prefer hitting both red balls
                }

                if (isT1Opponent || isT2Opponent) {
                  score -= 20000; // Critical penalty for hitting opponent's ball in 4-ball
                }
              }

              if (aiDifficulty === "advanced") {
                score += (2500 - (dist1 + dist2)) * 0.15;
              }

              if (score > bestScore) {
                bestScore = score;
                bestAngle = angleToGhost;
                bestPower = currentPower;
              }
            };

            const searchLevels =
              aiDifficulty === "beginner"
                ? 0
                : aiDifficulty === "intermediate"
                  ? 1
                  : 2;

            for (let i = 0; i < targets.length; i++) {
              for (let j = 0; j < targets.length; j++) {
                if (i === j) continue;
                const t1 = targets[i];
                const t2 = targets[j];

                // 1. Check direct
                evaluatePath(t1, t2, t2.position.x, t2.position.y, "direct");

                // 2. Check 1-Rail Bank Shots
                const bankReflectedCues = [
                  {
                    x: cueBall.position.x,
                    y: -cueBall.position.y,
                    rail: "top",
                  },
                  {
                    x: cueBall.position.x,
                    y: 2 * TABLE_HEIGHT - cueBall.position.y,
                    rail: "bottom",
                  },
                  {
                    x: -cueBall.position.x,
                    y: cueBall.position.y,
                    rail: "left",
                  },
                  {
                    x: 2 * TABLE_WIDTH - cueBall.position.x,
                    y: cueBall.position.y,
                    rail: "right",
                  },
                ];

                bankReflectedCues.forEach((ref) => {
                  const prevBestScore = bestScore;
                  evaluatePath(
                    t1,
                    t2,
                    t2.position.x,
                    t2.position.y,
                    "bank-" + ref.rail,
                    ref,
                    false,
                  );
                  if (bestScore > prevBestScore) {
                    if (ref.rail === "top" || ref.rail === "bottom") {
                      bestAngle = -bestAngle;
                    } else {
                      bestAngle = Math.PI - bestAngle;
                    }
                  }
                });

                if (searchLevels > 0) {
                  // 1-CUSHION REFLECTIONS (Cue -> T1 -> Rail -> T2)
                  const reflections = [
                    { x: t2.position.x, y: -t2.position.y }, // Top
                    { x: t2.position.x, y: 2 * TABLE_HEIGHT - t2.position.y }, // Bottom
                    { x: -t2.position.x, y: t2.position.y }, // Left
                    { x: 2 * TABLE_WIDTH - t2.position.x, y: t2.position.y }, // Right
                  ];
                  reflections.forEach((r) =>
                    evaluatePath(t1, t2, r.x, r.y, "1-cushion"),
                  );
                }

                if (searchLevels > 1) {
                  // 2-CUSHION REFLECTIONS
                  const r2 = [
                    { x: -t2.position.x, y: -t2.position.y, l: "2c" },
                    {
                      x: 2 * TABLE_WIDTH - t2.position.x,
                      y: -t2.position.y,
                      l: "2c",
                    },
                    {
                      x: -t2.position.x,
                      y: 2 * TABLE_HEIGHT - t2.position.y,
                      l: "2c",
                    },
                    {
                      x: 2 * TABLE_WIDTH - t2.position.x,
                      y: 2 * TABLE_HEIGHT - t2.position.y,
                      l: "2c",
                    },
                  ];
                  r2.forEach((r) =>
                    evaluatePath(t1, t2, r.x, r.y, "2-cushion"),
                  );

                  if (aiDifficulty === "advanced") {
                    // 3-CUSHION REFLECTIONS
                    const r3 = [
                      {
                        x: 2 * TABLE_WIDTH + t2.position.x,
                        y: -t2.position.y,
                        l: "3c",
                      },
                      {
                        x: -2 * TABLE_WIDTH + t2.position.x,
                        y: -t2.position.y,
                        l: "3c",
                      },
                      {
                        x: t2.position.x,
                        y: 2 * TABLE_HEIGHT + t2.position.y,
                        l: "3c",
                      },
                      {
                        x: t2.position.x,
                        y: -2 * TABLE_HEIGHT + t2.position.y,
                        l: "3c",
                      },
                    ];
                    r3.forEach((r) =>
                      evaluatePath(t1, t2, r.x, r.y, "3-cushion"),
                    );
                  }
                }

                // 3. Advanced 3-Rail Bank Shots (가락구)
                if (
                  aiDifficulty === "advanced" &&
                  (gameType === "3ball" || gameType === "4ball")
                ) {
                  const bank3Cushion = [
                    {
                      x: -cueBall.position.x,
                      y: -cueBall.position.y,
                      r: "top-left",
                    },
                    {
                      x: 2 * TABLE_WIDTH - cueBall.position.x,
                      y: -cueBall.position.y,
                      r: "top-right",
                    },
                    {
                      x: -cueBall.position.x,
                      y: 2 * TABLE_HEIGHT - cueBall.position.y,
                      r: "bot-left",
                    },
                    {
                      x: 2 * TABLE_WIDTH - cueBall.position.x,
                      y: 2 * TABLE_HEIGHT - cueBall.position.y,
                      r: "bot-right",
                    },
                  ];
                  bank3Cushion.forEach((ref) => {
                    const prevBest = bestScore;
                    evaluatePath(
                      t1,
                      t2,
                      t2.position.x,
                      t2.position.y,
                      "bank-3c-" + ref.r,
                      ref,
                      false,
                    );
                    if (bestScore > prevBest) {
                      bestAngle = Math.atan2(
                        -(t2.position.y - ref.y),
                        -(t2.position.x - ref.x),
                      );
                    }
                  });
                }
              }
            }
            if (bestScore !== -Infinity) {
              targetAngle = bestAngle;
              powerAmt = bestPower;
            } else {
              targetAngle = Math.atan2(
                targets[0].position.y - cueBall.position.y,
                targets[0].position.x - cueBall.position.x,
              );
              powerAmt = 20;
            }
          }
        }

        targetAngle += (Math.random() - 0.5) * randomFactor;

        let finalPower = 0;
        if (gameType === "3ball" || gameType === "4ball") {
          finalPower = powerAmt; // Carom power is calculated absolute inside evaluatePath
        } else {
          finalPower =
            powerAmt *
            (aiDifficulty === "advanced"
              ? 3.8
              : aiDifficulty === "intermediate"
                ? 3.0
                : 2.5);
        }

        if (gameType === "3ball" || gameType === "4ball") {
          // Carom needs even more baseline power to complete travel
          finalPower = Math.min(MAX_POWER, Math.max(35, finalPower));
        } else {
          finalPower = Math.min(MAX_POWER, Math.max(20, finalPower));
        }

        setAimAngle(targetAngle);
        setPower(finalPower);
        const pts = calculateTrajectoryPoints(cueBall, targetAngle, finalPower);
        setTrajectory(pts);
        setIsAiAiming(true);

        shootTimer = setTimeout(() => {
          setIsAiAiming(false);
          setTrajectory([]);
          const velocity = {
            x: Math.cos(targetAngle) * finalPower * 0.24,
            y: Math.sin(targetAngle) * finalPower * 0.24,
          };
          let aiSpin = 0;
          if (aiDifficulty === "advanced")
            aiSpin = (Math.random() - 0.5) * 0.45;
          else if (aiDifficulty === "intermediate")
            aiSpin = (Math.random() - 0.5) * 0.25;

          soundManager.playCueHit(finalPower * 10);
          Matter.Body.setVelocity(cueBall, velocity);
          Matter.Body.setAngularVelocity(cueBall, aiSpin);
          gameStateRef.current = "moving";
          setGameState("moving");
          scoredThisTurnRef.current = false;
          setPower(MAX_POWER);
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
    ? `fixed inset-0 z-[120] bg-black/95 flex flex-col items-center justify-center pt-0 p-2 md:p-4 touch-none overscroll-none select-none`
    : `relative flex flex-col items-center w-full max-w-full z-10 touch-pan-y select-none overflow-hidden`;

  const fullTableWidth = TABLE_WIDTH + RAIL_WIDTH_VAL * 2;
  const fullTableHeight = TABLE_HEIGHT + RAIL_WIDTH_VAL * 2;

  // Actual visual footprint for layout calculation when scaled
  const displayWidth = isRotated
    ? fullTableHeight * scale
    : fullTableWidth * scale;
  const displayHeight = isRotated
    ? fullTableWidth * scale
    : fullTableHeight * scale;

  return (
    <div
      className={wrapperClasses}
      ref={containerRef}
      style={
        !isExpanded ? { minHeight: displayHeight + (isMobile ? 162 : 115) } : {}
      }
    >

      <div
        className="relative flex items-center justify-center overflow-visible shrink-0"
        style={
          !isExpanded
            ? { height: displayHeight, width: displayWidth }
            : { width: displayWidth, height: displayHeight }
        }
      >
        {/* Outer Wooden Table Frame */}
        <div
          className="relative bg-[var(--table-wood)] rounded-xl shadow-[0_40px_100px_rgba(0,0,0,0.8)] border-[2px] border-[#2a1a0d] p-[40px] transition-transform duration-300 pointer-events-auto touch-none"
          onPointerDown={handlePointerDown}
          style={{
            transformOrigin: "center",
            width: fullTableWidth,
            height: fullTableHeight,
            transform: isRotated
              ? `scale(${scale}) rotate(90deg)`
              : `scale(${scale})`,
            position: "absolute",
          }}
        >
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
                      <span className="text-3xl font-bold mb-3 tracking-widest shadow-black drop-shadow-md">
                        점수
                      </span>
                      <span className="text-7xl font-black italic shadow-black drop-shadow-lg">
                        +{scorePopup.points}
                      </span>
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {/* Rail Markers (Professional Diamonds) */}
          {/* Top/Bottom Diamonds */}
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <React.Fragment key={`h-${i}`}>
              {/* Top Diamonds */}
              <div
                className="absolute w-2.5 h-2.5 bg-yellow-300 shadow-[0_0_12px_rgba(253,224,71,0.8)] z-[20] pointer-events-none"
                style={{
                  left: RAIL_WIDTH_VAL + (TABLE_WIDTH / 8) * i - 5,
                  top: RAIL_WIDTH_VAL / 2 - 5,
                  clipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)",
                }}
              />
              {/* Bottom Diamonds */}
              <div
                className="absolute w-2.5 h-2.5 bg-yellow-300 shadow-[0_0_12px_rgba(253,224,71,0.8)] z-[20] pointer-events-none"
                style={{
                  left: RAIL_WIDTH_VAL + (TABLE_WIDTH / 8) * i - 5,
                  bottom: RAIL_WIDTH_VAL / 2 - 5,
                  clipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)",
                }}
              />
            </React.Fragment>
          ))}
          {/* Left/Right Diamonds */}
          {[1, 2, 3].map((i) => (
            <React.Fragment key={`v-${i}`}>
              {/* Left Diamonds */}
              <div
                className="absolute w-2.5 h-2.5 bg-yellow-300 shadow-[0_0_12px_rgba(253,224,71,0.8)] z-[20] pointer-events-none"
                style={{
                  top: RAIL_WIDTH_VAL + (TABLE_HEIGHT / 4) * i - 5,
                  left: RAIL_WIDTH_VAL / 2 - 5,
                  clipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)",
                }}
              />
              {/* Right Diamonds */}
              <div
                className="absolute w-2.5 h-2.5 bg-yellow-300 shadow-[0_0_12px_rgba(253,224,71,0.8)] z-[20] pointer-events-none"
                style={{
                  top: RAIL_WIDTH_VAL + (TABLE_HEIGHT / 4) * i - 5,
                  right: RAIL_WIDTH_VAL / 2 - 5,
                  clipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)",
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
            {gameType === "8ball" &&
              POCKET_POSITIONS.map((p, i) => (
                <div
                  key={i}
                  className="absolute z-[40] rounded-full bg-gradient-to-br from-black via-[#0a0a0a] to-[#1a1a1a] shadow-[inset_0_8px_15px_rgba(0,0,0,1),0_0_8px_rgba(0,0,0,0.8)] border-[3px] border-[#311f12]"
                  style={{
                    width: POCKET_RADIUS * 2.1,
                    height: POCKET_RADIUS * 2.1,
                    left: p.x - POCKET_RADIUS * 1.05,
                    top: p.y - POCKET_RADIUS * 1.05,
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
              height: TABLE_HEIGHT,
            }}
          >
            {/* Active Ball Indicator (Ready to shoot signal) - Stays inside usually, but moved here for consistent layering */}
            {gameState === "idle" && getActiveCueBall() && (
              <svg
                className="absolute top-0 left-0 w-full h-full pointer-events-none z-30"
                style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT }}
              >
                <motion.circle
                  cx={getActiveCueBall()!.position.x}
                  cy={getActiveCueBall()!.position.y}
                  r={currentBallRadius * 2.5}
                  fill="none"
                  stroke={
                    currentTurn === "ai"
                      ? "rgba(255, 68, 68, 0.5)"
                      : "rgba(34, 197, 94, 0.5)"
                  }
                  strokeWidth="2"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{
                    scale: [1, 1.4],
                    opacity: [0.5, 0],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: "easeOut",
                  }}
                />
                <motion.circle
                  cx={getActiveCueBall()!.position.x}
                  cy={getActiveCueBall()!.position.y}
                  r={currentBallRadius + 4}
                  fill="none"
                  stroke={
                    currentTurn === "ai"
                      ? "rgba(255, 68, 68, 0.8)"
                      : "rgba(34, 197, 94, 0.8)"
                  }
                  strokeWidth="2"
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
              </svg>
            )}

            {/* Cue Stick Visualization - High Z-index with shadow for 3D depth */}
            {(gameState === "idle" || isStriking) &&
              getActiveCueBall() &&
              (isDragging ||
                manualAimAngle !== undefined ||
                isStriking ||
                lastReportedAngleRef.current !== null) && (
                <div
                  className="absolute pointer-events-none z-50"
                  style={{
                    left: getActiveCueBall()?.position.x || 0,
                    top: getActiveCueBall()?.position.y || 0,
                    width: 500, // Slightly longer cue
                    height: 14, // Slightly thicker for realism
                    marginTop: -7,
                    marginLeft:
                      -500 - (currentBallRadius + 6) + (isStriking ? 12 : 0),
                    transformOrigin: `calc(100% + ${currentBallRadius + 6 - (isStriking ? 12 : 0)}px) 50%`,
                    transform: `rotate(${aimAngle * (180 / Math.PI)}deg)`,
                    transition: isStriking
                      ? "margin-left 0.1s cubic-bezier(0.4, 0, 1, 1)"
                      : "none",
                    filter: "drop-shadow(0 15px 15px rgba(0,0,0,0.6))", // Bigger shadow for height illusion
                  }}
                >
                  <svg
                    width="500"
                    height="14"
                    viewBox="0 0 500 14"
                    className="drop-shadow-xl"
                  >
                    <defs>
                      <linearGradient
                        id="cue-grad-better"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="0%"
                      >
                        <stop offset="0%" stopColor="#0a0a0a" />
                        <stop offset="35%" stopColor="#2c1b0e" />
                        <stop offset="50%" stopColor="#5d4037" />
                        <stop offset="85%" stopColor="#8d6e63" />
                        <stop offset="100%" stopColor="#bcaaa4" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M8,0 L492,4 L492,10 L8,14 Q0,14 0,7 Q0,0 8,0 Z"
                      fill="url(#cue-grad-better)"
                      stroke="#3e2723"
                      strokeWidth="0.5"
                    />
                    <rect x="492" y="4" width="6" height="6" fill="#f8f8f8" />
                    <path d="M498,4 Q504,7 498,10 Z" fill="#1e88e5" />
                  </svg>
                </div>
              )}

            {/* Prediction Lines & Indicators */}
            {gameState === "idle" &&
              getActiveCueBall() &&
              (isDragging || power >= 0 || isAiAiming) &&
              trajectory.length > 1 && (
                <svg
                  className="absolute top-0 left-0 w-full h-full pointer-events-none z-30"
                  style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT }}
                >
                  <defs>
                    <marker
                      id="arrowhead"
                      markerWidth="6"
                      markerHeight="4"
                      refX="5"
                      refY="2"
                      orient="auto"
                    >
                      <polygon points="0 0, 6 2, 0 4" fill="white" />
                    </marker>
                    <marker
                      id="arrowhead-red"
                      markerWidth="6"
                      markerHeight="4"
                      refX="5"
                      refY="2"
                      orient="auto"
                    >
                      <polygon points="0 0, 6 2, 0 4" fill="#ff4444" />
                    </marker>
                  </defs>

                  {/* Aiming visual pulse effect */}
                  {(() => {
                    const age = Date.now() - lastAimAdjustTime;
                    if (age < 500) {
                      const cueBall = getActiveCueBall()!;
                      const opacity = (1 - age / 500) * 0.4;
                      return (
                        <circle
                          cx={cueBall.position.x}
                          cy={cueBall.position.y}
                          r={currentBallRadius + 15 + (age / 500) * 30}
                          fill="none"
                          stroke="rgba(255, 255, 255, 0.5)"
                          strokeWidth="2"
                          opacity={opacity}
                        />
                      );
                    }
                    return null;
                  })()}

                  {/* Ghost Ball */}
                  {trajectory.length > 1 &&
                    trajectory[1].hitType === "ball" && (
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
                  {(() => {
                    if (trajectory.length < 2) return null;

                    // Find the index of the first collision (hitType is defined)
                    let firstHitIndex = -1;
                    for (let i = 1; i < trajectory.length; i++) {
                      if (trajectory[i].hitType) {
                        firstHitIndex = i;
                        break;
                      }
                    }

                    let solidPath = "";
                    let dashedPath = "";

                    if (firstHitIndex === -1) {
                      // No hit occurred in the whole trajectory (infinite aim)
                      // Use a subset of trajectory for reasonable length or just first few points
                      solidPath =
                        "M " + trajectory[0].x + "," + trajectory[0].y;
                      // Show up to ~200px or so if no hit
                      const maxDisplay = Math.min(trajectory.length, 50);
                      for (let i = 1; i < maxDisplay; i++) {
                        solidPath +=
                          " L " + trajectory[i].x + "," + trajectory[i].y;
                      }
                    } else {
                      // Hits something!
                      // Solid line to hit
                      solidPath =
                        "M " + trajectory[0].x + "," + trajectory[0].y;
                      for (let i = 1; i <= firstHitIndex; i++) {
                        solidPath +=
                          " L " + trajectory[i].x + "," + trajectory[i].y;
                      }

                      // Dashed line for reflection (limit to one bounce length)
                      if (trajectory.length > firstHitIndex + 1) {
                        dashedPath =
                          "M " +
                          trajectory[firstHitIndex].x +
                          "," +
                          trajectory[firstHitIndex].y;
                        // Limit reflection display to a few more steps or next hit
                        const nextHitIndexCandidate = Math.min(
                          trajectory.length,
                          firstHitIndex + 40,
                        );
                        for (
                          let i = firstHitIndex + 1;
                          i < nextHitIndexCandidate;
                          i++
                        ) {
                          dashedPath +=
                            " L " + trajectory[i].x + "," + trajectory[i].y;
                          if (trajectory[i].hitType) break; // Stop at second hit
                        }
                      }
                    }

                    const color = currentTurn === "ai" ? "#ef4444" : "#e0f2fe";

                    // Infinite guide line if no hit yet or just for rotation visibility
                    const cueBall = getActiveCueBall();
                    const guideLength = 2000;
                    const guideX = cueBall
                      ? cueBall.position.x + Math.cos(aimAngle) * guideLength
                      : 0;
                    const guideY = cueBall
                      ? cueBall.position.y + Math.sin(aimAngle) * guideLength
                      : 0;

                    const adjustmentAge = Date.now() - lastAimAdjustTime;
                    const isRecentlyAdjusted = adjustmentAge < 1500;

                    return (
                      <g>
                        <style>
                          {`
                        @keyframes march {
                          to { stroke-dashoffset: -20; }
                        }
                      `}
                        </style>
                        {/* Infinite guide for rotation reference - more visible during adjustment */}
                        {cueBall && (
                          <line
                            x1={cueBall.position.x}
                            y1={cueBall.position.y}
                            x2={guideX}
                            y2={guideY}
                            stroke={color}
                            strokeWidth={isRecentlyAdjusted ? "1" : "0.5"}
                            opacity={isRecentlyAdjusted ? "0.4" : "0.15"}
                            strokeDasharray={
                              isRecentlyAdjusted ? "none" : "4 4"
                            }
                            className="transition-all duration-300"
                          />
                        )}

                        <path
                          d={solidPath}
                          stroke={color}
                          strokeWidth="2.2"
                          fill="none"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          markerEnd={
                            !dashedPath
                              ? currentTurn === "ai"
                                ? "url(#arrowhead-red)"
                                : "url(#arrowhead)"
                              : undefined
                          }
                        />
                        {dashedPath && (
                          <path
                            d={dashedPath}
                            stroke={color}
                            strokeWidth="1.2"
                            fill="none"
                            strokeDasharray="4,3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            opacity="0.6"
                            markerEnd={
                              currentTurn === "ai"
                                ? "url(#arrowhead-red)"
                                : "url(#arrowhead)"
                            }
                            style={{
                              animation: "march 1s linear infinite",
                            }}
                          />
                        )}
                      </g>
                    );
                  })()}

                  {/* Angle display moved to fixed bottom bar */}
                </svg>
              )}
          </div>{" "}
          {/* Aim UI Overlay - closes 1513 */}
        </div>

        {/* Screen Toggle Button - Strictly on bottom-right wooden rail, never entering felt */}
        {(() => {
          const railPx = Math.round(42 * scale);
          const btnSize = Math.max(15, Math.min(32, railPx - 1));
          const iconSize = Math.max(11, Math.round(btnSize * 0.72));
          return (
            <button
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleExpand?.(!isExpanded);
              }}
              style={{ width: btnSize, height: btnSize }}
              className="absolute bottom-[1px] right-[1px] z-[250] flex items-center justify-center bg-black/85 hover:bg-black text-white hover:text-[var(--accent-neon)] transition-all rounded-[4px] md:rounded-md outline-none cursor-pointer border border-white/50 hover:border-[var(--accent-neon)] shadow-md pointer-events-auto before:content-[''] before:absolute before:-bottom-3 before:-right-3 before:top-0 before:left-0"
              title={isExpanded ? "작은화면으로 축소" : "큰화면(전체화면)으로 확대"}
              aria-label={isExpanded ? "작은화면으로 축소" : "큰화면(전체화면)으로 확대"}
            >
              {isExpanded ? (
                <Minimize2 style={{ width: iconSize, height: iconSize }} className="shrink-0 stroke-[2.5]" />
              ) : (
                <Maximize2 style={{ width: iconSize, height: iconSize }} className="shrink-0 stroke-[2.5]" />
              )}
            </button>
          );
        })()}
      </div>

      {/* Detailed Interaction Controls (Top Center) - Only for Expanded View on PC or Mobile Zoomed */}
      {gameState === "idle" &&
        (currentTurn === "player" || mode !== "aimatch") && (
          <>
            {isExpanded && !isRotated && !isMobile ? (
              /* PC PC/Landscape Detailed Menu */
              <div className="absolute top-1 left-1/2 -translate-x-1/2 z-[300] pointer-events-auto transition-all">
                <div className="flex items-center gap-4 bg-black/90 backdrop-blur-md px-5 py-2 rounded-full border border-white/20 text-white font-bold shadow-2xl transition-all duration-300">
                  <div className="flex items-center gap-2">
                    <button
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        startAdjustAim(-1, true);
                      }}
                      onPointerUp={stopAdjustAim}
                      onPointerLeave={stopAdjustAim}
                      onPointerCancel={stopAdjustAim}
                      className="w-9 h-9 flex items-center justify-center bg-[#2a2a2a] hover:bg-[#3a3a3a] border border-[#444] rounded-lg active:scale-90 transition-all text-white"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <button
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        startAdjustAim(1, true);
                      }}
                      onPointerUp={stopAdjustAim}
                      onPointerLeave={stopAdjustAim}
                      onPointerCancel={stopAdjustAim}
                      className="w-9 h-9 flex items-center justify-center bg-[#2a2a2a] hover:bg-[#3a3a3a] border border-[#444] rounded-lg active:scale-90 transition-all text-white"
                    >
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="bg-[#2a2a2a] border border-[#444] rounded-lg px-2 py-1 flex items-center gap-2 shadow-inner">
                    <Mouse className="w-4 h-4 text-white/90" />
                    <span className="text-[12px] font-bold tracking-tight">
                      마우스 휠
                    </span>
                  </div>

                  <div className="flex items-center bg-[#2a2a2a] border border-[#444] rounded-lg p-0.5 gap-px pointer-events-auto">
                    <div
                      className="w-7 h-7 flex items-center justify-center hover:bg-white/10 rounded cursor-pointer transition-colors"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        startAdjustAim(-1, true);
                      }}
                      onPointerUp={stopAdjustAim}
                      onPointerLeave={stopAdjustAim}
                      onPointerCancel={stopAdjustAim}
                    >
                      <ArrowLeft className="w-4 h-4 text-white/80" />
                    </div>
                    <div
                      className="w-7 h-7 flex items-center justify-center hover:bg-white/10 rounded cursor-pointer transition-colors"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        startAdjustAim(1, true);
                      }}
                      onPointerUp={stopAdjustAim}
                      onPointerLeave={stopAdjustAim}
                      onPointerCancel={stopAdjustAim}
                    >
                      <ArrowRight className="w-4 h-4 text-white/80" />
                    </div>
                  </div>

                  <span className="text-sm tracking-tight text-white/90 font-bold ml-1">
                    미세조정
                  </span>

                  <div className="w-px h-5 bg-white/20 mx-1" />

                  <button
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      soundManager.playClick();
                      window.dispatchEvent(new CustomEvent("app-shoot"));
                    }}
                    disabled={gameState !== "idle" || currentTurn === "ai"}
                    className="flex items-center gap-3 group"
                  >
                    <div
                      className={`px-3 py-1 rounded-lg border flex items-center justify-center transition-all ${
                        gameState === "idle" && currentTurn === "player"
                          ? "bg-[#003d5b] border-[#005f8b] text-white shadow-[0_0_15px_rgba(0,123,255,0.3)] group-hover:bg-[#004d73]"
                          : "bg-white/5 border-white/10 text-white/20"
                      }`}
                    >
                      <span className="text-[11px] font-bold">Space</span>
                    </div>
                    <span
                      className={`text-[16px] font-black tracking-widest uppercase transition-colors ${
                        gameState === "idle" && currentTurn === "player"
                          ? "text-white"
                          : "text-white/20"
                      }`}
                    >
                      SHOOT
                    </span>
                  </button>
                </div>
              </div>
            ) : isExpanded && (isMobile || isRotated) ? (
              /* Mobile/Zoomed Separated Menu - Top Left Side Spin, Top Right Fine Tuning */
              <>
                {/* Top Left: Spin Controller (Slightly Reduced Size) */}
                {onUserSpinChange && (
                  <div className="absolute top-6 left-6 z-[300] pointer-events-auto">
                    <div
                      onPointerDown={(e) => e.stopPropagation()}
                      className="bg-black/80 rounded-full p-2 backdrop-blur-xl shadow-2xl border border-emerald-400/30 scale-[0.65] md:scale-[0.75] origin-top-left"
                    >
                      <SpinController
                        value={userSpin}
                        onChange={onUserSpinChange}
                      />
                    </div>
                  </div>
                )}

                {/* Top Right: Fine Tuning (Slightly Reduced Size) */}
                <div className="absolute top-6 right-6 z-[300] pointer-events-auto">
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className="flex flex-col items-center gap-1.5 bg-black/80 backdrop-blur-md px-3 py-2.5 rounded-2xl border border-white/20 text-white font-bold shadow-2xl transition-all duration-300 scale-[0.8] md:scale-[0.9] origin-top-right"
                  >
                    <div className="flex items-center gap-2">
                      <button
                        onPointerDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          startAdjustAim(-1, true);
                        }}
                        onPointerUp={stopAdjustAim}
                        onPointerLeave={stopAdjustAim}
                        onPointerCancel={stopAdjustAim}
                        className="w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 border border-white/10 rounded-full active:scale-90 transition-all text-white"
                      >
                        <ArrowLeft className="w-5 h-5" />
                      </button>
                      <div className="flex flex-col items-center gap-0.5 min-w-[60px]">
                        <Target className="w-4 h-4 text-sky-400" />
                        <span className="text-[11px] font-black whitespace-nowrap uppercase tracking-tight">
                          미세조정
                        </span>
                      </div>
                      <button
                        onPointerDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          startAdjustAim(1, true);
                        }}
                        onPointerUp={stopAdjustAim}
                        onPointerLeave={stopAdjustAim}
                        onPointerCancel={stopAdjustAim}
                        className="w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 border border-white/10 rounded-full active:scale-90 transition-all text-white"
                      >
                        <ArrowRight className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : null}
          </>
        )}

      {/* Expanded View Controls Container */}
      {isExpanded && (
        <div className="absolute inset-0 z-[200] pointer-events-none overflow-hidden">
          {/* 1. PC Layout (Landscape/Desktop only) */}
          {!isRotated && !isMobile && (
            <>
              {/* PC Side View (Right - Spin Control) */}
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute right-6 md:right-10 top-1/2 -translate-y-1/2 pointer-events-auto transition-all flex flex-col items-center gap-4"
              >
                <div className="bg-black/40 rounded-full p-2 backdrop-blur-md shadow-2xl border border-white/10 scale-90 md:scale-110 origin-right">
                  <SpinController
                    value={userSpin}
                    onChange={onUserSpinChange}
                  />
                </div>
              </div>

              {/* PC Bottom Controls (Centered Power/Shoot) */}
              <div className="absolute left-1/2 -translate-x-1/2 bottom-1 md:bottom-3 w-full max-w-[650px] px-4 flex flex-row items-end justify-center gap-8 pointer-events-auto scale-90 md:scale-95 origin-bottom">
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="panel bg-black/70 backdrop-blur-md border border-white/10 flex touch-pan-none shadow-2xl flex-1 h-[54px] rounded-xl overflow-hidden items-center"
                >
                  <div className="shrink-0 flex flex-col items-end px-5 border-r border-white/10 bg-black/30 h-full justify-center min-w-[90px]">
                    <span className="text-xl font-bold text-white leading-none tracking-tight">
                      {(((aimAngle * 180) / Math.PI + 360) % 360).toFixed(1)}°
                    </span>
                    <span className="text-[12px] text-[var(--accent-neon)] font-mono font-bold tracking-wider mt-1 uppercase">
                      Angle
                    </span>
                  </div>
                  <div className="shrink-0 flex flex-col items-center mx-5">
                    <span className="text-[14px] font-mono text-[var(--accent-neon)] font-bold leading-none">
                      {((power / MAX_POWER) * 100).toFixed(0)}%
                    </span>
                    <span className="text-[11px] uppercase tracking-tighter text-white/40 font-bold mt-1">
                      Power
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max={MAX_POWER}
                    step="0.1"
                    value={power}
                    onPointerDown={(e) => e.stopPropagation()}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setPower(val);
                      const cueBall = getActiveCueBall();
                      if (cueBall)
                        setTrajectory(
                          calculateTrajectoryPoints(cueBall, aimAngle, val),
                        );
                      onAimUpdate?.({
                        angle: Number(
                          (((aimAngle * 180) / Math.PI + 360) % 360).toFixed(2),
                        ),
                        power: Number(((val / MAX_POWER) * 100).toFixed(2)),
                      });
                    }}
                    className="flex-1 h-1.5 mr-6 accent-[var(--accent-neon)] bg-white/10 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                <button
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    soundManager.playClick();
                    window.dispatchEvent(new CustomEvent("app-shoot"));
                  }}
                  disabled={gameState !== "idle" || currentTurn === "ai"}
                  className={`shrink-0 h-[54px] px-8 rounded-xl font-black transition-all flex items-center justify-center shadow-2xl ${
                    gameState === "idle" && currentTurn === "player"
                      ? "bg-gradient-to-r from-[#10b981] to-[#34d399] text-black hover:scale-105 active:scale-95 shadow-[#10b981]/40"
                      : "bg-white/10 text-white/40 cursor-not-allowed"
                  } text-sm tracking-[0.2em] gap-3`}
                >
                  <Target className="w-6 h-6" />
                  <span className="text-base">SHOOT</span>
                </button>
              </div>
            </>
          )}

          {/* 2. Mobile Layout (Both Portrait and Landscape for mobile) */}
          {(isRotated || isMobile) && (
            <div className="absolute inset-x-0 bottom-6 px-4 flex flex-row items-center justify-between scale-[0.9] md:scale-95 origin-bottom pointer-events-none">
              {/* Grouped Angle and Power */}
              <div className="pointer-events-auto flex-1 min-w-0 max-w-[300px] pr-2">
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="panel bg-black/80 backdrop-blur-xl border border-white/10 flex touch-pan-none shadow-2xl flex-row items-center h-[54px] rounded-full px-3 w-full"
                >
                  <div className="flex flex-col items-center justify-center border-r border-white/10 pr-4 mr-3 w-16 shrink-0 h-full">
                    <span className="text-[16px] font-black text-white leading-none">
                      {(((aimAngle * 180) / Math.PI + 360) % 360).toFixed(1)}°
                    </span>
                    <span className="text-[10px] uppercase tracking-tighter text-white/50 font-black mt-1">
                      Angle
                    </span>
                  </div>
                  <div className="flex-1 flex flex-col justify-center px-1">
                    <div className="flex items-center gap-3 mb-2 px-1">
                      <span className="text-[10px] uppercase tracking-widest text-white/40 font-black">
                        POWER
                      </span>
                      <span className="text-[14px] text-[#10b981] font-black">
                        {((power / MAX_POWER) * 100).toFixed(1)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.1"
                      max={MAX_POWER}
                      step="0.1"
                      value={power}
                      onPointerDown={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setPower(val);
                        const cueBall = getActiveCueBall();
                        if (cueBall)
                          setTrajectory(
                            calculateTrajectoryPoints(cueBall, aimAngle, val),
                          );
                      }}
                      className="w-full h-2 accent-[#10b981] bg-white/10 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Shoot Button (Reduced Size) */}
              <div className="pointer-events-auto shrink-0 pr-2">
                <button
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    soundManager.playClick();
                    window.dispatchEvent(new CustomEvent("app-shoot"));
                  }}
                  disabled={gameState !== "idle" || currentTurn === "ai"}
                  className={`w-[54px] h-[54px] rounded-full font-black transition-all flex items-center justify-center shadow-2xl border border-white/20 backdrop-blur-xl ${
                    gameState === "idle" && currentTurn === "player"
                      ? "bg-gradient-to-br from-[#10b981] to-[#34d399] text-black active:scale-95 shadow-[#10b981]/50"
                      : "bg-white/10 text-white/40 cursor-not-allowed"
                  }`}
                >
                  <Target className="w-6 h-6" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {!isExpanded && (
        <div className="mt-1.5 lg:mt-2 flex flex-col items-center w-full max-w-2xl px-1 lg:px-2 z-[100] relative gap-1.5 lg:gap-2">
          <div className="w-full flex flex-col md:flex-row gap-1.5 lg:gap-2.5 pointer-events-auto items-stretch">
            {/* 1. Manual Power Control & Shoot Row (Compact on mobile so score fits above fold) */}
            <div className="flex flex-row flex-1 gap-2 items-stretch h-[46px] lg:h-[60px]">
              <div className="panel px-3 lg:px-4 py-1.5 lg:py-2 flex-1 bg-black/40 backdrop-blur-md border-white/10 flex flex-col justify-center">
                <div className="flex justify-between items-center mb-1">
                  <div className="flex items-center gap-2">
                    <p className="text-[9px] uppercase tracking-wider text-[var(--text-secondary)] font-bold">
                      Power
                    </p>
                    <p className="text-[11px] font-mono text-[var(--accent-neon)] font-bold">
                      {((power / MAX_POWER) * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max={MAX_POWER}
                  step="0.1"
                  value={power}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setPower(val);
                    aimStateRef.current.power = val;
                    const cueBall = getActiveCueBall();
                    if (cueBall) {
                      setTrajectory(
                        calculateTrajectoryPoints(
                          cueBall,
                          aimStateRef.current.angle,
                          val,
                        ),
                      );
                    }
                    onAimUpdate?.({
                      angle: Number(
                        (
                          ((aimStateRef.current.angle * 180) / Math.PI + 360) %
                          360
                        ).toFixed(2),
                      ),
                      power: Number(((val / MAX_POWER) * 100).toFixed(2)),
                    });
                  }}
                  className="w-full accent-[var(--accent-neon)] h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              {/* Collapsed Shoot Button (PC) */}
              {!isMobile && (
                <button
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    soundManager.playClick();
                    window.dispatchEvent(new CustomEvent("app-shoot"));
                  }}
                  disabled={gameState !== "idle" || currentTurn === "ai"}
                  className={`px-8 rounded-xl font-black text-[13px] tracking-[0.15em] transition-all flex items-center gap-3 shadow-xl pointer-events-auto ${
                    gameState === "idle" && currentTurn === "player"
                      ? "bg-gradient-to-r from-[#10b981] to-[#34d399] text-black hover:brightness-110 active:scale-95 shadow-[#10b981]/30"
                      : "bg-white/5 text-white/20 cursor-not-allowed border-white/5"
                  }`}
                >
                  <Target className="w-5 h-5" />
                  <span className="hidden sm:inline">SHOOT</span>
                </button>
              )}
            </div>

            {/* 2. Side Spin Control (Mobile/Rotated) */}
            {(isRotated || isMobile) && (
              <div className="flex flex-row gap-1.5 lg:gap-2 w-full pointer-events-auto items-stretch h-[102px] lg:h-[120px]">
                <div className="panel py-1 lg:py-2 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md border border-white/20 flex-1 rounded-xl shadow-lg overflow-hidden relative">
                  {onUserSpinChange && (
                    <div className="scale-[0.58] lg:scale-[0.65] origin-center shrink-0">
                      <SpinController
                        value={userSpin}
                        onChange={(val) => {
                          onUserSpinChange(val);
                        }}
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-1.5 lg:gap-2 flex-1">
                  <div className="panel px-2 flex flex-col gap-0 items-center justify-center bg-black/80 backdrop-blur-md border border-white/20 h-[44px] lg:h-[50px] rounded-xl shadow-lg shrink-0">
                    <p className="text-[9px] uppercase tracking-wider text-sky-400 font-bold">
                      미세조정
                    </p>
                    <div className="flex gap-4">
                      <button
                        onPointerDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          startAdjustAim(-1, true);
                        }}
                        onPointerUp={stopAdjustAim}
                        onPointerLeave={stopAdjustAim}
                        onPointerCancel={stopAdjustAim}
                        className="w-6 h-6 lg:w-7 lg:h-7 flex items-center justify-center bg-white/10 hover:bg-white/20 border border-white/10 rounded-full active:scale-90 text-white transition-all"
                        title="Aim Left"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onPointerDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          startAdjustAim(1, true);
                        }}
                        onPointerUp={stopAdjustAim}
                        onPointerLeave={stopAdjustAim}
                        onPointerCancel={stopAdjustAim}
                        className="w-6 h-6 lg:w-7 lg:h-7 flex items-center justify-center bg-white/10 hover:bg-white/20 border border-white/10 rounded-full active:scale-90 text-white transition-all"
                        title="Aim Right"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <button
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      soundManager.playClick();
                      const event = new CustomEvent("app-shoot");
                      window.dispatchEvent(event);
                    }}
                    disabled={gameState !== "idle" || currentTurn === "ai"}
                    className={`h-[52px] lg:h-[62px] shrink-0 rounded-xl font-black transition-all flex items-center justify-center gap-2 shadow-lg pointer-events-auto ${
                      gameState === "idle" && currentTurn === "player"
                        ? "bg-gradient-to-r from-[#10b981] to-[#34d399] text-black hover:scale-[1.01] active:scale-95 shadow-[#10b981]/30"
                        : "bg-white/5 text-white/20 cursor-not-allowed border-white/5"
                    }`}
                  >
                    <Target className="w-5 h-5 lg:w-6 lg:h-6" />
                    <span className="text-[13px] font-black tracking-widest uppercase">
                      SHOOT
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* PC Row 2: Micro-Aim Bar (Single Line) 배치 */}
          {!isMobile &&
            gameState === "idle" &&
            (currentTurn === "player" || mode !== "aimatch") && (
              <div className="flex items-center gap-4 bg-black/90 backdrop-blur-md px-5 py-2.5 rounded-full border border-white/20 text-white font-bold shadow-2xl transition-all duration-300 pointer-events-auto">
                {/* Fine Adjust Arrows */}
                <div className="flex items-center gap-2">
                  <button
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      startAdjustAim(-1, true);
                    }}
                    onPointerUp={stopAdjustAim}
                    onPointerLeave={stopAdjustAim}
                    onPointerCancel={stopAdjustAim}
                    className="w-9 h-9 flex items-center justify-center bg-[#2a2a2a] hover:bg-[#3a3a3a] border border-[#444] rounded-lg active:scale-90 transition-all text-white"
                  >
                    <ArrowLeft className="w-4.5 h-4.5" />
                  </button>
                  <button
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      startAdjustAim(1, true);
                    }}
                    onPointerUp={stopAdjustAim}
                    onPointerLeave={stopAdjustAim}
                    onPointerCancel={stopAdjustAim}
                    className="w-9 h-9 flex items-center justify-center bg-[#2a2a2a] hover:bg-[#3a3a3a] border border-[#444] rounded-lg active:scale-90 transition-all text-white"
                  >
                    <ArrowRight className="w-4.5 h-4.5" />
                  </button>
                </div>

                {/* Mouse Wheel Hint */}
                <div className="bg-[#2a2a2a] border border-[#444] rounded-lg px-2.5 py-1.5 flex items-center gap-2 shadow-inner">
                  <Mouse className="w-4 h-4 text-white/90" />
                  <span className="text-[12px] font-bold tracking-tight">
                    마우스 휠
                  </span>
                </div>

                {/* Step Adjust Buttons */}
                <div className="flex items-center bg-[#2a2a2a] border border-[#444] rounded-lg p-1 gap-px pointer-events-auto">
                  <div
                    className="w-7 h-7 flex items-center justify-center hover:bg-white/10 rounded cursor-pointer transition-colors"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      startAdjustAim(-1, true);
                    }}
                    onPointerUp={stopAdjustAim}
                    onPointerLeave={stopAdjustAim}
                    onPointerCancel={stopAdjustAim}
                  >
                    <ArrowLeft className="w-4 h-4 text-white/80" />
                  </div>
                  <div
                    className="w-7 h-7 flex items-center justify-center hover:bg-white/10 rounded cursor-pointer transition-colors"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      startAdjustAim(1, true);
                    }}
                    onPointerUp={stopAdjustAim}
                    onPointerLeave={stopAdjustAim}
                    onPointerCancel={stopAdjustAim}
                  >
                    <ArrowRight className="w-4 h-4 text-white/80" />
                  </div>
                </div>

                <span className="text-sm tracking-tight text-white/90 font-bold ml-1">
                  미세조정
                </span>

                <div className="w-px h-5 bg-white/20 mx-1" />

                {/* Final Shoot Hint */}
                <div className="flex items-center gap-3">
                  <div className="px-3 py-1 rounded bg-[#003d5b] border border-[#005f8b] text-[11px] font-bold text-white">
                    Space
                  </div>
                  <span className="text-[14px] font-black tracking-widest uppercase text-white">
                    SHOOT
                  </span>
                </div>
              </div>
            )}
        </div>
      )}
    </div>
  );
};

export default BilliardsTable;
