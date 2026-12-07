import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import * as Nucleo from './core/soapp-core';
// o núcleo clínico não é tipado (porta fiel do original); tratado como any
const C: any = Nucleo;
import { ConsultaStore, ChaveTexto } from './consulta.store';
import { EditorTextoComponent, mk2html, semNegrito } from './texto-corrido/editor-texto.component';
import { linhasDoPdf } from './exames/leitor-pdf';
import { SecaoVista } from './core/visao';
import { AtualizacaoService } from './atualizacao.service';
import { SessaoService } from './sessao.service';
import { LogoComponent } from './logo.component';

const ICO: Record<string, string> = { tipo: '🗂️', cadastro: '🪪', cidadao: '👤', seguim: '🔁', saude: '❤️‍🩹', comorb: '🩺', neuro: '🧠', estilo: '🏃', medidas: '📏', gestsub: '🤰', nutsub: '🥗', nutobj: '🥗', obst1t: '🤰', exames: '🧪', fisico: '🔍', cardio: '❤️', resp: '🫁', abdome: '🫃', diabetes: '🩸', risco: '🫀', acomp: '💊', rotina: '📅', metas: '🎯' };
const OK_VALUES: string[] = [...C.CB_OPTS.concat(C.CP_OPTS).filter((o: any) => /Sem alerta/.test(o.v)).map((o: any) => o.v), C.CP_IDOSO[0], C.PE_RISCO[0], 'Não', '< 0,5', 'Mulher: Sem risco aumentado (< 80 cm)', 'Homem: Sem risco aumentado (< 94 cm)'];
const SEM_FUTURO = ['dnasc', 'tfg_data', 'lab_data', 'dum', 'dparto'];
const DATAS: string[] = ['data_aval', 'lab_data'];
C.SECTIONS.forEach((s: any) => s.items.forEach((it: any) => it.parts.forEach(function walk(p: any) {
  if (p.t === 'date' && !DATAS.includes(p.id)) DATAS.push(p.id);
  (p.opts || []).forEach((o: any) => { if (o && o.sub) walk(o.sub); });
})));
const FORM_TXT: Record<string, [string, string]> = {
  eSB: ['🦷 Formulário Específico da eSB (Saúde Bucal)', 'As perguntas específicas da Saúde Bucal ainda não foram definidas neste roteiro. Quando forem incluídas, aparecerão aqui.'],
  APS: ['🩺 Formulário Específico da Atenção Primária à Saúde (Evolução Clínica)', 'As perguntas específicas da Evolução Clínica ainda não foram definidas neste roteiro. Quando forem incluídas, aparecerão aqui.'],
  eMulti: ['🤝 Formulário Específico da eMulti (Atendimento Compartilhado)', 'As perguntas específicas do Atendimento Compartilhado da eMulti ainda não foram definidas neste roteiro. Quando forem incluídas, aparecerão aqui.'],
};
const TEXTO_NOME: Record<ChaveTexto, string> = { cid: 'Antecedentes: Cidadão', subj: 'Subjetivo', obj: 'Objetivo', aval: 'Avaliação', plan: 'Plano' };

const DISP: Record<string, string> = { 'Articulações: Dores': 'Dores Articulares', 'Boca / Garganta: Sensação de Queimação': 'Sensação de Queimação na Boca', 'Cabelos: Secos e Quebradiços': 'Cabelos Secos e Quebradiços', 'Dentes: Frágeis': 'Dentes Frágeis', 'Gengivas: Inflamadas e Doloridas': 'Gengivas Inflamadas e Doloridas', 'Gengivas: Sangramento': 'Sangramento Gengival', 'Nariz: Sangramento': 'Sangramento Nasal', 'Intestino: Preso': 'Intestino Preso', 'Lábios: Grossos, Vermelhos, Doloridos': 'Lábios Grossos, Vermelhos, Doloridos', 'Lábios: Secos, Quebradiços, Rachados': 'Lábios Secos, Quebradiços, Rachados', 'Língua: Ardência': 'Língua com Ardência', 'Língua: Pálida e Lisa': 'Língua Pálida e Lisa', 'Língua: Rachadura': 'Língua com Rachadura', 'Língua: Vermelha, Lisa e Dolorida': 'Língua Vermelha, Lisa e Dolorida', 'Neuro-Muscular: Atrofia': 'Atrofia Muscular', 'Olhos: Queimação / Irritação / Coceira': 'Olhos com Queimação/Irritação/Coceira', 'Olhos: Secos': 'Olhos Secos', 'Olhos: Vermelhidão': 'Olhos com Vermelhidão', 'Pele: Oleosidade': 'Pele Oleosa', 'Pele: Seca/Descamação/Seborreia': 'Pele Seca/Descamação/Seborreia', 'Unhas: Frágeis, Quebradiças': 'Unhas Frágeis, Quebradiças', 'Unhas: Frágeis, Quebradiças e com Manchas': 'Unhas Frágeis, Quebradiças e com Manchas', 'Unhas: Grossas e Espessas': 'Unhas Grossas e Espessas', 'Unhas: Pequenas com Estrias': 'Unhas Pequenas com Estrias' };

interface Opcao { v: string; text: string; pre?: string; sub?: any }

@Component({
  selector: 'app-soapp',
  imports: [NgTemplateOutlet, EditorTextoComponent, LogoComponent],
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:beforeunload)': 'aoSair($event)' },
})
export class AppComponent {
  protected readonly s = inject(ConsultaStore);
  protected readonly C: any = C;
  protected readonly partDataAval = C.D('data_aval');
  protected readonly partLabData = C.D('lab_data');
  protected readonly soap: [ChaveTexto, string, string][] = [['subj', 'S', 'Subjetivo'], ['obj', 'O', 'Objetivo'], ['aval', 'A', 'Avaliação (sugestão)'], ['plan', 'P', 'Plano (sugestão)']];
  protected readonly foco = signal('');
  protected readonly toastMsg = signal<{ t: string; err: boolean } | null>(null);
  protected readonly armado = signal(false);
  protected readonly labStatus = signal<{ t: string; cls: string }>({ t: '', cls: '' });
  protected readonly arrastando = signal(false);
  protected readonly gerando = signal(false);
  private toastT: any; private armT: any;
  protected readonly atualizacao = inject(AtualizacaoService);

  /** Há algo preenchido além da data da avaliação (que já vem preenchida). */
  protected readonly temDados = computed(() => Object.keys(this.s.raw()).some((k) => k !== 'data_aval'));

  protected readonly sessao = inject(SessaoService);
  protected readonly saindo = signal(false);
  private sairT: any;
  /** Sair pede um segundo toque; ao sair, o formulário é apagado (outra pessoa pode entrar depois). */
  sair(): void {
    if (!this.saindo()) { this.saindo.set(true); clearTimeout(this.sairT); this.sairT = setTimeout(() => this.saindo.set(false), 4000); return; }
    clearTimeout(this.sairT);
    this.s.limpar();
    this.sessao.sair();
  }

  /** Pede confirmação ao fechar ou recarregar a página com dados preenchidos (nada é salvo). */
  aoSair(e: BeforeUnloadEvent): void {
    if (!this.temDados() || this.atualizacao.recarregando) return;
    e.preventDefault();
    e.returnValue = ''; // navegadores mais antigos exigem returnValue
  }

  /* ---------- visibilidade geral ---------- */
  protected readonly esb = computed(() => { const f = this.s.d().formulario; return !!f && f !== 'eSF'; });
  protected readonly nut = computed(() => C.isNutAPS(this.s.d()));
  protected readonly cond = computed(() => C.condOn(this.s.d()));
  protected readonly mostrarSoap = computed(() => (!this.esb() && (this.cond() || this.s.t1())) || this.nut());
  protected readonly antAberto = computed(() => !!this.s.raw().ant_open);
  protected readonly navItens = computed(() => {
    const vistos = new Set<string>(), out: { label: string; alvo: string }[] = [];
    this.s.visao().forEach((v) => {
      const label = v.sec.nav as string;
      if (!label || vistos.has(label)) return;
      vistos.add(label);
      out.push({ label, alvo: v.sec.group === 'Antecedentes' && !this.antAberto() ? 'antBanner' : 'sec-' + v.key });
    });
    if (this.mostrarSoap()) out.push({ label: 'Texto corrido', alvo: 'sec-texto' });
    else if (this.antAberto()) out.push({ label: 'Texto corrido', alvo: 'sec-texto-ant' });
    return out;
  });
  protected readonly segQ = computed(() => this.s.seg().queixas.map((q, i) => ({ nome: q.replace(/^[^:]+:\s*/, ''), part: C.S('segq_' + i, ['Persiste', 'Melhorou parcialmente', 'Cessou']) })));
  protected readonly segM = computed(() => this.s.seg().metas.map((m: string, i: number) => ({ nome: m, part: C.S('segm_' + i, ['Cumpriu', 'Cumpriu parcialmente', 'Não cumpriu']) })));
  protected readonly formTxt = computed(() => FORM_TXT[this.s.d().formulario] || null);
  protected readonly antMsg = computed(() => {
    const d = this.s.d();
    return 'Dados sociais e condições de saúde do paciente entrevistado (' + C.ANT_TITLES.filter((t: string) => !(d.genero === 'Masculino' && /Ginecol|Obst/.test(t))).join(' · ') + '). ' +
      (this.antAberto() ? 'Chave ativada: desative para ocultar; o que foi preenchido é mantido, mas só aparece no texto e no PDF enquanto estiver ativada.' : 'Ative a chave para exibir e preencher.');
  });
  protected readonly dbBadge = computed(() => {
    const d = this.s.d(); const dm = (d.dia && d.dia !== 'Não');
    return { on: !!dm, t: d.dia === 'Não' ? 'Desativado: o diagnóstico de DIA é "Não"' : dm ? 'Diabetes sinalizado: preencher esta parte' : 'Diabetes não sinalizado na Identificação do Paciente' };
  });

  ico(id: string): string { return ICO[id] || '•'; }
  temDiabetes(secId: string): boolean { return !!C.SECTIONS.find((x: any) => x.id === secId)?.diabetes; }

  /* ---------- opções ---------- */
  opcoes(p: any): Opcao[] { return this.opcoesDe(p, p.opts || []); }
  /** Opções agrupadas (exceto queixas) aparecem numa lista única, em ordem alfabética. */
  opcoesAgrupadas(p: any): Opcao[] {
    return this.opcoes(p).map((o) => ({ ...o, text: DISP[o.v] || o.text })).sort((x, y) => x.text.localeCompare(y.text, 'pt-BR', { sensitivity: 'base' }));
  }
  opcoesDe(p: any, lista: any[]): Opcao[] {
    const d = this.s.d(), f = d.formulario && d.formulario !== 'eSF' ? d.formulario : 'eSF';
    return (lista || []).filter((o: any) => typeof o === 'string' || ((!o.forms || o.forms.includes(f)) && (!o.gen || !d.genero || o.gen === d.genero)))
      .map((o: any) => (typeof o === 'string' ? { v: o, text: o } : { v: o.v, text: o.label || o.v, pre: o.pre, sub: o.sub }));
  }
  sel(id: string, v: string): boolean { const x = this.s.valor(id); return Array.isArray(x) ? x.includes(v) : x === v; }
  chipCls(p: any, v: string): string {
    const auto = p.auto || this.s.travado(p.id);
    let c = 'chip ' + p.t + (auto ? ' auto' : '');
    if (p.auto && OK_VALUES.includes(v)) c += ' okk';
    if (p.id === 'ganho_cls') c += v === 'Adequado' ? ' okk' : ' bad';
    return c;
  }
  tipoTitulo(t: string): string { return t.split(' (')[0]; }
  tipoResto(t: string): string { return t.slice(t.split(' (')[0].length); }
  clicar(e: Event, p: any, v: string): void {
    if (p.auto || this.s.travado(p.id)) { e.preventDefault(); return; }
    this.s.alternar(p, v);
  }

  /* ---------- campos ---------- */
  numInput(e: Event, p: any): void {
    const el = e.target as HTMLInputElement;
    let v = el.value.replace(/[^0-9.,]/g, '');
    if (p.mask === 'dec1') {
      const dg = v.replace(/\D/g, '').slice(0, 2);
      v = dg.length > 1 ? dg[0] + '.' + dg[1] : (dg.length === 1 && /[.,]/.test(v) && v.search(/[.,]/) > 0 ? dg + '.' : dg);
    } else {
      const first = v.search(/[.,]/);
      if (first >= 0) v = v.slice(0, first + 1) + v.slice(first + 1).replace(/[.,]/g, '');
    }
    el.value = v;
    this.s.alterar((d) => { d[p.id] = v; if (p.id === 'tfg') delete d.lab_tfgalt; });
    if (p.next && v.replace(/\D/g, '').length >= 2) {
      const nx = document.querySelector<HTMLInputElement>('input[data-id="' + p.next + '"]');
      if (nx) { nx.focus(); nx.select(); }
    }
  }
  textoInput(e: Event, p: any): void {
    const el = e.target as HTMLInputElement | HTMLTextAreaElement;
    let v = el.value;
    if (p.my) { const dg = v.replace(/\D/g, '').slice(0, 6); v = dg.length > 2 ? dg.slice(0, 2) + '/' + dg.slice(2) : dg; el.value = v; }
    else if (p.title) { const pos = el.selectionStart; v = C.tcText(v); if (v !== el.value) { el.value = v; el.setSelectionRange(pos, pos); } }
    else if (p.upper) { const pos = el.selectionStart; v = v.toLocaleUpperCase('pt-BR'); if (v !== el.value) { el.value = v; el.setSelectionRange(pos, pos); } }
    else if (p.initials) { v = Array.from(v).filter((ch) => /\p{L}/u.test(ch)).slice(0, 12).map((ch) => ch.toLocaleUpperCase('pt-BR')).join('.'); el.value = v; }
    this.s.alterar((d) => {
      d[p.id] = v;
      if (p.initials) { if (v) d.nome_ed = true; else delete d.nome_ed; }
      if (p.id === 'nome_completo' && !d.nome_ed) {
        const ini = String(v || '').split(/\s+/).filter((w) => w && !/^(d[aeo]s?|e|di|du|del)$/i.test(w)).map((w) => w.charAt(0).toLocaleUpperCase('pt-BR')).join('.');
        if (ini) d.nome = ini; else delete d.nome;
      }
    });
  }
  dataInput(e: Event, id: string): void {
    const el = e.target as HTMLInputElement;
    const dg = el.value.replace(/\D/g, '').slice(0, 8);
    let v = dg.slice(0, 2);
    if (dg.length > 2) v += '/' + dg.slice(2, 4);
    if (dg.length > 4) v += '/' + dg.slice(4);
    el.value = v;
    this.s.set(id, v);
  }
  dataPick(e: Event, id: string): void {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((e.target as HTMLInputElement).value);
    if (m) this.s.set(id, m[3] + '/' + m[2] + '/' + m[1]);
  }
  abrirCalendario(e: Event): void { try { (e.target as any).showPicker(); } catch { /* o navegador abre sozinho */ } }
  iso(id: string): string {
    const dt = C.parseDate(this.s.raw()[id] || '');
    return dt ? dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0') : '';
  }
  hojeIso(): string { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); }
  erroData(id: string, ignorarFoco = false): string {
    const s = this.s.raw()[id] || '';
    const st = C.dateState(s);
    if (st === 'invalid') return 'Data inexistente. Confira dia, mês e ano.';
    if (st === 'ok' && SEM_FUTURO.includes(id) && C.parseDate(s) > new Date()) return 'A data não pode ser futura.';
    if (st === 'incomplete' && (ignorarFoco || this.foco() !== id)) return 'Data incompleta. Use o formato dd/mm/aaaa.';
    return '';
  }

  /* ---------- listas ---------- */
  listaVisivel(id: string): boolean { return C.listOn(id, this.s.d()); }
  linhas(id: string): string[] { const a = this.s.raw()[id]; return Array.isArray(a) && a.length ? a : ['']; }
  ano(id: string, i: number): string { return ((this.s.raw()[id + '_ano'] || [])[i]) || ''; }
  listaInput(e: Event, id: string, i: number): void {
    const el = e.target as HTMLInputElement; let v = el.value; const pos = el.selectionStart;
    if (C.TC_LISTS.includes(id)) v = C.tcText(v);
    if (C.TC_FIRST.includes(id) && v) v = v[0].toLocaleUpperCase('pt-BR') + v.slice(1);
    if (v !== el.value) { el.value = v; el.setSelectionRange(pos, pos); }
    this.s.alterar((d) => { const a = [...this.linhas(id)]; a[i] = v; d[id] = a; });
  }
  anoInput(e: Event, id: string, i: number): void {
    const el = e.target as HTMLInputElement; const v = el.value.replace(/\D/g, '').slice(0, 4); el.value = v;
    this.s.alterar((d) => { const a = [...(d[id + '_ano'] || [])]; a[i] = v; d[id + '_ano'] = a; });
  }
  listaAdd(id: string): void {
    this.s.alterar((d) => { d[id] = [...this.linhas(id), '']; });
    setTimeout(() => { const ins = document.querySelectorAll<HTMLInputElement>('[data-lista="' + id + '"] input[data-lidx]'); ins[ins.length - 1]?.focus(); });
  }
  listaDel(id: string, i: number): void {
    this.s.alterar((d) => {
      const a = [...this.linhas(id)]; a.splice(i, 1); d[id] = a.length ? a : [''];
      if (Array.isArray(d[id + '_ano'])) { const y = [...d[id + '_ano']]; y.splice(i, 1); d[id + '_ano'] = y; }
    });
  }

  /* ---------- notas e marcações ---------- */
  nota(key: string): string { return (this.s.c().notes || {})[key] || ''; }
  notaCls(key: string): string {
    const t = this.nota(key), d = this.s.d();
    let c = 'note';
    if (/Informe|Encaminhar|Aplicar|Vencido|Nunca realizado|PA ≥|atrasado|SpO₂ abaixo/.test(t)) c += ' warn';
    if (key === 'ganhoTxt' && d.ganho_cls) c += d.ganho_cls === 'Adequado' ? ' gok' : ' gbad';
    return c;
  }
  mflag(k: string): string {
    const d = this.s.d(), fm = (v: any) => String(v).replace('.', ',');
    if (k === 'pa') return (C.toNum(d.pa_s) > 0 && C.toNum(d.pa_d) > 0) ? 'PA medida: ' + d.pa_s + ' x ' + d.pa_d + ' mmHg' : '';
    if (k === 'hba1c') return C.toNum(d.lab_hba1c) > 0 ? 'HbA1c medida: ' + fm(d.lab_hba1c) + '%' : '';
    if (k === 'peso') return C.toNum(d.peso) > 0 ? 'Peso medido: ' + fm(d.peso) + ' kg' + (C.toNum(d.imc) > 0 ? ' (IMC ' + fm(d.imc) + ' kg/m²)' : '') : '';
    if (k === 'ativ') return d.exercicio ? 'Atividade atual: ' + (/^Não/.test(d.exercicio) ? 'não pratica' : (/^Sim, de vez/.test(d.exercicio) ? 'de vez em quando' : 'regularmente') + (C.toNum(d.exerc_freq) > 0 ? ', ' + fm(d.exerc_freq) + 'x por semana' : '')) : '';
    return '';
  }
  metaFlag(label: string): string {
    const m = C.META.find((x: any) => x.label === label);
    const a = m ? C.metaMark(m, this.s.d(), this.s.c()) : [];
    return a.length ? '● ' + a.join(' / ') : '—';
  }

  /* ---------- chaves de formulário e antecedentes ---------- */
  linhaSw(n: 1 | 2) {
    const f = this.s.d().formulario || 'eSF', r2 = f === 'APS' || f === 'eMulti';
    const [l, r, idle] = n === 1 ? ['eSF', 'eSB', r2] : ['APS', 'eMulti', !r2];
    const on = f === r;
    return { l, r, idle, on, lOn: !idle && !on, rOn: !idle && on };
  }
  setForm(nf: string): void {
    const raw = this.s.raw();
    if (nf === (raw.formulario || 'eSF')) return;
    const k = C.tipoKey(raw.tipo_consulta);
    this.s.alterar((d) => {
      d.formulario = nf;
      if (k) { const m = C.TIPO[k][nf]; if (m) d.tipo_consulta = m; else { delete d.tipo_consulta; delete d.dparto; } }
    });
  }
  trocarSw(n: 1 | 2): void {
    const x = this.linhaSw(n), atual = this.s.d().formulario || 'eSF';
    this.setForm(atual === x.l ? x.r : atual === x.r ? x.l : x.l);
  }
  alternarAnt(): void {
    const abrir = !this.antAberto();
    this.s.alterar((d) => { if (abrir) d.ant_open = true; else delete d.ant_open; });
    if (abrir) setTimeout(() => document.querySelector('[data-ant-card]')?.scrollIntoView({ block: 'start' }));
  }
  ir(alvo: string): void { document.getElementById(alvo)?.scrollIntoView({ block: 'start' }); }

  /* ---------- exames ---------- */
  alternarLabsAll(): void { this.s.alterar((d) => { if (d.labsAll) delete d.labsAll; else d.labsAll = true; }); }
  removerExtra(i: number): void { this.s.alterar((d) => { const a = [...(d.lab_extra || [])]; a.splice(i, 1); d.lab_extra = a; }); }
  arquivosEscolhidos(e: Event): void {
    const inp = e.target as HTMLInputElement; const fl = Array.from(inp.files || []); inp.value = '';
    if (fl.length) this.importarExames(fl);
  }
  soltar(e: DragEvent): void {
    e.preventDefault(); this.arrastando.set(false);
    const fl = Array.from(e.dataTransfer?.files || []).filter((f) => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name));
    if (fl.length) this.importarExames(fl);
  }
  async importarExames(files: File[]): Promise<void> {
    this.labStatus.set({ t: 'Lendo o PDF…', cls: '' });
    let filled = 0, any = false, scanned = 0; const notes: string[] = [];
    const dnum = (x: string) => { const d = C.parseDate(x); return d ? d.getTime() : 0; };
    try {
      for (const f of files) {
        const lines = await linhasDoPdf(f);
        if (lines.join('').trim().length < 30) { scanned++; continue; }
        any = true;
        this.s.alterar((data) => {
          const r = C.parseLabs(lines, data.etnia ? data.etnia === 'Preta' : null);
          const oldD = data.lab_data ? dnum(data.lab_data) : 0, newD = r.date ? dnum(r.date) : 0;
          if (newD && oldD && newD < oldD) notes.push('Este PDF é de ' + r.date + ', anterior à coleta já lida (' + data.lab_data + '): só campos vazios foram preenchidos.');
          else if (newD && oldD && newD > oldD) {
            C.LABS.forEach((l: any) => { delete data[l.id]; delete data[l.id + '_abs']; });
            C.URINA.forEach((x: any) => { delete data[x.id]; });
            delete data.lab_extra; delete data.lab_tfgalt;
          }
          const older = newD && oldD && newD < oldD;
          const put = (id: string, val: string) => { if (older && data[id]) return; data[id] = val; filled++; };
          Object.entries(r.found).forEach(([id, o]: [string, any]) => put(id, o.value));
          Object.entries(r.urine).forEach(([id, v]: [string, any]) => put(id, v));
          if (!older && r.date) data.lab_data = r.date;
          if (!data.lab_data && r.date) data.lab_data = r.date;
          if (r.alt && (r.alt.afro || r.alt.nafro)) {
            if (!older) data.lab_tfgalt = r.alt;
            notes.push('RFG: usei o valor para ' + (data.etnia === 'Preta' ? 'afro-americanos' : 'não afro-americanos') + (data.etnia ? ' (etnia informada: ' + data.etnia.toLowerCase() + ').' : '. Informe a etnia nos Antecedentes para trocar o valor, se precisar.'));
          }
          const ext = Array.isArray(data.lab_extra) ? [...data.lab_extra] : [];
          C.parseCatalog(lines).forEach((x: any) => {
            if (C.labCovered(x.name) || ext.some((e: any) => e.code === x.code)) return;
            ext.push({ code: x.code, name: x.name, res: x.res }); filled++;
          });
          data.lab_extra = ext;
        });
      }
      if (scanned && !any) this.labStatus.set({ cls: 'err', t: 'Este PDF parece ser imagem escaneada e não tem texto para ler. Digite os valores abaixo.' });
      else if (!filled) this.labStatus.set({ cls: 'err', t: 'Não encontrei resultados reconhecidos neste PDF. Digite os valores abaixo.' });
      else this.labStatus.set({ cls: 'ok', t: filled + ' resultado(s) preenchido(s). Confira os valores abaixo antes de gerar o documento.' + (scanned ? ' ' + scanned + ' arquivo(s) sem texto foram ignorados.' : '') + ' ' + notes.join(' ') });
    } catch (err: any) {
      this.labStatus.set({ cls: 'err', t: 'Não consegui ler o PDF (' + (err?.message || 'erro') + '). Digite os valores abaixo.' });
    }
  }

  /* ---------- texto corrido ---------- */
  texto(k: string): string { return this.s.textos()[k as ChaveTexto] || ''; }
  textoMudou(k: ChaveTexto, v: string): void { this.s.alterar((d) => { d['ed_' + k] = true; d['txt_' + k] = v; }); }
  restaurar(k: ChaveTexto): void { this.s.alterar((d) => { delete d['ed_' + k]; delete d['txt_' + k]; }); this.toast('Texto automático restaurado.'); }
  async copiar(k: ChaveTexto): Promise<void> {
    const mk = this.s.textos()[k] || '';
    if (!mk.trim()) { this.toast('Ainda não há texto para copiar. Preencha o formulário.', true); return; }
    let ok = false;
    try {
      if ((window as any).ClipboardItem && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([mk2html(mk)], { type: 'text/html' }), 'text/plain': new Blob([semNegrito(mk)], { type: 'text/plain' }) })]);
        ok = true;
      }
    } catch { /* tenta outro método */ }
    if (!ok) { try { await navigator.clipboard.writeText(semNegrito(mk)); ok = true; } catch { /* sem permissão */ } }
    this.toast(ok ? 'Texto copiado: ' + TEXTO_NOME[k] + '.' : 'Não consegui copiar sozinho. Selecione o texto e use Copiar do seu aparelho.', !ok);
  }

  /* ---------- PDF, limpar, aviso ---------- */
  async gerarPdf(): Promise<void> {
    const ruim = DATAS.find((id) => this.erroData(id, true));
    if (ruim) {
      document.querySelector<HTMLInputElement>('input[data-id="' + ruim + '"]')?.focus();
      this.toast('Corrija a data destacada antes de gerar o documento.', true); return;
    }
    const d = this.s.d();
    if (!(d.nome || '').trim()) {
      const el = document.querySelector<HTMLInputElement>('input[data-id="nome_completo"]');
      el?.scrollIntoView({ block: 'center' }); el?.focus();
      this.toast('Informe o nome do paciente para gerar o documento.', true); return;
    }
    this.gerando.set(true);
    try {
      const bytes: Uint8Array = C.PDFGEN.build(d, this.s.c(), C.SECTIONS);
      const nome = String(d.nome || 'paciente').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'paciente';
      const dt = (d.data_aval || '').replace(/\//g, '-');
      const arq = 'Roteiro_de_Consulta_' + nome + (dt ? '_' + dt : '') + '.pdf';
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      const a = document.createElement('a'); a.href = url; a.download = arq;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      this.toast('PDF gerado: ' + arq);
    } catch (err: any) {
      this.toast('Erro ao montar o PDF: ' + (err?.message || err), true);
    } finally { this.gerando.set(false); }
  }
  limpar(): void {
    if (!this.armado()) { this.armado.set(true); clearTimeout(this.armT); this.armT = setTimeout(() => this.armado.set(false), 4000); return; }
    clearTimeout(this.armT); this.armado.set(false);
    this.s.limpar(); this.labStatus.set({ t: '', cls: '' });
    window.scrollTo({ top: 0 }); this.toast('Formulário limpo.');
  }
  toast(t: string, err = false): void {
    this.toastMsg.set({ t, err }); clearTimeout(this.toastT);
    this.toastT = setTimeout(() => this.toastMsg.set(null), err ? 6000 : 4200);
  }
  trackSec(_: number, v: SecaoVista) { return v.key; }
}
