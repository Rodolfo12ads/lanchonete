# Lanchonete Spark V7 — versões, combos e ofertas

## Pré-requisitos
V6 instalada, Firebase Spark, regras V6 funcionando. Faça backup do projeto e das regras publicadas antes de aplicar. Este ZIP é uma atualização incremental; não substitua a pasta src inteira. Preserve .env, .firebaserc, package.json, package-lock.json e arquivos anteriores. Não é necessário instalar novas dependências nem migrar registros.

## Instalação e homologação
Pare o Vite (Ctrl+C), extraia este ZIP na raiz C:\Projetos\lanchonete e confirme as substituições. Execute no PowerShell:

```powershell
cd C:\Projetos\lanchonete
node --test tests/domain.test.mjs tests/dashboard.test.mjs tests/appearance.test.mjs tests/offers.test.mjs
npm run build
$jdk = Get-ChildItem 'C:\Program Files\Microsoft' -Directory -Filter 'jdk-21*' | Sort-Object Name -Descending | Select-Object -First 1
if (-not $jdk) { throw 'JDK 21 nao encontrado' }
$env:JAVA_HOME = $jdk.FullName
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
firebase emulators:exec --only firestore --project demo-lanchonete "node --test tests/firestore.rules.test.mjs"
```

Esperado: 20 testes unitários, 10 testes contabilizados pelo Node no Firestore (9 subtestes e 1 teste pai), build sem erros. Os PERMISSION_DENIED dos assertFails são esperados. Não publique se houver falha. Os testes unitários e a análise sintática JSX foram realizados; build e emulador não foram executados neste ambiente.

Depois de validar todos os testes, e se não houver versão antiga em uso comercial:

```powershell
firebase deploy --only firestore:rules --project lanchonete-41a32
npm run dev
```

Não é necessário publicar índices, Functions, Storage ou Hosting nesta etapa.

## Teste de cadastro
No painel do proprietário, aba Produtos, edite o X-Burguer existente. Informe tipo Produto normal, grupo X-Burguer, categoria Lanches, preço atual 19.90. Salve.
Cadastre um segundo produto chamado X-Burguer com bacon, tipo Variação / adicional / sem ingrediente, grupo X-Burguer, categoria Lanches e preço 24.90. Cadastre também X-Burguer sem cebola com os mesmos grupo e categoria e preço 19.90. As descrições devem identificar exatamente o conteúdo das opções. O grupo e a categoria precisam ser idênticos (inclusive maiúsculas e acentos). Cada versão tem estoque/disponibilidade independente; o app não controla estoque quantitativo. Desativar uma versão não desativa as outras.

Cadastre um Combo X-Burguer + fritas + bebida, tipo Combo de preço fixo, categoria Combos, descrição com os itens, preço 29.90 e preço anterior 35.90 (somente se for uma referência verdadeira). O preço atual é o valor cobrado; o anterior é apenas informativo. Limpe o preço anterior para remover a etiqueta de oferta. Não há agendamento automático.

Abra o cardápio, selecione a versão no seletor, adicione-a ao carrinho e faça um pedido de teste. Teste o filtro Combos e Ofertas, confirme a exibição do preço e do nome no histórico e painel da loja. Em uma segunda conta proprietária, verifique que os produtos e metadados não podem ser alterados fora da própria loja. Os testes automatizados cobrem um pedido misto de quatro produtos e tentativas de adulterar seu preço.

## Arquitetura e limitações
Cada opção é um produto independente (SKU) sob stores/{slug}/products/{id}. O campo opcional offer tem kind, group e regularPriceCents. O nome completo e preço real ficam nos mesmos campos de antes; o snapshot do pedido não muda. O campo offer não é usado para calcular o preço cobrado. Produtos antigos sem offer continuam válidos. A regra de validação de pedidos permanece intacta. Quatro IDs diferentes por pedido, até 20 unidades por ID; versões distintas contam separadamente. Adicionais combináveis livremente, cupons, descontos por valor do carrinho, promoções programadas e controle de estoque de ingredientes não estão incluídos. O dono cadastra cada combinação oferecida como um SKU. Não use a V6 para editar produtos com metadados V7; ela não oferece edição desses metadados. Nenhuma dependência paga, nenhuma alteração de dados ou envio ao GitHub foi feito.
