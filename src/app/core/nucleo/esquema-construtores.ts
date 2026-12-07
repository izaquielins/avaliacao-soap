/* Construtores do esquema do questionário (S, M, N, D, T, I...).
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */
import type { GrupoOpcoes, Item, Opcao, OpcaoObj, Parte, ParteData, ParteEscolha, ParteNota, ParteNumero, ParteSeparador, ParteTexto } from '../tipos';

/** Lista de opções [valor, rótulo] -> opções com rótulo próprio. */
const OL = (a: [string, string][]): OpcaoObj[] => a.map(([v, label]) => ({ v, label }));
/** Escolha única. */
const S = (id: string, opts: Opcao[], o?: Partial<ParteEscolha>): ParteEscolha => Object.assign({ t: 'single' as const, id, opts }, o);
/** Escolha múltipla. */
const M = (id: string, opts: Opcao[], o?: Partial<ParteEscolha>): ParteEscolha => Object.assign({ t: 'multi' as const, id, opts }, o);
const T = (id: string, o?: Partial<ParteTexto>): ParteTexto => Object.assign({ t: 'text' as const, id }, o);
const N = (id: string, o?: Partial<ParteNumero>): ParteNumero => Object.assign({ t: 'num' as const, id }, o);
const D = (id: string, o?: Partial<ParteData>): ParteData => Object.assign({ t: 'date' as const, id }, o);
const NOTE = (key: string): ParteNota => ({ t: 'note', key });
const SEP = (text: string): ParteSeparador => ({ t: 'sep', text });
/** Item (pergunta): número, rótulo e partes. */
const I = (n: string, label: string, ...parts: Parte[]): Item => ({ n, label, parts });
/** Grupo de opções com título (ex.: queixas por região do corpo). */
const G = (title: string, opts: Opcao[], icon?: string): GrupoOpcoes => ({ title, opts, icon });
/** Listas livres da gestante com iniciais maiúsculas (registradas pelo esquema; também entram em TC_LISTS). */
const TC_LISTS_GS: string[] = [];

/** Marcação "Já na meta desejável" das metas pactuadas (id da meta + '_ok'). */
const META_OK = (meta: string): ParteEscolha => M(meta + '_ok', ['Já na meta desejável']);
export { OL, S, M, T, N, D, NOTE, SEP, I, G, META_OK, TC_LISTS_GS };
