import { Component, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService } from '../../core/data.service';

@Component({
  selector: 'app-game',
  standalone: true,
  imports: [CommonModule],
  styles: [`
    .wrap { max-width: 680px; margin: 24px auto; }
    .controls { display: flex; gap: 12px; align-items: center; }
    .arena { position: relative; width: 600px; height: 400px; border: 1px solid #ddd; margin-top: 16px; overflow: hidden; }
    .ball { position: absolute; width: 24px; height: 24px; border-radius: 50%; background: #3a86ff; }
    .target { position: absolute; bottom: 8px; left: 50%; transform: translateX(-50%); width: 120px; height: 120px; border-radius: 50%; border: 3px solid #ff006e; opacity: 0.8; }
  `],
  template: `
    <div class="wrap">
      <h2>Target Drop</h2>
      <div class="controls">
        <button (click)="start()" [disabled]="running">Start</button>
        <button (click)="drop()" [disabled]="!running || dropped">Drop</button>
        <span *ngIf="lastScore !== null">Last score: {{ lastScore }}</span>
      </div>
      <div class="arena">
        <div class="ball" [ngStyle]="{ left: ballX + 'px', top: ballY + 'px' }"></div>
        <div class="target"></div>
      </div>
    </div>
  `
})
export class GameComponent implements OnDestroy {
  readonly arenaWidth = 600;
  readonly arenaHeight = 400;
  readonly ballSize = 24;
  readonly targetWidth = 120;

  // physics parameters (pixels and seconds)
  ballX = 0;
  ballY = 8;
  vx = 300;             // horizontal velocity in px/s
  vy = 0;               // vertical velocity in px/s
  gravity = 2000;       // acceleration in px/s^2

  running = false;
  dropped = false;
  raf = 0;
  lastScore: number | null = null;
  private lastT = 0;

  private data = inject(DataService);

  ngOnDestroy() {
    cancelAnimationFrame(this.raf);
  }

  private reset() {
    this.ballX = 0;
    this.ballY = 8;
    this.vx = 300;   // reset horizontal speed
    this.vy = 0;     // reset vertical speed
    this.running = false;
    this.dropped = false;
    cancelAnimationFrame(this.raf);
  }

  start() {
    this.reset();
    this.running = true;
    this.lastT = performance.now();

    const loop = (t: number) => {
      if (!this.running) return;
      const dt = Math.min((t - this.lastT) / 1000, 0.033); // delta time in seconds
      this.lastT = t;

      if (!this.dropped) {
        // move horizontally and bounce at walls
        this.ballX += Math.sign(this.vx) * this.vx * dt;
        if (this.ballX <= 0) { this.ballX = 0; this.vx *= -1; }
        if (this.ballX >= this.arenaWidth - this.ballSize) {
          this.ballX = this.arenaWidth - this.ballSize;
          this.vx *= -1;
        }
      } else {
        // apply gravity and update vertical position
        this.vy += this.gravity * dt;
        this.ballY += this.vy * dt;

        const groundY = this.arenaHeight - 8 - this.ballSize;
        if (this.ballY >= groundY) {
          this.ballY = groundY;
          this.running = false;
          this.onLanded();
          return;
        }
      }

      this.raf = requestAnimationFrame(loop);
    };

    this.raf = requestAnimationFrame(loop);
  }

  drop() {
    this.dropped = true;
  }

  async onLanded() {
    // calculate score based on horizontal distance from target center
    const targetCenterX = this.arenaWidth / 2;
    const ballCenterX = this.ballX + this.ballSize / 2;
    const distance = Math.abs(ballCenterX - targetCenterX);
    const maxDistance = this.arenaWidth / 2;
    const raw = 100 * (1 - distance / maxDistance);
    const score = Math.max(0, Math.round(raw));
    this.lastScore = score;

    // save to Firestore
    try {
      await this.data.saveGame(score);
    } catch (e: any) {
      console.error(e);
      alert('Failed to save score: sign in first or check Firestore rules');
    }
  }
}
