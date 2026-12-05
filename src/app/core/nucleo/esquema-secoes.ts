// @ts-nocheck
/* Seções e itens do questionário (SECTIONS), tipos de consulta e seguimento.
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */
import type { Secao } from '../tipos';
import { D, G, I, M, N, NOTE, OL, S, SEP, T, TC_LISTS_GS } from './esquema-construtores';
import { nutModelo } from './nutricao';
import { GS } from './gestante-subjetivo';
import { LIST, LISTCTRL, OFF, condOn, cvOver, dmNo, dmOff, hasNo, insOff, isSim, tipoKey, tri1 } from './esquema-regras';
import { TC_LISTS } from './util';
import { CA_OPTS, CB_OPTS, CP_IDOSO, CP_OPTS, LABS, MY, NS, PE_RISCO, PHQ, ROT, SN, URINA } from './esquema-opcoes';
import { META } from './sinalizacoes';

const SECTIONS: Secao[] = [
  /* =============== CADASTRO (só no PDF) =============== */
  {
    group: 'Cadastro', groupTitle: 'Identificação do paciente',
    groupNote: 'Nome completo e data de nascimento ficam só no PDF; o texto usa iniciais e idade.',
    id: 'cadastro', title: 'Nome e data de nascimento', nav: 'Paciente',
    items: [
      I('A', 'Nome completo', T('nome_completo', { title: true, w: 'xl', ph: 'Nome completo' })),
      I('B', 'Data de nascimento', D('dnasc', { birth: true })),
    ],
  },
  /* =============== SUBJETIVO =============== */
  {
    group: 'Subjetivo', groupTitle: 'Subjetivo — Identificação, Informações Sociais e Estado Geral de Saúde',
    id: 'ident', title: 'Identificação e informações sociais', nav: 'Identificação',
    items: [
      I('1', 'Nome (iniciais maiúsculas)', T('nome', { w: 'xl', ph: 'Ex.: I.L.S', initials: true })),
      I('11', 'Tipo de atendimento', S('motivo', ['Agendada', 'Espontânea', 'Busca Ativa'], { inline: true })),
      I('12', 'Forma de participação', S('tipo', ['Presencial', 'Visita Domiciliar', 'Chamada de Voz', 'Chamada de Vídeo', 'Através de Terceiros'])),
      I('2', 'Prontuário', T('pront', { w: 'md' })),
      I('6', 'Microárea', T('microarea', { w: 'sm' })),
      I('4', 'Idade (calculada pela data de nascimento)', N('idade', { unit: 'anos', auto: true })),
      I('7', 'Gênero', S('genero', ['Masculino', 'Feminino'], { inline: true })),
      I('7b', 'Estado civil', S('estcivil', ['Solteiro(a)', 'Casado(a)', 'União Estável', 'Divorciado(a)', 'Viúvo(a)'])),
      I('7c', 'Religião', S('religiao', ['Católica', 'Evangélica', 'Espírita', 'Matriz Africana', 'Nenhuma'])),
      I('5', 'Escolaridade', S('escolaridade', ['Analfabetismo', 'Ensino Fundamental Incompleto', 'Ensino Fundamental Completo', 'Ensino Médio Incompleto', 'Ensino Médio Completo', 'Ensino Superior'])),
      I('7a', 'Etnia', S('etnia', ['Branca', 'Parda', 'Preta', 'Indígena', 'Amarela'])),
      I('8', 'Emprego', S('emprego', ['Formal', 'Informal', 'Autônomo', 'Desempregado', 'Aposentado', 'Benefício'])),
      I('8a', 'Ocupação', T('ocupacao', { title: true, w: 'xl', ph: 'Ex.: Auxiliar administrativo', hint: 'Escreva a ocupação ou profissão.' })),
      I('8b', 'Situação de vulnerabilidade social', M('vulnerab', ['Não', 'PBF (Programa Bolsa Família)', 'BPC (Benefício de Prestação Continuada)'], { excl: 'Não' })),
      I('9', 'Horário de trabalho', S('horario', ['Diurno', 'Noturno', 'Misto'], { inline: true })),
      I('10', 'Reside - sozinho, cônjuge e c/ outras pessoas (informar a quantidade)', S('reside', ['Sozinho', 'Cônjuge', { v: 'c/ outras pessoas', label: 'c/ outras pessoas no total', sub: N('reside_n', { unit: 'pessoas', w: 'xs' }) }])),
      I('13', 'Pode contar c/ suporte familiar ou rede de apoio', S('suporte', NS)),
    ],
  },
  {
    group: 'Subjetivo', id: 'saude', title: 'Condições de saúde e tratamento', nav: 'Saúde e tratamento',
    items: [
      Object.assign(I('14', 'Diagnóstico de outras DCNT', M('dcnt_opts', ['Artrite / Reumatismo', 'Asma / Bronquite', 'Câncer', 'Depressão / Ansiedade / Tristeza profunda', 'Colesterol Alto / Dislipidemia', 'Problemas do Coração (Doença Arterial Coronariana)', 'Doença Renal Crônica (Problema nos Rins)', 'DPOC (Enfisema / Bronquite Crônica)', 'Hipotireoidismo (Tireoide preguiçosa)', 'Obesidade']), LIST('dcnt_lista', { label: 'Outras (uma doença por linha)', add: 'Adicionar doença', item: 'Doença' })), { desc: 'Marque todas as doenças crônicas que você tem diagnóstico. Não inclua Hipertensão nem Diabetes: elas são registradas em itens próprios.' }),
      I('15', 'Diagnóstico de Hipertensão Arterial Sistêmica (HAS)', S('has', ['Não', 'Sim, < 5 anos', 'Sim, > 5 anos'])),
      I('16', 'Nos últimos 6 meses sua pressão ficou controlada (abaixo de 140 X 90 mmHg)', S('pa_meta', ['Sim, sempre controlada', 'Às vezes fica alta', 'Quase sempre alta', 'Não sei / Não acompanhei'])),
      Object.assign(I('16b', 'Faz verificação da Pressão Arterial (PA) em Domicílio', S('pa_domic', ['Não tenho aparelho', 'Sim, meço regularmente (quase todos os dias)', 'Sim, mas só quando me sinto mal', 'Não sei usar / Não confio no aparelho'])), { desc: 'Você ou alguém da família mede sua pressão em casa com aparelho próprio?' }),
      I('17', 'Diagnóstico de Diabetes Mellitus (DIA)', S('dia', ['Não', 'Sim, < 10 anos', 'Sim, > 10 anos'])),
      I('18', 'Você está usando insulina atualmente?', S('insulina', ['Não uso insulina (insulino-independente)', 'Sim, todos os dias conforme prescrito', 'Sim, mas falto dias', 'Não uso mais'])),
      OFF(I('19', 'Você sabe fazer a aplicação da insulina corretamente (rodízio de locais, assepsia, ângulo)?', S('orient_ins', ['Sim, sem dúvidas', 'Tenho dúvidas', 'Não sei / Gostaria de aprender'])), insOff, 'Desativado: aplica-se a quem usa insulina; confira a pergunta sobre o uso atual de insulina.'),
      OFF(I('20', 'Quem aplica sua insulina?', S('quem_apl', ['Eu mesmo(a)', 'Um familiar/cuidador', 'Profissional de saúde'])), insOff, 'Desativado: aplica-se a quem usa insulina; confira a pergunta sobre o uso atual de insulina.'),
      OFF(I('21', 'Você muda ou quem aplica o local da picada (rodízio) a cada aplicação?', S('rodizio', ['Sim, sempre', 'Às vezes', 'Não, sempre no mesmo lugar'])), insOff, 'Desativado: aplica-se a quem usa insulina; confira a pergunta sobre o uso atual de insulina.'),
      I('22', 'Você tem aparelho para medir a glicose (glicosímetro) e faz o exame em casa?', S('glic_dom', ['Sim, faço regularmente', 'Tenho aparelho, mas não uso', 'Não tenho aparelho'])),
      I('23', 'Seu exame de sangue (Hemoglobina Glicada) dos últimos 12 meses mostrou que o açúcar está alto (acima de 7%)?', S('hba1c', ['Não, está bom', 'Sim, está alto', 'Não fiz o exame no último ano', 'Não sei'])),
      I('24', 'Seu exame de triglicerídeos dos últimos 12 meses está acima de 150 mg/dL (alto)?', S('trig', ['Não', 'Sim', 'Não fiz / Não sei'])),
      I('25', 'Seu exame de HDL (o "colesterol bom") está baixo (abaixo de 40 mg/dL)?', S('hdl', ['Sim, está baixo', 'Não, está bom', 'Não fiz / Não sei'])),
      I('25b', 'Colesterol Total dos últimos 12 meses está acima de 200 mg/dL?', S('colest_h', ['Sim', 'Não', 'Não fiz / Não sei'])),
      I('26', 'Você tem parentes de primeiro grau (pai, mãe, irmãos) com histórico de infarto, derrame ou morte súbita antes dos 55 anos (homens) ou 65 anos (mulheres)?', S('dac', ['Não', 'Sim', 'Não sei informar'])),
      I('27', 'Você entende bem o que é a sua doença crônica e como ela funciona no seu corpo?', S('compreensao', ['Sim, entendo bem e sei o que fazer', 'Entendo mais ou menos, tenho algumas dúvidas', 'Não entendo muito bem / Gostaria de saber mais', 'Prefiro não falar sobre isso'])),
      I('28', 'Você já deixou de comprar ou tomar algum remédio por falta de dinheiro ou dificuldade de acesso na farmácia?', S('dif_fin', ['Não, consigo acesso fácil', 'Sim, já deixei de tomar por falta de dinheiro', 'Sim, mas consigo pegar na farmácia popular/SUS', 'Não uso remédios contínuos'])),
      I('29', 'Com que frequência você esquece de tomar seus remédios de uso contínuo?', S('esquece', ['Nunca esqueço (tomo certinho)', 'Esqueço raramente (1 a 2 vezes por semana)', 'Esqueço frequentemente (3 ou mais vezes por semana)', 'Parei de tomar por conta própria'])),
      I('30', 'Você toma remédio para controlar o colesterol (ex: Sinvastatina) todos os dias?', S('estatina', ['Sim, tomo todos os dias', 'Tomei, mas parei', 'Não tomo'])),
    ],
  },
  {
    group: 'Subjetivo', id: 'acomp', title: 'Acompanhamento do tratamento', nav: 'Acompanhamento',
    items: [
      Object.assign(I('A1', 'Medicamentos em uso (um por linha: medicamento, dose e horário)', LIST('meds_lista', { label: 'Medicamento · dose · horário', add: 'Adicionar medicamento', item: 'Medicamento' })), { head: 'Medicamentos' }),
      I('A2', 'Além dos remédios receitados pelo médico, você costuma tomar outros remédios por conta própria, chás ou ervas para tratar sua saúde?', S('automed', ['Não, só tomo o que o médico receita', 'Sim, tomo chás ou ervas caseiras', 'Sim, tomo remédios por conta própria (automedicação)']), LIST('automed_lista', { label: 'Se sim, quais? (um por linha)', add: 'Adicionar item', item: 'Item' })),
      I('A3', 'Trouxe a receita ou as caixas dos medicamentos?', S('receita', NS)),
      Object.assign(OFF(I('H1', 'Nos últimos 3 meses, você teve algum episódio de crise hipertensiva (pressão muito alta, com dor de cabeça forte, visão embaçada, dor no peito ou falta de ar)?', S('hc_crise', OL([['Não', 'Não, nenhum episódio'], ['Sim, leve', 'Sim, tive episódios leves (consegui resolver sozinho(a) em casa, tomando o remédio ou relaxando)'], ['Sim, grave', 'Sim, tive episódio grave (precisei ir ao pronto-socorro ou fui internado(a))']]))), hasNo, 'Desativado porque Hipertensão Arterial não foi sinalizada na Identificação do Paciente.'), { head: 'Hipertensão: Controle e Complicações' }),
      OFF(I('H2', 'No último ano, você precisou ir ao pronto-socorro ou foi internado(a) por causa de complicações da hipertensão (ex: AVC, infarto, crise convulsiva, edema agudo de pulmão)?', S('hc_ps', ['Não, nenhuma vez', 'Sim, uma vez', 'Sim, mais de uma vez'])), hasNo, 'Desativado porque Hipertensão Arterial não foi sinalizada na Identificação do Paciente.'),
      OFF(I('H3', 'Quando foi a última vez que você fez exames para ver se a hipertensão afetou seus rins (ex: Creatinina, Ureia, Exame de Urina)?', S('hc_rim', OL([['Nunca fez', 'Nunca fiz'], ['Há menos de 12 meses', 'Fiz há menos de 12 meses'], ['Há mais de 12 meses', 'Fiz há mais de 12 meses (Encaminhar para avaliação de função renal)']]))), hasNo, 'Desativado porque Hipertensão Arterial não foi sinalizada na Identificação do Paciente.'),
      OFF(I('H4', 'Quando foi a última vez que você fez exames para ver se a hipertensão afetou seu coração (ex: Eletrocardiograma ou Ecocardiograma)?', S('hc_cor', OL([['Nunca fez', 'Nunca fiz'], ['Há menos de 12 meses', 'Fiz há menos de 12 meses'], ['Há mais de 12 meses', 'Fiz há mais de 12 meses (Encaminhar para avaliação cardiológica)']]))), hasNo, 'Desativado porque Hipertensão Arterial não foi sinalizada na Identificação do Paciente.'),
      Object.assign(OFF(I('A4', 'Nos últimos 3 meses, você teve algum episódio de hipoglicemia (açúcar baixo, com tremores, suor frio ou tontura)?', S('hipo', OL([['Não', 'Não, nenhum episódio'], ['Sim, leve (tratou sozinho)', 'Sim, tive episódios leves (consegui resolver sozinho(a) tomando algo doce)'], ['Sim, grave (precisou de ajuda)', 'Sim, tive episódio grave (precisei de ajuda de outra pessoa ou fui ao hospital)']]))), dmNo, 'Desativado porque Diabetes Mellitus não foi sinalizado na Identificação do Paciente.'), { head: 'Diabetes: Controle e Complicações' }),
      OFF(I('A5', 'Quantas vezes aconteceu no último mês e você consegue perceber os sintomas antes de ficar mal?', N('hipo_freq', { label: 'Frequência', unit: 'vezes/mês', w: 'xs' }), S('hipo_perc', OL([['Percebe os sintomas', 'Consigo perceber os sintomas a tempo'], ['Não percebe os sintomas', 'Não percebo os sintomas (hipoglicemia assintomática)']]))), (d) => dmNo(d) || !d.hipo || d.hipo === 'Não', 'Desativado: ative apenas se houve hipoglicemia.'),
      OFF(I('A6', 'No último ano, você precisou ir ao pronto-socorro ou foi internado por causa de complicações do diabetes (ex: cetoacidose, desidratação grave)?', S('descomp', ['Não, nenhuma vez', 'Sim, uma vez', 'Sim, mais de uma vez'])), dmNo, 'Desativado porque Diabetes Mellitus não foi sinalizado na Identificação do Paciente.'),
      OFF(I('A7', 'Quando foi a última vez que você fez o exame de fundo de olho (para ver se o diabetes afetou sua visão)?', S('fundo', OL([['Nunca fez', 'Nunca fiz'], ['Há menos de 12 meses', 'Fiz há menos de 12 meses'], ['Há mais de 12 meses', 'Fiz há mais de 12 meses']])), NOTE('fundoTxt')), dmNo, 'Desativado porque Diabetes Mellitus não foi sinalizado na Identificação do Paciente.'),
      OFF(I('A8', 'Qual foi o resultado do seu último exame de fundo de olho?', N('fundo_ano', { label: 'Ano do exame', w: 'xs' }), S('fundo_res', OL([['Sem retinopatia', 'Sem sinais de retinopatia (visão saudável)'], ['Com retinopatia', 'Com sinais de retinopatia (alteração no fundo do olho)'], ['Não sabe', 'Não sei / Não lembro o resultado']]))), (d) => dmNo(d) || !d.fundo || d.fundo === 'Nunca fez', 'Desativado: ative apenas se já fez o fundo de olho.'),
      Object.assign(OFF(I('A9', 'Nas últimas 2 semanas, você sentiu pouco interesse ou prazer em fazer as coisas que normalmente gosta?', S('phq1', PHQ)), dmNo, 'Desativado porque Diabetes Mellitus não foi sinalizado na Identificação do Paciente.'), { head: 'Diabetes: Rastreio de Depressão (PHQ-2)' }),
      OFF(I('A10', 'Nas últimas 2 semanas, você se sentiu para baixo, deprimido(a) ou sem esperança?', S('phq2', PHQ), NOTE('phqTxt')), dmNo, 'Desativado porque Diabetes Mellitus não foi sinalizado na Identificação do Paciente.'),
    ],
  },
  {
    group: 'Subjetivo', id: 'comorb', title: 'Queixas (sinais e sintomas)', nav: 'Queixas',
    items: [
      I('31', 'Antecedentes e condições de saúde (Base CIAP-2; paciente entrevistado; múltiplas opções)',
        M('comorb', [
          { v: 'Hipertensão Arterial', label: 'Hipertensão Arterial', sub: S('has_sinal', ['Não complicada (K86)', 'Com complicações (K87)'], { label: 'Sinalização no sistema' }) },
          { v: 'Diabetes Mellitus', label: 'Diabetes Mellitus', sub: S('dm_sinal', ['Não insulino-dependente (T90)', 'Insulinodependente (T89)'], { label: 'Sinalização no sistema' }) },
          { v: 'Dislipidemia', label: 'Dislipidemia (Distúrbio lipídico) · T93' },
          { v: 'Obesidade', label: 'Obesidade · T82' },
          { v: 'Esteatose Hepática', label: 'Esteatose Hepática · D97' },
          { v: 'Depressão', label: 'Depressão · P76' },
          { v: 'Ansiedade', label: 'Ansiedade · P74' },
          { v: 'Insônia / Distúrbio do Sono', label: 'Insônia / Distúrbio do Sono · P06' },
          { v: 'Tabagismo', label: 'Tabagismo · P17', sub: N('tab_anos', { label: 'há', unit: 'anos', w: 'xs' }) },
          { v: 'Etilismo', label: 'Etilismo · P15 / P16', sub: N('etil_anos', { label: 'há', unit: 'anos', w: 'xs' }) },
          { v: 'Sedentarismo', label: 'Sedentarismo (Fator de risco) · A23' },
          { v: 'Tuberculose', label: 'Tuberculose · A70' },
          { v: 'Hanseníase', label: 'Hanseníase · A78' },
          { v: 'HIV / ISTs', label: 'HIV / ISTs', sub: S('ist_sinal', ['HIV (A79)', 'Outras ISTs (A78)'], { label: 'Sinalização no sistema' }) },
          { v: 'Hepatites Virais', label: 'Hepatites Virais · D72' },
          { v: 'Asma', label: 'Asma · R96' },
          { v: 'DPOC', label: 'DPOC (Doença Pulmonar Obstrutiva Crônica) · R95' },
          { v: 'Alergia', label: 'Alergia · A92' },
          { v: 'Lumbalgia / Dor Lombar', label: 'Lumbalgia / Dor Lombar · L03' },
          { v: 'Artrose', label: 'Artrose · L91' },
          { v: 'Doença Renal', label: 'Doença Renal Crônica', sub: S('drc_sinal', ['Sem diálise (U99)', 'Em diálise (U88)'], { label: 'Sinalização no sistema' }) },
          { v: 'Anemia', label: 'Anemia', sub: S('anemia_sinal', ['Ferropriva (B81)', 'Outras (B82)'], { label: 'Sinalização no sistema' }) },
          { v: 'Hipotireoidismo', label: 'Hipotireoidismo · T86' },
          { v: 'Mioma', label: 'Mioma (Fibromioma uterino) · X78' },
          { v: 'SOP', label: 'SOP (Síndrome dos Ovários Policísticos) · X99' },
        ]),
        LIST('comorb_lista', { label: 'Outras (uma condição por linha)', add: 'Adicionar condição', item: 'Condição' })),
      I('32', 'Você está sentindo algum desses sintomas ou incômodos no momento? (pode marcar quantas opções precisar)',
        M('queixas', null, { compactPdf: true, excl: 'Outros sintomas gerais: Nenhuma queixa no momento', groups: [
          G('Cabeça, Emoções e Pele', ['Ansiedade / Preocupação excessiva', 'Tristeza profunda / Desânimo / Apatia', 'Confusão mental / Esquecimento recente', 'Dor de cabeça frequente / Enxaqueca', 'Tontura / Vertigem / Sensação de desequilíbrio', 'Cabelos secos e quebradiços / Queda de cabelo', 'Acne / Espinhas / Cravos', 'Feridas na boca (aftas)', 'Coceira na pele / Alergias / Manchas', 'Feridas que demoram a cicatrizar'], '🗣️'),
          G('Boca, Garganta e Respiração', ['Rouquidão / Voz falhando', 'Dificuldade para engolir (engasgos)', 'Falta de ar / Cansaço fácil ao respirar', 'Tosse frequente / Chiado no peito', 'Dificuldade de aprendizagem / Leitura'], '👄'),
          G('Olhos e Ouvidos', ['Dificuldade para enxergar à noite (visão embaçada)', 'Problemas de audição / Zumbido no ouvido', 'Olhos secos ou irritados'], '👁️'),
          G('Coração, Circulação e Peso', ['Palpitações (coração acelerado ou batendo forte)', 'Pressão alta (Hipertensão)', 'Inchaço nas pernas ou pés', 'Aumento de peso recente sem explicação', 'Perda de peso sem explicação'], '❤️'),
          G('Estômago e Intestino', ['Azia / Queimação / Refluxo', 'Dor de estômago frequente', 'Diarreia frequente', 'Prisão de ventre (intestino preso)', 'Gases / Estufamento'], '🫄'),
          G('Ossos, Músculos e Articulações', ['Dor nas costas / Coluna', 'Dor nas articulações (joelhos, mãos, ombros)', 'Cãibras musculares frequentes', 'Fraqueza muscular / Falta de força', 'Formigamento ou dormência nas mãos e pés', 'Atrofia muscular (perda de músculo)', 'Dentes frágeis / Quebradiços', 'Dificuldade para caminhar / Claudicação'], '🦴'),
          G('Urina e Intestino (Bexiga)', ['Vontade frequente de urinar (várias vezes à noite)', 'Perda de urina (incontinência)', 'Ardência ou dor ao urinar', 'Contrações contínuas ou espasmos na bexiga'], '🚽'),
          G('Outros sintomas gerais', ['Agitação motora / Hiperatividade', 'Convulsões / Crises epilépticas', 'Cansaço extremo (Astenia)', 'Febre frequente', 'Nenhuma queixa no momento'], '⚠️'),
        ] }),
        LIST('queixas_lista', { label: 'Outras queixas (uma por linha)', add: 'Adicionar queixa', item: 'Queixa' })),
      I('Q2', 'Ocorrências ou relatos', T('queixas_relatos', { long: true, label: 'Descreva ocorrências ou relatos do paciente' })),
    ],
  },
  {
    group: 'Subjetivo', id: 'neuro', title: 'Estado emocional, cognição e sentidos', nav: 'Emocional e sentidos',
    items: [
      I('33', 'Como você descreveria seu estado emocional hoje? (marcar apenas uma opção)', S('emocional', OL([['Estável', 'Estável / Calmo'], ['Ansioso', 'Ansioso'], ['Angustiado', 'Angustiado'], ['Alegre', 'Alegre'], ['Choroso', 'Choroso / Triste'], ['Confuso / Desorientado', 'Confuso / Desorientado']]))),
      I('34', 'Durante a conversa de hoje, o paciente demonstrou estar:', S('orientacao', OL([['Orientado', 'Orientado (sabe onde está, data e seu nome)'], ['Confuso', 'Confuso (desorientado no tempo ou espaço)'], ['Colaborativo', 'Colaborativo (participa da conversa e responde)'], ['Prejudicada', 'Comunicação prejudicada (dificuldade de interagir)']]))),
      I('35', 'Você ou alguém da sua família percebeu alguma dificuldade recente de memória, esquecimento ou para entender as orientações?', S('deficit', OL([['Negado', 'Não, nenhuma dificuldade'], ['Relatado', 'Sim, tenho percebido alguns esquecimentos'], ['Relatado por familiares', 'Sim, familiares relataram que estou mais esquecido(a)']]))),
      I('36', 'Estado da Memória:', S('memoria', OL([['Preservada', 'Preservada (lembra das informações básicas e do tratamento)'], ['Prejudicada', 'Prejudicada (dificuldade em recordar informações recentes ou do tratamento)']]))),
      I('37', 'Para tomar remédios, medir a glicose ou ir às consultas, você:', S('dependencia', OL([['Independente', 'É independente (faz tudo sozinho(a))'], ['Parcialmente Dependente', 'Precisa de ajuda parcial (alguém lembra ou ajuda às vezes)'], ['Dependente', 'É dependente (precisa que outra pessoa faça ou administre)']]))),
      I('38', 'Higiene e Aparência:', S('higiene', OL([['Boa', 'Boa (cuidados pessoais preservados)'], ['Regular', 'Regular (higiene básica mantida)'], ['Ruim', 'Ruim (sinais de descuido ou dificuldade de autocuidado)']]))),
      I('39', 'Você consegue se comunicar e expressar o que sente de forma clara?', S('comunicacao', OL([['Sim', 'Sim, sem dificuldades'], ['Alguma dificuldade', 'Tenho alguma dificuldade (ex: voz fraca, gagueira, falta de palavras)'], ['Prejudicada', 'Minha comunicação é muito prejudicada (não consigo me expressar bem)']]))),
      I('40', 'Como está sua visão atualmente?', S('visual', OL([['Íntegra', 'Boa / Íntegra (vejo bem, com ou sem óculos)'], ['Diminuída', 'Diminuída (vejo pouco, mesmo com óculos)'], ['Uso de lente/óculos', 'Uso de lentes / óculos'], ['Retinopatia Diabética', 'Tenho retinopatia diabética (alteração na vista pelo diabetes)'], ['Deficiente Visual', 'Sou deficiente visual (cegueira parcial ou total)'], ['Outros problemas', 'Tenho outros problemas (ex: olhos secos, catarata, glaucoma)']]))),
      I('41', 'Como está sua audição?', S('audicao', OL([['Preservada', 'Preservada (ouço bem)'], ['Diminuída', 'Diminuída (ouço com dificuldade)'], ['Zumbidos', 'Tenho zumbidos (barulho no ouvido)'], ['Deficiente Auditivo', 'Sou deficiente auditivo'], ['Uso de Aparelho', 'Uso aparelho auditivo']]))),
      I('42', 'Você percebe alguma alteração no paladar ou no gosto dos alimentos?', S('paladar', OL([['Preservado', 'Normal (sinto os sabores normalmente)'], ['Diminuído (hipogeusia)', 'Diminuído (sinto menos o gosto das coisas - hipogeusia)'], ['Ausente (ageusia)', 'Ausente (não sinto gosto de nada - ageusia)'], ['Alterado (disgeusia)', 'Alterado (sinto gostos diferentes do normal - disgeusia)']]))),
      I('43', 'Você tem percebido ou alguém comentou que seu hálito está diferente?', S('halitose', OL([['Ausente', 'Não, nunca percebi'], ['Presente', 'Sim, sinto mau hálito frequentemente'], ['Ocasional', 'Às vezes percebo, principalmente ao acordar']]))),
      I('44', 'Você está sentindo alguma dor neste momento?', S('dor', [{ v: 'Sem Dor', label: 'Não estou sentindo dor' }, { v: 'Dor referida', label: 'Sim, estou sentindo dor', sub: N('dor_escala', { label: 'Intensidade da dor (peça para o paciente indicar numa escala de 0 a 10)', unit: '/10', w: 'xs' }) }])),
      I('45', 'Você faz uso de algum remédio para dormir, acalmar ou relaxar (sedativos/calmantes)?', S('sedativos', OL([['Não', 'Não, não uso'], ['Sim, com receita médica', 'Sim, uso com receita médica'], ['Sim, por conta própria', 'Sim, uso por conta própria ou por indicação de conhecidos']]))),
      I('46', 'Como é o seu sono na maioria das noites? (marcar apenas uma opção)', S('sono', OL([['Adequado', 'Adequado (durmo bem e acordo descansado)'], ['Dificuldades', 'Tenho dificuldades para pegar no sono'], ['Sonolento', 'Sinto muito sono durante o dia'], ['Acorda várias vezes à noite', 'Acordo várias vezes à noite (sono picado)'], ['Dorme durante o dia', 'Durmo durante o dia para compensar a noite']]))),
      I('47', 'O que mais atrapalha o seu sono? E quantas horas você dorme por noite, em média?', S('sono_alt', OL([['Não', 'Nada, meu sono é normal'], ['Ambientais', 'Fatores ambientais (barulho, luz, calor, colchão ruim)'], ['Individuais', 'Fatores individuais (dor, ansiedade, preocupações, vontade de urinar)'], ['Misto (individuais e ambientais)', 'Misto (ambientais e individuais)']])),
        N('sono_horas', { label: 'Média de horas de sono por noite', unit: 'horas', w: 'xs' })),
    ],
  },
  {
    group: 'Subjetivo', id: 'estilo', title: 'Atividade física e alimentação', nav: 'Atividade e alimentação',
    items: [
      I('48', 'Você faz algum tipo de exercício físico ou atividade física regular?', S('exercicio', ['Sim, regularmente', 'Sim, de vez em quando', 'Não'].map((v, i) => ({ v, label: ['Sim, faço regularmente', 'Sim, mas de vez em quando', 'Não, não pratico'][i] })))),
      OFF(I('49', 'Quantas vezes por semana você consegue praticar essa atividade?', N('exerc_freq', { unit: 'vezes por semana' })), (d) => !isSim(d.exercicio), 'Desativado: ative apenas se pratica exercício físico.'),
      I('50', 'Quantos litros de água (ou líquidos sem açúcar) você bebe por dia, em média?', N('hidrica', { unit: 'litros/dia', mask: 'dec1' })),
      I('51', 'Você sente alguma dificuldade ou limitação física (dor, falta de ar, cansaço extremo) que te impede de fazer suas atividades do dia a dia?', S('limitacao', OL([['Não', 'Não, faço tudo normalmente'], ['Sim, básico', 'Sim, tenho limitações, mas consigo fazer o básico'], ['Sim, grave', 'Sim, tenho limitações graves e preciso de ajuda']]))),
      Object.assign(I('52', 'Força Muscular', S('forca', OL([['Normotonia', 'Normotonia (força normal)'], ['Hipotonia', 'Hipotonia (músculos fracos/flácidos)'], ['Hipertonia', 'Hipertonia (músculos muito tensos/rígidos)']]))), { desc: 'Avaliação profissional (tônus muscular observado)' }),
      I('53', 'Você sente dor quando se move, caminha ou faz algum esforço?', S('dor_mov', OL([['Não', 'Não, não sinto dor'], ['Sim', 'Sim, sinto dor ao me movimentar']]))),
      I('54', 'Quais refeições você costuma fazer no seu dia a dia? (pode marcar mais de uma)', M('refeicoes', ['Café da manhã', 'Lanche da manhã', 'Almoço', 'Lanche da tarde', 'Jantar', 'Ceia'])),
      I('55', 'Onde você costuma fazer suas refeições com mais frequência? (marcar apenas uma opção)', S('refeic_local', OL([['Em casa', 'Em casa (mesa com a família)'], ['No trabalho', 'No trabalho'], ['Restaurante/lanchonetes', 'Restaurantes / Lanchonetes / Na rua']]))),
      I('56', 'Que tipo de alimento está mais presente no seu dia a dia?', S('consumo', OL([['Alimentos in natura', 'Alimentos in natura (frutas, verduras, carnes, arroz, feijão)'], ['Alimentos processados', 'Alimentos processados (enlatados, conservas, pães, queijos)'], ['Alimentos ultraprocessados', 'Alimentos ultraprocessados (salgadinhos, refrigerantes, biscoitos recheados, embutidos)']]))),
      I('57', 'Nas suas refeições principais, você consome mais carboidratos integrais ou simples (refinados)?', S('carbo', OL([['Simples', 'Simples (arroz branco, pão francês, massas brancas)'], ['Integral', 'Integral (raízes, legumes, saladas, frutas)'], ['Não sei diferenciar', 'Não sei diferenciar / Como os dois']]))),
      I('58', 'Na sua maior refeição (geralmente o almoço), como você divide o seu prato?',
        N('mac_prot', { label: 'Proteínas (carnes, ovos, feijão)', unit: '%', w: 'xs', next: 'mac_carb' }),
        N('mac_carb', { label: 'Carboidratos (arroz, batata, massas)', unit: '%', w: 'xs', next: 'mac_veg' }),
        N('mac_veg', { label: 'Legumes / Verduras / Saladas', unit: '%', w: 'xs' })),
      I('59', 'Você faz uso de algum suplemento alimentar (vitaminas, whey protein, etc.) sem indicação médica?', S('suplementos', OL([['Não', 'Não, não uso'], ['Sim, por conta própria', 'Sim, uso suplementos por conta própria'], ['Sim, com indicação', 'Sim, uso com indicação médica/nutricionista']])), LIST('suplem_lista', { label: 'Quais (um suplemento por linha)', add: 'Adicionar suplemento' })),
    ],
  },

  /* =============== OBJETIVO =============== */
  {
    group: 'Objetivo', groupTitle: 'Objetivo', id: 'medidas', title: 'Medidas, exames e cálculos', nav: 'Medidas',
    items: [
      I('1', 'Peso', N('peso', { unit: 'kg' })),
      I('2', 'Altura', N('altura', { unit: 'cm' })),
      I('3', 'IMC', N('imc', { unit: 'kg/m²', auto: true }), NOTE('imcTxt')),
      I('4', 'Glicemia Capilar', N('glicemia', { unit: 'mg/dL' }), S('glic_tipo', ['Jejum', 'Pós-prandial'])),
      I('5', 'Frequência Cardíaca (FC)', N('fc', { unit: 'bpm' })),
      I('6', 'Saturação de oxigênio (SpO₂)', N('spo2', { unit: '%', w: 'xs' }), NOTE('spo2Txt')),
      I('7', 'Pressão Arterial (PA)', N('pa_s', { w: 'xs' }), SEP('X'), N('pa_d', { unit: 'mmHg', w: 'xs' }), NOTE('paTxt')),
      I('8', 'Circunferência Abdominal (2 cm acima do umbigo)', N('ca', { unit: 'cm' })),
      I('9', 'Circunferência do Braço (ponto médio entre o acrômio, osso do ombro; e o olécrano, osso do cotovelo)', N('cb', { unit: 'cm' })),
      I('10', 'Circunferência da Panturrilha (área de maior diâmetro da panturrilha)', N('cp', { unit: 'cm' })),
      Object.assign(I('11', 'Classificação de risco pela circunferência abdominal (OMS, 2000)', S('ca_risco', CA_OPTS, { auto: true }), NOTE('caTxt')), { desc: 'Parâmetros: mulher, risco elevado ≥ 80 cm e muito elevado ≥ 88 cm; homem, risco elevado ≥ 94 cm e muito elevado ≥ 102 cm. Fonte: OMS, 2000 apud Barros, 2016.' }),
      Object.assign(I('11b', 'Classificação pela circunferência do braço (CB)', S('cb_risco', CB_OPTS, { auto: true }), NOTE('cbTxt')), { desc: 'Parâmetros: mulher, alerta abaixo de 23,0 cm; homem, alerta abaixo de 23,2 cm.' }),
      Object.assign(I('11c', 'Classificação pela circunferência da panturrilha (CP)', S('cp_risco', CP_OPTS, { auto: true }), NOTE('cpTxt')), { desc: 'Parâmetros: mulher, alerta abaixo de 33 cm; homem, alerta abaixo de 34 cm.' }),
      OFF(Object.assign(I('11d', 'Classificação da CP em idosos (≥ 60 anos)', S('cp_idoso', [{ v: CP_IDOSO[0], label: 'Sem Alerta (≥ 31 cm)' }, CP_IDOSO[1]], { auto: true })), { desc: 'Abaixo de 31 cm indica alerta importante.' }), (d) => !(parseInt(d.idade, 10) >= 60), 'Desativado: aplica-se a pessoas com 60 anos ou mais.'),
      I('12', 'IMC ≥ 30 kg/m²', S('imc30', SN, { auto: true })),
      I('13', 'Creatinina', N('creat', { unit: 'mg/dL' }), N('tfg', { label: 'TFG estimada', unit: 'mL/min/1,73 m²' }), D('tfg_data', { label: 'em' }), NOTE('tfgTxt')),
      I('14', 'Relação cintura/altura', N('rca', { auto: true, dec: 2 }), S('rca_cls', ['< 0,5', '≥ 0,5 (risco metabólico)'], { auto: true }), NOTE('rcaTxt')),
    ],
  },
  {
    group: 'Objetivo', id: 'exames', title: 'Resultados de exames laboratoriais', nav: 'Exames', labs: true, onlyFilled: true,
    items: LABS.map((l, i) => I('E' + (i + 1), l.name, N(l.id, { unit: l.unit }), ...(l.abs ? [N(l.id + '_abs', { unit: '/mm³', label: 'absoluto' })] : [])))
      .concat([I('U1', 'Urina Tipo I (Elementos Anormais e do Sedimento)', ...URINA.map((u) => T(u.id, { label: u.label, w: u.id === 'u_bact' || u.id === 'u_est' ? 'md' : 'sm' })))]),
  },
  {
    group: 'Objetivo', id: 'rotina', title: 'Exames de rotina: data do último', nav: 'Exames em dia',
    items: ROT.map((r, i) => I('R' + (i + 1), r.name, MY(r.id, { label: 'Último em' }), M(r.id + '_nunca', ['Nunca fez']), NOTE(r.id + 'Txt'))),
  },
  {
    group: 'Objetivo', id: 'fisico', title: 'Exame físico', nav: 'Exame físico',
    items: [
      I('15', 'Avaliação dos olhos', S('olhos', ['Simétricos', 'Assimétricos'])),
      I('16', 'Aspecto das conjuntivas oculares', S('conjuntivas', ['Normocorada', 'Hipocorada', 'Ictérica'])),
      I('17', 'Avaliação da pele', M('pele', ['Íntegra', 'Cicatriz Cirúrgica', 'Equimose', 'Hematomas', 'Lesões'])),
      I('18', 'Perfusão tissular satisfatória', S('perfusao', NS)),
      I('19', 'Coloração da pele', S('coloracao', ['Normocorada', 'Hipocorada', 'Hipercorada', 'Ictérica', 'Palidez', 'Ressecada', 'Cianótica'])),
      I('20', 'Turgor/elasticidade preservada', S('turgor', NS)),
      I('21', 'MMII com edemas', S('edema', ['Não', { v: 'Sim', sub: N('edema_cruz', { label: '+', unit: '/+4', w: 'xs' }) }])),
    ],
  },
  {
    group: 'Objetivo', id: 'cardio', title: 'Aparelho cardiovascular', nav: 'Cardiovascular',
    items: [
      Object.assign(I('99', 'Inspeção e palpação', M('cv_ip', ['Sem alterações',
        { v: 'Abaulamento', sub: T('cv_abaul', { w: 'xl', ph: 'Localização / descrição' }) },
        { v: 'Ictus cordis alterado', sub: S('cv_ictus', ['Deslocado', 'Hiperdinâmico', 'Difuso', 'Impalpável']) },
        { v: 'Frêmito cardiovascular', sub: S('cv_fremito', ['Sistólico', 'Diastólico', 'Contínuo']) }], { excl: 'Sem alterações' })), { head: 'Aparelho Cardiovascular', head2: 'Inspeção e palpação' }),
      Object.assign(I('99', 'Ritmo cardíaco', S('cv_ritmo', ['Regular (RCR)', { v: 'Irregular (RCI)', sub: T('cv_rci', { w: 'xl', ph: 'Descrição (ex.: arritmia, extrassístoles)' }) }])), { head2: 'Ausculta' }),
      I('99', 'Bulhas cardíacas', M('cv_bulhas', ['Normofonéticas (BNF)',
        { v: 'Hipofonéticas', sub: T('cv_hipo', { w: 'xl', ph: 'Qual bulha / foco' }) },
        { v: 'Hiperfonéticas', sub: T('cv_hiper', { w: 'xl', ph: 'Qual bulha / foco' }) }], { excl: 'Normofonéticas (BNF)' })),
      I('99', 'Registro padronizado da ausculta cardiovascular (ACV: RCR em 2T, BNF s/RA)',
        S('cv_tempos', [{ v: '2T', label: '2T (duas bulhas)' }, { v: '3T', label: '3T (terceira bulha, galope)' }, { v: '4T', label: '4T (quarta bulha, galope)' }], { label: 'Tempos' }),
        S('cv_ra', [{ v: 's/RA', label: 's/RA (sem ruídos adventícios)' }, { v: 'c/RA', label: 'c/RA (com ruídos adventícios)', sub: M('cv_ra_tipo', ['Estertores', 'Sibilos', 'Roncos']) }], { label: 'Ruídos adventícios (RA)' }),
        NOTE('cvTxt')),
      I('99', 'Sopros', S('cv_sopro', ['Ausentes', 'Presentes'])),
      OFF(I('99', 'Características do sopro', M('cv_sopro_foco', ['Mitral', 'Aórtico', 'Pulmonar', 'Tricúspide'], { label: 'Foco' }), S('cv_sopro_fase', ['Sistólico', 'Diastólico', 'Contínuo'], { label: 'Fase' }), N('cv_sopro_int', { label: 'Intensidade', unit: '/6', w: 'xs' })), (d) => d.cv_sopro !== 'Presentes', 'Desativado: marque "Presentes" em Sopros para descrever.'),
      I('99', 'Outros achados cardiovasculares', T('cv_outros', { w: 'xl', ph: 'Outros achados' })),
    ],
  },
  {
    group: 'Objetivo', id: 'resp', title: 'Aparelho respiratório', nav: 'Respiratório',
    items: [
      Object.assign(I('99', 'Murmúrio vesicular (MV)', S('ar_mv', [{ v: 'MV +', label: 'MV + (presente, universal)' }, { v: 'MV ↓', label: 'MV ↓ (diminuído)' }, { v: 'MV abolido', label: 'MV abolido' }])), { head: 'Aparelho Respiratório', head2: 'Ausculta respiratória (AR)' }),
      I('99', 'Distribuição do achado', S('ar_loc', [{ v: 'AHT', label: 'AHT (ambos os hemitóraces)' }, { v: 'HTD', label: 'HTD (hemitórax direito)' }, { v: 'HTE', label: 'HTE (hemitórax esquerdo)' }]), T('ar_loc_det', { w: 'xl', label: 'Região (opcional)', ph: 'Ex.: bases, ápice direito' })),
      I('99', 'Ruídos adventícios (RA)', S('ar_ra', [{ v: 's/RA', label: 's/RA (sem ruídos adventícios)' }, { v: 'c/RA', label: 'c/RA (com ruídos adventícios)', sub: M('ar_ra_tipo', ['Estertores crepitantes', 'Estertores subcrepitantes', 'Sibilos', 'Roncos', 'Estridor', 'Atrito pleural']) }]), NOTE('arTxt')),
      I('99', 'Outros achados respiratórios', T('ar_outros', { w: 'xl', ph: 'Ex.: expansibilidade, frêmito toracovocal, percussão' })),
    ],
  },
  {
    group: 'Objetivo', id: 'abdome', title: 'Abdome', nav: 'Abdome',
    items: [
      Object.assign(I('99', 'Forma do abdome', S('abd_forma', ['Normal', 'Plano', 'Obeso', 'Globoso', 'Escavado', 'De batráquio', 'Em avental'])), { head: 'Abdome', head2: 'Inspeção' }),
      I('99', 'Abaulamentos', S('abd_abaul', ['Ausentes', { v: 'Presentes', sub: T('abd_abaul_loc', { w: 'xl', ph: 'Localização / descrição' }) }])),
      I('99', 'Cicatrizes', S('abd_cicatriz', ['Ausentes', { v: 'Presentes', sub: T('abd_cicatriz_desc', { w: 'xl', ph: 'Localização / tipo' }) }])),
      Object.assign(I('99', 'Ruídos hidroaéreos (RHA)', S('abd_rha', ['Presentes', 'Diminuídos', 'Ausentes', 'Aumentados'])), { head2: 'Ausculta' }),
      I('99', 'Outros achados à ausculta', T('abd_aus_outros', { w: 'xl', ph: 'Ex.: sopro abdominal' })),
      Object.assign(I('99', 'Percussão', S('abd_perc', ['Timpânica', 'Maciça', 'Submaciça', 'Macicez móvel', { v: 'Outro', sub: T('abd_perc_outro', { w: 'xl', ph: 'Descreva' }) }])), { head2: 'Percussão' }),
      I('99', 'Espaço de Traube', S('abd_traube', ['Timpânico', 'Maciço'])),
      Object.assign(I('99', 'Palpação', S('abd_palp', ['Indolor', { v: 'Dolorosa', sub: T('abd_dor_loc', { w: 'xl', ph: 'Local / quadrante' }) }])), { head2: 'Palpação' }),
      I('99', 'Massas', S('abd_massas', ['Ausentes', { v: 'Presentes', sub: T('abd_massas_desc', { w: 'xl', ph: 'Localização / característica' }) }])),
      I('99', 'Visceromegalias', S('abd_visc', ['Ausentes', { v: 'Presentes', sub: T('abd_visc_desc', { w: 'xl', ph: 'Qual víscera / tamanho' }) }])),
      I('99', 'Hepatimetria', N('abd_hepat', { unit: 'cm', w: 'xs' })),
    ],
  },
  {
    group: 'Objetivo', groupTitle: 'Avaliação da Condição Diabetes', groupNote: 'Considerar quando for sinalizada a condição de diabetes.',
    id: 'diabetes', title: 'Pele, pés e circulação', nav: 'Pé diabético', diabetes: true,
    items: [
      I('22', 'Avaliação da pele/pés (múltiplas opções)', M('pes', ['Pele Seca/Rachadura', 'Unhas Encravadas/Mal Cortadas', 'Maceração/Micose', 'Ulceração', 'Calosidade', 'Pele Fria/Cianose/Palidez', 'Pele Quente/Eritema/Edema', 'Queimação'])),
      I('23', 'Usa meias compressivas', S('meias', ['Não', 'Sim'])),
      I('24', 'Deformidades', M('deform', ['Desabamento do Pé', 'Dedos em Garra', 'Joanetes e Dedos Cavalgados'])),
      I('25', 'Rastreamento de neuropatia (monofilamento 10 g)', S('monofil', ['Sensível em todas as áreas', 'Uma ou mais áreas insensíveis'])),
      I('26', 'Avaliação vascular (múltiplas opções)',
        // SOAPP v1: opção explícita para "nenhum pulso palpável"; antes, todos ausentes = campo vazio = sem doença arterial
        M('vasc', ['Pé direito: pulso pedioso palpável', 'Pé direito: pulso tibial posterior palpável', 'Pé esquerdo: pulso pedioso palpável', 'Pé esquerdo: pulso tibial posterior palpável', 'Nenhum pulso palpável'], { excl: 'Nenhum pulso palpável' })),
      I('27', 'Último exame dos pés por profissional', S('pe_ult', ['Nunca', 'Há menos de 12 meses', 'Há mais de 12 meses'])),
      I('28', 'Calçado habitual', S('pe_calc', ['Adequado', 'Inadequado (chinelo, descalço)'])),
      I('29', 'Úlcera ou amputação prévia', S('pe_ulc', ['Não', 'Sim'])),
      I('30', 'Risco do pé (classificação automática: monofilamento, pulsos, deformidades e histórico)', S('pe_risco', PE_RISCO, { auto: true }), NOTE('peTxt')),
    ],
  },
  {
    group: 'Objetivo', groupTitle: 'Risco Cardiovascular (OPAS/HEARTS)',
    groupNote: 'Risco de infarto, AVC ou morte cardiovascular em 10 anos, pelas tabelas da OMS 2019 usadas pela OPAS (região América Latina Tropical, Brasil). Vale de 40 a 74 anos.',
    id: 'risco', title: 'Calculadora de risco cardiovascular', nav: 'Risco cardiovascular',
    items: [
      I('31', 'Doença Cardiovascular Estabelecida (IAM, AVC, Angina, Revascularização ou Doença Arterial Periférica)', S('dcv', NS), NOTE('dcvTxt')),
      I('32', 'Doença Renal Crônica', S('drc', NS), NOTE('drcTxt')),
      I('33', 'Diabetes Mellitus (informado na Identificação do Paciente)', S('dm_auto', NS, { auto: true })),
      I('34', 'Fumante Atual', S('fumante', NS)),
      I('35', 'Colesterol Total', N('colest', { unit: 'mg/dL' }), NOTE('cholTxt')),
      OFF(I('36', 'Risco Cardiovascular em 10 Anos (célula da tabela OMS/OPAS)', S('risco_tab', ['< 5%', '5% a < 10%', '10% a < 20%', '20% a < 30%', '≥ 30%'])), cvOver, 'Desativado: a classificação é automática por doença cardiovascular, diabetes ou doença renal crônica.'),
    ],
  },
];

SECTIONS.push({
  group: 'Plano', groupTitle: 'Plano — Metas Pactuadas e Retorno', groupNote: 'Metas combinadas com o paciente e prazo de reavaliação.',
  id: 'metas', title: 'Metas pactuadas', nav: 'Metas',
  items: [
    OFF(Object.assign(I('M1', 'Meta de pressão arterial', N('meta_pas', { w: 'xs' }), SEP('X'), N('meta_pad', { unit: 'mmHg', w: 'xs' })), { mflag: 'pa' }), hasNo, 'Desativado porque Hipertensão Arterial não foi sinalizada na Identificação do Paciente.'),
    OFF(Object.assign(I('M2', 'Meta de HbA1c (até)', N('meta_hba1c', { unit: '%', w: 'xs' })), { mflag: 'hba1c' }), dmNo, 'Desativado porque Diabetes Mellitus não foi sinalizado na Identificação do Paciente.'),
    Object.assign(I('M3', 'Meta de peso', N('meta_peso', { unit: 'kg', w: 'xs' })), { mflag: 'peso' }),
    Object.assign(I('M4', 'Meta de atividade física', N('meta_ativ', { unit: 'min/semana', w: 'xs' })), { mflag: 'ativ' }),
    I('M6', 'Reavaliar em', S('reav', ['15 dias', '1 mês', '3 meses'], { inline: true })),
    Object.assign(I('M7', 'Metas de autocuidado escolhidas pelo paciente', M('metas_esc', META.map((m) => m.label), { metaTbl: true }), LIST('metas_lista', { label: 'Outras metas escolhidas pelo paciente (uma por linha)', add: 'Adicionar meta', item: 'Meta' })), { desc: 'Coluna da esquerda: marcação identificada ao responder o questionário. Coluna da direita: marque a meta escolhida pelo paciente. Na consulta de seguimento será avaliada a adesão a cada meta.' }),
  ],
});
SECTIONS.find((s) => s.diabetes)
.items.forEach((it) => { it.off = dmOff; it.offMsg = 'Desativado porque Diabetes Mellitus não foi sinalizado na Identificação do Paciente.'; });
const DESC_PRIM = ' (Focada no acolhimento inicial, anamnese completa, avaliação do risco e estabelecimento do plano terapêutico inicial)';
const DESC_SEG = ' (Focada na avaliação da evolução, adesão ao plano, manejo de intercorrências e reavaliação do projeto terapêutico)';
const TIPO = {
  prim: { eSF: 'Primeira Consulta eSF' + DESC_PRIM, eSB: 'Primeira Consulta eSB' + DESC_PRIM, eMulti: 'Primeira Consulta eMulti' + DESC_PRIM, APS: 'Primeira Consulta na APS' + DESC_PRIM },
  seg: { eSF: 'Consulta de Seguimento eSF' + DESC_SEG, eSB: 'Consulta de Seguimento eSB' + DESC_SEG, eMulti: 'Consulta de Seguimento eMulti' + DESC_SEG, APS: 'Consulta de Seguimento na APS' + DESC_SEG },
  puer: { eSF: 'Consulta Puerperal na eSF (até 42 dias após o parto)' },
};
const TIPO_OPTS = [];
Object.keys(TIPO).forEach((k) => Object.keys(TIPO[k]).forEach((f) => TIPO_OPTS.push({ v: TIPO[k][f], forms: [f] })));
{ const rk = { eSF: 0, eSB: 1, eMulti: 2, APS: 3 }; TIPO_OPTS.sort((x, y) => rk[x.forms[0]] - rk[y.forms[0]]); }
const SN_MAP = {};
(function () {
  const sec = SECTIONS.find((x) => x.id === 'saude');
  const a = sec.items.findIndex((it) => it.parts.some((q) => q.id === 'dcnt_opts'));
  const by = (id) => sec.items.find((x) => x.parts.some((q) => q.id === id));
  { const ac = SECTIONS.find((x) => x.id === 'acomp'); const am = ac.items.find((it) => it.parts.some((q) => q.id === 'automed')); ac.items = ac.items.filter((it) => !it.parts.some((q) => ['meds_lista', 'automed', 'receita'].includes(q.id))); sec.items.push(am); }
  [
    Object.assign(I('DM1', 'Nos últimos 3 meses, sua glicemia (açúcar no sangue) ficou controlada?', S('dm_ctl', ['Sim, sempre controlada', 'Às vezes fica alta', 'Quase sempre alta', 'Não sei / Não acompanhei'])), { desc: 'Para diabetes, geralmente avalia-se o controle pelos últimos 3 meses por meio da hemoglobina glicada ou da média das medições.' }),
    Object.assign(I('DM2', 'Faz a verificação da glicemia capilar (HGT) em domicílio?', S('dm_hgt', ['Não tenho aparelho / Não recebo tiras de teste', 'Sim, meço regularmente (conforme prescrição médica)', 'Sim, mas só quando me sinto mal (ex: tontura, fraqueza)', 'Não sei usar / Não confio no aparelho'])), { desc: 'Você ou alguém da família mede a glicemia em casa com aparelho próprio?' }),
    I('DM3', 'Com que frequência você esquece de tomar seus remédios (de uso contínuo)?', S('dm_esq', ['Nunca esqueço (tomo certinho)', 'Esqueço raramente (1 a 2 vezes por semana)', 'Esqueço frequentemente (3 ou mais vezes por semana)', 'Parei de tomar por conta própria'])),
    I('DM3b', 'Com que frequência você esquece de aplicar a insulina?', S('dm_esqi', ['Não uso insulina', 'Nunca esqueço (aplico certinho)', 'Esqueço raramente (1 a 2 vezes por semana)', 'Esqueço frequentemente (3 ou mais vezes por semana)', 'Parei de aplicar por conta própria'])),
    I('DM4', 'Você já deixou de comprar ou tomar algum remédio (ou de buscar as tiras de glicemia/insulina) por falta de dinheiro ou dificuldade de acesso na farmácia/UBS?', S('dm_fin', ['Não, consigo acesso fácil', 'Sim, já deixei de tomar/usar por falta de dinheiro', 'Sim, mas consigo pegar na farmácia popular/SUS', 'Não uso remédios contínuos'])),
    I('DM5', 'Além dos remédios receitados pelo médico, você costuma tomar outros remédios por conta própria, chás ou ervas para tentar controlar o diabetes?', S('dm_autoc', ['Não, só tomo o que o médico receita', 'Sim, tomo chás ou ervas caseiras (ex: chá de pata-de-vaca, carqueja)', 'Sim, tomo remédios por conta própria (automedicação)', 'Sim, suspendo o remédio do médico para usar apenas alternativas naturais'])),
    Object.assign(I('DM6', 'Você costuma examinar seus pés diariamente?', S('dm_pe', ['Sim, todos os dias (procuro feridas, rachaduras ou mudanças de cor)', 'Às vezes, só quando sinto dor ou desconforto', 'Raramente ou nunca examino', 'Não consigo enxergar ou alcançar meus pés'])), { desc: 'Essencial para prevenção do pé diabético.' }),
  ].forEach((it) => sec.items.push(it));
  const order = ['has', 'dia', 'pa_meta', 'pa_domic', 'esquece', 'dif_fin', 'automed', 'dm_ctl', 'dm_hgt', 'dm_esq', 'dm_esqi', 'dm_fin', 'dm_autoc', 'dm_pe', 'insulina', 'orient_ins', 'quem_apl', 'rodizio', 'glic_dom', 'hba1c', 'dcnt_opts', 'dac', 'compreensao', 'trig', 'hdl', 'colest_h', 'estatina'];
  sec.items = order.map(by);
  by('pa_meta').head = 'Hipertensão - Atividades de Autocuidado'; ['pa_meta', 'pa_domic', 'esquece', 'dif_fin', 'automed'].forEach((id) => { const it = by(id), h0 = it.hideIf; it.hideIf = (d) => !!d.dia && d.dia !== 'Não' && hasNo(d); });
  { const ac = SECTIONS.find((x) => x.id === 'acomp'); ac.items.forEach((it) => { if (it.parts.some((q) => ['hc_crise', 'hc_ps', 'hc_rim', 'hc_cor'].includes(q.id))) it.hideIf = (d) => !!d.dia && d.dia !== 'Não' && hasNo(d); }); } { const ac = SECTIONS.find((x) => x.id === 'acomp'); ac.items.forEach((it) => { if (it.parts.some((q) => ['hipo', 'hipo_freq', 'descomp', 'fundo', 'fundo_ano', 'phq1', 'phq2'].includes(q.id))) it.hideIf = (d) => !!d.has && d.has !== 'Não' && dmNo(d); }); } by('dm_ctl').head = 'Diabetes Mellitus - Atividades de Autocuidado'; by('insulina').head = 'Diabetes Mellitus e Insulinoterapia'; by('insulina').head = 'Diabetes Mellitus e Insulinoterapia'; by('trig').head = 'Perfil Lipídico'; by('dcnt_opts').head = 'Comorbidades';
  Object.assign(by('estatina'), { off: (d) => d.colest_h !== 'Sim', offMsg: 'Desativado: aplica-se apenas quando o colesterol total dos últimos 12 meses está acima de 200 mg/dL (item anterior = Sim).' });
  Object.assign(by('pa_meta'), { off: hasNo, offMsg: 'Desativado porque Hipertensão Arterial não foi sinalizada na Identificação do Paciente.' });
  ['dm_ctl', 'dm_hgt', 'dm_esq', 'dm_esqi', 'dm_fin', 'dm_autoc', 'dm_pe', 'insulina', 'orient_ins', 'quem_apl', 'rodizio', 'glic_dom', 'hba1c'].forEach((id) => Object.assign(by(id), { hideIf: (d) => !!d.has && d.has !== 'Não' && dmNo(d), off: dmNo, offMsg: 'Desativado porque Diabetes Mellitus não foi sinalizado na Identificação do Paciente.' }));
  ['dm_esq', 'dm_fin', 'dm_autoc'].forEach((id) => { const it = by(id), h0 = it.hideIf; it.hideIf = (d) => h0(d) || (!!d.has && d.has !== 'Não'); });
})();
const SEG_SECTION = {
    group: 'Seguimento', groupTitle: 'Consulta de Seguimento: Continuidade do Cuidado', groupNote: 'Cole o texto da consulta anterior para marcar as pendências de continuidade e comparar a evolução. O instrumento não guarda dados: tudo é lido do texto colado.',
    id: 'seguim', title: 'Continuidade e evolução desde a última consulta', nav: 'Seguimento',
    items: [
      I('1', 'Data da consulta anterior', D('seg_data')),
      Object.assign(I('2', 'Texto da consulta anterior (Subjetivo, Objetivo, Avaliação e Plano)', T('seg_texto', { long: true, label: 'Cole aqui o texto gerado na consulta anterior' }), NOTE('segTxt')), { noPdf: true }),
      Object.assign(I('3', 'Sinalizações de continuidade lidas do texto anterior (somente leitura)', NOTE('segSig')), { desc: 'Apenas informativo: o texto colado não preenche as respostas. Abaixo, cada pergunta mostra a resposta anterior e o formulário compara com o que você registrar agora.' }),
      I('4', 'Comparação automática com a consulta anterior', NOTE('segCmp')),
      I('5', 'Retorno em relação ao agendado', S('seg_retorno', ['No prazo', 'Antes do prazo (intercorrência)', 'Atrasado'])),
      I('6', 'Intercorrências desde a última consulta', S('seg_interc', ['Nenhuma', { v: 'Sim', sub: T('seg_interc_desc', { w: 'xl', ph: 'Descreva' }) }])),
      I('7', 'Atendimento de urgência ou internação desde a última consulta', S('seg_urg', ['Não', { v: 'Sim', sub: T('seg_urg_desc', { w: 'xl', ph: 'Local, motivo e data' }) }])),
      I('8', 'Seguiu o plano combinado (orientações e medicamentos)', S('seg_plano', ['Totalmente', 'Parcialmente', 'Não seguiu'])),
      I('9', 'Mudança de medicamentos desde a última consulta', S('seg_med', ['Não', { v: 'Sim', sub: T('seg_med_desc', { w: 'xl', ph: 'Quais e por quê' }) }])),
      I('10', 'Metas pactuadas anteriormente', S('seg_metas', ['Atingidas', 'Parcialmente atingidas', 'Não atingidas', 'Não havia metas'])),
      I('11', 'Exames solicitados na consulta anterior', S('seg_exames', ['Todos realizados', 'Parte realizados', 'Nenhum realizado', 'Não havia solicitação'])),
      I('12', 'Encaminhamentos da consulta anterior', S('seg_enc', ['Concluídos', 'Em andamento', 'Não realizados', 'Não havia'])),
      I('13', 'Sintomas novos ou piora de sintomas', S('seg_sint', ['Não', { v: 'Sim', sub: T('seg_sint_desc', { w: 'xl', ph: 'Descreva' }) }])),
    ],
  };
const OBJ_N = {};
const objN = (id) => OBJ_N[id] || '?';
(function restructure() {
  const find = (id) => { for (const s of SECTIONS) { const k = s.items.findIndex((it) => it.parts && it.parts.some((p) => p.id === id)); if (k >= 0) return { s, k }; } return null; };
  const take = (id) => { const f = find(id); return f.s.items.splice(f.k, 1)[0]; };
  const copy = (id) => { const f = find(id); return Object.assign({}, f.s.items[f.k]); };
  const cad = SECTIONS.find((s) => s.id === 'cadastro');
  cad.title = 'Dados do paciente, atendimento e diagnósticos'; cad.groupTitle = 'Identificação do Paciente';
  cad.groupNote = 'Nome completo e data de nascimento ficam só no PDF; o texto usa iniciais e idade.';
  const gest = OFF(I('G', 'Gestante', S('gestante', SN, { inline: true }), D('dum', { label: 'DUM' }), NOTE('igTxt')), (d) => d.genero === 'Masculino', 'Desativado: aplica-se ao gênero feminino.');
  const itNome = take('nome'), itMotivo = take('motivo'), itTipo = take('tipo'), itIdade = take('idade');
  const itNomeC = cad.items.find((it) => it.parts.some((q) => q.id === 'nome_completo'));
  const itNasc = cad.items.find((it) => it.parts.some((q) => q.id === 'dnasc'));
  cad.items.length = 0;
  cad.items.push(itNomeC, itNome, itNasc, itIdade, take('genero'), gest, itMotivo, itTipo, copy('has'), copy('dia'));
  { const sv = SECTIONS.find((x) => x.id === 'saude'); sv.items = sv.items.filter((it) => !it.parts.some((q) => q.id === 'has' || q.id === 'dia')); }
  itNomeC.head = 'Dados do paciente'; itMotivo.head = 'Demanda da Consulta'; cad.items[8].head = 'Diagnósticos';

  cad.items.forEach((it) => { if (it.label === 'Diagnóstico de Hipertensão Arterial Sistêmica (HAS)') it.label = 'Hipertensão Arterial Sistêmica (HAS)'; if (it.label === 'Diagnóstico de Diabetes Mellitus (DIA)') it.label = 'Diabetes Mellitus (DIA)'; });
  const ant1 = { group: 'Antecedentes', groupTitle: 'Antecedentes', groupNote: '', id: 'cidadao', title: 'Cidadão', nav: 'Cidadão', items: [] };
  ['pront', 'microarea'].forEach((id) => take(id));
  ['estcivil', 'religiao', 'escolaridade', 'etnia', 'emprego', 'ocupacao', 'vulnerab', 'horario', 'reside', 'suporte', 'comorb'].forEach((id) => ant1.items.push(take(id)));
  const SIMDESC = (id, desc, ph) => S(id, ['Não', { v: 'Sim', label: 'Sim. ' + ph, sub: T(id + '_desc', { w: 'xl', title: true }) }]);
  const YL = (id, label, add) => LIST(id + '_lista', { label, add, item: 'Registro', year: true });
  ant1.items.push(
    I('C1', 'Já realizou alguma cirurgia?', S('cirurgia', SN), YL('cirurgia', 'Qual cirurgia e em que ano? (um registro por linha)', 'Adicionar cirurgia')),
    I('C2', 'Já precisou de internação hospitalar?', S('internacao', SN), YL('internacao', 'Qual o motivo e em que ano? (um registro por linha)', 'Adicionar internação')),
    I('C3', 'Possui alergia a medicamentos, alimentos ou outras substâncias?', S('alergia_med', SN), YL('alergia_med', 'Qual substância, qual reação e em que ano? (um registro por linha)', 'Adicionar alergia')),
    I('C4', 'Apresenta alguma sequela, limitação física ou condição permanente que interfira nas atividades diárias ou no cuidado em saúde?', SIMDESC('sequela', 'sequela', 'Descreva:')));
  const gineco = [
    I('G1', 'Ciclos menstruais regulares (entre 21 e 35 dias)', S('ciclo_reg', ['Sim', 'Não']), N('ciclo_dias', { label: 'Duração', unit: 'dias em média', w: 'xs' })),
    I('G2', 'Apresenta dores pré-menstruais nos ciclos (nos últimos 6 meses antes da gravidez)', S('dor_pre', ['Não', 'Sim (03 ou mais vezes)', 'Às vezes (até 02 vezes)'])),
    I('G3', 'Menarca precoce (< 12 anos)', S('menarca', [{ v: 'Sim', sub: N('menarca_idade', { label: 'Idade da menarca', unit: 'anos', w: 'xs' }) }, 'Não'])),
    I('G4', 'Último método contraceptivo que utilizava', S('contracep', ['Nenhum', 'Oral', 'Injetável mensal', 'Injetável trimestral']), N('contracep_meses', { label: 'Maior duração sem interromper', unit: 'meses em média', w: 'xs' })),
    I('G5', 'Tratamento de infertilidade (uso de medicamentos)', S('infert', ['Sim', 'Não'])),
    I('G6', 'Relata histórico de candidíase recorrente', S('candid', ['Sim', 'Não'])),
    I('G7', 'Relata histórico de dispareunia (dor na relação sexual)', S('dispar', ['Sim', 'Não'])),
  ];
  gineco.forEach((it) => { it.hideIf = (d) => d.genero === 'Masculino'; });
  gineco[0].head = 'Ginecológicos';
  ant1.items.push(...gineco);
  const obst = [];
  const QTD = (id) => S(id, ['Não', { v: 'Sim', sub: N(id + '_qtd', { label: 'Quantidade', w: 'xs' }) }], { inline: true });
  const O = (...a) => { const it = I(...a); obst.push(it); return it; };
  O('O1', 'Nº de gestações prévias (excluir a atual)', N('gest_prev', { unit: 'gestações', w: 'xs' })).head = 'Obstétricos';
  obst[0].head2 = 'Gestações e partos';
  O('O2', 'Desfechos das gestações anteriores', N('nasc_vivos', { label: 'Nascidos vivos', w: 'xs' }), N('filhos_vivos', { label: 'Filhos vivos', w: 'xs' }), N('abortos', { label: 'Abortos (até 20 sem.)', w: 'xs' }), N('obitos_fetais', { label: 'Óbitos fetais', w: 'xs' }));
  O('O3', 'Tipo de parto', N('partos_vag', { label: 'Vaginais', w: 'xs' }), N('partos_ces', { label: 'Cesários', w: 'xs' }), M('ces2', ['2º ou mais cesárias prévias']));
  O('O4', 'Gravidez ectópica', S('ectopica', SN, { inline: true }));
  O('O5', 'Idade da primeira gestação', N('idade_1gest', { unit: 'anos', w: 'xs' }));
  O('O6', 'Intervalo desde a última gestação', S('intervalo', ['> 2 anos', '< 2 anos'], { inline: true }));
  O('O7', 'Recém-nascido pré-termo (< 37 semanas)', QTD('rn_pre')).head2 = 'Recém-nascidos de gestações anteriores';
  O('O8', 'Recém-nascido pós-termo (> 42 semanas)', QTD('rn_pos'));
  O('O9', 'Recém-nascido macrossômico (> 4000 g)', QTD('rn_4000'));
  O('O10', 'Recém-nascido com baixo peso (< 2500 g)', QTD('rn_2500'));
  O('O11', 'Histórico de pré-eclâmpsia', S('preeclampsia', SN, { inline: true })).head2 = 'Intercorrências';
  O('O12', 'Restrição de crescimento fetal', S('rcf', SN, { inline: true }));
  O('O13', 'Ganho ponderal > 12 kg na gestação anterior', S('ganho12', SN, { inline: true }));
  O('O14', 'Complicação no puerpério', S('compl_puer', SN, { inline: true }));
  O('O15', 'Psicose puerperal / depressão pós-parto', S('psicose_puer', SN, { inline: true }));
  O('O16', 'Amamentação por menos de 6 meses', S('amament6', SN, { inline: true })).head2 = 'Amamentação';
  O('O17', 'Histórico de mastite', S('mastite', SN, { inline: true }));
  const nulig = (d) => d.genero === 'Masculino' || d.gest_prev === '0';
  obst.forEach((it) => { it.hideIf = it.n === 'O1' ? ((d) => d.genero === 'Masculino') : nulig; });
  ant1.items.push(...obst);
  {
    const novos = [];
    const A1 = (nulo, ...a) => { const it = I(...a); it.t1 = true; it.hideIf = (d) => !tri1(d) || (nulo && d.gest_prev === '0'); novos.push(it); return it; };
    const ABO = ['A', 'B', 'AB', 'O', 'Não sabe'], RH = [{ v: '+', label: 'Rh +' }, { v: '-', label: 'Rh -' }, 'Não sabe'];
    A1(false, 'T1', 'Tipo sanguíneo da gestante', S('abo_mae', ABO), S('rh_mae', RH)).head2 = '1º Trimestre: tipagem, Rh e mamas';
    A1(false, 'T2', 'Tipo sanguíneo do pai do embrião/feto', S('abo_pai', ABO), S('rh_pai', RH));
    A1(false, 'T3', 'Isoimunização Rh', S('isoimun', ['Sim', 'Não', 'Não sabe'], { inline: true }));
    A1(false, 'T4', 'Mamilo invertido', S('mamilo_inv', SN, { inline: true }));
    A1(false, 'T5', 'Alteração de mamas (cirurgia)', S('cir_mama', SN, { inline: true }));
    A1(true, 'T6', 'Histórico de gemelaridade', S('gemelar_hist', SN, { inline: true })).head2 = '1º Trimestre: histórico obstétrico complementar';
    A1(true, 'T7', 'Acretismo placentário', S('acretismo', SN, { inline: true }));
    A1(true, 'T8', 'Incompetência istmocervical', S('iic', SN, { inline: true }));
    A1(true, 'T9', 'Mortes neonatais', N('morte_neo_prec', { label: 'Precoces (< 7 dias)', w: 'xs' }), N('morte_neo_tard', { label: 'Tardias (7 a 28 dias)', w: 'xs' }));
    A1(true, 'T10', 'Histórico de recém-nascido com', M('rn_hist', ['Icterícia', 'Transfusão', 'Hipoglicemia', 'Infecção', 'Nenhuma dessas'], { excl: 'Nenhuma dessas' }));
    const tip = novos.splice(0, 5);
    ant1.items.push(...novos);
    obst.forEach((it) => { it.t1ant = true; }); novos.forEach((it) => { it.t1ant = true; });

    const obj = [];
    const B1 = (...a) => { const it = I(...a); it.t1 = true; it.hideIf = (d) => !tri1(d); obj.push(it); return it; };
    const SNQ = ['Não', 'Sim'], EX = ['Solicitado', 'Avaliado', 'Não'];
    Object.assign(B1('OB1', 'Peso pré-gestacional (peso anterior)', N('peso_pre', { unit: 'kg' })), { head: 'Estado nutricional' });
    B1('OB2', 'IMC pré-gestacional', N('imc_pre', { unit: 'kg/m²', auto: true }), NOTE('imcPreTxt'));
    Object.assign(B1('OB3', 'Ganho ponderal até 13 semanas', N('ganho_pond', { unit: 'kg', auto: true }), S('ganho_cls', ['Adequado', 'Abaixo do recomendado', 'Acima do recomendado'], { auto: true }), NOTE('ganhoTxt')), { desc: 'Até 13 semanas: IMC < 18,5: 0,2 a 1,2 kg; 18,5 a 24,9: -1,8 a 0,7 kg; 25 a 29,9: -1,6 a -0,05 kg; ≥ 30: -1,6 a -0,05 kg.' });
    B1('OB4', 'Frequência respiratória (FR)', N('fr', { unit: 'rpm', w: 'xs' })).head = 'Avaliação obstétrica';
    B1('OB5', 'Batimentos cardiofetais (BCF) e altura uterina (AU)', N('bcf', { label: 'BCF', unit: 'bpm', w: 'xs' }), N('au', { label: 'AU', unit: 'cm', w: 'xs' }), M('intrapelvico', ['BCF e AU intrapélvicos']));
    B1('OB6', 'Urina (eliminação)', S('urina_elim', ['Normal', 'Alterada'], { inline: true }));
    B1('OB7', 'Eliminação intestinal', S('intestino', ['Regular', { v: 'Irregular', sub: N('intestino_dias', { label: 'Dias sem evacuar', w: 'xs' }) }]));
    B1('OB8', 'Palpação de pescoço, região cervical e axilar alterada', S('palp_cerv', SNQ, { inline: true })).head = 'Exame físico obstétrico';
    B1('OB9', 'Mucosa ocular', M('mucosa_oc', ['Normocorada', 'Hipocorada', 'Hidratada']));
    B1('OB10', 'Alterações de pele na gestação', M('pele_gest', ['Pitiríase versicolor', 'Cloasma', 'Estrias', 'Linha nigra']));
    B1('OB12', 'Linfonodos inguinais', S('linf_ing', ['Impalpáveis', 'Palpáveis'], { inline: true }));
    B1('OB13', 'Abdome gestacional', M('abd_gest', ['Inalterado', 'Distendido', 'Estrias'], { excl: 'Inalterado' }));
    B1('OB14', 'Varizes', S('varizes', SNQ, { inline: true }));
    B1('OB15', 'Queixas vaginais', M('queixa_vag', ['Sem queixas', 'Leucorreia', 'Prurido', 'Odor fétido', 'Sangramento', 'Edema das glândulas de Bartholin'], { excl: 'Sem queixas' }));
    B1('OB16', 'MMSS ou face com edemas', S('edema_sup', ['Não', { v: 'Sim', sub: N('edema_sup_cruz', { label: '+', unit: '/+4', w: 'xs' }) }]));
    B1('OB17', '1ª bateria de exames (até 12 semanas)', S('bateria1', ['Solicitada', 'Avaliada', 'Não'], { inline: true })).head = 'Exames do 1º trimestre';
    B1('OB18', 'Teste rápido do 1º trimestre (até 12 semanas)', S('tr1', ['Realizado', 'Não realizado'], { inline: true }));
    B1('OB19', 'USG do 1º trimestre (7 a 10 semanas)', S('usg1', EX, { inline: true }));
    B1('OB20', 'USG morfológica do 1º trimestre (11 a 14 semanas)', S('usg_morf', EX, { inline: true }));
    tip.slice(3).forEach((it) => { delete it.t1ant; obj.push(it); });
    {
      const med = SECTIONS.find((x) => x.id === 'medidas');
      ['peso_pre', 'imc_pre', 'ganho_pond', 'bcf'].forEach((id) => { const k = obj.findIndex((it) => it.parts.some((q) => q.id === id)); const it = obj.splice(k, 1)[0]; delete it.head; med.items.push(it); });
      let nx = 0;
      obj.forEach((it, i) => { const ex = it.parts.some((q) => ['bateria1', 'tr1', 'usg1', 'usg_morf'].includes(q.id)); it.n = ex ? 'EX' + (++nx) : 'OB' + (i + 1); delete it.head; });
    }
    SECTIONS.splice(SECTIONS.findIndex((x) => x.id === 'saude'), 0, { group: 'Subjetivo', groupTitle: 'Subjetivo — Gestação (1º Trimestre)', id: 'gestsub', title: 'Gestação atual: 1º Trimestre', nav: 'Gestação',
      items: GS.map(([id, q, , opts, head, lista], i) => {
        const it = I('SG' + (i + 1), q, (id === 'gs_diag' ? M : S)(id, opts));
        if (lista) { it.parts.push(LIST(id + '_lista', { label: lista, add: 'Adicionar linha', item: 'Registro' })); LISTCTRL[id + '_lista'] = id; TC_LISTS_GS.push(id + '_lista'); TC_LISTS.push(id + '_lista') /* SOAPP v1: util carrega antes do esquema */; }
        if (head) it.head = head; it.t1 = true; it.hideIf = (d) => !tri1(d);
        if (id === 'gs_manteve') OFF(it, (d) => d.gs_medcont === 'Não', 'Desativado: a gestante não fazia uso contínuo de medicamentos antes da gravidez (item anterior = Não).');
        return it;
      }).concat([tip[0], tip[2], tip[1]].map((it, j) => { delete it.head2; delete it.t1ant; it.n = 'SG' + (GS.length + 1 + j); if (j === 0) it.head = 'Tipagem sanguínea e Rh';
        if (j === 1) OFF(it, (d) => d.rh_mae === '+', 'Desativado: gestante com Rh + (item de tipo sanguíneo da gestante); a isoimunização Rh se aplica a Rh negativo.'); return it; })) });
    {
      const cad = SECTIONS.find((x) => x.id === 'cadastro'), k6 = cad.items.findIndex((it) => it.parts.some((p) => p.id === 'gestante'));
      const mk = (n, q, id) => { const it = I(n, q, S(id, ['Sim', 'Não'], { inline: true })); it.t1 = true; it.fixo = true; it.hideIf = (d) => d.gestante !== 'Sim' || d.genero === 'Masculino'; return it; };
      cad.items.splice(k6 + 1, 0, mk('6a', 'Gestação foi planejada?', 'gest_planej'), mk('6b', 'Gestação desejada?', 'gest_desej'), mk('6c', 'Primeira consulta iniciada, oportunamente, até a 12ª semana?', 'gest_oport'));
    }
    SECTIONS.splice(SECTIONS.findIndex((x) => x.id === 'medidas') + 1, 0, { group: 'Objetivo', id: 'obst1t', title: 'Exames do 1º Trimestre', nav: 'Exames 1ºT', items: obj });
    // gestante sem HAS/DIA: circunferências de adulto não fazem parte do roteiro obstétrico
    SECTIONS.find((x) => x.id === 'medidas').items.forEach((it) => { if (it.parts.some((q) => ['ca', 'cb', 'cp', 'ca_risco', 'cb_risco', 'cp_risco', 'cp_idoso', 'imc30', 'creat', 'rca'].includes(q.id))) it.hideIf = (d) => tri1(d) && !condOn(d); });
  }
  { const cp = ant1.items.find((it) => it.parts.some((q) => q.id === 'comorb')).parts[0]; cp.opts.sort((x, y) => x.label.localeCompare(y.label, 'pt-BR', { sensitivity: 'base' })); }
  ant1.items[0].head = 'Geral';
  ant1.items.find((it) => it.parts.some((p) => p.id === 'comorb')).head = 'Histórico de Condições de Saúde';
  const FAM = ['Hipertensão Arterial', 'Diabetes Mellitus', 'Dislipidemia', 'Obesidade', 'AVC', 'IAM', 'ICC', 'Arritmias', 'Doença Renal', 'Neoplasia', 'Depressão', 'Sofrimento Mental', 'Hipotireoidismo', 'Osteoporose', 'Anemias', 'Hiperferritinemia', 'Asma', 'Epilepsia', 'Tuberculose', 'Doença de Chagas', 'Câncer de Mama', 'Câncer de Próstata', 'Câncer Colorretal', 'Dependência Química'];
  SECTIONS.splice(SECTIONS.findIndex((x) => x.id === 'ident'), 1);
  SECTIONS.find((x) => x.id === 'saude').groupTitle = 'Subjetivo — Condições de Saúde e Tratamento';
  const k = SECTIONS.findIndex((s) => s.id === 'saude');
  SECTIONS.splice(k, 0, ant1);
  { const iq = SECTIONS.findIndex((x) => x.id === 'comorb'); const q = SECTIONS.splice(iq, 1)[0]; q.nav = 'Queixas'; SECTIONS.splice(SECTIONS.findIndex((x) => x.id === 'estilo') + 1, 0, q); }
  { const gs = SECTIONS.splice(SECTIONS.findIndex((x) => x.id === 'gestsub'), 1)[0]; SECTIONS.splice(SECTIONS.findIndex((x) => x.id === 'saude'), 0, gs); }
  { const nm = nutModelo(), at = SECTIONS.findIndex((x) => x.id === 'gestsub');
    SECTIONS.splice(at, 0,
      { group: 'Subjetivo', groupTitle: 'Subjetivo — Nutrição (APS)', id: 'nutsub', title: 'Subjetivo nutricional', nav: 'Subj. Nutrição', items: nm.sub },
      { group: 'Objetivo', groupTitle: 'Objetivo — Avaliação nutricional (APS)', id: 'nutobj', title: 'Objetivo nutricional', nav: 'Obj. Nutrição', items: nm.obj }); }
  // numeração por capítulo: cada capítulo recomeça em 1 (Objetivo mantém a sua)
  const chap = (s) => (s.group === 'Antecedentes' ? s.id : s.group);
  const cnt = {};
  SECTIONS.forEach((s) => { if (s.group === 'Objetivo') return; s.items.forEach((it) => { if (it.fixo || s.id === 'gestsub') return; const key = chap(s); cnt[key] = (cnt[key] || 0) + 1; (SN_MAP[key] = SN_MAP[key] || {})[it.n] = String(cnt[key]); it.n = String(cnt[key]); }); });
  const OLD = {};
  Object.values(SN_MAP).forEach((m) => Object.assign(OLD, m));
  const fix = (t, key) => t.replace(/item (\d+[a-z]?)(?= \(| do Subjetivo)/g, (m, x) => 'item ' + ((SN_MAP[key] || {})[x] || x));
  SECTIONS.forEach((s) => s.items.forEach((it) => {
    if (it.offMsg) it.offMsg = fix(it.offMsg, 'Subjetivo');
    if (it.label && /do Subjetivo/.test(it.label)) it.label = fix(it.label, 'Subjetivo');
  }));
  { let n = 0; SECTIONS.forEach((s) => { if (s.group !== 'Objetivo') return; s.items.forEach((it) => { if (/^\d+$/.test(it.n)) { it.n = String(++n); } if (/^\d+$/.test(it.n)) it.parts.forEach((q) => { if (q.id) OBJ_N[q.id] = it.n; }); }); }); }
  SN_MAP.gen = 'Identificação do Paciente';
  SECTIONS.unshift(SEG_SECTION);
  SECTIONS.unshift({ group: 'Tipo', groupTitle: 'Tipo de Consulta', id: 'tipo', title: 'Tipo de consulta', nav: 'Tipo', items: [I('T', 'Tipo de consulta (opção única)', S('tipo_consulta', TIPO_OPTS)), Object.assign(OFF(I('C', 'Profissional do atendimento (APS)', S('comp_area', ['Profissional da Nutrição', 'Profissional da Pediatria'], { inline: true })), (d) => !['prim', 'seg'].includes(tipoKey(d.tipo_consulta)), 'Desativado: escolha a Primeira Consulta ou a Consulta de Seguimento.'), { hideIf: (d) => d.formulario !== 'APS' }), Object.assign(OFF(I('P', 'Data do parto', D('dparto', { label: 'Data do parto' }), NOTE('puerTxt')), (d) => tipoKey(d.tipo_consulta) !== 'puer', 'Desativado: aplica-se à Consulta Puerperal.'), { hideIf: (d) => (d.formulario && d.formulario !== 'eSF') })] });
})();

export { SECTIONS, DESC_PRIM, DESC_SEG, TIPO, TIPO_OPTS, SN_MAP, SEG_SECTION, OBJ_N, objN };
