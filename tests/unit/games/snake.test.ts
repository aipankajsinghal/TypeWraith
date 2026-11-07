import { describe, expect, it } from 'vitest';
import { createSnakeGame, step, turn } from '../../../src/games/snake';

describe('snake game (easter egg)', () => {
  it('moves the snake and scores when it eats', () => {
    const game = createSnakeGame(5, () => 0);
    const next = step({ ...game, food: { x: 3, y: 2 } }, 5, () => 0);
    expect(next.snake[0]).toEqual({ x: 3, y: 2 });
    expect(next.score).toBe(1);
    expect(next.snake).toHaveLength(4);
  });

  it('cannot reverse into itself', () => {
    const game = createSnakeGame(5, () => 0);
    expect(turn(game, 'left')).toBe(game);
    expect(turn(game, 'up').direction).toBe('up');
  });

  it('ends at the wall', () => {
    let game = turn(
      createSnakeGame(5, () => 0),
      'up',
    );
    for (let index = 0; index < 5; index += 1) game = step(game, 5, () => 0);
    expect(game.alive).toBe(false);
  });
});
