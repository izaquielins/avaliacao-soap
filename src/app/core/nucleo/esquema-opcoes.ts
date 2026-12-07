/* Exames laboratoriais, urina e opções de classificação (CB, CP, CA, pé, PHQ).
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */
import type { ParteTexto } from '../tipos';
import { OL, T } from './esquema-construtores';

/** Exame laboratorial reconhecido no laudo e exibido na seção de exames. */
export interface Exame {
  id: string; name: string; unit: string; nar: string; dateId?: string;
  /** também tem valor absoluto, no campo <id>_abs (leucograma: % e /mm³) */
  abs?: boolean;
}

const LABS: Exame[] = [
  { id: 'lab_glic', name: 'Glicose em Jejum', unit: 'mg/dL', nar: 'glicose em jejum' },
  { id: 'lab_hba1c', name: 'Hemoglobina Glicada (HbA1c)', unit: '%', nar: 'HbA1c' },
  { id: 'colest', name: 'Colesterol Total', unit: 'mg/dL', nar: 'colesterol total' },
  { id: 'lab_hdl', name: 'Colesterol HDL', unit: 'mg/dL', nar: 'HDL' },
  { id: 'lab_ldl', name: 'Colesterol LDL', unit: 'mg/dL', nar: 'LDL' },
  { id: 'lab_trig', name: 'Triglicerídeos', unit: 'mg/dL', nar: 'triglicerídeos' },
  { id: 'creat', name: 'Creatinina', unit: 'mg/dL', nar: 'creatinina' },
  { id: 'tfg', name: 'TFG Estimada', unit: 'mL/min/1,73 m²', nar: 'TFG estimada' },
  { id: 'lab_ureia', name: 'Ureia', unit: 'mg/dL', nar: 'ureia' },
  { id: 'lab_urico', name: 'Ácido Úrico', unit: 'mg/dL', nar: 'ácido úrico' },
  { id: 'lab_tgo', name: 'TGO (AST)', unit: 'U/L', nar: 'TGO (AST)' },
  { id: 'lab_tgp', name: 'TGP (ALT)', unit: 'U/L', nar: 'TGP (ALT)' },
  { id: 'lab_hem', name: 'Hemácias', unit: 'milhões/mm³', nar: 'hemácias' },
  { id: 'lab_hb', name: 'Hemoglobina', unit: 'g/dL', nar: 'hemoglobina' },
  { id: 'lab_ht', name: 'Hematócrito', unit: '%', nar: 'hematócrito' },
  { id: 'lab_vcm', name: 'VCM', unit: 'fL', nar: 'VCM' },
  { id: 'lab_hcm', name: 'H.C.M', unit: 'pg', nar: 'HCM' },
  { id: 'lab_chcm', name: 'C.H.C.M', unit: 'g/dL', nar: 'CHCM' },
  { id: 'lab_rdw', name: 'R.D.W', unit: '%', nar: 'RDW' },
  { id: 'lab_leuc', name: 'Leucócitos', unit: '/mm³', nar: 'leucócitos' },
  { id: 'lab_seg', name: 'Segmentados', unit: '%', abs: true, nar: 'segmentados' },
  { id: 'lab_eos', name: 'Eosinófilos', unit: '%', abs: true, nar: 'eosinófilos' },
  { id: 'lab_bas', name: 'Basófilos', unit: '%', abs: true, nar: 'basófilos' },
  { id: 'lab_linf', name: 'Linfócitos Típicos', unit: '%', abs: true, nar: 'linfócitos típicos' },
  { id: 'lab_linfrel', name: 'Linfócitos Relativos', unit: '%', nar: 'linfócitos relativos' },
  { id: 'lab_mono', name: 'Monócitos', unit: '%', abs: true, nar: 'monócitos' },
  { id: 'lab_plaq', name: 'Plaquetas', unit: '/mm³', nar: 'plaquetas' },
  { id: 'lab_tsh', name: 'TSH', unit: 'µUI/mL', nar: 'TSH' },
  { id: 'lab_ferr', name: 'Ferritina', unit: 'ng/mL', nar: 'ferritina' },
  { id: 'lab_vitd', name: 'Vitamina D (25-OH)', unit: 'ng/mL', nar: 'vitamina D (25-OH)' },
  { id: 'lab_b12', name: 'Vitamina B12', unit: 'pg/mL', nar: 'vitamina B12' },
  { id: 'lab_k', name: 'Potássio', unit: 'mEq/L', nar: 'potássio' },
  { id: 'lab_na', name: 'Sódio', unit: 'mEq/L', nar: 'sódio' },
  { id: 'lab_rac', name: 'Relação Albumina/Creatinina Urinária', unit: 'mg/g', nar: 'relação albumina/creatinina urinária' },
];
const labDateId = (l: Exame): string => l.dateId || l.id + '_d';
const URINA = [
  { id: 'u_ph', label: 'pH' }, { id: 'u_dens', label: 'Densidade' }, { id: 'u_hb', label: 'Hemoglobina' },
  { id: 'u_prot', label: 'Proteína' }, { id: 'u_glic', label: 'Glicose' }, { id: 'u_cet', label: 'Corpos cetônicos' },
  { id: 'u_uro', label: 'Urobilinogênio' }, { id: 'u_bili', label: 'Bilirrubina' }, { id: 'u_nit', label: 'Nitrito' },
  { id: 'u_est', label: 'Esterase leucocitária' }, { id: 'u_bact', label: 'Bactérias' },
];
const MY = (id: string, o?: Partial<ParteTexto>): ParteTexto => T(id, Object.assign({ my: true, w: 'sm', ph: 'mm/aaaa' }, o));
const ROT = [
  { id: 'rot_ecg', name: 'Eletrocardiograma (ECG)', lab: [] },
  { id: 'rot_creat', name: 'Creatinina / TFG', lab: ['creat', 'tfg'] },
  { id: 'rot_k', name: 'Potássio', lab: ['lab_k'] },
  { id: 'rot_urina', name: 'Urina tipo I', lab: URINA.map((u) => u.id) },
  { id: 'rot_rac', name: 'Relação albumina/creatinina urinária', lab: ['lab_rac'] },
];
const CB_OPTS = [
  { v: 'Mulher: Sem alerta (≥ 23,0 cm)', label: 'Sem Alerta (≥ 23,0 cm)', gen: 'Feminino', pre: 'Mulher: ' },
  { v: 'Mulher: Alerta (< 23,0 cm)', label: 'Alerta (< 23,0 cm)', gen: 'Feminino', pre: 'Mulher: ' },
  { v: 'Homem: Sem alerta (≥ 23,2 cm)', label: 'Sem Alerta (≥ 23,2 cm)', gen: 'Masculino', pre: 'Homem: ' },
  { v: 'Homem: Alerta (< 23,2 cm)', label: 'Alerta (< 23,2 cm)', gen: 'Masculino', pre: 'Homem: ' }
];
const CP_OPTS = [
  { v: 'Mulher: Sem alerta (≥ 33 cm)', label: 'Sem Alerta (≥ 33 cm)', gen: 'Feminino', pre: 'Mulher: ' },
  { v: 'Mulher: Alerta (< 33 cm)', label: 'Alerta (< 33 cm)', gen: 'Feminino', pre: 'Mulher: ' },
  { v: 'Homem: Sem alerta (≥ 34 cm)', label: 'Sem Alerta (≥ 34 cm)', gen: 'Masculino', pre: 'Homem: ' },
  { v: 'Homem: Alerta (< 34 cm)', label: 'Alerta (< 34 cm)', gen: 'Masculino', pre: 'Homem: ' }
];
const CP_IDOSO = ['Sem alerta (≥ 31 cm)', 'Alerta importante (< 31 cm)'];
const CA_OPTS = [
  { v: 'Mulher: Sem risco aumentado (< 80 cm)', label: 'Sem risco aumentado (< 80 cm)', gen: 'Feminino', pre: 'Mulher: ' },
  { v: 'Mulher: Risco elevado (≥ 80 cm)', label: 'Risco elevado (≥ 80 cm)', gen: 'Feminino', pre: 'Mulher: ' },
  { v: 'Mulher: Risco muito elevado (≥ 88 cm)', label: 'Risco muito elevado (≥ 88 cm)', gen: 'Feminino', pre: 'Mulher: ' },
  { v: 'Homem: Sem risco aumentado (< 94 cm)', label: 'Sem risco aumentado (< 94 cm)', gen: 'Masculino', pre: 'Homem: ' },
  { v: 'Homem: Risco elevado (≥ 94 cm)', label: 'Risco elevado (≥ 94 cm)', gen: 'Masculino', pre: 'Homem: ' },
  { v: 'Homem: Risco muito elevado (≥ 102 cm)', label: 'Risco muito elevado (≥ 102 cm)', gen: 'Masculino', pre: 'Homem: ' }
];
const PE_RISCO = ['0 — Sem neuropatia nem doença arterial', '1 — Neuropatia ou doença arterial', '2 — Combinação de neuropatia, doença arterial ou deformidade', '3 — Úlcera ou amputação prévia'];
const PHQ = OL([['Nenhuma (0)', 'Nenhum dia (0)'], ['Vários dias (1)', 'Vários dias (1)'], ['Mais da metade dos dias (2)', 'Mais da metade dos dias (2)'], ['Quase todos os dias (3)', 'Quase todos os dias (3)']]);
const SN = ['Não', 'Sim'];
const NS = ['Sim', 'Não'];
/** Entendimento das condições crônicas (item do Subjetivo). */
const COMPREENSAO = ['Entendo bem minhas condições e me sinto seguro(a) para gerenciá-las', 'Entendo, mas ainda tenho dúvidas sobre o tratamento ou como lidar com elas no dia a dia', 'Não entendo bem / Gostaria que a equipe de saúde me explicasse melhor'];
/** Classificação de risco cardiovascular (OMS/OPAS) sinalizada pelo PEC. */
const CV_PEC_OPTS = ['Baixo', 'Moderado', 'Alto', 'Muito Alto', 'Crítico', 'Sem Sinalização'];
/** Faixa de cada classe (cor c1 a c5 no painel e no PDF). */
const CV_PEC: Record<string, { label: string; key: string; range: string }> = {
  'Baixo': { label: 'Baixo', key: 'c1', range: '< 5%' },
  'Moderado': { label: 'Moderado', key: 'c2', range: '5% a < 10%' },
  'Alto': { label: 'Alto', key: 'c3', range: '10% a < 20%' },
  'Muito Alto': { label: 'Muito alto', key: 'c4', range: '20% a < 30%' },
  'Crítico': { label: 'Crítico', key: 'c5', range: '≥ 30%' },
};

export { LABS, labDateId, URINA, MY, ROT, CB_OPTS, CP_OPTS, CP_IDOSO, CA_OPTS, PE_RISCO, PHQ, SN, NS, CV_PEC_OPTS, CV_PEC, COMPREENSAO };
