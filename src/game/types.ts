export type PlayMode = 'cpu' | 'local';
export type Screen = 'settings' | 'game';

export interface QuestionRecord {
  q: string;
  a: string;
}

export interface Player {
  id: number;
  label: string;
  name: string;
  color: string;
  isCpu: boolean;
  position: number;
  trophies: number;
  earnedSquares: Set<number>;
}

export interface GameState {
  screen: Screen;
  mode: PlayMode;
  playerCount: number;
  savedNames: string[];
  draftNames: string[];
  namesStatus: string;
  namesDirty: boolean;
  players: Player[];
  activeIndex: number;
  rolledValue: number | null;
  awaitingMove: boolean;
  diceSpinning: boolean;
  diceValue: number;
  diceRotation: { x: number; y: number };
  busy: boolean;
  soundOn: boolean;
  questions: QuestionRecord[];
  openSquare: number | null;
  gameOver: boolean;
  winnerName: string;
  winReason: string;
  statusMessage: string;
  liveAnnouncement: string;
  showSnakeCry: boolean;
}
