# Talhão

Loja fictícia de cafés de microlote, com checkout de cartão integrado ao **SDK JavaScript da Pagsmile** em ambiente de testes. Projeto feito para o desafio técnico de Desenvolvedor Front-end Júnior.

**Acesse a loja:** https://talh-o-caf-2.vercel.app/ (modo demonstração, sem pagamentos reais)

A pessoa escolhe o lote, o peso, a moagem e a quantidade, informa seus dados e paga. A etiqueta da saca, com a cor do fruto de cada variedade, resume o pedido ao vivo e recebe um carimbo com o resultado.

## Como executar

Requisito: Node.js 22 ou mais recente.

```bash
npm install
npm run dev
```

Abra o endereço mostrado no terminal. **Sem nenhuma configuração, a loja abre no modo demonstração**, com um aviso na tela.

| Comando | O que faz |
| --- | --- |
| `npm test` | Roda os testes |
| `npm run typecheck` | Verifica os tipos |
| `npm run lint` | Analisa o código |
| `npm run build` | Gera a versão final em `dist/` |
| `npm run preview` | Abre a versão final localmente |

## Integração com a Pagsmile

### Por que Pagsmile

Entre as gateways indicadas, a Pagsmile documenta um [SDK para navegador com chave pública](https://docs.pagsmile.com/payin/tools/pagsmile-javascript). Na [documentação da Juntos Se Faz](https://www.juntosefaz.com.br/gateway/docs) encontrei apenas autenticação por token Bearer, sem chave pública. Usá-la só no front-end deixaria o token exposto.

### Os dois modos

| Modo | Quando | O que acontece |
| --- | --- | --- |
| **Demonstração** | Nenhuma variável preenchida | Mock identificado na tela. Não chama a Pagsmile. Permite escolher o resultado para ver cada estado. |
| **Sandbox** | As três variáveis preenchidas | Carrega o SDK oficial e chama o ambiente de testes da Pagsmile. |

Com a configuração pela metade, ou com uma chave secreta no lugar da pública, a loja bloqueia o pagamento e explica o motivo.

### Configurar o sandbox

1. Solicite à Pagsmile uma conta de testes, com `app_id` e chave pública.
2. Copie `.env.example` para `.env.local`.
3. Preencha as variáveis e reinicie `npm run dev`.

| Variável | Conteúdo |
| --- | --- |
| `VITE_PAGSMILE_APP_ID` | Identificador do aplicativo de testes |
| `VITE_PAGSMILE_PUBLIC_KEY` | Chave pública, começa com `Pagsmile_pk_` |
| `VITE_PAGSMILE_PREPAY_ID` | Pedido de teste criado previamente |

### Limitação: `prepay_id` é uma operação server-side

O SDK só inicializa com um `prepay_id`, que identifica um pedido já criado. Esse pedido nasce em [`POST /trade/create`](https://docs.pagsmile.com/reference/payin/checkout-page), autenticado com a **chave secreta**. Fazer essa chamada no navegador exporia a chave, e o desafio não permite back-end. Por isso:

- a aplicação recebe um `prepay_id` pronto, criado fora dela (por exemplo, em um cliente HTTP local);
- o valor cobrado no sandbox é o do pedido criado, e não o total da tela. Quando o SDK informa esse valor, a tela avisa;
- sem um `prepay_id`, o fluxo é demonstrado pelo mock.

Em um projeto real, um servidor calcularia o total, criaria o pedido e devolveria o `prepay_id`.

### Fluxo

```text
loadPagsmile()            carrega pagsmile.min.js
      ↓
setPublishableKey()       app_id, chave pública, prepay_id e IDs dos campos
      ↓
validação local           CPF, cartão (Luhn), validade, endereço
      ↓
createOrder()             o SDK lê o cartão no DOM, gera o token e envia
      ↓
resultado na tela
```

| Retorno | Estado na tela |
| --- | --- |
| SDK carregando | Preparando pagamento |
| Erro ao carregar ou inicializar | Aviso com "Tentar de novo" |
| `createOrder` em andamento | Pagamento iniciado, formulário bloqueado |
| `{ status: "success", query: true }` | **Pagamento enviado** |
| Rejeição `{ status: "failed", message }` | Pagamento não passou |
| Sem resposta em 90 segundos | Ainda não temos a resposta |
| Pessoa desiste antes de pagar | Pedido cancelado |

**A tela nunca diz "aprovado".** O `success` do SDK vem com `query: true`: o pagamento foi recebido e o status precisa ser consultado. A confirmação chega por webhook ou consulta autenticada, ambos server-side.

Pelo mesmo motivo, a falta de resposta não é tratada como falha: o pagamento pode ter sido processado, e sugerir uma nova tentativa poderia gerar cobrança dupla.

### O que foi verificado

- **Verificado com o SDK real:** carregamento, inicialização e resposta de erro do sandbox a credenciais inválidas.
- **Verificado com o SDK simulado nos testes:** envio, recusa e falta de resposta.
- **Não verificado:** um pagamento completo no sandbox, por falta de uma conta de testes. Alguns meios de autenticação (3DS) redirecionam a página, e o retorno desse redirecionamento não é tratado.

## Arquitetura

React, TypeScript e Vite, com CSS puro. Testes com Vitest e Testing Library.

```text
src/
  catalog/      lotes, preços, opções do pedido e etiqueta
  checkout/     formulário, validação, estados e resultado
  payments/     contrato PaymentGateway, Pagsmile e mock
  components/   campos e grupos de escolha reutilizáveis
  lib/          máscaras, formatação e busca de CEP
```

- **A interface não conhece a Pagsmile.** Ela usa o contrato `PaymentGateway` (`payments/types.ts`), implementado pela integração real e pelo mock. `createGateway.ts` escolhe um deles.
- **O pagamento é uma máquina de estados** (`useCheckout.ts`). Só é possível pagar a partir de "pronto", então um clique duplo não gera duas cobranças.
- **Preços em centavos**, para evitar erros de arredondamento.
- **CEP pelo ViaCEP**, um serviço público. Se ele falhar, o endereço é digitado à mão.

## Segurança

- O repositório não contém chaves. `.env.local` está no `.gitignore`.
- O ambiente `sandbox` é fixo no código.
- Uma chave secreta colada por engano é recusada, sem ser exibida.
- Os dados do cartão não passam pelo estado do React, não são armazenados nem registrados em log. Eles são apagados quando o resultado aparece.
- O script da Pagsmile vem do endereço oficial. Não uso `integrity` porque o arquivo não tem versão fixa e pode mudar.
- **Limite conhecido:** neste SDK, os campos de cartão ficam na própria página, e não em um iframe da gateway. Em produção, isso aumenta as exigências de PCI DSS.

## Acessibilidade

- Rádios, campos e botões nativos, utilizáveis por teclado.
- Erros ligados aos campos, com foco no primeiro inválido.
- Mudanças de estado anunciadas a leitores de tela, com foco no resultado.
- Animações reduzidas para quem prefere menos movimento.

## Testes

`npm test` cobre regras de preço, validações, máscaras, configuração, integração com o SDK simulado e o fluxo completo do checkout.

Para testar à mão no modo demonstração, use CPF `110.323.418-82` e cartão `4111 1111 1111 1111`, CVV `123`, com qualquer validade futura.

## Uso de inteligência artificial

- **Ferramenta:** Claude Code (Anthropic).
- **Etapas:** leitura da documentação das gateways e do SDK, arquitetura, identidade visual, código, testes e este README.
- **Trechos com auxílio de IA:** o código foi gerado com a ferramenta a partir do enunciado. A ideia da loja e a gateway foram escolhidas entre opções apresentadas por ela.
- **Validação:** testes automatizados, verificação de tipos, lint, build e uso da aplicação em um navegador, nos tamanhos de celular e desktop, também conduzidos com a ferramenta.
- **Revisão pessoal:** escolhi a ideia da loja e a gateway entre as opções levantadas com a IA. Testei manualmente a escolha do produto, as validações do formulário, o preenchimento do endereço pelo CEP e os quatro resultados do modo demonstração, no computador e no celular. Li o código do fluxo de pagamento (`useCheckout.ts`, `pagsmileGateway.ts` e `CardFields.tsx`) para entender os estados da tela, o tratamento da falta de resposta e o cuidado com os dados do cartão. Não testei um pagamento real no sandbox, por não ter uma conta de testes.

## Itens do enunciado que não se aplicam

O enunciado cita Swagger UI, banco de dados e API hospedada na seção de entrega. Este projeto não os tem porque o próprio desafio pede uma solução sem back-end.

## Publicação

A loja está publicada na Vercel, no modo demonstração. `npm run build` gera arquivos estáticos em `dist/`, que funcionam em qualquer hospedagem estática, inclusive em subdiretórios como os do GitHub Pages.
