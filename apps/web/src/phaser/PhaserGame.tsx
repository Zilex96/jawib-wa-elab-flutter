import React, { useEffect, useRef } from 'react';
import * as Phaser from 'phaser';
import { TableScene } from './scenes/TableScene.js';
import { PublicGameState, CardAnimationEvent } from '@jawib/shared';

interface PhaserGameProps {
  gameState: PublicGameState | null;
  myPlayerId: string;
  onDrawCard: () => void;
  lastCardAnimation: CardAnimationEvent | null;
}

export const PhaserGame: React.FC<PhaserGameProps> = ({
  gameState,
  myPlayerId,
  onDrawCard,
  lastCardAnimation,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const sceneRef = useRef<TableScene | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: containerRef.current.clientWidth || 960,
      height: containerRef.current.clientHeight || 520,
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      backgroundColor: '#0a081a',
      transparent: true,
      scene: [TableScene],
    };

    const game = new Phaser.Game(config);
    gameRef.current = game;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0 && gameRef.current) {
          gameRef.current.scale.resize(Math.round(width), Math.round(height));
        }
      }
    });
    resizeObserver.observe(containerRef.current);

    game.events.once('ready', () => {
      const scene = game.scene.getScene('TableScene') as TableScene;
      sceneRef.current = scene;
      scene.onDrawRequested = onDrawCard;

      if (gameState) {
        scene.updateState(gameState, myPlayerId);
      }
    });

    return () => {
      resizeObserver.disconnect();
      game.destroy(true);
      gameRef.current = null;
      sceneRef.current = null;
    };
  }, []);

  // Forward state updates to Phaser TableScene
  useEffect(() => {
    if (sceneRef.current && gameState) {
      sceneRef.current.updateState(gameState, myPlayerId);
    }
  }, [gameState, myPlayerId]);

  // Forward animation events
  useEffect(() => {
    if (sceneRef.current && lastCardAnimation) {
      sceneRef.current.animateCardAction(lastCardAnimation);
    }
  }, [lastCardAnimation]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full relative overflow-hidden select-none"
    />
  );
};
