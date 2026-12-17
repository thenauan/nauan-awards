# 🏆 Nauan Awards

🎂 **A premiação de cinema do meu aniversário.** Todo ano eu e meus amigos indicamos e votamos nos melhores filmes da temporada, e na festa a gente faz uma cerimônia de verdade, com envelopes, música e vídeos. Este site é o que faz tudo isso funcionar.

> 🔒 **Projeto pessoal.** Ele foi feito para mim e para os meus amigos usarmos na minha festa: a marca, o jeito da cerimônia e as escolhas daqui são da nossa premiação. Não é um produto nem um serviço aberto.
>
> ✨ Quer fazer a sua? Use o **[MyAwards](https://github.com/thenauan/myawards)**, a versão genérica, para qualquer pessoa montar a própria premiação do zero.

## 🎟️ Para os convidados

- 🗳️ **Indicações:** cada um indica os filmes e as pessoas que mais curtiu, em ordem de preferência.
- 📋 **Pré-lista (opcional):** uma fase entre as indicações e a votação, em que quem o organizador chamou escolhe os favoritos de uma lista maior.
- ⭐ **Votação:** com os finalistas definidos, todo mundo vota em quem deve ganhar.
- 🎲 **Bolão:** aposte em quem vai levar e dispute o pódio de quem mais acertou.
- 🎬 **Cerimônia:** na festa, os vencedores são revelados ao vivo, categoria por categoria.

Para entrar, é só usar o seu e-mail e um PIN. Funciona no celular e no computador, em português ou inglês. 📱💻

## 🛠️ Por dentro

- 🧩 **Sem instalação nem build:** HTML, CSS e JavaScript puro. Publicado no **GitHub Pages**; os dados ficam no **Supabase** (plano grátis).
- 📲 **Instalável como app** no computador, no Android e no iPhone.
- 📴 **Funciona sem internet para o admin:** só a votação precisa de conexão. Painel, apuração, apresentação ao vivo, divulgação e envelopes funcionam offline no computador onde o painel já foi aberto uma vez com internet; as mudanças sobem sozinhas quando a conexão volta.
- 🌎 **Em português ou inglês**: cada aparelho escolhe o idioma (sem escolha, segue o do navegador).
- 🪶 **Versão leve:** sem desfoque, brilhos e luzes animadas, para aparelhos mais simples.

## 🎁 O que tem

- **Votantes:** entram com o e-mail e um PIN. Indicam em ordem de preferência, votam nos finalistas e apostam no bolão. Cada categoria é salva ao sair dela.
- **Painel do admin:**
  - apuração (voto preferencial ou mais citados nas indicações; mais votado ou ranking na votação), finalistas, votantes e votos;
  - configurações da premiação: nome, marca, ícone, categorias e regras de cada uma;
  - fases novas (como uma pré-lista), bancadas de votantes com código de convite e quem vota em cada fase e categoria (todo mundo, só algumas bancadas ou só pessoas escolhidas). O banco confere a regra: quem não pode votar é recusado mesmo chamando o servidor direto;
  - aparência, datas das fases, banco de filmes e cópias de segurança.
- **Configuração inicial:** na primeira vez que o admin entra, um passo a passo pede nome, marca, modelo de premiação e datas. Quem vota nunca vê essa tela.
- **Apresentação ao vivo:** telas da cerimônia com fotos, vídeos e narração. A voz pode ser gerada com IA, gravada pelo microfone ou enviada pronta.
- **Divulgação:** convite, abertura de cada fase, indicados, vencedores, recordes e o pódio do bolão, em imagens prontas para os stories. Também gera os cartões dos envelopes para imprimir.
- **Novidades:** depois de uma atualização, o painel mostra uma vez o que mudou.

## 🗂️ Estrutura

```
web/                       → o site publicado
  index.html               → indicações, votação e bolão
  admin.html               → painel do admin
  cerimonia.html           → apresentação ao vivo (só admin)
  manifest.webmanifest, sw.js, icons/ → app instalável e sem internet (sw.js lista os arquivos guardados)
  fonts/, css/fonts.css     → fontes guardadas no próprio site
  css/                     → estilos (site, painel e cerimônia)
  vendor/                  → bibliotecas guardadas no próprio site (Supabase e SheetJS)
  js/config.js             → endereço e chave pública do Supabase  ← PREENCHER
  js/award.js, presets.js  → a premiação (categorias e regras) e os modelos prontos
  js/data.js, catalog*.js  → textos, regras de elegibilidade e o banco de filmes das sugestões
  js/app.js                → telas do votante
  js/admin.js, admin-award.js, setup.js, novidades.js → painel, premiação, configuração inicial e novidades
  js/results.js, tally.js  → apuração
  js/ceremony.js, cerdata.js → apresentação ao vivo
  js/share.js, promo.js, envelope.js → imagens de divulgação e cartões dos envelopes
  js/offline.js            → painel sem internet: cópia dos dados e fila de mudanças
  js/ui.js, icons.js, crop.js, paste.js, media.js, theme.js, util.js, guard.js → interface, ícones, recorte de fotos, arquivos e tema
  js/tutorial.js           → aba "Como usar" do painel
  js/i18n.js, en.js        → idioma: o tradutor da tela e o dicionário português → inglês
  js/lite.js               → versão leve (por aparelho)
supabase/                  → scripts do banco (rode só o instalar.sql, que junta todos os outros)
scripts/                   → servidor local, gerador do banco de filmes e das vozes
dados/                     → listas de filmes e instruções do gerador (veja dados/LEIA-ME.md)
open-site.bat             → abre o site no computador
go-live.bat/.command/.sh → instalador: cria o Supabase, configura e publica (scripts/go-live.mjs)
install-app.bat           → atalho do app no Windows (scripts/atalho.ps1 e abrir-app.vbs)
install-app.command       → o app no Mac (scripts/atalho.sh e abrir-app.sh)
install-app.sh            → atalho do app no Linux (scripts/atalho.sh e abrir-app.sh)
build-movie-db.bat, generate-voices.bat
.github/                   → publicação no Pages e avisos de atualização
.githooks/pre-commit       → bloqueia o envio de segredos por engano
```

## 🚀 Como colocar no ar

### ⚡ Jeito fácil: o instalador (Windows, Mac e Linux)
Ele cria o banco no Supabase, configura tudo e, se você quiser, publica o site no GitHub Pages. Você só cola duas chaves. O instalador fala inglês; os passos abaixo dizem o que ele pede.

1. Instale o **[Node.js](https://nodejs.org)** (versão LTS) e, para publicar no GitHub, o **[Git](https://git-scm.com)**.
2. Rode o instalador desta pasta:
   - **Windows:** dois cliques em `go-live.bat`.
   - **Mac:** dois cliques em `go-live.command` (se o Mac não deixar: botão direito → Abrir).
   - **Linux:** no terminal, nesta pasta, `sh go-live.sh`.
3. Ele pede a **chave do Supabase**: entre em [supabase.com](https://supabase.com) (a conta é grátis), abra [Account → Access Tokens](https://supabase.com/dashboard/account/tokens), clique em **Generate new token**, dê um nome e copie (começa com `sbp_`).
4. Ele pede a **chave do GitHub** (opcional, para publicar): abra [github.com/settings/tokens/new](https://github.com/settings/tokens/new), escreva um nome em *Note*, escolha 7 dias em *Expiration*, marque **repo** e **workflow**, clique em **Generate token** e copie (começa com `ghp_`). Para publicar em outro lugar, só aperte Enter.
5. No fim, ele mostra o **link do site**, o **link do painel** e o **código de administrador**. Anote o código: ele não chega por e-mail.
6. Abra o painel, digite o seu e-mail e escolha uma senha (o painel percebe que é a primeira vez e cria a conta), toque no link que chega no e-mail e digite o código.

As chaves ficam só na memória enquanto o instalador roda; depois, se quiser, apague-as nas mesmas páginas. Rodar de novo não apaga nada: serve também para atualizar o banco depois de uma atualização do app.

### Jeito manual

#### 1. 🗄️ Supabase
1. Crie um projeto grátis em [supabase.com](https://supabase.com).
2. No **SQL Editor** (menu da esquerda), clique em **New query**, cole todo o conteúdo do arquivo `supabase/instalar.sql` e clique em **Run**. Ele junta todos os outros arquivos da pasta. Se o Supabase avisar de "operações destrutivas", confirme: o arquivo não apaga dados e pode ser rodado de novo depois de uma atualização.
   O último mostra, como resultado, o seu **código de administrador** (`XXXX-XXXX`). Anote: só quem tem acesso ao projeto do Supabase o vê.
3. Em **Authentication → Providers/Sign In**, deixe só e-mail e senha, com **Confirm email** ligado.
4. Em **Authentication → URL Configuration**, ponha o link do site em **Site URL** (por exemplo, `https://seu-usuario.github.io/nauan-awards/`) e o mesmo link com `**` no fim em **Redirect URLs**. É para lá que levam os links dos e-mails: a confirmação da conta de admin e o "Esqueci meu PIN".
   Os e-mails do Supabase já funcionam como vêm: quem esqueceu o PIN toca no link e cria um PIN novo. (Opcional: pôr `{{ .Token }}` no modelo *Magic Link*, em Authentication → Emails, faz o e-mail trazer também um código para digitar.)
5. Em **Project Settings → API**, copie a *Project URL* e a chave *anon/publishable* para `web/js/config.js`. Essa chave pode ficar pública: quem protege os dados são as regras do banco. **Nunca** coloque a chave `service_role` no site.

#### 2. 🔑 Primeiro acesso ao painel
Abra `admin.html`, digite o seu e-mail e escolha uma senha: o painel percebe que é a primeira vez e cria a conta. Toque no link que chega no e-mail e digite o código de administrador do passo anterior. Mesmo a primeira conta precisa dele: assim, ninguém que ache o site antes de você toma o painel.
Perdeu o código? No SQL Editor: `select value from private.secrets where name = 'admin_code';`
Em seguida, o passo a passo da configuração inicial pede o nome, a marca, o modelo de premiação e as datas. Tudo pode ser mudado depois em **Configurações**.
Para outra pessoa virar admin, passe o código que aparece em **Configurações → Premiação**.

#### 3. 🎞️ Banco de filmes (opcional)
As sugestões que aparecem quando alguém digita vêm de um banco de filmes e pessoas. O app já traz um. Para montar o da sua temporada, veja [dados/LEIA-ME.md](dados/LEIA-ME.md). Também dá para enviar planilhas pelo painel, em **Configurações → Dados**.

#### 4. 🌐 GitHub Pages
1. Crie o repositório e envie os arquivos. O `.gitignore` já deixa de fora o `.env`, o cache do gerador e o `node_modules`.
2. Ative a proteção contra segredos: `git config core.hooksPath .githooks`.
3. Em **Settings → Pages**, escolha **GitHub Actions** como fonte. A cada envio para a `main`, a pasta `web/` é publicada.
4. Recomendado: verificação em duas etapas na conta; em *Code security*, ligar "Secret scanning" e "Push protection"; proteger a `main`.

O repositório pode ser público: não há segredo nele, e os votos e cadastros ficam no Supabase, não no Git.

##### Sem GitHub
O site é só a pasta `web/` (depois de preencher o `web/js/config.js`). Qualquer hospedagem de site estático serve:
- **Netlify Drop** (o mais simples): abra [app.netlify.com/drop](https://app.netlify.com/drop) e arraste a pasta `web`. O link sai na hora. Com uma conta grátis, dá para atualizar arrastando de novo, sem mudar o link.
- **Cloudflare Pages**: Workers & Pages → Create → Pages → *Upload assets*, e envie a pasta `web`.
- **Vercel**: crie um projeto e envie a pasta `web`.
- Outras: pesquise por "hospedagem de site estático grátis". Vale comparar o limite de visitas, se o link é fixo e se aceita domínio próprio.

Em qualquer uma, os votos e cadastros continuam no seu Supabase. No painel, **Como usar → Colocar no ar** explica o mesmo passo a passo.

### 🖥️ Instalar no computador (opcional)
Para usar o painel como um programa, sem depender de site: dê dois cliques em **`install-app.bat`** (precisa do [Node.js](https://nodejs.org) ou do Python). Ele cria o atalho na área de trabalho e no menu Iniciar, que abre o painel numa janela própria, com o servidor local escondido. O ícone e o nome do atalho acompanham os da premiação (com o Node.js). Na primeira vez, abra com internet. Para tirar os atalhos: `install-app.bat remove`.
- **Mac:** dois cliques em **`install-app.command`** (se o Mac não deixar: botão direito → Abrir; ou no Terminal, `sh install-app.command`). Cria o app na área de trabalho e em Aplicativos, com o ícone e o nome da premiação. Para tirar: `sh install-app.command remove`.
- **Linux:** no terminal, na pasta do app, `sh install-app.sh`. Cria o atalho na área de trabalho e na lista de aplicativos. Para tirar: `sh install-app.sh remove`.
- No Mac e no Linux precisa do Node.js ou do Python 3, e a janela própria usa o Chrome, o Edge, o Chromium ou o Brave (sem eles, abre no navegador padrão).
No site publicado (GitHub Pages), o painel também pode ser instalado pelo navegador e funciona sem internet depois de aberto uma vez.

### 🧪 Testar no computador
Dê dois cliques em **`open-site.bat`** (precisa do [Node.js](https://nodejs.org) ou do Python). Ele abre o site em `http://localhost:5501`.

Para testar as regras de quem vota e os SQL do banco (num Postgres local, sem mexer no Supabase): `npm install` uma vez e depois `npm run testar`.



## 🛡️ Segurança

- **PIN:** aleatório, guardado como hash e numa cópia cifrada. Cinco erros bloqueiam por 10 minutos.
- **Banco:** o site só chama funções que conferem e-mail, PIN, fase aberta e limites de cada categoria; não lê tabelas. Só o admin vê os dados. Nada é apagado: os votos têm situação (válido ou invalidado) e histórico.
- **Site:** política de segurança de conteúdo restrita, bibliotecas no próprio site (sem CDN de terceiros), proteção contra ser aberto dentro de outra página.
- **Admin:** toda conta, até a primeira, só vira administradora com o código que aparece no SQL Editor. Cinco códigos errados bloqueiam a conta por 10 minutos. O código pode ser trocado no painel a qualquer momento.
- **Arquivos da festa:** fotos, vídeos e áudios ficam no Supabase com nomes aleatórios: só abre quem tem o endereço exato, e nada fica listado.
- **Limite conhecido:** o cadastro de quem vota não confirma o e-mail. A aba Votantes ajuda a achar e invalidar duplicados.

### 🔐 Privacidade: o que fica no GitHub e o que não fica
- **No GitHub (público):** só o código do site e o `config.js` com o endereço do Supabase e a chave *anon*. Essa chave foi feita para ser pública: sem login e sem as regras do banco, ela não lê nada.
- **No Supabase (privado):** votantes, e-mails, PINs, votos, histórico, cópias de segurança, as configurações da festa (local, endereço, horário) e os arquivos da apresentação. Só as contas de admin veem.
- **Nunca coloque no projeto:** a chave `service_role`, senhas, planilhas com dados de pessoas ou o seu e-mail e telefone. O `gerar-versao-limpa.bat` confere isso e avisa se achar algo.
- **Repositório privado:** o GitHub Pages em repositório privado exige plano pago. Com os dados no Supabase, o repositório público é seguro.
- **Mais proteção (opcional):** depois que todos os admins tiverem conta, desligue **Allow new users to sign up** no Supabase (Authentication → Sign In / Providers). Quem vota não precisa de conta: entra com e-mail e PIN.

## 📜 Uso

Projeto pessoal, feito para a minha premiação e para os meus amigos. O código está aberto para quem quiser olhar e se inspirar, mas a marca **Nauan Awards** e a identidade da festa são minhas. 💛
