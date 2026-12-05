# SOAPP SUS 2027: Avaliação SOAP + Praticidade

Roteiro de consulta no modelo SOAP para a Atenção Primária à Saúde (eSF, eSB, APS e eMulti).
O profissional preenche o formulário, e o app monta o texto corrido (Subjetivo, Objetivo, Avaliação e Plano), calcula IMC, riscos e alertas, lê o PDF dos exames laboratoriais e gera um documento em PDF.

**Privacidade:** tudo roda no navegador. Nenhum dado é enviado a servidor nem gravado no aparelho, e ao fechar a página as respostas são perdidas. O PDF dos exames também é lido localmente.

## Acesso de teste

O app abre com uma tela de login de **teste**: qualquer e-mail válido e a senha `vegetal`. A sessão dura até fechar a aba, e **Sair** apaga o formulário.
Isso **não é segurança**, porque o app roda todo no navegador e a checagem pode ser contornada. Para restringir o acesso de verdade, use um serviço de contas (ex.: Supabase Auth) ou a proteção de acesso do Netlify.

## Tecnologia

- Angular 19 (componentes standalone, signals, OnPush) e PWA (funciona offline depois do primeiro acesso)
- `src/app/core/soapp-core.ts`: núcleo clínico (esquema do formulário, cálculos, texto corrido, leitura de exames e gerador de PDF). É uma porta fiel do HTML original ([referencia/](referencia/)); as correções desta versão estão marcadas com `SOAPP v1:`.
- `src/app/core/estado.ts`: separa o que foi digitado do "estado efetivo". Itens ocultos ficam fora do texto e do PDF, mas o que foi digitado não se perde.
- `src/app/core/visao.ts`: decide quais seções e itens aparecem, em que ordem e com qual numeração.
- pdf.js e as fontes são servidos pelo próprio site, sem CDN.

## Comandos

```bash
npm install
npm start        # desenvolvimento em http://localhost:4200
npm test         # testes do núcleo clínico
npm run build    # gera dist/soapp/browser
```

## Publicação (Netlify)

O [netlify.toml](netlify.toml) já define o build (`npm run build`), a pasta publicada (`dist/soapp/browser`), o Node 20 e os cabeçalhos de segurança (CSP restritiva).
Com o repositório conectado ao Netlify, cada push na `main` publica uma nova versão.

## Correções em relação ao HTML original

- Os dados não são mais apagados quando um item fica oculto ou desativado.
- A linha de registro e as sinalizações de continuidade saem no texto copiado, e a consulta de seguimento as lê de volta sem inventar respostas.
- O PDF mostra SpO₂, ↓ e ↑ corretamente (antes saía "?").
- PA ≥ 140 x 90 gera sinalização (antes 140 x 95 não gerava).
- IMC ≥ 30 é obesidade, classificado pelo valor exibido (antes 30,0 podia ficar de fora).
- Anemia na gestação usa o corte de 11 g/dL.
- A opção "Nenhum pulso palpável" entra no risco do pé diabético.
- O modo escuro foi corrigido, e o app não depende mais de CDN.

## Pendências conhecidas

- O núcleo clínico ainda é um arquivo único sem tipos; o próximo passo é dividi-lo em módulos tipados com testes.
- A TFG ainda é escolhida pela etnia (equação antiga); vale adotar o CKD-EPI 2021, que não usa raça.
- Há cortes de HDL, colesterol e LDL inconsistentes entre o alerta e o texto, e o risco cardiovascular procura opções de AVC/IAM que não existem no formulário.
