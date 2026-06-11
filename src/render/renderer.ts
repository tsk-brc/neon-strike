import type { Game } from '../core/game';
import type { Enemy } from '../core/entities';

export interface Gradient2D {
  addColorStop(offset: number, color: string): void;
}

/**
 * 描画に必要な最小限の Canvas 2D インターフェース。
 * 実ブラウザでは CanvasRenderingContext2D、テストではモックを渡す。
 */
export interface Ctx2D {
  fillStyle: string | Gradient2D;
  strokeStyle: string | Gradient2D;
  lineWidth: number;
  globalAlpha: number;
  shadowBlur: number;
  shadowColor: string;
  font: string;
  textAlign: string;
  save(): void;
  restore(): void;
  translate(x: number, y: number): void;
  rotate(angle: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  beginPath(): void;
  arc(x: number, y: number, r: number, a0: number, a1: number): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  closePath(): void;
  fill(): void;
  stroke(): void;
  fillText(text: string, x: number, y: number): void;
  createLinearGradient(x0: number, y0: number, x1: number, y1: number): Gradient2D;
  createRadialGradient(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number): Gradient2D;
}

const TAU = Math.PI * 2;

/** ネオン調エフェクト(グロー・グラデーション・パーティクル)で描画する。 */
export class Renderer {
  constructor(
    private readonly ctx: Ctx2D,
    private readonly w: number,
    private readonly h: number,
  ) {}

  draw(g: Game): void {
    const c = this.ctx;
    c.save();
    c.translate(Math.sin(g.time * 71) * g.shake, Math.cos(g.time * 67) * g.shake);
    this.drawBackground(g);
    this.drawParticles(g);
    this.drawBullets(g);
    for (const e of g.enemies) this.drawEnemy(e);
    if (g.state === 'playing') this.drawPlayer(g);
    this.drawHud(g);
    if (g.state === 'title') this.drawTitle(g);
    if (g.state === 'gameover') this.drawGameOver(g);
    c.restore();
  }

  private drawBackground(g: Game): void {
    const c = this.ctx;
    const bg = c.createLinearGradient(0, 0, 0, this.h);
    bg.addColorStop(0, '#02000d');
    bg.addColorStop(0.55, '#0a0524');
    bg.addColorStop(1, '#170b38');
    c.fillStyle = bg;
    c.fillRect(-24, -24, this.w + 48, this.h + 48);

    const ny = ((g.time * 12) % (this.h + 360)) - 180;
    const neb = c.createRadialGradient(this.w * 0.3, ny, 0, this.w * 0.3, ny, 220);
    neb.addColorStop(0, 'rgba(124, 58, 237, 0.16)');
    neb.addColorStop(1, 'rgba(124, 58, 237, 0)');
    c.fillStyle = neb;
    c.fillRect(-24, -24, this.w + 48, this.h + 48);

    const ny2 = this.h - ny;
    const neb2 = c.createRadialGradient(this.w * 0.75, ny2, 0, this.w * 0.75, ny2, 180);
    neb2.addColorStop(0, 'rgba(34, 211, 238, 0.1)');
    neb2.addColorStop(1, 'rgba(34, 211, 238, 0)');
    c.fillStyle = neb2;
    c.fillRect(-24, -24, this.w + 48, this.h + 48);

    c.fillStyle = '#d8ecff';
    for (const s of g.stars) {
      c.globalAlpha = 0.25 + s.size * 0.25;
      c.fillRect(s.x, s.y, s.size, s.size);
    }
    c.globalAlpha = 1;
  }

  private drawParticles(g: Game): void {
    const c = this.ctx;
    for (const p of g.particles) {
      const a = p.life / p.maxLife;
      c.globalAlpha = a;
      c.shadowColor = `hsl(${p.hue} 100% 60%)`;
      c.shadowBlur = 14;
      c.fillStyle = `hsl(${p.hue} 100% ${55 + a * 30}%)`;
      c.beginPath();
      c.arc(p.x, p.y, p.size * a + 0.4, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
    c.shadowBlur = 0;
  }

  private drawBullets(g: Game): void {
    const c = this.ctx;
    for (const b of g.bullets) {
      if (b.friendly) {
        c.shadowColor = '#22d3ee';
        c.shadowBlur = 10;
        c.fillStyle = '#a5f3fc';
        c.fillRect(b.x - 2, b.y - 9, 4, 18);
      } else {
        c.shadowColor = '#f43f5e';
        c.shadowBlur = 12;
        c.fillStyle = '#fda4af';
        c.beginPath();
        c.arc(b.x, b.y, b.r, 0, TAU);
        c.fill();
      }
    }
    c.shadowBlur = 0;
  }

  private drawEnemy(e: Enemy): void {
    const c = this.ctx;
    c.save();
    c.translate(e.x, e.y);
    if (e.kind === 'drone') {
      c.shadowColor = '#f87171';
      c.shadowBlur = 12;
      c.fillStyle = '#7f1d1d';
      c.beginPath();
      c.moveTo(0, e.r);
      c.lineTo(-e.r, -e.r * 0.6);
      c.lineTo(0, -e.r * 0.2);
      c.lineTo(e.r, -e.r * 0.6);
      c.closePath();
      c.fill();
      c.fillStyle = '#fca5a5';
      c.beginPath();
      c.arc(0, 0, e.r * 0.32, 0, TAU);
      c.fill();
    } else if (e.kind === 'weaver') {
      c.rotate(e.t * 3);
      c.shadowColor = '#4ade80';
      c.shadowBlur = 12;
      c.fillStyle = '#14532d';
      c.beginPath();
      c.moveTo(0, -e.r);
      c.lineTo(e.r, 0);
      c.lineTo(0, e.r);
      c.lineTo(-e.r, 0);
      c.closePath();
      c.fill();
      c.strokeStyle = '#86efac';
      c.lineWidth = 2;
      c.stroke();
    } else {
      c.shadowColor = '#fb923c';
      c.shadowBlur = 16;
      const body = c.createLinearGradient(0, -e.r, 0, e.r);
      body.addColorStop(0, '#7c2d12');
      body.addColorStop(1, '#431407');
      c.fillStyle = body;
      c.beginPath();
      c.moveTo(-e.r, -e.r * 0.5);
      c.lineTo(0, -e.r);
      c.lineTo(e.r, -e.r * 0.5);
      c.lineTo(e.r, e.r * 0.5);
      c.lineTo(0, e.r);
      c.lineTo(-e.r, e.r * 0.5);
      c.closePath();
      c.fill();
      c.fillStyle = '#fdba74';
      c.beginPath();
      c.arc(0, 0, e.r * 0.3, 0, TAU);
      c.fill();
      if (e.hp < e.maxHp) {
        c.shadowBlur = 0;
        c.fillStyle = '#1e293b';
        c.fillRect(-e.r, -e.r - 10, e.r * 2, 4);
        c.fillStyle = '#fb923c';
        c.fillRect(-e.r, -e.r - 10, (e.r * 2 * e.hp) / e.maxHp, 4);
      }
    }
    c.restore();
  }

  private drawPlayer(g: Game): void {
    if (g.invincible > 0 && Math.floor(g.time * 12) % 2 === 1) return;
    const c = this.ctx;
    c.save();
    c.translate(g.px, g.py);
    const flame = 10 + Math.sin(g.time * 40) * 4;
    c.shadowColor = '#fb923c';
    c.shadowBlur = 18;
    c.fillStyle = '#fdba74';
    c.beginPath();
    c.arc(0, g.pr + flame * 0.4, flame * 0.45, 0, TAU);
    c.fill();
    const hull = c.createLinearGradient(0, -g.pr, 0, g.pr);
    hull.addColorStop(0, '#e0f2fe');
    hull.addColorStop(0.5, '#38bdf8');
    hull.addColorStop(1, '#1d4ed8');
    c.shadowColor = '#38bdf8';
    c.shadowBlur = 16;
    c.fillStyle = hull;
    c.beginPath();
    c.moveTo(0, -g.pr - 6);
    c.lineTo(g.pr, g.pr);
    c.lineTo(0, g.pr * 0.45);
    c.lineTo(-g.pr, g.pr);
    c.closePath();
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = '#0ea5e9';
    c.beginPath();
    c.arc(0, -2, 3.5, 0, TAU);
    c.fill();
    c.restore();
  }

  private drawHud(g: Game): void {
    const c = this.ctx;
    c.shadowBlur = 0;
    c.fillStyle = '#e2e8f0';
    c.font = 'bold 20px monospace';
    c.textAlign = 'left';
    c.fillText(`SCORE ${g.score}`, 14, 30);
    c.textAlign = 'right';
    c.fillText(`WAVE ${g.wave}`, this.w - 14, 30);
    c.fillStyle = '#38bdf8';
    for (let i = 0; i < g.lives; i++) {
      const x = 22 + i * 24;
      c.beginPath();
      c.moveTo(x, 46);
      c.lineTo(x + 8, 62);
      c.lineTo(x - 8, 62);
      c.closePath();
      c.fill();
    }
  }

  private drawTitle(g: Game): void {
    const c = this.ctx;
    c.textAlign = 'center';
    c.shadowColor = '#22d3ee';
    c.shadowBlur = 24;
    c.fillStyle = '#a5f3fc';
    c.font = 'bold 52px monospace';
    c.fillText('NEON STRIKE', this.w / 2, this.h * 0.36);
    c.shadowBlur = 0;
    c.globalAlpha = 0.6 + Math.sin(g.time * 5) * 0.4;
    c.fillStyle = '#e2e8f0';
    c.font = 'bold 22px monospace';
    c.fillText('PRESS SPACE / TAP TO START', this.w / 2, this.h * 0.55);
    c.globalAlpha = 1;
    c.font = '16px monospace';
    c.fillStyle = '#94a3b8';
    c.fillText('MOVE: WASD / ARROWS / TOUCH', this.w / 2, this.h * 0.64);
    c.fillText('FIRE: SPACE / Z / TOUCH', this.w / 2, this.h * 0.685);
  }

  private drawGameOver(g: Game): void {
    const c = this.ctx;
    c.textAlign = 'center';
    c.shadowColor = '#f43f5e';
    c.shadowBlur = 24;
    c.fillStyle = '#fda4af';
    c.font = 'bold 56px monospace';
    c.fillText('GAME OVER', this.w / 2, this.h * 0.4);
    c.shadowBlur = 0;
    c.fillStyle = '#e2e8f0';
    c.font = 'bold 24px monospace';
    c.fillText(`SCORE ${g.score}`, this.w / 2, this.h * 0.5);
    c.globalAlpha = 0.6 + Math.sin(g.time * 5) * 0.4;
    c.font = 'bold 20px monospace';
    c.fillText('PRESS FIRE TO RETRY', this.w / 2, this.h * 0.6);
    c.globalAlpha = 1;
  }
}
