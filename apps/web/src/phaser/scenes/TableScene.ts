import * as Phaser from 'phaser';
import { Card, PublicGameState, PublicPlayer, CardAnimationEvent } from '@jawib/shared';
import { getNextPlayerIndex } from '@jawib/game-engine';
import { generateCardTextures } from '../sprites/CardTextures.js';

export class TableScene extends Phaser.Scene {
  private drawDeckSprite!: Phaser.GameObjects.Sprite;
  private drawDeckGlow!: Phaser.GameObjects.Arc;
  private drawPromptContainer!: Phaser.GameObjects.Container;
  private discardPileSprite!: Phaser.GameObjects.Sprite;
  private directionArrowsContainer!: Phaser.GameObjects.Container;
  private directionArrowsGraphics!: Phaser.GameObjects.Graphics;
  private directionLabelText!: Phaser.GameObjects.Text;
  private myTurnIndicator!: Phaser.GameObjects.Container;
  private activeColorGlow!: Phaser.GameObjects.Arc;
  private opponentContainers: Map<string, Phaser.GameObjects.Container> = new Map();
  private localPlayerContainer!: Phaser.GameObjects.Container;
  private deckCountText!: Phaser.GameObjects.Text;
  private discardCountText!: Phaser.GameObjects.Text;

  // Table Active Color Illumination
  private tableBaseGraphics!: Phaser.GameObjects.Graphics;
  private tableColorAuraGraphics!: Phaser.GameObjects.Graphics;
  private tableColorRimGraphics!: Phaser.GameObjects.Graphics;
  private watermarkText!: Phaser.GameObjects.Text;
  private currentActiveColor: string | null = null;

  private currentGameState: PublicGameState | null = null;
  private myPlayerId: string = '';

  // Callback to React
  public onDrawRequested?: () => void;

  constructor() {
    super({ key: 'TableScene' });
  }

  private getScaleFactor(w: number, h: number): number {
    const factor = Math.min(w / 880, h / 480);
    return Phaser.Math.Clamp(factor, 0.58, 1.15);
  }

  private getColorHex(color: string): number {
    const colorHexMap: Record<string, number> = {
      red: 0xef4444,
      blue: 0x3b82f6,
      green: 0x10b981,
      yellow: 0xf59e0b,
    };
    return colorHexMap[color] || 0xeab308;
  }

  preload(): void {
    // Generate all vector textures into the cache
    generateCardTextures(this);
  }

  create(): void {
    const { width, height } = this.scale;
    const scaleFactor = this.getScaleFactor(width, height);
    const dx = Math.round(58 * scaleFactor);

    // 1. Felt Card Table (Oval)
    this.createTable(width, height);

    // 2. Active Color Aura
    this.activeColorGlow = this.add.arc(width / 2 + dx, height / 2, Math.round(72 * scaleFactor), 0, 360, false, 0xef4444, 0.25);
    this.activeColorGlow.setVisible(false);
    this.activeColorGlow.setDepth(5);

    // 3. Discard Pile (Top Card)
    this.discardPileSprite = this.add.sprite(width / 2 + dx, height / 2, 'card_back');
    this.discardPileSprite.setScale(0.8 * scaleFactor);
    this.discardPileSprite.setVisible(false);
    this.discardPileSprite.setDepth(10);

    this.discardCountText = this.add.text(width / 2 + dx, height / 2 + Math.round(72 * scaleFactor), '', {
      fontFamily: 'Cairo, sans-serif',
      fontSize: `${Math.max(9, Math.round(13 * scaleFactor))}px`,
      color: '#cbd5e1',
    }).setOrigin(0.5);
    this.discardCountText.setDepth(12);

    // 4. Draw Deck (Interactive)
    this.drawDeckGlow = this.add.arc(width / 2 - dx, height / 2, Math.round(54 * scaleFactor), 0, 360, false, 0x38bdf8, 0.4);
    this.drawDeckGlow.setVisible(false);
    this.drawDeckGlow.setDepth(8);

    this.tweens.add({
      targets: this.drawDeckGlow,
      scale: { from: 1, to: 1.25 },
      alpha: { from: 0.5, to: 0.15 },
      duration: 800,
      repeat: -1,
      yoyo: true,
    });

    this.drawDeckSprite = this.add.sprite(width / 2 - dx, height / 2, 'card_back');
    this.drawDeckSprite.setScale(0.8 * scaleFactor);
    this.drawDeckSprite.setInteractive({ useHandCursor: true });
    this.drawDeckSprite.setDepth(10);

    this.drawDeckSprite.on('pointerdown', () => {
      if (this.onDrawRequested) {
        this.onDrawRequested();
      }
    });

    this.drawDeckSprite.on('pointerover', () => {
      this.tweens.add({
        targets: this.drawDeckSprite,
        scale: 0.85 * this.getScaleFactor(this.scale.width, this.scale.height),
        duration: 120,
      });
    });

    this.drawDeckSprite.on('pointerout', () => {
      this.tweens.add({
        targets: this.drawDeckSprite,
        scale: 0.8 * this.getScaleFactor(this.scale.width, this.scale.height),
        duration: 120,
      });
    });

    // Floating Interactive "اسحب ورقة" Prompt above deck
    this.drawPromptContainer = this.add.container(width / 2 - dx, height / 2 - Math.round(68 * scaleFactor));
    this.drawPromptContainer.setDepth(15);
    this.drawPromptContainer.setVisible(false);
    this.drawPromptContainer.setScale(scaleFactor);

    const promptBg = this.add.graphics();
    promptBg.fillStyle(0x0369a1, 0.88);
    promptBg.fillRoundedRect(-48, -13, 96, 26, 13);
    promptBg.lineStyle(1.2, 0x7dd3fc, 0.75);
    promptBg.strokeRoundedRect(-48, -13, 96, 26, 13);

    const promptText = this.add.text(0, 0, '🎴 اضغط للسحب', {
      fontFamily: 'Cairo, sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);

    this.drawPromptContainer.add([promptBg, promptText]);
    this.drawPromptContainer.setSize(96, 26);
    this.drawPromptContainer.setInteractive({ useHandCursor: true });
    this.drawPromptContainer.on('pointerdown', () => {
      if (this.onDrawRequested) this.onDrawRequested();
    });

    this.tweens.add({
      targets: this.drawPromptContainer,
      y: `-=${Math.round(8 * scaleFactor)}`,
      duration: 650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.deckCountText = this.add.text(width / 2 - dx, height / 2 + Math.round(72 * scaleFactor), '108 ورقة', {
      fontFamily: 'Cairo, sans-serif',
      fontSize: `${Math.max(9, Math.round(13 * scaleFactor))}px`,
      color: '#cbd5e1',
    }).setOrigin(0.5);
    this.deckCountText.setDepth(12);

    // 5. Direction Indicator Arrows & Text
    this.createDirectionIndicator(width / 2, height / 2);

    this.directionLabelText = this.add.text(width / 2, height / 2 + Math.round(96 * scaleFactor), 'اتجاه اللعب: مع عقارب الساعة ↻', {
      fontFamily: 'Cairo, sans-serif',
      fontSize: `${Math.max(9, Math.round(11 * scaleFactor))}px`,
      fontStyle: 'bold',
      color: '#6ee7b7',
      backgroundColor: '#0c071de0',
      padding: { left: 10, right: 10, top: 3, bottom: 3 },
    }).setOrigin(0.5).setDepth(6);

    // 6. Local Player Turn Bottom Banner
    this.myTurnIndicator = this.add.container(width / 2, height / 2 + Math.round(62 * scaleFactor));
    this.myTurnIndicator.setDepth(12);
    this.myTurnIndicator.setVisible(false);
    this.myTurnIndicator.setScale(scaleFactor);

    const turnBg = this.add.graphics();
    turnBg.fillStyle(0x064e3b, 0.88);
    turnBg.fillRoundedRect(-85, -12, 170, 24, 12);
    turnBg.lineStyle(1.2, 0x34d399, 0.75);
    turnBg.strokeRoundedRect(-85, -12, 170, 24, 12);

    const turnText = this.add.text(0, 0, '🌟 دورك الآن — العب أو اسحب', {
      fontFamily: 'Cairo, sans-serif',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#ecfdf5',
    }).setOrigin(0.5);

    this.myTurnIndicator.add([turnBg, turnText]);

    // Resize handler
    this.scale.on('resize', this.handleResize, this);

    // If game state was already delivered, render it immediately now that scene is created!
    if (this.currentGameState) {
      this.updateState(this.currentGameState, this.myPlayerId);
    }
  }

  private createTable(w: number, h: number): void {
    const scaleFactor = this.getScaleFactor(w, h);

    // 1. Base table (wood & deep felt)
    this.tableBaseGraphics = this.add.graphics().setDepth(1);
    this.drawBaseTable(w, h);

    // 2. Dynamic color aura & felt illumination (lights up the table with active color!)
    this.tableColorAuraGraphics = this.add.graphics().setDepth(2);

    // 3. Dynamic color neon rim (glowing neon rim in active color!)
    this.tableColorRimGraphics = this.add.graphics().setDepth(3);

    // Subtle table center brand logo watermark
    this.watermarkText = this.add.text(w / 2, h / 2 - Math.round(75 * scaleFactor), 'جاوب والعب', {
      fontFamily: 'Cairo, sans-serif',
      fontSize: `${Math.max(16, Math.round(30 * scaleFactor))}px`,
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5).setAlpha(0.08).setDepth(4);

    // Subtle continuous breathing pulse on table color aura (slow, calm, relaxing)
    this.tweens.add({
      targets: this.tableColorAuraGraphics,
      alpha: { from: 0.88, to: 1.06 },
      duration: 2600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private drawBaseTable(w: number, h: number): void {
    const g = this.tableBaseGraphics;
    g.clear();

    const isPortrait = h > w;
    const ew = isPortrait ? w * 0.96 : w * 0.92;
    const eh = isPortrait ? h * 0.88 : h * 0.82;

    // Deep outer shadow
    g.fillStyle(0x05030e, 0.95);
    g.fillEllipse(w / 2, h / 2, ew, eh);

    // Outer Wooden / Padded Leather Rim
    g.fillStyle(0x130d22, 1);
    g.fillEllipse(w / 2, h / 2, ew * 0.96, eh * 0.95);
    // Subtle bevel hairline
    g.lineStyle(1.5, 0x27193d, 0.6);
    g.strokeEllipse(w / 2, h / 2, ew * 0.96, eh * 0.95);

    // Inner Deep Felt Base Table (Luxurious Midnight Velvet)
    g.fillStyle(0x090615, 1);
    g.fillEllipse(w / 2, h / 2, ew * 0.92, eh * 0.90);
  }

  private updateTableActiveColor(color: string | null, w: number, h: number): void {
    if (!color) {
      this.tableColorAuraGraphics.clear();
      this.tableColorRimGraphics.clear();
      return;
    }

    const hex = this.getColorHex(color);
    const isNewColor = this.currentActiveColor !== color;
    this.currentActiveColor = color;

    const isPortrait = h > w;
    const ew = isPortrait ? w * 0.96 : w * 0.92;
    const eh = isPortrait ? h * 0.88 : h * 0.82;

    // 1. Ambient Outer Room Halo (large subtle halo radiating active color)
    this.tableColorAuraGraphics.clear();
    this.tableColorAuraGraphics.fillStyle(hex, 0.07);
    this.tableColorAuraGraphics.fillEllipse(w / 2, h / 2, ew * 1.02, eh * 1.02);

    // 2. Velvet Felt Surface Illumination (comfortable, elegant tint that is soothing to the eye)
    this.tableColorAuraGraphics.fillStyle(hex, 0.10);
    this.tableColorAuraGraphics.fillEllipse(w / 2, h / 2, ew * 0.92, eh * 0.90);

    // Inner soft radiant core
    this.tableColorAuraGraphics.fillStyle(hex, 0.05);
    this.tableColorAuraGraphics.fillEllipse(w / 2, h / 2, ew * 0.62, eh * 0.58);

    // 3. Graded, Diffuse Glowing Table Rim (multi-layered soft bevel without harsh lines)
    this.tableColorRimGraphics.clear();
    // Soft outer neon bloom
    this.tableColorRimGraphics.lineStyle(6, hex, 0.14);
    this.tableColorRimGraphics.strokeEllipse(w / 2, h / 2, ew * 0.96, eh * 0.95);

    // Mid soft rim definition
    this.tableColorRimGraphics.lineStyle(3, hex, 0.32);
    this.tableColorRimGraphics.strokeEllipse(w / 2, h / 2, ew * 0.96, eh * 0.95);

    // Inner hairline highlight
    this.tableColorRimGraphics.lineStyle(1.5, hex, 0.65);
    this.tableColorRimGraphics.strokeEllipse(w / 2, h / 2, ew * 0.96, eh * 0.95);

    // Inner felt subtle border
    this.tableColorRimGraphics.lineStyle(1, hex, 0.25);
    this.tableColorRimGraphics.strokeEllipse(w / 2, h / 2, ew * 0.92, eh * 0.90);

    // 4. Update Center Direction Arrows to match active color!
    this.drawDirectionArrows(hex);

    // 5. Update Discard Pile Aura (calm, soft glow)
    if (this.activeColorGlow) {
      this.activeColorGlow.setFillStyle(hex, 0.24);
      this.activeColorGlow.setVisible(true);
    }

    // 6. Smooth crossfade bloom on color change (no blinding over-saturated spikes)
    if (isNewColor) {
      this.tweens.add({
        targets: [this.tableColorAuraGraphics, this.tableColorRimGraphics],
        alpha: { from: 0.4, to: 1 },
        duration: 550,
        ease: 'Sine.easeOut',
      });
    }
  }

  private createDirectionIndicator(cx: number, cy: number): void {
    this.directionArrowsContainer = this.add.container(cx, cy).setDepth(6);
    this.directionArrowsGraphics = this.add.graphics();
    this.directionArrowsContainer.add(this.directionArrowsGraphics);
    this.drawDirectionArrows(0xeab308);
  }

  private drawDirectionArrows(color: number, customRadius?: number): void {
    if (!this.directionArrowsGraphics) return;
    const g = this.directionArrowsGraphics;
    g.clear();

    const scaleFactor = this.getScaleFactor(this.scale.width, this.scale.height);
    const radius = customRadius ?? Math.round(Math.min(this.scale.width * 0.22, 115 * scaleFactor));

    // Elegant delicate ring
    g.lineStyle(1.5, color, 0.3);
    g.strokeCircle(0, 0, radius);

    // Arrows
    g.fillStyle(color, 0.6);
    this.drawArrow(g, 0, -radius, 0);
    this.drawArrow(g, radius, 0, Math.PI / 2);
    this.drawArrow(g, 0, radius, Math.PI);
    this.drawArrow(g, -radius, 0, -Math.PI / 2);
  }

  private drawArrow(g: Phaser.GameObjects.Graphics, x: number, y: number, angle: number): void {
    g.save();
    g.translateCanvas(x, y);
    g.rotateCanvas(angle);
    g.beginPath();
    g.moveTo(-6, -6);
    g.lineTo(8, 0);
    g.lineTo(-6, 6);
    g.closePath();
    g.fillPath();
    g.restore();
  }

  public updateState(state: PublicGameState, myId: string): void {
    this.currentGameState = state;
    this.myPlayerId = myId;

    // Wait until create() completes if not yet ready
    if (!this.deckCountText || !this.discardPileSprite) {
      return;
    }

    const { width, height } = this.scale;

    // Update draw deck & discard counts
    this.deckCountText.setText(`${state.drawDeckCount} ورقة`);
    this.discardCountText.setText(`${state.discardPileCount} ورقة`);

    // Top Card Update
    if (state.topCard) {
      const textureKey = this.getCardTextureKey(state.topCard);
      this.discardPileSprite.setTexture(textureKey);
      this.discardPileSprite.setVisible(true);
    } else {
      this.discardPileSprite.setVisible(false);
    }

    // Update Active Color illumination across table felt, rim, and center
    this.updateTableActiveColor(state.activeColor, width, height);

    // Update Draw Prompt & Glow for local player
    const isMyTurn = state.currentTurnPlayerId === myId;
    const canDrawNow = isMyTurn && state.turnPhase === 'CARD_ACTION';

    if (this.drawPromptContainer) this.drawPromptContainer.setVisible(canDrawNow);
    if (this.drawDeckGlow) this.drawDeckGlow.setVisible(canDrawNow);
    if (this.myTurnIndicator) this.myTurnIndicator.setVisible(isMyTurn);

    // Direction Label Text
    if (this.directionLabelText) {
      this.directionLabelText.setText(
        state.playDirection === 1 ? 'اتجاه اللعب: مع عقارب الساعة ↻' : 'اتجاه اللعب: عكس عقارب الساعة ↺'
      );
      this.directionLabelText.setColor(state.playDirection === 1 ? '#34d399' : '#fbbf24');
    }

    // Direction Arrows Rotation
    if (this.directionArrowsContainer) {
      const rotSpeed = state.playDirection === 1 ? 0.005 : -0.005;
      this.directionArrowsContainer.rotation += rotSpeed;
    }

    // Update Opponents arrangement around the table
    this.renderOpponents(state, myId, width, height);
  }

  private renderOpponents(state: PublicGameState, myId: string, w: number, h: number): void {
    const opponents = state.players.filter((p) => p.id !== myId && p.status !== 'withdrawn');
    const count = opponents.length;

    // Find who is the next player in sequence to highlight them
    const activePlayers = state.players.filter((p) => p.status === 'active');
    const curIdx = activePlayers.findIndex((p) => p.id === state.currentTurnPlayerId);
    const nextIdx =
      curIdx !== -1 && activePlayers.length > 1
        ? getNextPlayerIndex(curIdx, activePlayers.length, state.playDirection, 1)
        : -1;
    const nextPlayerId = nextIdx !== -1 ? activePlayers[nextIdx]?.id : null;

    if (count === 0) {
      this.opponentContainers.forEach((c) => c.destroy());
      this.opponentContainers.clear();
    } else {
      const scaleFactor = this.getScaleFactor(w, h);
      const isNarrow = w < 540;

      // Position opponents along upper arc of table ellipse
      const rx = Math.min(w * 0.38, (w / 2) - Math.round(52 * scaleFactor));
      const ry = Math.min(h * 0.28, (h / 2) - Math.round(38 * scaleFactor));
      const cx = w / 2;
      const cy = h / 2;

      // Dynamic pod sizing
      const podW = Math.round((isNarrow ? 86 : 106) * scaleFactor);
      const podH = Math.round((isNarrow ? 64 : 78) * scaleFactor);
      const avatarR = Math.round((isNarrow ? 18 : 24) * scaleFactor);
      const avatarY = -Math.round(podH * 0.14);

      opponents.forEach((player, i) => {
        // Angles from -160 deg to -20 deg across the top
        const angle = -Math.PI + ((i + 1) * Math.PI) / (count + 1);
        const px = cx + rx * Math.cos(angle);
        const py = cy + ry * Math.sin(angle) - Math.round(10 * scaleFactor);

        let container = this.opponentContainers.get(player.id);
        if (!container) {
          container = this.add.container(px, py).setDepth(20);
          this.opponentContainers.set(player.id, container);
        } else {
          container.setPosition(px, py);
          container.removeAll(true);
        }

        const isCurrentTurn = player.id === state.currentTurnPlayerId;
        const isNextUp = player.id === nextPlayerId;
        const isEliminated = player.status === 'eliminated';
        const hasOneLeft = player.cardCount === 1 && !isEliminated;

        // 1. Pod Plate Card (Glassmorphism rounded rect)
        const podBg = this.add.graphics();
        podBg.fillStyle(isEliminated ? 0x1e293b : isCurrentTurn ? 0x1a1236 : 0x0c081e, 0.82);
        podBg.fillRoundedRect(-podW / 2, -podH / 2, podW, podH, Math.round(12 * scaleFactor));

        if (isCurrentTurn) {
          // Soft golden ambient halo + clean hairline border
          podBg.lineStyle(3.5, 0xf59e0b, 0.22);
          podBg.strokeRoundedRect(-podW / 2, -podH / 2, podW, podH, Math.round(12 * scaleFactor));
          podBg.lineStyle(1.5, 0xf59e0b, 0.85);
          podBg.strokeRoundedRect(-podW / 2, -podH / 2, podW, podH, Math.round(12 * scaleFactor));
        } else if (isNextUp) {
          podBg.lineStyle(1.2, 0x38bdf8, 0.6);
          podBg.strokeRoundedRect(-podW / 2, -podH / 2, podW, podH, Math.round(12 * scaleFactor));
        } else {
          podBg.lineStyle(1, 0x362752, 0.45);
          podBg.strokeRoundedRect(-podW / 2, -podH / 2, podW, podH, Math.round(12 * scaleFactor));
        }
        container.add(podBg);

        // 2. Active Turn Pulse Glow behind Avatar (soft diffuse)
        if (isCurrentTurn) {
          const glow = this.add.arc(0, avatarY, Math.round(32 * scaleFactor), 0, 360, false, 0xf59e0b, 0.22);
          container.add(glow);

          this.tweens.add({
            targets: glow,
            scale: { from: 1, to: 1.2 },
            alpha: { from: 0.25, to: 0.05 },
            duration: 900,
            repeat: -1,
            yoyo: true,
            ease: 'Sine.easeInOut',
          });

          // Dynamic State Bubble above Pod (translucent soft pill)
          let bubbleText = '👈 دوره الآن';
          if (state.turnPhase === 'QUESTION_ACTIVE') bubbleText = 'يفكر بالسؤال... ❓';
          else if (state.turnPhase === 'CARD_ACTION') bubbleText = 'يلعب أو يسحب 🎴';

          const bubbleY = -podH / 2 - Math.round(10 * scaleFactor);
          const turnTag = this.add.text(0, bubbleY, bubbleText, {
            fontFamily: 'Cairo, sans-serif',
            fontSize: `${Math.max(8, Math.round(10 * scaleFactor))}px`,
            fontStyle: 'bold',
            color: '#fef08a',
            backgroundColor: '#381604e6',
            padding: { left: Math.round(6 * scaleFactor), right: Math.round(6 * scaleFactor), top: 2, bottom: 2 },
          }).setOrigin(0.5);
          container.add(turnTag);
        } else if (isNextUp) {
          const bubbleY = -podH / 2 - Math.round(10 * scaleFactor);
          const nextTag = this.add.text(0, bubbleY, 'التالي ⏳', {
            fontFamily: 'Cairo, sans-serif',
            fontSize: `${Math.max(8, Math.round(9 * scaleFactor))}px`,
            fontStyle: 'bold',
            color: '#bae6fd',
            backgroundColor: '#082f49e0',
            padding: { left: Math.round(5 * scaleFactor), right: Math.round(5 * scaleFactor), top: 2, bottom: 2 },
          }).setOrigin(0.5);
          container.add(nextTag);
        }

        // 3. Avatar Circle
        const avatarBg = this.add.circle(0, avatarY, avatarR, isEliminated ? 0x334155 : isCurrentTurn ? 0x281650 : 0x160f2d);
        avatarBg.setStrokeStyle(isCurrentTurn ? 1.5 : 1, isCurrentTurn ? 0xf59e0b : isNextUp ? 0x38bdf8 : 0x475569, isCurrentTurn ? 0.85 : 0.5);
        container.add(avatarBg);

        // Avatar Icon / Initial
        const initial = player.isBot ? '🤖' : (player.name.charAt(0) || '؟');
        const avatarText = this.add.text(0, avatarY, initial, {
          fontFamily: 'Cairo, sans-serif',
          fontSize: player.isBot ? `${Math.round(20 * scaleFactor)}px` : `${Math.round(16 * scaleFactor)}px`,
          fontStyle: 'bold',
          color: '#ffffff',
        }).setOrigin(0.5);
        container.add(avatarText);

        // 4. Player Name Tag
        const maxChars = isNarrow ? 6 : 9;
        const displayName = player.name.length > maxChars ? player.name.substring(0, maxChars - 1) + '…' : player.name;
        const nameY = avatarY + avatarR + Math.round(11 * scaleFactor);
        const nameTag = this.add.text(0, nameY, displayName, {
          fontFamily: 'Cairo, sans-serif',
          fontSize: `${Math.max(8, Math.round(10 * scaleFactor))}px`,
          fontStyle: 'bold',
          color: isEliminated ? '#94a3b8' : isCurrentTurn ? '#fef08a' : '#f8fafc',
        }).setOrigin(0.5);
        container.add(nameTag);

        // 5. Visual Mini Cards Fan in front of the pod!
        if (!isEliminated) {
          const fanY = podH / 2 + Math.round(10 * scaleFactor);
          const fanContainer = this.add.container(0, fanY);
          const cardDisplayCount = Math.min(Math.max(player.cardCount, 1), 3);
          const angles = cardDisplayCount === 1 ? [0] : cardDisplayCount === 2 ? [-8, 8] : [-12, 0, 12];
          const xOffsets = cardDisplayCount === 1 ? [0] : cardDisplayCount === 2 ? [-5 * scaleFactor, 5 * scaleFactor] : [-8 * scaleFactor, 0, 8 * scaleFactor];

          for (let c = 0; c < cardDisplayCount; c++) {
            const miniCard = this.add.sprite(xOffsets[c], 0, 'card_back');
            miniCard.setScale(0.16 * scaleFactor);
            miniCard.setAngle(angles[c]);
            miniCard.setAlpha(0.95);
            fanContainer.add(miniCard);
          }

          // Card Count or "باقي وحدة!" Badge
          if (hasOneLeft) {
            const alertBadge = this.add.text(0, Math.round(4 * scaleFactor), 'باقي وحدة! 🔥', {
              fontFamily: 'Cairo, sans-serif',
              fontSize: `${Math.max(8, Math.round(9 * scaleFactor))}px`,
              fontStyle: 'bold',
              color: '#ffffff',
              backgroundColor: '#dc2626e6',
              padding: { left: 4, right: 4, top: 1, bottom: 1 },
            }).setOrigin(0.5);
            fanContainer.add(alertBadge);

            this.tweens.add({
              targets: fanContainer,
              scale: { from: 1, to: 1.08 },
              duration: 450,
              repeat: -1,
              yoyo: true,
              ease: 'Sine.easeInOut',
            });
          } else {
            const countPill = this.add.text(0, Math.round(3 * scaleFactor), `${player.cardCount} ورقة`, {
              fontFamily: 'Tajawal, sans-serif',
              fontSize: `${Math.max(8, Math.round(9 * scaleFactor))}px`,
              fontStyle: 'bold',
              color: '#ffffff',
              backgroundColor: '#0369a1cc',
              padding: { left: 4, right: 4, top: 1, bottom: 1 },
            }).setOrigin(0.5);
            fanContainer.add(countPill);
          }

          container.add(fanContainer);
        } else {
          const eliminatedTag = this.add.text(0, podH / 2 + Math.round(8 * scaleFactor), 'مُقصى', {
            fontFamily: 'Tajawal, sans-serif',
            fontSize: `${Math.max(8, Math.round(9 * scaleFactor))}px`,
            fontStyle: 'bold',
            color: '#ef4444',
            backgroundColor: '#450a0acc',
            padding: { left: 4, right: 4, top: 1, bottom: 1 },
          }).setOrigin(0.5);
          container.add(eliminatedTag);
        }
      });

      // Remove obsolete containers
      for (const [id, container] of this.opponentContainers) {
        if (!opponents.some((p) => p.id === id)) {
          container.destroy();
          this.opponentContainers.delete(id);
        }
      }
    }

    // Render Local Player Pod on the bottom-left of the table felt
    const me = state.players.find((p) => p.id === myId);
    if (me) {
      const scaleFactor = this.getScaleFactor(w, h);
      const isNarrow = w < 500;
      const isMyTurn = me.id === state.currentTurnPlayerId;
      
      const myPx = isNarrow ? Math.round(48 * scaleFactor) : Math.max(65, Math.round(w * 0.13));
      const myPy = h - Math.round(isNarrow ? 40 * scaleFactor : 55 * scaleFactor);

      if (!this.localPlayerContainer) {
        this.localPlayerContainer = this.add.container(myPx, myPy).setDepth(20);
      } else {
        this.localPlayerContainer.setPosition(myPx, myPy);
        this.localPlayerContainer.removeAll(true);
      }

      const podW = Math.round((isNarrow ? 80 : 108) * scaleFactor);
      const podH = Math.round((isNarrow ? 46 : 64) * scaleFactor);
      const podBg = this.add.graphics();
      podBg.fillStyle(isMyTurn ? 0x063327 : 0x0c081e, 0.82);
      podBg.fillRoundedRect(-podW / 2, -podH / 2, podW, podH, Math.round(12 * scaleFactor));

      if (isMyTurn) {
        podBg.lineStyle(3, 0x10b981, 0.2);
        podBg.strokeRoundedRect(-podW / 2, -podH / 2, podW, podH, Math.round(12 * scaleFactor));
        podBg.lineStyle(1.5, 0x34d399, 0.85);
        podBg.strokeRoundedRect(-podW / 2, -podH / 2, podW, podH, Math.round(12 * scaleFactor));
      } else {
        podBg.lineStyle(1, 0x362752, 0.45);
        podBg.strokeRoundedRect(-podW / 2, -podH / 2, podW, podH, Math.round(12 * scaleFactor));
      }
      this.localPlayerContainer.add(podBg);

      // Avatar Circle
      const avatarR = Math.round((isNarrow ? 14 : 20) * scaleFactor);
      const avatarX = -Math.round(podW * 0.26);
      const myAvatar = this.add.circle(avatarX, 0, avatarR, isMyTurn ? 0x044a36 : 0x181232);
      myAvatar.setStrokeStyle(isMyTurn ? 1.5 : 1, isMyTurn ? 0x34d399 : 0x64748b, isMyTurn ? 0.85 : 0.5);
      this.localPlayerContainer.add(myAvatar);

      const myIcon = this.add.text(avatarX, 0, '⭐', { fontSize: `${Math.round(14 * scaleFactor)}px` }).setOrigin(0.5);
      this.localPlayerContainer.add(myIcon);

      // Text column
      const textX = Math.round(podW * 0.16);
      const myName = this.add.text(textX, -Math.round(8 * scaleFactor), `${me.name} (أنت)`, {
        fontFamily: 'Cairo, sans-serif',
        fontSize: `${Math.max(8, Math.round(10 * scaleFactor))}px`,
        fontStyle: 'bold',
        color: isMyTurn ? '#34d399' : '#f8fafc',
      }).setOrigin(0.5);
      this.localPlayerContainer.add(myName);

      const myStatus = this.add.text(textX, Math.round(9 * scaleFactor), isMyTurn ? '🌟 دورك' : `${me.cardCount} أوراق`, {
        fontFamily: 'Tajawal, sans-serif',
        fontSize: `${Math.max(8, Math.round(9 * scaleFactor))}px`,
        color: isMyTurn ? '#a7f3d0' : '#38bdf8',
      }).setOrigin(0.5);
      this.localPlayerContainer.add(myStatus);
    }
  }

  public animateCardAction(event: CardAnimationEvent): void {
    const { width, height } = this.scale;
    const scaleFactor = this.getScaleFactor(width, height);
    const dx = Math.round(58 * scaleFactor);

    if (event.type === 'play' && event.card) {
      // Animate card flying from player seat or bottom to discard pile
      const textureKey = this.getCardTextureKey(event.card);
      const isMe = event.playerId === this.myPlayerId;

      let startX = width / 2;
      let startY = height - 50;

      if (!isMe) {
        const oppContainer = this.opponentContainers.get(event.playerId);
        if (oppContainer) {
          startX = oppContainer.x;
          startY = oppContainer.y;
        }
      }

      const flyingCard = this.add.sprite(startX, startY, textureKey);
      flyingCard.setScale(0.5 * scaleFactor);

      const targetX = width / 2 + dx;
      const targetY = height / 2;
      const randomRot = (Math.random() - 0.5) * 0.4;

      this.tweens.add({
        targets: flyingCard,
        x: targetX,
        y: targetY,
        rotation: randomRot,
        scale: 0.8 * scaleFactor,
        duration: 350,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          flyingCard.destroy();
          this.discardPileSprite.setTexture(textureKey);
          this.discardPileSprite.setRotation(randomRot);
        },
      });
    }
  }

  private getCardTextureKey(card: Card): string {
    if (card.color === 'wild' || card.type === 'wild') return 'card_wild';
    if (card.type === 'wild4') return 'card_wild4';
    if (card.type === 'number') return `card_${card.color}_${card.value}`;
    return `card_${card.color}_${card.type}`;
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    const w = gameSize.width;
    const h = gameSize.height;
    if (w <= 0 || h <= 0) return;

    const scaleFactor = this.getScaleFactor(w, h);
    const dx = Math.round(58 * scaleFactor);

    this.cameras.main.setViewport(0, 0, w, h);
    this.drawBaseTable(w, h);
    if (this.currentActiveColor) {
      this.updateTableActiveColor(this.currentActiveColor, w, h);
    }

    if (this.watermarkText) {
      this.watermarkText.setPosition(w / 2, h / 2 - Math.round(75 * scaleFactor));
      this.watermarkText.setFontSize(`${Math.max(16, Math.round(30 * scaleFactor))}px`);
    }

    if (this.drawDeckSprite) {
      this.drawDeckSprite.setPosition(w / 2 - dx, h / 2);
      this.drawDeckSprite.setScale(0.8 * scaleFactor);
    }
    if (this.drawDeckGlow) {
      this.drawDeckGlow.setPosition(w / 2 - dx, h / 2);
      this.drawDeckGlow.setRadius(Math.round(54 * scaleFactor));
    }
    if (this.drawPromptContainer) {
      this.drawPromptContainer.setPosition(w / 2 - dx, h / 2 - Math.round(68 * scaleFactor));
      this.drawPromptContainer.setScale(scaleFactor);
    }
    if (this.deckCountText) {
      this.deckCountText.setPosition(w / 2 - dx, h / 2 + Math.round(72 * scaleFactor));
      this.deckCountText.setFontSize(`${Math.max(9, Math.round(13 * scaleFactor))}px`);
    }
    if (this.discardPileSprite) {
      this.discardPileSprite.setPosition(w / 2 + dx, h / 2);
      this.discardPileSprite.setScale(0.8 * scaleFactor);
    }
    if (this.activeColorGlow) {
      this.activeColorGlow.setPosition(w / 2 + dx, h / 2);
      this.activeColorGlow.setRadius(Math.round(72 * scaleFactor));
    }
    if (this.discardCountText) {
      this.discardCountText.setPosition(w / 2 + dx, h / 2 + Math.round(72 * scaleFactor));
      this.discardCountText.setFontSize(`${Math.max(9, Math.round(13 * scaleFactor))}px`);
    }
    if (this.directionArrowsContainer) {
      this.directionArrowsContainer.setPosition(w / 2, h / 2);
      const ringRadius = Math.round(Math.min(w * 0.22, 115 * scaleFactor));
      const color = this.currentActiveColor ? this.getColorHex(this.currentActiveColor) : 0xeab308;
      this.drawDirectionArrows(color, ringRadius);
    }
    if (this.directionLabelText) {
      this.directionLabelText.setPosition(w / 2, h / 2 + Math.round(96 * scaleFactor));
      this.directionLabelText.setFontSize(`${Math.max(9, Math.round(11 * scaleFactor))}px`);
    }
    if (this.myTurnIndicator) {
      this.myTurnIndicator.setPosition(w / 2, h / 2 + Math.round(62 * scaleFactor));
      this.myTurnIndicator.setScale(scaleFactor);
    }

    if (this.currentGameState) {
      this.renderOpponents(this.currentGameState, this.myPlayerId, w, h);
    }
  }

  update(): void {
    // Continuous subtle animation of direction arrows
    if (this.directionArrowsContainer && this.currentGameState) {
      const rotDelta = this.currentGameState.playDirection === 1 ? 0.006 : -0.006;
      this.directionArrowsContainer.rotation += rotDelta;
    }
  }
}
