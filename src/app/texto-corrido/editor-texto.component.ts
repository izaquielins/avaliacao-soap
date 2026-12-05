import { ChangeDetectionStrategy, Component, ElementRef, effect, input, output, viewChild } from '@angular/core';

/** Converte o marcador **negrito** em HTML seguro (o texto é sempre escapado antes). */
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const mk2html = (t: string) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
export const semNegrito = (t: string) => t.replace(/\*\*/g, '');
export function html2mk(el: HTMLElement): string {
  const s = el.innerHTML
    .replace(/<(b|strong)(\s[^>]*)?>/gi, '**').replace(/<\/(b|strong)>/gi, '**')
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p)>\s*<(div|p)[^>]*>/gi, '\n').replace(/<[^>]+>/g, '');
  const ta = document.createElement('textarea');
  ta.innerHTML = s;
  return ta.value.replace(/ /g, ' ').replace(/\*\*\*\*/g, '').replace(/\n+$/, '');
}

@Component({
  selector: 'app-editor-texto',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="narrwrap">
      <div #ed class="narr" contenteditable="true" role="textbox" aria-multiline="true"
           [attr.aria-label]="'Texto corrido: ' + titulo()"
           data-ph="O texto aparece aqui conforme você preenche o formulário."
           (input)="digitou()" (paste)="colar($event)"></div>
      <span class="cnt">{{ semNegrito(valor()).length.toLocaleString('pt-BR') }} caracteres</span>
    </div>`,
})
export class EditorTextoComponent {
  readonly valor = input.required<string>();
  readonly titulo = input.required<string>();
  readonly mudou = output<string>();
  private readonly ed = viewChild.required<ElementRef<HTMLDivElement>>('ed');
  protected readonly semNegrito = semNegrito;

  constructor() {
    // só reescreve o conteúdo quando ele diverge do valor (preserva o cursor durante a digitação)
    effect(() => {
      const v = this.valor(), el = this.ed().nativeElement;
      if (html2mk(el) !== v) el.innerHTML = mk2html(v);
    });
  }
  digitou(): void { this.mudou.emit(html2mk(this.ed().nativeElement)); }
  colar(e: ClipboardEvent): void {
    e.preventDefault();
    const t = e.clipboardData?.getData('text/plain') || '';
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    const r = sel.getRangeAt(0);
    r.deleteContents();
    r.insertNode(document.createTextNode(t));
    r.collapse(false);
    sel.removeAllRanges(); sel.addRange(r);
    this.digitou();
  }
}
