import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { SessaoService } from '../sessao.service';
import { LogoComponent } from '../logo.component';

@Component({
  selector: 'app-login',
  imports: [LogoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="login">
      <form class="logincard" (submit)="entrar($event, email.value, senha.value)" novalidate>
        <app-logo />
        <h1>AVALIAÇÃO SOAP + PRATICIDADE</h1>
        <p class="tagline">Roteiro de consulta para a Atenção Primária</p>
        <label class="campo">E-mail
          <input #email type="email" name="email" autocomplete="username" inputmode="email" required autofocus>
        </label>
        <label class="campo">Senha
          <span class="senha">
            <input #senha [type]="ver() ? 'text' : 'password'" name="senha" autocomplete="current-password" required>
            <button type="button" class="ver" (click)="ver.set(!ver())" [attr.aria-label]="ver() ? 'Ocultar senha' : 'Mostrar senha'" [attr.aria-pressed]="ver()">{{ ver() ? 'Ocultar' : 'Mostrar' }}</button>
          </span>
        </label>
        @if (erro()) { <p class="loginerro" role="alert">{{ erro() }}</p> }
        <button type="submit" class="btn primary" [disabled]="entrando()">{{ entrando() ? 'Entrando…' : 'Entrar' }}</button>
        <p class="loginnota">Acesso de teste. Os dados da consulta ficam apenas neste aparelho.</p>
      </form>
    </main>`,
})
export class LoginComponent {
  private readonly sessao = inject(SessaoService);
  protected readonly erro = signal('');
  protected readonly ver = signal(false);
  protected readonly entrando = signal(false);

  async entrar(e: Event, email: string, senha: string): Promise<void> {
    e.preventDefault();
    this.entrando.set(true);
    this.erro.set((await this.sessao.entrar(email, senha)) || '');
    this.entrando.set(false);
  }
}
