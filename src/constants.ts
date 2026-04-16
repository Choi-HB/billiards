export const TABLE_WIDTH = 800;
export const TABLE_HEIGHT = 400;
export const BALL_RADIUS = 12;
export const POCKET_RADIUS = 25;
export const FRICTION = 0.015;
export const WALL_BOUNCE = 0.8;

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
      { x: 200, y: TABLE_HEIGHT / 2, color: '#ffffff', label: 'cue-ball' },
      // Rack will be generated in component
    ]
  },
  '3ball': {
    balls: [
      { x: 200, y: TABLE_HEIGHT / 2, color: '#ffffff', label: 'cue-ball' },
      { x: 600, y: TABLE_HEIGHT / 2 - 50, color: '#ffff00', label: 'ball-yellow' },
      { x: 600, y: TABLE_HEIGHT / 2 + 50, color: '#ff0000', label: 'ball-red' },
    ]
  },
  '4ball': {
    balls: [
      { x: 200, y: TABLE_HEIGHT / 2, color: '#ffffff', label: 'cue-ball' },
      { x: 200, y: TABLE_HEIGHT / 2 + 60, color: '#ffff00', label: 'ball-yellow' },
      { x: 600, y: TABLE_HEIGHT / 2 - 30, color: '#ff0000', label: 'ball-red-1' },
      { x: 600, y: TABLE_HEIGHT / 2 + 30, color: '#ff0000', label: 'ball-red-2' },
    ]
  }
};
