import { Injectable, computed, signal } from '@angular/core';
import * as Nucleo from './core/soapp-core';
// o núcleo clínico não é tipado (porta fiel do original); tratado como any
const C: any = Nucleo;
import { Dados, efetivo, semMarcas } from './core/estado';
import { montarVisao, seguimento } from './core/visao';

export type ChaveTexto = 'cid' | 'subj' | 'obj' | 'aval' | 'plan';
export const DERIVADOS = ['hba1c', 'trig', 'hdl', 'colest_h'];

/** Estado da consulta. Nada é enviado nem gravado: tudo vive na memória desta aba. */
@Injectable({ providedIn: 'root' })
export class ConsultaStore {
  readonly raw = signal<Dados>(this.inicial());
  private readonly ef = computed(() => efetivo(this.raw()));
  readonly d = computed(() => this.ef().d);
  readonly c = computed(() => this.ef().c);
  readonly seg = computed(() => seguimento(this.d()));
  readonly visao = computed(() => montarVisao(this.raw(), this.d(), this.c(), this.seg()));
  readonly t1 = computed(() => C.tri1(this.d()));
  readonly perfis = computed(() => C.perfisAtivos(this.d(), this.c()));

  readonly textosAuto = computed(() => {
    const d = this.d(), c = this.c();
    const n = C.narrative(d, c), a = C.assess(d, c);
    return { cid: n.cidadao, subj: n.subjetivo, obj: n.objetivo, aval: semMarcas(a.avaliacao), plan: semMarcas(a.plano) } as Record<ChaveTexto, string>;
  });
  readonly textos = computed(() => {
    const r = this.raw(), a = this.textosAuto();
    const o = {} as Record<ChaveTexto, string>;
    (Object.keys(a) as ChaveTexto[]).forEach((k) => { o[k] = r['ed_' + k] ? (r['txt_' + k] || '') : a[k]; });
    return o;
  });

  private inicial(): Dados { return { data_aval: C.fmtDate(new Date()) }; }

  /** Valor exibido: campos automáticos e derivados vêm do estado efetivo. */
  valor(id: string): any {
    if (C.AUTO_IDS.includes(id)) return this.d()[id];
    if (DERIVADOS.includes(id) && this.c().derive?.[id]) return this.d()[id];
    return this.raw()[id];
  }
  travado(id: string): boolean { return DERIVADOS.includes(id) && !!this.c().derive?.[id]; }

  alterar(fn: (d: Dados) => void): void {
    const n: Dados = { ...this.raw() };
    const segAntes = n.seg_texto || '';
    fn(n);
    Object.keys(n).forEach((k) => { const v = n[k]; if (v === '' || v === undefined || v === null || (Array.isArray(v) && !v.length && !/_lista(_ano)?$/.test(k))) delete n[k]; });
    if ((n.seg_texto || '') !== segAntes) Object.keys(n).forEach((k) => { if (/^(segq|segm)_/.test(k)) delete n[k]; });
    this.raw.set(n);
  }
  set(id: string, v: any): void { this.alterar((d) => { d[id] = v; }); }

  /** Marca/desmarca uma opção (escolha única pode ser desmarcada clicando de novo). */
  alternar(part: any, v: string): void {
    this.alterar((d) => {
      if (part.t === 'single') { d[part.id] = d[part.id] === v ? '' : v; return; }
      const set = new Set<string>(Array.isArray(d[part.id]) ? d[part.id] : []);
      if (set.has(v)) set.delete(v); else {
        set.add(v);
        if (part.excl) { if (v === part.excl) { set.clear(); set.add(v); } else set.delete(part.excl); }
      }
      d[part.id] = Array.from(set);
    });
  }

  limpar(): void { this.raw.set(this.inicial()); }
}
