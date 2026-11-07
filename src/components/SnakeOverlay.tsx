import { useEffect, useState } from 'react';
import {
  createSnakeGame,
  SNAKE_SIZE,
  step,
  turn,
  type Direction,
  type SnakeGame,
} from '../games/snake';

export interface SnakeOverlayProps {
  onClose: () => void;
}

const KEY_DIRECTIONS: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

export default function SnakeOverlay({ onClose }: SnakeOverlayProps) {
  const [game, setGame] = useState<SnakeGame>(() => createSnakeGame());
  const [firstDiscovery, setFirstDiscovery] = useState(() => {
    try {
      if (window.localStorage.getItem('typewraith.snake-found') === '1') return false;
      window.localStorage.setItem('typewraith.snake-found', '1');
      return true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (!firstDiscovery) return;
    const timer = setTimeout(() => setFirstDiscovery(false), 5000);
    return () => clearTimeout(timer);
  }, [firstDiscovery]);

  useEffect(() => {
    const interval = setInterval(() => {
      setGame((current) => step(current));
    }, 120);

    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }

      const direction = KEY_DIRECTIONS[event.key];
      if (direction) {
        event.preventDefault();
        event.stopPropagation();
        setGame((current) => turn(current, direction));
        return;
      }

      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        setGame((current) => (current.alive ? current : createSnakeGame()));
      }
    };

    window.addEventListener('keydown', onKey, true);
    return () => {
      clearInterval(interval);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [onClose]);

  const snakeCells = new Set(game.snake.map((part) => `${part.x},${part.y}`));
  const foodKey = `${game.food.x},${game.food.y}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 font-mono"
      data-testid="snake-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Break: Snake"
    >
      <div className="border border-(--fg) bg-(--bg) p-4 shadow-[0_0_30px_color-mix(in_srgb,var(--fg)_35%,transparent)]">
        {firstDiscovery ? (
          <div
            data-testid="easter-egg-toast"
            className="mb-2 animate-pulse border border-(--accent) px-2 py-1 text-center text-[10px] tracking-widest text-(--accent)"
          >
            EASTER EGG UNLOCKED · SOME SOFTWARE REFUSES TO DIE
          </div>
        ) : null}
        <div className="mb-2 flex items-center justify-between text-xs tracking-widest">
          <span className="text-(--fg)">BREAK // SNAKE</span>
          <span data-testid="snake-score" className="text-(--accent)">
            SCORE {game.score}
          </span>
        </div>
        <div
          className="grid border border-(--dim)"
          style={{
            gridTemplateColumns: `repeat(${SNAKE_SIZE}, 1fr)`,
            width: 'min(72vw, 360px)',
            aspectRatio: '1',
          }}
          data-testid="snake-board"
        >
          {Array.from({ length: SNAKE_SIZE * SNAKE_SIZE }, (_, index) => {
            const x = index % SNAKE_SIZE;
            const y = Math.floor(index / SNAKE_SIZE);
            const key = `${x},${y}`;
            const isSnake = snakeCells.has(key);
            const isFood = key === foodKey;
            return (
              <div
                key={key}
                data-cell={isSnake ? 'snake' : isFood ? 'food' : undefined}
                className={isSnake ? 'bg-(--fg)' : isFood ? 'bg-(--accent)' : 'bg-black'}
              />
            );
          })}
        </div>
        <div className="mt-2 flex items-center justify-between text-[10px] tracking-widest text-(--dim)">
          <span>
            {game.alive ? 'Arrows to move · Esc to quit' : 'GAME OVER · Enter to restart'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="border border-(--dim) px-2 py-0.5 hover:border-(--fg) hover:text-(--fg)"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
