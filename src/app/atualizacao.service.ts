import { DestroyRef, Injectable, NgZone, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';

const INTERVALO_MS = 30 * 60 * 1000; // procura versão nova a cada 30 minutos

/** Avisa quando uma versão nova do app já foi baixada e está pronta para uso. */
@Injectable({ providedIn: 'root' })
export class AtualizacaoService {
  private readonly sw = inject(SwUpdate);
  /** true quando há versão nova pronta: basta recarregar a página. */
  readonly disponivel = signal(false);
  /** true quando o usuário escolheu recarregar (o aviso de saída não deve aparecer). */
  recarregando = false;

  constructor() {
    if (!this.sw.isEnabled) return;
    this.sw.versionUpdates.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe((e) => {
      if (e.type === 'VERSION_READY') this.disponivel.set(true);
    });
    // a versão em cache ficou inutilizável (ex.: arquivos apagados do servidor): só recarregando
    this.sw.unrecoverable.subscribe(() => this.disponivel.set(true));

    const checar = () => { this.sw.checkForUpdate().catch(() => { /* sem rede: tenta depois */ }); };
    // fora da zona do Angular, para o timer não impedir que o app fique "estável"
    inject(NgZone).runOutsideAngular(() => {
      setInterval(checar, INTERVALO_MS);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checar(); });
    });
  }

  atualizar(): void {
    this.recarregando = true;
    document.location.reload();
  }
}
