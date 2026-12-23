export const STORAGE_KEYS = {
  names: 'snakeTrailNames',
  questions: 'snakeTrailQuestions',
} as const;

export const RAW_ASSET_URLS = {
  board:
    'https://raw.githubusercontent.com/cs0028monglish-cmd/pictures-for-my-site-/main/snakes%20and%20Ladder.png',
  title:
    'https://raw.githubusercontent.com/cs0028monglish-cmd/pictures-for-my-site-/main/title%20for%20snakes%20and%20ladder%20.png',
  avatar:
    'https://raw.githubusercontent.com/cs0028monglish-cmd/pictures-for-my-site-/main/snakes%20and%20ladder%203.png',
} as const;

export const PLAYER_COLORS = [
  '#ff5d66', // coral
  '#1878ee', // blue
  '#18a75b', // green
  '#8a4de1', // purple
  '#ef8b20', // orange
] as const;

export const COLUMN_ICON_COLORS = [
  '#18a75b', // col 1: green
  '#1878ee', // col 2: blue
  '#8a4de1', // col 3: purple
  '#ff5d66', // col 4: coral
  '#ef8b20', // col 5: orange
] as const;

export const MAX_SQUARE = 20;
export const MAX_TROPHIES = 5;
export const MAX_NAME_LENGTH = 22;

export const BOARD_ROWS: readonly (readonly number[])[] = [
  [20, 19, 18, 17, 16],
  [11, 12, 13, 14, 15],
  [10, 9, 8, 7, 6],
  [1, 2, 3, 4, 5],
];

export const LADDERS: Readonly<Record<number, number>> = {
  2: 9,
  7: 14,
  12: 19,
};

export const SNAKES: Readonly<Record<number, number>> = {
  11: 10,
  13: 8,
  15: 6,
};

export const DICE_PIP_POSITIONS: Readonly<Record<number, readonly number[]>> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

// Base rotation to bring each face to the front with a slight 3D tilt visible
export const DICE_FACE_ROTATIONS: Readonly<Record<number, { x: number; y: number }>> = {
  1: { x: -12, y: 16 },
  2: { x: -12, y: -164 },
  3: { x: -12, y: -74 },
  4: { x: -12, y: 106 },
  5: { x: -102, y: 16 },
  6: { x: 78, y: 16 },
};
