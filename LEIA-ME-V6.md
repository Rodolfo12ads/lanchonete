# Lanchonete Multiloja — Spark V6

Atualização incremental sobre a Spark V5. Mantém Firebase Spark, autenticação Google, os dados existentes, regras de pedidos e limite de quatro produtos diferentes. Não adiciona dependências.

## Instalação e testes

1. Pare o Vite (Ctrl+C). Salve um backup local ou commit da V5. Extraia este pacote na raiz C:\Projetos\lanchonete, substituindo somente os arquivos presentes. Mantenha `.env`, `.firebaserc`, `package.json`, `package-lock.json`, `src/dashboard.mjs`, `src/storeService.js` e os demais arquivos V5.
2. No terminal PowerShell:

```powershell
cd C:\Projetos\lanchonete
node --test tests/domain.test.mjs tests/dashboard.test.mjs tests/appearance.test.mjs
npm run build
$jdk = Get-ChildItem 'C:\Program Files\Microsoft' -Directory -Filter 'jdk-21*' | Sort-Object Name -Descending | Select-Object -First 1
if (-not $jdk) { throw 'JDK 21 não localizado' }
$env:JAVA_HOME = $jdk.FullName
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
firebase emulators:exec --only firestore --project demo-lanchonete "node --test tests/firestore.rules.test.mjs"
```

Esperado: 15 testes unitários e 9 testes contabilizados pelo Node no emulador (8 subtestes mais o teste pai), todos aprovados. Caso o módulo `@firebase/rules-unit-testing` esteja ausente, instale com `npm install --no-save --package-lock=false @firebase/rules-unit-testing@5` e repita. As recusas PERMISSION_DENIED deliberadas fazem parte dos testes negativos. Não publique se qualquer teste falhar.

3. Após build e testes aprovados, guarde as regras atuais e publique somente as regras V6: `firebase deploy --only firestore:rules --project lanchonete-41a32`. Não há alteração de índices, Hosting, Functions ou Storage. Execute `npm run dev`.
4. Abra `http://localhost:5173/burger-house/admin` (ou o slug real), entre como proprietário e escolha Aparência e horários. Salve a configuração e abra o cardápio em outra aba. Em uma segunda loja, com outro proprietário, use configurações diferentes; confirme que a primeira não muda.

## Funcionalidades

- Cor secundária na faixa promocional e banner padrão; contraste automático da faixa.
- Formato de grade ou lista e prévia ilustrativa.
- Mensagem promocional de até 180 caracteres, sem desconto automático.
- Ordem das categorias por nomes exatos, um por linha; outras categorias em ordem alfabética.
- Horários informativos por dia, no formato 18:00-23:00, Fechado ou vazio. Intervalos noturnos são aceitos como informação. Não há fechamento automático: continua sendo controlado por Aceitar pedidos nas configurações gerais.
- Preferências públicas para lojas ativas no documento `stores/{slug}/preferences/appearance`. Só o proprietário autorizado de uma loja ativa pode criar ou modificar esse documento. Nenhuma alteração aos documentos antigos, nenhum campo de credencial ou pagamento nessa preferência. Lojas sem documento utilizam padrões.
- Uma leitura adicional de documento por abertura/listener da loja, sujeita às cotas compartilhadas do Spark.

## Validação e limitações

15 testes unitários passaram na preparação. Sintaxe JSX e JS conferida. Build e testes do emulador não foram executados neste ambiente; faça os passos acima antes de publicar. A V6 não corrige por si só vulnerabilidades npm pendentes, não altera os valores dos pedidos e não implementa cupons, delivery ou agenda automática. Não foram enviados commits ao GitHub nem alterações ao Firebase.

## Reverter

Restaure os arquivos V5 do backup/commit e, caso necessário, publique as regras anteriores. Os documentos de preferências permanecerão no Firestore, inacessíveis pelas regras V4/V5 e sem interferência nos pedidos. Não os apague para reverter.
