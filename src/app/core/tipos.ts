/* Tipos do esquema do questionário: o contrato entre o núcleo clínico e a tela. */

/** Respostas da consulta, por id do campo (texto, lista de opções marcadas, listas livres...).
    Ainda livre (any): o núcleo acessa ~200 campos por nome; tipar campo a campo vem com a tipagem do núcleo. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Dados = any;

/** Opção de escolha: texto simples ou objeto com rótulo, subpergunta e filtros. */
export type Opcao = string | OpcaoObj;
export interface OpcaoObj {
  v: string;
  label?: string;
  /** subpergunta que aparece quando a opção é marcada */
  sub?: Parte;
  /** só aparece para este gênero */
  gen?: 'Masculino' | 'Feminino';
  /** só aparece nestes formulários (eSF, eSB, APS, eMulti) */
  forms?: string[];
  /** prefixo em negrito (ex.: "Mulher:") quando o gênero ainda não foi informado */
  pre?: string;
  /** grupo de origem (opções agrupadas, ex.: "Pele") */
  group?: string;
}

export interface GrupoOpcoes { title: string; opts: Opcao[]; icon?: string; norm?: OpcaoObj[] }

interface ParteBase {
  id?: string;
  label?: string;
  /** preenchido pelo cálculo; não editável */
  auto?: boolean;
  hint?: string;
}
export interface ParteEscolha extends ParteBase {
  t: 'single' | 'multi';
  id: string;
  opts: Opcao[];
  /** opção que desmarca as demais (ex.: "Nenhum") */
  excl?: string;
  inline?: boolean;
  groups?: GrupoOpcoes[];
  metaTbl?: boolean;
}
export interface ParteNumero extends ParteBase {
  t: 'num';
  id: string;
  unit?: string;
  w?: 'xs' | 'sm' | 'md' | 'xl';
  mask?: 'dec1';
  /** id do campo que recebe o foco depois de 2 dígitos */
  next?: string;
}
export interface ParteData extends ParteBase { t: 'date'; id: string; birth?: boolean }
export interface ParteTexto extends ParteBase {
  t: 'text';
  id: string;
  long?: boolean;
  w?: string;
  ph?: string;
  /** capitaliza como título */
  title?: boolean;
  /** tudo em maiúsculas */
  upper?: boolean;
  /** só iniciais (N.O.M.E) */
  initials?: boolean;
  /** mês/ano (mm/aaaa) */
  my?: boolean;
}
export interface ParteLista extends ParteBase { t: 'list'; id: string; add?: string; item?: string; year?: boolean }
export interface ParteNota { t: 'note'; key: string; id?: undefined }
export interface ParteSeparador { t: 'sep'; text: string; id?: undefined }
export type Parte = ParteEscolha | ParteNumero | ParteData | ParteTexto | ParteLista | ParteNota | ParteSeparador;

/** Uma pergunta do formulário (número, rótulo e as partes que a compõem). */
export interface Item {
  n: string;
  label: string;
  parts: Parte[];
  desc?: string;
  /** subtítulos exibidos antes do item */
  head?: string;
  head2?: string;
  /** marcador de medida exibido ao lado do rótulo (pa, hba1c, peso, ativ) */
  mflag?: string;
  /** item visível mas desativado (respostas ignoradas) */
  off?: (d: Dados) => boolean;
  offMsg?: string;
  /** item escondido (respostas ignoradas) */
  hideIf?: (d: Dados) => boolean;
  /** marcadores usados na reorganização do 1º trimestre da gestação */
  dumItem?: boolean;
  t1?: boolean;
}

/** Uma seção (cartão) do formulário. */
export interface Secao {
  id: string;
  group: string;
  title: string;
  nav?: string;
  groupTitle?: string;
  groupNote?: string;
  items: Item[];
  /** seção de exames laboratoriais (lista só os resultados preenchidos) */
  labs?: boolean;
  onlyFilled?: boolean;
  diabetes?: boolean;
}
