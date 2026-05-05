export const TABLE_WIDTH = 700;
export const TABLE_HEIGHT = 350;
export const POCKET_BALL_RADIUS = 10;
export const CAROM_BALL_RADIUS = 12.5; // Slightly larger for 3/4 ball carom
export const POCKET_RADIUS = 22;
export const FRICTION = 0.01; // Professional carom cloth damping
export const WALL_BOUNCE = 0.75; // Natural cushion damping
export const BALL_RESTITUTION = 0.88; // Reduced to 0.88 per user request to prevent "flying" balls
export const MAX_POWER = 100;

export const BALL_COLORS = [
  '#FFD700', // 1 (Yellow)
  '#1E90FF', // 2 (Blue)
  '#FF4500', // 3 (Red)
  '#8A2BE2', // 4 (Purple)
  '#FF8C00', // 5 (Orange)
  '#228B22', // 6 (Green)
  '#B22222', // 7 (Maroon)
  '#000000', // 8 (Special Case ignored by array usually)
  '#F0E68C', // 9 (Khaki/Yellow)
  '#4682B4', // 10 (Steel Blue)
  '#CD5C5C', // 11 (Indian Red)
  '#9370DB', // 12 (Medium Purple)
  '#F4A460', // 13 (Sandy Brown)
  '#6B8E23', // 14 (Olive Drab)
  '#800000', // 15 (Dark Red)
];

export const POCKET_POSITIONS = [
  { x: 0, y: 0 },
  { x: TABLE_WIDTH / 2, y: 0 },
  { x: TABLE_WIDTH, y: 0 },
  { x: 0, y: TABLE_HEIGHT },
  { x: TABLE_WIDTH / 2, y: TABLE_HEIGHT },
  { x: TABLE_WIDTH, y: TABLE_HEIGHT },
];

export const GAME_CONFIGS = {
  '8ball': {
    balls: [
      { x: 175, y: TABLE_HEIGHT / 2, color: '#ffffff', label: 'cue-ball' },
      // Rack will be generated in component
    ]
  },
  '3ball': {
    balls: [
      { x: 175, y: TABLE_HEIGHT / 2 + 43.75, color: '#ffffff', label: 'cue-ball' },
      { x: 175, y: TABLE_HEIGHT / 2, color: '#ffff00', label: 'ball-yellow' },
      { x: 525, y: TABLE_HEIGHT / 2, color: '#ff0000', label: 'ball-red' },
    ]
  },
  '4ball': {
    balls: [
      { x: 175, y: TABLE_HEIGHT / 2 + 43.75, color: '#ffffff', label: 'cue-ball' },
      { x: 175, y: TABLE_HEIGHT / 2, color: '#ff0000', label: 'ball-red-1' },
      { x: 525, y: TABLE_HEIGHT / 2, color: '#ff0000', label: 'ball-red-2' },
      { x: 612.5, y: TABLE_HEIGHT / 2, color: '#ffff00', label: 'ball-yellow' },
    ]
  }
};
