import { Component } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink],
  template: `
    <nav style="display:flex;gap:12px;padding:12px;border-bottom:1px solid #eee">
      <a routerLink="/game">Game</a>
      <a routerLink="/login">Login</a>
      <a routerLink="/register">Register</a>
    </nav>
    <router-outlet></router-outlet>
  `,
})
export class AppComponent {}
