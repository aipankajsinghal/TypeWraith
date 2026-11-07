export const SNAKE_SIZE = 18;

export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Point {
  x: number;
  y: number;
}

export interface SnakeGame {
  snake: Point[];
  food: Point;
  direction: Direction;
  score: number;
  alive: boolean;
}

const DELTAS: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITE: Record<Direction, Direction> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

function randomFood(snake: readonly Point[], size: number, random: () => number): Point {
  const open: Point[] = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (!snake.some((part) => part.x === x && part.y === y)) open.push({ x, y });
    }
  }
  return open[Math.floor(random() * open.length)] ?? { x: 0, y: 0 };
}

export function createSnakeGame(size = SNAKE_SIZE, random = Math.random): SnakeGame {
  const center = Math.floor(size / 2);
  const snake = [
    { x: center, y: center },
    { x: center - 1, y: center },
    { x: center - 2, y: center },
  ];
  return {
    snake,
    food: randomFood(snake, size, random),
    direction: 'right',
    score: 0,
    alive: true,
  };
}

export function turn(game: SnakeGame, direction: Direction): SnakeGame {
  if (!game.alive || OPPOSITE[game.direction] === direction) return game;
  return { ...game, direction };
}

export function step(game: SnakeGame, size = SNAKE_SIZE, random = Math.random): SnakeGame {
  if (!game.alive) return game;

  const head = game.snake[0];
  if (!head) return game;
  const delta = DELTAS[game.direction];
  const next = { x: head.x + delta.x, y: head.y + delta.y };

  if (next.x < 0 || next.y < 0 || next.x >= size || next.y >= size) {
    return { ...game, alive: false };
  }

  const eating = next.x === game.food.x && next.y === game.food.y;
  const body = eating ? game.snake : game.snake.slice(0, -1);
  if (body.some((part) => part.x === next.x && part.y === next.y)) {
    return { ...game, alive: false };
  }

  const snake = [next, ...body];
  return {
    ...game,
    snake,
    score: game.score + (eating ? 1 : 0),
    food: eating ? randomFood(snake, size, random) : game.food,
  };
}
