# Lanchonete multiloja — Spark V5

Atualização incremental sobre a V4 publicada no repositório Rodolfo12ads/lanchonete (árvore Git dc66bfbdc15ab808017ad45ad9482ef3fd058e6d). Não substitua a pasta src inteira. O ZIP contém apenas arquivos completos novos ou modificados.

## Instalação no Windows

1. Pare o Vite (Ctrl+C) e mantenha um backup da V4 no GitHub.
2. Extraia o ZIP dentro de C:\Projetos\lanchonete, confirmando a substituição. Preserve o `.env`, os demais arquivos da pasta `src`, as regras, o arquivo de índices e os arquivos de dependências.
3. No terminal PowerShell:

```powershell
cd C:\Projetos\lanchonete
node --test tests/domain.test.mjs tests/dashboard.test.mjs
npm run build
$jdk = Get-ChildItem 'C:\Program Files\Microsoft' -Directory -Filter 'jdk-21*' | Sort-Object Name -Descending | Select-Object -First 1
if ($jdk) { $env:JAVA_HOME = $jdk.FullName; $env:Path = "$env:JAVA_HOME\bin;$env:Path" }
java -version
firebase emulators:exec --only firestore --project demo-lanchonete "node --test tests/firestore.rules.test.mjs"
npm run dev
```

Se faltar `@firebase/rules-unit-testing`, instale como dependência de desenvolvimento ou temporariamente (`npm install --no-save --package-lock=false @firebase/rules-unit-testing@5`). Não é necessário atualizar dependências para a V5: os ícones já são fornecidos por `react-icons` no package.json original.

## Acessos e testes manuais

- Plataforma: http://localhost:5173/plataforma
- Loja: http://localhost:5173/burger-house
- Proprietário: http://localhost:5173/burger-house/admin
- Os links existentes permanecem `/<slug>` e não `/loja/<slug>`.
- Confira o painel de indicadores, o menu lateral, as abas e a personalização existente.
- Crie um pedido em outra janela, usando conta de cliente, com o painel do proprietário aberto e o som ativado. Confira aviso, pagamento confirmado manualmente e mudança de status. Confirme que o cliente vê apenas seus pedidos e o proprietário não consegue acessar outra loja.
- Confira busca, categorias, carrinho, pagamento, interface móvel, e filtros da central. Teste pedidos antigos usando Carregar mais pedidos.
- Confira o faturamento: um pagamento confirmado hoje para pedido criado ontem entra em Recebido hoje. Pedido pendente ou cancelado não entra. O ticket médio é por pagamento confirmado hoje.
- Refaça a auditoria (`npm audit --omit=dev` e `npm audit`), sem `--force`.

## Escopo e limites

- Sem alteração de coleções, regras, índices, autenticação, transações de pedidos ou pagamentos. Nenhum deploy necessário para teste local. Cloud Functions e Storage não são necessários.
- O dashboard usa os últimos 200 pedidos pela data de criação. Logo os totais de recebimentos podem ser parciais, especialmente em lojas de alto volume ou com pagamentos muito tardios. Datas e viradas do dia usam o horário local do dispositivo. O indicador Em andamento consulta todos os pedidos abertos. A central carrega mais pedidos antigos sob demanda. As consultas adicionais e o carregamento de mais registros consomem cotas Firestore. Não é um relatório contábil completo.
- O som precisa ser ativado manualmente em cada sessão de administração; depende das permissões e políticas de áudio do navegador, não é push e não funciona com o painel fechado.
- O limite de quatro produtos diferentes por pedido e de 20 unidades de cada permanece.
- Os arquivos antigos `functions/` e `storage.rules` do repositório não são acionados pelo firebase.json atual. Revise e remova-os separadamente se desejar, depois de confirmar que não são usados por outro fluxo.
- Testados localmente: sintaxe JSX e dez testes unitários (seis V4, quatro V5). Build completo, emulador e homologação de interface pendentes no notebook. Nenhum dado ou arquivo publicado pelo assistente.
