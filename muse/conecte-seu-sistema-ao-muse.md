# Conecte o sistema do seu motel ao Muse

Escola de Motelaria · Hub Nova Motelaria · versão 1, de 11/12/2026

O Muse é um produto da Meta. A Escola de Motelaria não tem vínculo com a Meta.

## Parte 1: para você, dono do motel

### O que muda

Sem a conexão, o Muse só sabe o que você conta para ele. Com a conexão, ele lê os números direto do sistema do seu motel, pelo Hub Nova Motelaria. Você não digita nada.

Ele passa a responder pedidos como:

- "Como foi a semana do motel?"
- "Compara dezembro com novembro."
- "Qual dia da semana fatura menos?"
- "Qual categoria de suíte tem o melhor RevPAR?"
- "Me mostra a tabela de preços e de quando ela é."

O que ele lê: faturamento, locações, ticket médio, RevPAR e giro, no total, por categoria de suíte, por dia da semana e dia a dia, e a tabela de preços guardada no Hub.

### Quem pode conectar

- Motel com o sistema de gestão já conectado no Hub Nova Motelaria. A conexão do sistema faz parte do plano Profissional e do MotelMind.
- Os números por período funcionam hoje com **Motel Mais** e **Sismotel**. Com Control-In, Ecxus e InfoMotel, o Muse reconhece o motel, mas os números por período ainda não estão disponíveis.

### Como conectar, em 3 passos

1. Entre em **novamotelaria.com.br/conectar**, no bloco "Muse, a IA da Meta", e clique em **Gerar chave**. Copie a chave na hora: ela aparece uma vez só.
2. Abra uma conversa nova no Muse, anexe este arquivo e escreva **conecta meu motel**.
3. Quando o Muse abrir a janela **Adicionar conector personalizado**, cole a chave lá e clique em Adicionar.

A chave vai só nessa janela. Nunca cole a chave no chat, nem mande para ninguém. Se a chave vazar, cancele no Hub e gere outra.

Depois de conectar, o Muse faz um teste: diz o nome do motel, os números dos últimos 7 dias e de quando é a tabela de preços. Confira com o que você vê no sistema.

### Ainda não tem o sistema conectado no Hub?

Fale com a Escola de Motelaria no WhatsApp e diga que quer conectar o sistema do seu motel ao Muse:
https://wa.me/5547991830534?text=Quero%20conectar%20o%20sistema%20do%20meu%20motel%20ao%20Muse

### Segurança

- É só leitura. O Muse não muda preço, não lança nada e não mexe no sistema do motel.
- Não passa dado de cliente, placa nem locação individual. Só números somados.
- Você cancela a chave quando quiser, em novamotelaria.com.br/conectar. O Muse para de ler na hora.

## Parte 2: para o Muse

Versão 1, de 10/12/2026.

Este documento descreve a API de leitura do Hub Nova Motelaria. Com ela o Muse consulta os números do motel direto no sistema de gestão do motel (Sismotel ou Motel Mais), passando pelo Hub. O dono não precisa digitar número nenhum.

Para o Muse: use esta parte para criar o conector personalizado do Hub na conta do dono. Tudo que você precisa para chamar a API está aqui.

## Resumo

- Endereço base: `https://cmrydpojogzofzfzwjhi.supabase.co/functions/v1/muse-api`
- Só leitura. Todas as rotas usam GET. A API não grava, não altera e não apaga nada.
- Só número agregado. Não existe rota com locação individual, placa, nome ou qualquer dado de cliente.
- Autenticação por chave do motel, enviada no cabeçalho.
- Respostas em JSON, pequenas. A maior resposta (92 dias com lista por dia) fica perto de 15 KB.
- Valores em reais, com ponto como separador decimal. Exemplo: `1234.56`.
- Dado que não existe vem como o texto `"indisponível"`. Nunca troque por zero e nunca estime.

## Autenticação

O dono do motel gera a chave no Hub: `https://novamotelaria.com.br/conectar`, bloco "Muse, a IA da Meta", botão "Gerar chave".

- Formato da chave: `hubm_` seguido de 48 caracteres (letras de a até f e números).
- A chave é duradoura. Não expira sozinha. Só para de valer se o dono cancelar ou gerar outra.
- Cada chave vale para um motel só.
- Envie a chave em todas as chamadas, neste cabeçalho:

```
Authorization: Bearer hubm_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

Também é aceito o cabeçalho `x-api-key: hubm_...`.

Regra de segurança: a chave é digitada só na página segura do Muse. Nunca peça a chave no chat e nunca mostre a chave em resposta.

A cada chamada a API confere três coisas: se a chave existe, se quem gerou ainda tem acesso ao motel e se o plano do Hub está ativo.

## Rota 1: quem é o motel

```
GET /v1/motel
```

Use primeiro. Ela diz qual é o motel, qual sistema ele usa e o que dá para consultar.

Exemplo de resposta (números fictícios):

```json
{
  "ok": true,
  "motel": { "nome": "Motel Aurora", "cidade": "Campinas", "estado": "SP", "periodo_base_horas": 3 },
  "sistema": { "nome": "Motel Mais", "conexao": "ativa", "ultima_atualizacao_do_painel": "2026-12-09T08:00:00+00:00" },
  "categorias": [
    { "categoria": "Standard", "suites": 15 },
    { "categoria": "Luxo", "suites": 6 },
    { "categoria": "Hidro", "suites": 4 }
  ],
  "consultas": { "periodo": true, "precos": true },
  "limites": { "periodo_maximo_dias": 92, "consultas_por_hora": 120, "consultas_de_periodo_por_hora": 40 },
  "consultado_em": "2026-12-10T14:00:00.000Z"
}
```

Como ler:

- `consultas.periodo`: se for `false`, a rota 2 não funciona para este motel. Peça os números ao dono.
- `consultas.precos`: se for `false`, a rota 3 não funciona para este motel. Peça os preços ao dono.
- `sistema.conexao`: pode ser `ativa`, `com erro` ou `aguardando os dados de acesso`.
- `periodo_base_horas`: duração do período padrão do motel, em horas.
- `categorias` pode vir como `"indisponível"`. A quantidade de suítes de uma categoria também.

## Rota 2: números de um período

```
GET /v1/periodo?de=AAAA-MM-DD&ate=AAAA-MM-DD
```

- `de` e `ate` são obrigatórios, no formato ano, mês e dia. Os dois dias entram na conta.
- Período máximo por chamada: 92 dias. Para períodos maiores, faça mais de uma chamada.
- A consulta é feita ao vivo no sistema do motel. Costuma responder em 1 a 15 segundos.
- Para comparar dois períodos, faça duas chamadas.
- Para ver um dia só, use a mesma data em `de` e `ate`.

Exemplo de resposta (números fictícios):

```json
{
  "ok": true,
  "motel": "Motel Aurora",
  "sistema": "Motel Mais",
  "fonte": "consulta ao vivo no sistema do motel",
  "periodo": { "de": "2026-12-01", "ate": "2026-12-07", "dias": 7 },
  "moeda": "BRL",
  "numeros": {
    "faturamento": 48300.0,
    "locacoes": 420,
    "ticket_medio": 115.0,
    "suites": 25,
    "revpar": 276.0,
    "giro_por_suite_por_dia": 2.4,
    "hospedagem": "indisponível",
    "consumo": "indisponível"
  },
  "por_categoria": [
    { "categoria": "Standard", "suites": 15, "locacoes": 260, "faturamento": 23400.0, "ticket_medio": 90.0, "revpar": 222.86, "giro_por_suite_por_dia": 2.48 }
  ],
  "por_dia_da_semana": [
    { "dia": "segunda", "vezes_no_periodo": 1, "faturamento": 4100.0, "locacoes": 38 }
  ],
  "por_dia": [
    { "data": "2026-12-01", "dia": "terça", "faturamento": 4500.0, "locacoes": 41, "ticket_medio": 109.76 }
  ],
  "como_ler": { "revpar": "faturamento dividido por (suítes x dias do período)" },
  "avisos": ["Cada locação conta no dia da entrada."],
  "consultado_em": "2026-12-10T14:00:00.000Z"
}
```

Definições, sempre iguais:

| Campo | O que é |
|---|---|
| `faturamento` | total em reais no período |
| `locacoes` | quantidade de entradas no período |
| `ticket_medio` | faturamento dividido pelas locações |
| `suites` | quantidade de suítes do motel |
| `revpar` | faturamento dividido por (suítes x dias do período) |
| `giro_por_suite_por_dia` | locações divididas por (suítes x dias do período) |
| `hospedagem` e `consumo` | divisão do faturamento entre locação da suíte e consumo |
| `vezes_no_periodo` | quantas vezes aquele dia da semana aparece no período |

Diferenças entre os sistemas:

| Informação | Motel Mais | Sismotel |
|---|---|---|
| Totais do período | sim | sim |
| Hospedagem e consumo separados | indisponível | sim |
| Por categoria: locações, faturamento e ticket | sim | sim |
| Por categoria: suítes, RevPAR e giro | sim | indisponível |
| Por dia da semana: faturamento | sim | sim |
| Por dia da semana: locações | sim | indisponível |
| Lista por dia | sim | indisponível (consulte um dia por vez) |

Leia sempre o campo `avisos`. Ele explica o que ficou de fora naquela resposta. Repasse ao dono o aviso que mudar a leitura do número.

Se `locacoes` vier zero, a resposta traz um aviso. Confirme o período com o dono antes de concluir que o motel ficou parado.

## Rota 3: tabela de preços

```
GET /v1/precos
```

Devolve a tabela de preços por categoria guardada no Hub.

Exemplo de resposta (números fictícios):

```json
{
  "ok": true,
  "motel": "Motel Aurora",
  "periodo_base_horas": 3,
  "moeda": "BRL",
  "precos": [
    { "categoria": "Standard", "periodo_normal": 89.0, "periodo_reduzido": 69.0, "hora_adicional": 25.0, "pernoite_semana": 169.0, "pernoite_fim_de_semana": 199.0 }
  ],
  "atualizado_em": "2026-11-30T23:19:22+00:00",
  "avisos": ["Preços guardados no Hub na última atualização. Promoções com data marcada não entram. Confirme com o dono antes de propor mudança."],
  "consultado_em": "2026-12-10T14:00:00.000Z"
}
```

| Campo | O que é |
|---|---|
| `periodo_normal` | preço do período base, sem promoção |
| `periodo_reduzido` | menor preço recorrente do período base (tarifa de horário ou dia mais fraco) |
| `hora_adicional` | preço de cada hora além do período |
| `pernoite_semana` | pernoite de 12 horas, de segunda a quinta |
| `pernoite_fim_de_semana` | pernoite de 12 horas, de sexta a domingo |

Esta rota não consulta o sistema ao vivo. Olhe `atualizado_em` e diga ao dono de quando é a tabela. Hoje ela existe para motéis com Motel Mais. Nos outros sistemas a resposta vem com `ok: false` e o erro `tabela_de_precos_indisponivel`.

## Quando algo não dá certo

Toda resposta com problema tem este formato:

```json
{ "ok": false, "erro": "codigo_do_erro", "mensagem": "explicação em português simples" }
```

A `mensagem` já vem pronta para repassar ao dono.

| Código HTTP | `erro` | O que significa | O que fazer |
|---|---|---|---|
| 401 | `chave_ausente` | a chamada veio sem chave | enviar o cabeçalho de autenticação |
| 401 | `chave_invalida` | a chave não existe | pedir ao dono para gerar outra no Hub e colar na página segura |
| 401 | `chave_cancelada` | o dono cancelou a chave | pedir ao dono para gerar outra no Hub |
| 403 | `sem_plano` | o plano do Hub não está ativo | avisar o dono. A leitura volta sozinha quando o plano for reativado |
| 403 | `sem_acesso` | quem gerou a chave perdeu o acesso ao motel | avisar o dono |
| 400 | `periodo_invalido` | datas faltando, fora do formato ou invertidas | corrigir as datas |
| 400 | `periodo_longo_demais` | mais de 92 dias | dividir em chamadas menores |
| 429 | `limite_de_consultas` | muitas chamadas na mesma hora | esperar alguns minutos |
| 200 | `sem_sistema_conectado` | o motel não ligou o sistema no Hub | pedir os números ao dono |
| 200 | `conexao_com_problema` | a conexão do Hub com o sistema está parada | o dono confere em Conectar, no Hub |
| 200 | `conexao_incompleta` | faltam dados de acesso do sistema no Hub | o dono termina a conexão no Hub |
| 200 | `sistema_recusou_o_acesso` | o sistema do motel recusou o Hub | o dono refaz a conexão no Hub |
| 200 | `sistema_nao_respondeu` | o sistema do motel não respondeu agora | tentar de novo em alguns minutos |
| 200 | `sistema_respondeu_errado` | resposta do sistema fora do esperado | tentar de novo mais tarde |
| 200 | `indisponivel_para_este_sistema` | consulta por período ainda não existe para o sistema do motel | pedir os números ao dono |
| 200 | `tabela_de_precos_indisponivel` | o Hub não tem a tabela de preços deste motel | pedir os preços ao dono |
| 200 | `dados_de_demonstracao` | o motel está em modo de demonstração | não há número real para ler |
| 500 | `erro_interno` | falha na API | tentar de novo mais tarde |

Regra para qualquer erro: quando a API não entregar o número, a skill continua pedindo o número ao dono, como já faz sem a conexão. Nunca invente o número que faltou.

## Limites

- 120 chamadas por hora por chave, somando todas as rotas.
- 40 chamadas por hora por chave na rota de período.
- 92 dias por chamada na rota de período.
- Em rotina agendada, faça poucas chamadas: uma de `/v1/motel` e as de período que a rotina precisa.

## O que a API não tem

- Dado de cliente, placa, locação individual ou horário de entrada e saída.
- Estoque, compras, despesas, folha e contas a pagar.
- Números de Control-In, InfoMotel e Ecxus por período. Nesses sistemas a rota 1 funciona e a rota 2 responde `indisponivel_para_este_sistema`.
- Escrita. A API não muda preço, não lança nada e não mexe no sistema do motel.

## Teste de leitura

Depois de criar o conector, faça este teste e mostre o resultado ao dono:

1. Chame `/v1/motel`. Diga o nome do motel, a cidade, o sistema e a situação da conexão.
2. Se `consultas.periodo` for `true`, chame `/v1/periodo` com os últimos 7 dias completos. Diga faturamento, locações, ticket médio e RevPAR.
3. Se `consultas.precos` for `true`, chame `/v1/precos`. Diga quantas categorias vieram e de quando é a tabela.
4. Pergunte ao dono se os números batem com o que ele vê no sistema do motel.

Se alguma chamada voltar com `ok: false`, mostre a `mensagem` ao dono e pare o teste nesse ponto.

## Regras que valem sempre

- Nada é publicado, pausado, ativado, comprado ou gasto sem o OK por escrito do dono do motel. Esta API só lê.
- Senha e chave são digitadas na página oficial ou na página segura, nunca no chat.
- Sem dado, a resposta é "indisponível". Nunca número inventado.
- Vocabulário de motel: suíte, cliente, entrada, saída, giro, período.

## Se o dono ainda não tem a chave

Se o dono disser que não consegue gerar a chave, que o botão não aparece ou que o sistema do motel não está conectado no Hub:

1. Explique em uma frase o que muda com a conexão: você passa a ler os números do sistema do motel sem ele digitar nada.
2. Passe o contato da Escola de Motelaria no WhatsApp: https://wa.me/5547991830534?text=Quero%20conectar%20o%20sistema%20do%20meu%20motel%20ao%20Muse
3. Siga ajudando sem a conexão: peça os números ao dono, como sempre.

Não crie o conector sem a chave e não peça a chave no chat.
