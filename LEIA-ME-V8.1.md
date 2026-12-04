# Spark V8.1 — Correção do limite de expressões nas regras de pedidos

Pré-requisito: Spark V8 instalada. O erro observado foi `maximum of 1000 expressions to evaluate has been reached` em uma criação válida de pedido com quatro produtos e entrega.

Arquivos completos para substituir:
- `firestore.rules`
- `tests/firestore.rules.test.mjs`

Não altere `src`, dependências, índices ou configuração do Firebase. O formato de pedidos e o limite de quatro produtos diferentes, até 20 unidades por produto, permanecem os mesmos.

A correção unifica o cálculo do subtotal antes da validação de produtos. Cada linha é comparada ao mapa esperado construído com os dados oficiais do SKU, com verificação de tipos, quantidade, preço, disponibilidade e ID. Campos adicionais, nomes adulterados, IDs duplicados, produtos inexistentes ou ocultos continuam sendo rejeitados. A entrega continua validando bairro da própria loja, taxa, pedido mínimo, prazo, endereço e telefone. Regras de atualização, acesso e isolamento não foram modificadas.

## Instalação e homologação
1. Pare o Vite (Ctrl+C). Faça uma cópia dos arquivos anteriores. Extraia este ZIP na raiz `C:\Projetos\lanchonete` e aceite a substituição.
2. Execute no PowerShell:

```powershell
cd C:\Projetos\lanchonete
$jdk = Get-ChildItem 'C:\Program Files\Microsoft' -Directory -Filter 'jdk-21*' | Sort-Object Name -Descending | Select-Object -First 1
if (-not $jdk) { throw 'JDK 21 nao encontrado' }
$env:JAVA_HOME = $jdk.FullName
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
node --test tests/domain.test.mjs tests/dashboard.test.mjs tests/appearance.test.mjs tests/offers.test.mjs tests/delivery.test.mjs
firebase emulators:exec --only firestore --project demo-lanchonete "node --test tests/firestore.rules.test.mjs"
```

Esperado: 26 testes unitários e 12 testes integrados aprovados, sem falhas; o número de verificações internas de segurança é maior que o de testes reportados. As mensagens PERMISSION_DENIED dos casos negativos são normais. O teste de entrega deve passar também no limite de quatro produtos e 20 unidades por produto.

**Somente se o emulador passar integralmente**, publique as regras usando `firebase deploy --only firestore:rules --project lanchonete-41a32` e execute `npm run dev`. Teste entrega e retirada com quatro produtos, incluindo mudança da taxa de entrega e confirmação de pagamentos.

## Estado da validação
Os 26 testes unitários da V8 foram executados novamente e passaram. A sintaxe do arquivo de testes JS foi conferida com `node --check`. O emulador Firestore e a compilação das regras não puderam ser executados neste ambiente, pois o CLI e as dependências do Firebase não estão disponíveis e não há acesso ao registro npm. A V8.1 é uma correção candidata: não publique antes da aprovação dos testes locais. Não há garantia de que o limite de 1000 expressões foi resolvido até a confirmação do emulador. Nenhum dado, GitHub ou Firebase de produção foi alterado.
