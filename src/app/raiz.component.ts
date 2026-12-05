import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SessaoService } from './sessao.service';
import { LoginComponent } from './login/login.component';
import { AppComponent } from './app.component';

/** Raiz: mostra a tela de login (acesso de teste) ou o roteiro de consulta. */
@Component({
  selector: 'app-root',
  imports: [LoginComponent, AppComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (sessao.email()) { <app-soapp /> } @else { <app-login /> }`,
})
export class RaizComponent {
  protected readonly sessao = inject(SessaoService);
}
