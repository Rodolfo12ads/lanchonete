# Lanchonete Multiloja — edição Spark V4

Atualização da Etapa 1, sem Cloud Functions, Cloud Storage nem serviços externos obrigatórios. Mantém React/Vite/Firebase Auth/Firestore/Hosting. Não contém credenciais nem altera o GitHub. Preserva o package.json, package-lock.json, vite.config.js, .env e .firebaserc já instalados.

## 1. Instalação local (Windows)

1. Feche o Vite. Faça uma cópia de segurança do código e dos arquivos de configuração, fora da pasta do projeto. Guarde também as regras atuais do Firestore copiando o conteúdo da aba Regras no console Firebase; anote os índices atuais. Não apague dados antigos.
2. Extraia este ZIP. Substitua a pasta src inteira e copie os demais arquivos do ZIP para a raiz do projeto. Não substitua seu .env, .firebaserc, package.json, package-lock.json ou vite.config.js. Não copie o ZIP para dentro de src.
3. Mova a antiga pasta functions e o antigo storage.rules para o backup fora do projeto. Não são mais usados. Não execute npm --prefix functions nem deploy de Functions ou Storage.
4. No PowerShell:

```powershell
cd 'C:\Users\ti.filial\Downloads\lanchonete'
npm ci
node --test tests/domain.test.mjs
npm run build
firebase use
```

O projeto esperado é lanchonete-41a32. Confira o .env local sem publicar seus arquivos de configuração. O login Google precisa estar habilitado em Authentication > Sign-in method; localhost e o domínio Hosting devem estar autorizados em Authentication > Settings > Authorized domains.

## 2. Teste obrigatório das regras antes de publicar

Na V4, os seis testes unitários de domínio foram executados no ambiente de criação. O limite de 4 linhas é temporário para manter margem no limite de 1.000 expressões; a aprovação do emulador é obrigatória. O build novo e a compilação/execução das regras pelo emulador não puderam ser executados naquele ambiente, pois as dependências não estavam disponíveis e o registro npm não era acessível. Os testes abaixo são fornecidos para executar no seu PC. Use Node 22 e Java 21 (verifique `java -version`).

```powershell
npm install --no-save --package-lock=false @firebase/rules-unit-testing@5
firebase emulators:exec --only firestore --project demo-lanchonete "node --test tests/firestore.rules.test.mjs"
```

O ID demo-lanchonete é exclusivo de teste; o emulador não exige Blaze nem altera o banco real. O script recusa execução sem FIRESTORE_EMULATOR_HOST. Ele testa leitura pública, isolamento de donos, escalada de privilégios, criação atômica, preço adulterado, 4/5 itens, pagamento, status e bloqueio. Caso falhe, não publique. Se Java não estiver instalado, instale JDK 21 de fonte oficial antes de repetir.

## 3. Publicação (somente após testes aprovados)

O projeto antigo contém admins, tenants e users. As regras novas negam acesso a essas coleções pela aplicação, inclusive para a aplicação anterior. Dados NÃO são apagados, mas a versão antiga pode parar de funcionar. Antes de publicar, confirme que não existe cliente usando a versão antiga; se houver, use projeto separado para teste e planeje a migração. Guarde as regras antigas para eventual rollback. Não conceda acesso genérico aos dados legados. Não apague índices antigos sem revisar se ainda são usados.

```powershell
firebase deploy --only firestore:rules --project lanchonete-41a32
firebase deploy --only firestore:indexes --project lanchonete-41a32
```

Se a CLI perguntar se deseja excluir índices existentes, responda N. Aguarde o índice orders (userId + createdAt) ficar pronto. Caso a CLI pergunte por faturamento, pare e confira se está executando exclusivamente os alvos acima; não altere o plano.

## 4. Criar seu superadministrador

- Rode `npm run dev`, abra o endereço exibido e entre com Google na sua conta pessoal de administrador. Clique em Copiar meu UID.
- No console https://console.firebase.google.com/project/lanchonete-41a32/firestore/data, crie a coleção `platformAdmins`. ID do documento: UID exato da SUA conta (não o e-mail e não o ID de projeto). Campo `role`, tipo string, valor `admin`. A autorização depende da existência do documento; não crie registros de outras pessoas sem verificar.
- Abra `/plataforma`. Para cadastrar um dono, ele entra com Google na página inicial, clica em Copiar meu UID e envia o código. Você confere a identidade dele por canal confiável e cola o UID no cadastro. Sem backend não há consulta administrativa de e-mail; o UID precisa ser conferido manualmente. O mesmo usuário pode administrar mais de uma loja. Para corrigir um UID errado, use somente o console Firebase (IAM), na coleção storeOwners. O usuário não pode alterar sua própria permissão.
- Crie duas lojas: burger-house e point-do-lanche, com donos de contas diferentes. Cada dono acessa `/burger-house/admin` ou `/point-do-lanche/admin`. Personalize logo, banner, cor, preços e meios de pagamento. Habilite Aceitar pedidos e cadastre produtos ativos.
- Com terceira conta, abra os dois cardápios e faça pedidos. Confira pedidos, preços, meios de pagamento e status separados. Teste acesso com o dono A ao painel B e vice-versa. Teste também uma tentativa de adulterar preços usando os testes do emulador.

## 5. Hospedagem (após homologação)

```powershell
npm run build
firebase deploy --only hosting --project lanchonete-41a32
```

Use o endereço retornado pela CLI. O Hosting padrão costuma ser https://lanchonete-41a32.web.app. Links: /burger-house, /point-do-lanche, /plataforma e /NOME/admin. O firebase.json já inclui reescrita para rotas React. Não rode deploy sem --only. Não publique enquanto houver vulnerabilidades críticas/altas relevantes sem revisão (`npm audit`).

## Limitações e segurança

- O Firestore valida as escritas diretamente (não há Functions): checa vínculo do dono, campos e valores, produtos ativos, preços, total, pagamento e estados. O pedido aceita até 4 produtos distintos, 20 unidades por produto. A validação lê a loja e até 4 produtos por criação; Firestore limita a 10 chamadas de acesso a documentos em uma operação individual. O cliente envia o pedido e as regras rejeitam valores inconsistentes. Testes reais de regras são obrigatórios.
- Imagens JPG/PNG/WebP de até 10 MB na entrada são convertidas em JPEG reduzido com fundo branco, até 100.000 caracteres Base64 cada (cerca de 75 KB binários). Também são aceitos links HTTPS de até 2048 caracteres; URLs externas podem ficar indisponíveis e expõem a visita ao servidor externo. As imagens são armazenadas nos documentos públicos das respectivas lojas/produtos, sem Storage. Os campos de imagens têm isenção de indexação. Não coloque fotos privadas, dados bancários secretos ou outros dados pessoais nas imagens ou configuração pública. Uma chave Pix aleatória é preferível. Não existe confirmação bancária automática; o dono precisa confirmar o recebimento real. Pedidos são para retirada, sem delivery ou gateway nesta edição.
- Spark tem limites compartilhados entre TODAS as lojas (50 mil leituras/dia, 20 mil gravações/dia, 20 mil exclusões/dia, 1 GiB de armazenamento e 10 GiB/mês de transferência de saída no Firestore, conforme cotas aplicáveis). Consultas e validações das regras usam leituras; imagens também consomem tráfego. Não é uma solução de escala ilimitada; serviços podem ficar indisponíveis ao exceder cotas. Monitore o console. Não há proteção forte contra abuso de pedidos por uma conta autenticada além das validações e cotas; não trate esta edição como homologada para venda em escala.
- Não há migração automática. O Firestore não permite esconder campos de um documento público; configurações públicas devem conter somente informações destinadas ao cardápio. Dados legados permanecem no console. Não migre nem apague antes de revisar.
- Para Git: .env e credenciais são ignorados pelo .gitignore novo; se já estiverem rastreados, ignore não remove do índice. Revise `git status` e `git diff --cached --name-only` antes do commit. Não publique credenciais administrativas.
