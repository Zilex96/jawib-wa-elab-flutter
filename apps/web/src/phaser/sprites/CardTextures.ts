import * as Phaser from 'phaser';
import { CardColor, ChosenColor, CARD_COLORS } from '@jawib/shared';

const CARD_WIDTH = 120;
const CARD_HEIGHT = 175;
const CORNER_RADIUS = 12;

const COLOR_HEX: Record<CardColor, string> = {
  red: '#ef4444',
  blue: '#3b82f6',
  green: '#10b981',
  yellow: '#eab308',
  wild: '#1e1b4b',
};

export function generateCardTextures(scene: Phaser.Scene): void {
  // 1. Generate Card Back Texture
  if (!scene.textures.exists('card_back')) {
    const canvas = document.createElement('canvas');
    canvas.width = CARD_WIDTH;
    canvas.height = CARD_HEIGHT;
    const ctx = canvas.getContext('2d')!;

    // Outer card
    drawRoundedRect(ctx, 2, 2, CARD_WIDTH - 4, CARD_HEIGHT - 4, CORNER_RADIUS, '#0f172a', '#eab308', 3);

    // Inner patterned oval
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(CARD_WIDTH / 2, CARD_HEIGHT / 2, 44, 68, -Math.PI / 6, 0, Math.PI * 2);
    ctx.fillStyle = '#1e1b4b';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#eab308';
    ctx.stroke();
    ctx.restore();

    // Arabic text
    ctx.fillStyle = '#eab308';
    ctx.font = 'bold 16px Cairo, Tajawal, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('جاوب والعب', CARD_WIDTH / 2, CARD_HEIGHT / 2);

    const tex = scene.textures.addCanvas('card_back', canvas);
    if (tex) tex.refresh();
  }

  // 2. Generate Number and Action Cards for all 4 colors
  for (const color of CARD_COLORS) {
    // Numbers 0..9
    for (let v = 0; v <= 9; v++) {
      const key = `card_${color}_${v}`;
      if (!scene.textures.exists(key)) {
        const tex = scene.textures.addCanvas(key, renderFaceCard(color, String(v), 'number'));
        if (tex) tex.refresh();
      }
    }

    // Skip
    const skipKey = `card_${color}_skip`;
    if (!scene.textures.exists(skipKey)) {
      const tex = scene.textures.addCanvas(skipKey, renderFaceCard(color, '⊘', 'skip'));
      if (tex) tex.refresh();
    }

    // Reverse
    const revKey = `card_${color}_reverse`;
    if (!scene.textures.exists(revKey)) {
      const tex = scene.textures.addCanvas(revKey, renderFaceCard(color, '⇄', 'reverse'));
      if (tex) tex.refresh();
    }

    // Draw Two (+2)
    const draw2Key = `card_${color}_draw2`;
    if (!scene.textures.exists(draw2Key)) {
      const tex = scene.textures.addCanvas(draw2Key, renderFaceCard(color, '+2', 'draw2'));
      if (tex) tex.refresh();
    }
  }

  // 3. Wild Card
  if (!scene.textures.exists('card_wild')) {
    const tex = scene.textures.addCanvas('card_wild', renderWildCard('WILD', false));
    if (tex) tex.refresh();
  }

  // 4. Wild Draw Four (+4)
  if (!scene.textures.exists('card_wild4')) {
    const tex = scene.textures.addCanvas('card_wild4', renderWildCard('+4', true));
    if (tex) tex.refresh();
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fillColor: string,
  strokeColor?: string,
  strokeWidth: number = 2
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  ctx.fillStyle = fillColor;
  ctx.fill();

  if (strokeColor) {
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = strokeColor;
    ctx.stroke();
  }
}

function renderFaceCard(color: ChosenColor, symbol: string, type: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d')!;

  const hex = COLOR_HEX[color];

  // Base card background
  drawRoundedRect(ctx, 2, 2, CARD_WIDTH - 4, CARD_HEIGHT - 4, CORNER_RADIUS, hex, '#ffffff', 2.5);

  // Center white oval
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(CARD_WIDTH / 2, CARD_HEIGHT / 2, 42, 64, -Math.PI / 7, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  // Center symbol
  ctx.fillStyle = hex;
  ctx.font = type === 'number' ? '900 48px sans-serif' : 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, CARD_WIDTH / 2, CARD_HEIGHT / 2);

  // Corner symbols (top-left & bottom-right)
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px sans-serif';

  // Top-left
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(symbol, 8, 8);

  // Bottom-right (upside-down)
  ctx.save();
  ctx.translate(CARD_WIDTH - 8, CARD_HEIGHT - 8);
  ctx.rotate(Math.PI);
  ctx.fillText(symbol, 0, 0);
  ctx.restore();

  return canvas;
}

function renderWildCard(symbol: string, isPlusFour: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d')!;

  // Dark background
  drawRoundedRect(ctx, 2, 2, CARD_WIDTH - 4, CARD_HEIGHT - 4, CORNER_RADIUS, '#18181b', '#ffffff', 2.5);

  // 4-color oval in center
  const cx = CARD_WIDTH / 2;
  const cy = CARD_HEIGHT / 2;
  const rx = 44;
  const ry = 66;

  const colors = ['#ef4444', '#3b82f6', '#10b981', '#eab308'];

  ctx.save();
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    const startAngle = (i * Math.PI) / 2 - Math.PI / 4;
    const endAngle = ((i + 1) * Math.PI) / 2 - Math.PI / 4;
    ctx.ellipse(cx, cy, rx, ry, 0, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = colors[i];
    ctx.fill();
  }
  ctx.restore();

  // Inner center badge
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  // Center text
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, cx, cy);

  // Corner symbols
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(symbol, 8, 8);

  ctx.save();
  ctx.translate(CARD_WIDTH - 8, CARD_HEIGHT - 8);
  ctx.rotate(Math.PI);
  ctx.fillText(symbol, 0, 0);
  ctx.restore();

  return canvas;
}
