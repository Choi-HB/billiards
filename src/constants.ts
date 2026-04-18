export const TABLE_WIDTH = 700;
export const TABLE_HEIGHT = 350;
export const POCKET_BALL_RADIUS = 10;
export const CAROM_BALL_RADIUS = 12.5; // Slightly larger for 3/4 ball carom
export const POCKET_RADIUS = 22;
export const FRICTION = 0.015;
export const WALL_BOUNCE = 0.65; // Lowered to prevent excessive cushion bouncing

export const BALL_COLORS = [
  '#FFFFFF', // Cue
  '#FFD700', // 1
  '#0000FF', // 2
  '#FF0000', // 3
  '#800080', // 4
  '#FFA500', // 5
  '#008000', // 6
  '#800000', // 7
  '#000000', // 8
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
      { x: 175, y: TABLE_HEIGHT / 2, color: '#ffffff', label: 'cue-ball' },
      { x: 525, y: TABLE_HEIGHT / 2 - 40, color: '#ffff00', label: 'ball-yellow' },
      { x: 525, y: TABLE_HEIGHT / 2 + 40, color: '#ff0000', label: 'ball-red' },
    ]
  },
  '4ball': {
    balls: [
      { x: 175, y: TABLE_HEIGHT / 2, color: '#ffffff', label: 'cue-ball' },
      { x: 175, y: TABLE_HEIGHT / 2 + 30, color: '#ff0000', label: 'ball-red-1' },
      { x: 525, y: TABLE_HEIGHT / 2, color: '#ff0000', label: 'ball-red-2' },
      { x: 525, y: 60, color: '#ffff00', label: 'ball-yellow' },
    ]
  }
};
