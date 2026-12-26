// ===== Como usar (a Ajuda do painel) =====
// Como nos outros apps (Audiobook Player e Book Studio): uma lista de cartões, um por tópico; cada cartão abre a tela
// do tópico, com a introdução, o passo a passo, os recursos e detalhes e as perguntas frequentes.
// IMPORTANTE: atualize este arquivo sempre que uma funcionalidade mudar.
export const TUTORIAL_UPDATED = '17/12/2026';

// Cada tópico: { id, t: título, ic: ícone (nome em icons.js), intro, steps: [[título, texto]],
// feats: [[ícone, título, texto]], faq: [[pergunta, resposta]] }. Os tópicos ficam em seções (HELP_SECS).
export const HELP = [
  {
    id: 'comecar', t: 'Preparar o banco e começar', ic: 'settings',
    intro: 'Antes da primeira edição, o banco do Supabase precisa das tabelas do app. Depois disso, a Configuração inicial ajuda a dar nome, cores, categorias e datas à premiação.',
    steps: [
      ['Rode os arquivos SQL', 'No Supabase, abra o SQL Editor, clique em New query, cole todo o arquivo supabase/instalar.sql e clique em Run. No fim aparece o seu código de administrador: anote. Pode rodar de novo quando quiser, por exemplo depois de uma atualização: nada é apagado.'],
      ['Faça a Configuração inicial', 'Na primeira vez, sem premiação configurada, o painel abre um passo a passo: nome e cores, modelo de categorias, edição e datas das fases. "Fazer depois" deixa para outra hora. Quem vota nunca vê essa tela.'],
      ['Confira o ano', 'Em Configurações → Edição e datas fica o ano da premiação, que aparece no site e nas imagens.'],
    ],
    feats: [
      ['list', 'O que cada arquivo faz', '01_schema.sql: tabelas, regras de acesso e funções do site. 02_cerimonia.sql: a apresentação ao vivo (títulos, fotos, vozes, vídeos), os apresentadores e a divulgação. 03_seguranca.sql: cópias de segurança, restauração e a proteção contra apagar.'],
      ['calendar', 'A edição', 'A edição 2027 é a do Oscar 2027: valem os filmes lançados de 1º de janeiro a 31 de dezembro de 2026, pela data de lançamento internacional. Em Melhor Filme Brasileiro vale a estreia no Brasil.'],
      ['pencil', 'Textos já escritos', 'Textos padrão (como "Quem pode concorrer") já aparecem escritos: edite à vontade; apagar tudo volta ao padrão. Cada campo mostra quantos caracteres foram usados e o máximo.'],
      ['sparkles', 'Novidades', 'Depois de uma atualização, ao abrir o painel aparece a tela de Novidades com o que mudou, uma vez só por versão.'],
    ],
    faq: [
      ['Uma tela mostra "Falta preparar o banco". O que fazer?', 'O arquivo SQL daquela parte ainda não foi rodado. Rode-o no SQL Editor do Supabase e atualize o painel.'],
      ['O site está com o ano errado.', 'Troque em Configurações → Edição e datas e salve.'],
    ],
  },
  {
    id: 'fases', t: 'As fases e as datas', ic: 'calendar',
    intro: 'A premiação tem três fases: Indicações, Votação e Bolão. O site abre e fecha cada uma sozinho, nos horários de Configurações → Edição e datas.',
    steps: [
      ['Defina as datas', 'Em Configurações → Edição e datas, escolha o início e o fim de cada fase, a data e o local da cerimônia e, se quiser, um informe para todos.'],
      ['Acompanhe as indicações', 'Cada votante indica até 5 (Melhor Filme: até 10), em ordem de preferência. Melhor Filme Internacional é escolhido só entre os pré-selecionados.'],
      ['Publique os finalistas', 'Quando as indicações terminam, confira a apuração e publique os finalistas em Resultados → Finalistas. Eles aparecem na votação e no bolão.'],
      ['Votação e bolão', 'Na votação, cada um vota nos finalistas; Melhor Filme é um ranking com eliminação. No bolão, cada um aposta em quem vai ganhar, e o placar conta os acertos.'],
    ],
    feats: [
      ['trophy', 'Data da cerimônia', 'A data e o horário de Configurações → Festa e convite aparecem num cartão na tela inicial do site, para todos saberem quando é a cerimônia. O local e o endereço não aparecem: ficam só no convite. O cartão some um dia depois da festa.'],
      ['pause', 'Pausar tudo', 'A chave Pausar tudo, em Edição e datas, fecha o site na hora, em qualquer fase, para corrigir algo com calma.'],
      ['ordered', 'Ranking com eliminação', 'Em Melhor Filme, o último colocado sai a cada rodada e os votos dele passam para a próxima escolha de cada votante.'],
      ['globe', 'Pré-lista internacional', 'Os pré-selecionados de Filme Internacional vêm da aba de pré-lista do banco de sugestões, com o país do comitê de cada um.'],
    ],
  },
  {
    id: 'bancadas', t: 'Fases novas, bancadas e quem vota', ic: 'users',
    intro: 'Dá para criar fases além das três de sempre (como uma pré-lista), separar os votantes em bancadas e escolher quem vota em cada fase e categoria. Tudo fica em Configurações, na seção Votação.',
    steps: [
      ['Crie a fase', 'Em Fases, toque em Nova fase. Dê o nome (ex.: Pré-lista), as datas, quantos nomes entram na lista de cada categoria (ex.: 15) e quantos cada pessoa escolhe (vazio = o número de finalistas). As categorias da votação entram nela; tire as que não devem passar pela pré-lista em Categorias nesta fase.'],
      ['Publique a lista', 'Quando as indicações terminarem, toque em Publicar a lista. Ela sai da apuração das indicações (num empate na última vaga, todos os empatados entram). Os finalistas passam a sair da apuração da pré-lista, em Resultados → Finalistas.'],
      ['Monte as bancadas', 'Em Bancadas e convites, crie uma bancada (ex.: Júri) e cole os e-mails, um por linha. Uma pessoa pode estar em várias bancadas.'],
      ['Escolha quem vota', 'Em Quem vota, escolha a fase no alto: Todo mundo, Só algumas bancadas ou Só pessoas escolhidas. Abra uma categoria para dar a ela uma regra própria, que vale no lugar da regra da fase. Também votam e Não votam servem para exceções.'],
      ['Mande os códigos', 'Quem está numa bancada ou numa lista de pessoas recebe um código de convite (em Bancadas e convites, com o botão de copiar). No cadastro, o site pede o código, para ninguém votar no lugar de um jurado só sabendo o e-mail dele.'],
    ],
    feats: [
      ['lock', 'O banco confere', 'Quem não pode votar numa categoria é recusado pelo banco, mesmo chamando o servidor direto. O site também mostra a cada pessoa só as categorias dela.'],
      ['refresh', 'Mudou a regra depois?', 'Os votos de quem deixou de poder votar ficam de fora da apuração, sem ser apagados. Mudando a regra de volta, eles voltam a contar. A Visão geral avisa quantos ficaram de fora.'],
      ['key', 'Já tinha cadastro', 'Quem se cadastrou antes de receber o convite aparece em Bancadas e convites: confira se o cadastro é mesmo da pessoa.'],
    ],
  },
  {
    id: 'geral', t: 'Visão geral', ic: 'grid',
    intro: 'A primeira tela do painel resume como a premiação está: cadastros, participação, quem está na frente e o que falta preparar.',
    steps: [
      ['Veja as fases', 'No alto, um cartão por fase mostra quantos cadastros há e se ela está aberta (e quando fecha), encerrada ou quando abre. Toque num cartão para ver os detalhes.'],
      ['Confira os avisos', 'Em Para conferir aparecem cadastros que parecem duplicados, nomes fora do banco de filmes e dados com problema. O painel também avisa sozinho quando aparece algo novo.'],
      ['Siga a preparação', 'Preparação lista as datas, os finalistas, as narrações, os vídeos de apresentador e a festa. A seta de cada item abre a tela dele.'],
    ],
    feats: [
      ['chart', 'Cadastros por dia', 'O gráfico vai do início da fase até hoje. Passe o mouse numa barra para ver o dia e o número.'],
      ['check', 'Participação por categoria', 'Quantos dos cadastrados responderam cada categoria, e quantos responderam todas.'],
      ['trophy', 'Na frente agora', 'Nas indicações, o mais votado em 1º lugar de cada categoria; na votação, quem vence se acabasse agora; no bolão, os 5 primeiros.'],
    ],
  },
  {
    id: 'votantes', t: 'Votantes e PINs', ic: 'users',
    intro: 'Em Votantes ficam os cadastros e acessos de cada fase. Cada pessoa escolhe o próprio PIN no cadastro, e ninguém vê o PIN, nem o admin.',
    steps: [
      ['Esqueceu o PIN', 'A pessoa aperta "Esqueci meu PIN" no site e recebe um e-mail do Supabase. Tocando no link, volta ao site e cria um PIN novo, e os votos continuam.'],
      ['Sem acesso ao e-mail', 'Aperte o botão da chave (Novo PIN) na linha da pessoa. Nas próximas 24 horas, quem entrar com aquele e-mail cria um PIN novo. Faça isso só a pedido dela.'],
      ['Cadastro duplicado ou falso', 'Aperte Invalidar: os votos deixam de contar, mas nada é apagado. Validar desfaz.'],
    ],
    feats: [
      ['lock', 'Nada é apagado', 'Invalidar só tira da apuração. O cadastro e os votos continuam guardados.'],
      ['grid', 'Votantes de planilhas', 'Cadastros que vieram de uma planilha importada não são invalidados pelo painel: mude na planilha e importe de novo, ou desligue a planilha.'],
    ],
  },
  {
    id: 'resultados', t: 'Votos, apuração e finalistas', ic: 'chart',
    intro: 'Resultados junta Apuração, Finalistas e Votos, com a barra de filtro no cabeçalho. Apuração abre um cartão por fase; Votos, um cartão por categoria.',
    steps: [
      ['Revise os votos', 'Em Votos aparece o que foi digitado em cada categoria, agrupado. Se alguém escreveu algo que não existe (ou uma brincadeira), Invalidar tira da apuração; Validar desfaz.'],
      ['Confira a apuração', 'Abrir a aba ou apertar Atualizar busca os votos mais novos e refaz todas as contas, categoria por categoria.'],
      ['Resolva os empates', 'Quando um empate decide a última vaga de uma categoria, o app não escolhe: ao abrir Finalistas, abre sozinha uma janela com os empatados, e você toca em quem entra. Dá para trocar depois no botão Desempatar (também na Apuração e ao tocar em Publicar). Sem isso, a publicação não sai.'],
      ['Publique os finalistas', 'Aperte "Publicar finalistas". Publicar de novo troca a lista inteira.'],
    ],
    feats: [
      ['detail', 'Detalhes de Melhor Filme', 'Mostra cada rodada da eliminação, a porcentagem de cada filme, para onde foram os votos de quem saiu e o gráfico.'],
      ['list', 'Blocos por categoria', 'Na Apuração e nos Votos, cada categoria fica num bloco em destaque; na Votação, as rodadas ficam dentro do bloco, separadas por uma linha.'],
      ['trophy', 'Empate na vitória', 'Na votação, empate vale: sem escolha, todos os empatados vencem. O cartão do envelope leva os nomes de todos, a apresentação mostra uma tela de vencedor para cada um e, no bolão, acertar qualquer um deles conta. Para um vencedor só, toque em Escolher um vencedor na Apuração: a escolha vale na apresentação, nos envelopes, na divulgação e no bolão, e dá para voltar a Todos vencem.'],
      ['ordered', 'Empates no meio da contagem', 'Quando os últimos colocados empatam numa rodada e ainda sobram candidatos para as vagas, eles saem juntos. O app nunca sorteia nem escolhe um deles.'],
      ['lock', 'Cópia antes de publicar', 'Antes de publicar, o painel guarda uma cópia de segurança. Se algo der errado no meio, a lista de antes continua.'],
    ],
    faq: [
      ['Um nome digitado aparece "para revisão". Por quê?', 'A pessoa terminou de digitar sem escolher uma sugestão. O voto entra do mesmo jeito e fica marcado para você conferir em Votos.'],
    ],
  },
  {
    id: 'banco', t: 'Banco de sugestões', ic: 'film',
    intro: 'O banco de sugestões traz os filmes, as atuações, as canções e as obras de origem que o site sugere enquanto a pessoa digita. O app já vem com um banco padrão, e dá para juntar planilhas suas.',
    steps: [
      ['Baixe o modelo', 'Em Configurações → Banco de sugestões, "Baixar modelo" traz uma planilha com as abas e as colunas certas.'],
      ['Adicione a planilha', '"Adicionar planilha" (.xlsx, .xls, .ods ou .csv) lê o arquivo e o deixa pendente na lista, com "Falta confirmar".'],
      ['Confirme', 'O botão Confirmar mostra o que a planilha traz e só então a põe na lista. A lixeira descarta.'],
      ['Ligue o que quiser usar', 'Cada planilha, e o banco padrão, tem a sua chave. Os ligados entram juntos; um filme que está em mais de um fica com os dados do arquivo mais novo.'],
    ],
    feats: [
      ['film', 'Filmes', 'Obrigatória: Título Original, Título em Inglês e Título em Português (Brasil). Opcionais: País, Diretor(es), Roteirista(s), Tipo de Roteiro, Formato, Distribuidora, Estúdio e Categoria.'],
      ['users', 'Atuação, pré-lista e canções', 'Atuação: Ator / Atriz, Gênero e Filme. Pré-lista: uma aba com "Pré-lista" no nome. Canções: Título da canção, Compositores e Filme.'],
      ['book', 'Obras de origem', 'Para o Roteiro Adaptado: Filme, Obra de Origem, Tipo da Obra (livro, peça, HQ, série…) e Autor(es) da Obra, uma linha por obra. Também vale uma coluna só, "Baseado em (Obra e Autor)", com o texto livre: Romance "Klara e o Sol", de Kazuo Ishiguro; várias obras, separadas por ";".'],
      ['script', 'A legenda do roteiro adaptado', 'A obra vira a linha "Baseado no romance “X”, de Y", embaixo de quem escreveu: no site, na apresentação, nos envelopes e na divulgação. O artigo sai da primeira palavra (no romance, na peça, nos personagens…).'],
      ['globe', 'Três títulos', 'A busca acha o filme pelo título original, em inglês ou no Brasil, e mostra os outros títulos embaixo. Títulos em outros alfabetos (japonês, coreano, árabe…) também se ligam ao filme.'],
      ['x', 'Células vazias', 'Campos como "Não confirmado", "A definir" ou "—" contam como vazios. "Sem obra publicada confirmada" fica sem legenda.'],
    ],
    faq: [
      ['Posso enviar uma planilha só com atuações ou só com obras de origem?', 'Pode. Ela completa o banco em uso, sem precisar repetir os filmes.'],
      ['Os arquivos somem ao recarregar?', 'Não. Ficam guardados até você remover.'],
    ],
  },
  {
    id: 'fotos', t: 'Fotos', ic: 'image',
    intro: 'Os pôsteres dos filmes e as fotos das pessoas aparecem na votação, no bolão, nos resultados, na apresentação e na divulgação. Sem foto, entra a foto genérica (o ícone de filme ou de pessoa).',
    steps: [
      ['Busque as fotos', 'Em Configurações → Fotos, "Buscar as que faltam" procura na Wikipédia todos os filmes e pessoas do banco de sugestões. Leva alguns minutos e pode ficar rodando enquanto você usa o painel.'],
      ['Se quiser, use também o TMDB', '"Usar também o TMDB" pede a chave de um banco de filmes gratuito (themoviedb.org), que tem mais pôsteres. Com ela, as fotos vêm primeiro de lá e, sem achar, da Wikipédia. A chave fica só neste navegador.'],
      ['Troque o que quiser', 'Toque num filme ou numa pessoa para enviar uma foto sua, buscar de novo ou voltar para a foto genérica. A foto que você enviou nunca é trocada por uma busca.'],
    ],
    feats: [
      ['list', 'Nas indicações', 'As sugestões mostram a foto pequena ao lado do nome, só quando a maioria da categoria tem foto. Sem fotos, nenhuma aparece, nem a genérica.'],
      ['image', 'Na votação e no bolão', 'Todos os indicados aparecem com foto: a genérica entra no lugar da que falta, e também se o endereço de uma foto parar de funcionar.'],
    ],
    faq: [
      ['A Wikipédia pediu uma pausa. E agora?', 'O que já foi achado fica salvo. Espere alguns minutos e toque de novo em "Buscar as que faltam": ela continua de onde parou.'],
      ['Uma foto veio errada.', 'Toque no nome e envie a foto certa, ou escolha a foto genérica.'],
    ],
  },
  {
    id: 'planilhas', t: 'Planilhas e fontes da apuração', ic: 'grid',
    intro: 'Em Configurações → Planilhas ficam as fontes da apuração: o banco de dados e as planilhas de votos importadas, cada uma com a sua chave. As ligadas entram juntas na apuração, na Visão geral, nos finalistas e na apresentação ao vivo.',
    steps: [
      ['Exporte', '"Baixar planilha" traz os votantes, todos os votos das 3 fases (com data, hora e situação), os resultados e o placar do bolão.'],
      ['Importe', '"Importar planilha" lê um arquivo no formato da exportação e o deixa pendente, com "Falta confirmar".'],
      ['Confirme e ligue', 'O Confirmar mostra o que ele traz e só então entra na apuração. Use só o banco, só uma planilha ou várias juntas; deixe pelo menos uma fonte ligada.'],
    ],
    feats: [
      ['users', 'Sem contar duas vezes', 'A mesma pessoa (pelo e-mail) conta uma vez só em cada fase, com os votos da primeira fonte da lista que os tem. Uma planilha exportada do próprio banco não duplica os votos.'],
      ['trophy', 'Finalistas', 'Os finalistas vêm do banco; sem finalistas no banco, da primeira planilha que tiver.'],
      ['script', 'Obra escrita junto do indicado', 'Um indicado escrito como "A Odisseia (baseado em Odisseia, de Homero)" conta como A Odisseia, e o que está entre parênteses vira a legenda quando o banco não tem a obra.'],
      ['check', 'A apresentação salva normalmente', 'Com as planilhas na lista, os textos, as fotos e as vozes da apresentação são salvos. Só a planilha aberta na tela de entrada (para conferir quando o banco está fora do ar) não salva nada.'],
    ],
  },
  {
    id: 'aparencia', t: 'Aparência', ic: 'image',
    intro: 'O tema da edição vale para o site, o painel, a apresentação ao vivo e as imagens de divulgação. O padrão é dourado, com a fonte da marca, só as cores do fundo se movendo e brilho forte.',
    steps: [
      ['Escolha as cores', 'Cores do fundo e Cor dos textos e da marca (os anéis e destaques acompanham). Ao trocar o fundo, a cor dos textos muda para a sugerida; dá para mudar depois.'],
      ['Ajuste os efeitos', 'Fonte, efeito de luz na apresentação, brilho no fundo, troca de telas, posição da categoria e do nome, tamanho dos textos, a marca na abertura e o movimento dela: chegando perto e se afastando, letras se separando e se juntando, linhas passando uma pela outra, linhas subindo e descendo, ou parada.'],
      ['Veja nas amostras', 'Em cima ficam três amostras: a apresentação (as setas passam as telas), o site num celular e uma imagem de divulgação. Elas mudam na hora.'],
      ['Salve', 'O tema só vale para todos depois de "Salvar configurações".'],
    ],
    feats: [
      ['check', 'O que é padrão', 'Em cada lista, a opção padrão vem marcada com "(padrão)".'],
      ['sparkles', 'Efeitos de luz', 'Holofotes; Feixes de luz (faixas atravessando a tela); Círculos de luz (anéis desfocados que explodem devagar no fundo); Reflexos nos textos (um clarão que corre entre a marca e a categoria e entre o nome e os créditos, e um brilho passando pelas letras); ou Holofotes e reflexos.'],
      ['sparkles', 'Versão leve', 'Em Configurações → Este aparelho: sem desfoque, brilhos e luzes animadas, e com animações curtas, para computadores e celulares mais simples. Vale só no aparelho onde foi ligada (o painel, o site e a apresentação abertos nele). No site, quem vota liga pelo menu lateral. Em aparelhos bem fracos, ela já vem ligada.'],
      ['globe', 'Idioma', 'Português ou inglês, em Configurações → Este aparelho (no site, o botão de idioma na tela inicial e no menu). Muda os textos do app; os nomes das categorias e dos indicados ficam como você escreveu. Sem escolha, segue o idioma do navegador. A narração (gravada ou da IA), os cartões dos envelopes e as imagens de divulgação continuam em português.'],
      ['tv', 'Categoria e nome nas telas', 'Centralizado com a marca no alto; à esquerda, com o triângulo ao lado; ou centralizado, com um triângulo pequeno ao lado da categoria.'],
    ],
  },
  {
    id: 'conteudo', t: 'Conteúdo da apresentação', ic: 'play',
    intro: 'Apresentação abre os cartões Conteúdo, Ordem da cerimônia, Prêmios especiais, Performances e Som e narração. Em Conteúdo há um cartão por categoria, na ordem da cerimônia, com os textos, as fotos e os vídeos de cada indicado.',
    steps: [
      ['Abra a categoria', 'Em Apresentação → Conteúdo, toque na categoria. A barra de filtro separa Textos, Fotos e vídeos e Vídeos da categoria.'],
      ['Edite os textos', 'Título, subtítulo (até 2 linhas: Enter passa para a segunda) e o texto lido. Os textos são salvos ao sair do campo; em branco, volta ao padrão.'],
      ['Envie as fotos', 'Três fotos por indicado, que valem em todas as telas e imagens do filme: Indicado (16:9), Oval (vertical: os cards e a divulgação) e Vencedor (16:9).'],
      ['Capa na votação', 'A quarta foto é a capa do indicado no site da votação. Sem ela, vale o oval; envie uma só se quiser uma capa diferente para quem vota (Voltar à foto padrão faz a capa voltar a ser o oval).'],
      ['Ajuste a ordem e os extras', 'Em Ordem da cerimônia, Prêmios especiais e Performances, mude o que quiser e aperte Salvar no cabeçalho.'],
    ],
    feats: [
      ['script', 'Subtítulos como no Oscar', 'Filme, Brasileiro e técnicas: "Produzido por…". Animação, Documentário e curtas: "Dirigido por… / Produzido por…". Internacional: o país e a direção. Roteiros: "Escrito por…" e, no adaptado, "Baseado no livro X, de Y". Canção: "Composta por…" e o filme. Atuação e direção: o filme.'],
      ['image', 'O que fica em branco', 'Usa o padrão do banco de filmes ou a foto do mesmo filme em outra categoria.'],
      ['copy', 'Em todas as categorias ou só nesta', 'As fotos e o vídeo de um filme valem em todas as categorias em que ele concorre. Ao enviar, recortar, escolher o trecho ou tirar, quando o filme está em mais de uma categoria, o painel pergunta: em todas (o padrão) ou só nesta. A de "só nesta" fica só ali, e a legenda do quadro mostra qual vale.'],
      ['copy', 'Colar ou arrastar fotos e vídeos', 'Com o mouse sobre um quadro de foto ou vídeo, Ctrl+V (Cmd+V no Mac) cola a foto ou o vídeo copiado; ou arraste o arquivo da pasta e solte em cima do quadro, que se acende. Depois vem o recorte ou o trecho, como ao escolher o arquivo (vale em todo o painel).'],
      ['book', 'Obra adaptada e compositores', 'A obra vem da aba Obras de origem do banco de sugestões; os compositores, da aba Canções. O que faltar dá para escrever no subtítulo.'],
    ],
    faq: [
      ['As fotos não aparecem nas imagens.', 'Confira as fotos em Apresentação → Conteúdo. Sem foto, aparece o ícone da marca.'],
      ['Mudei a premiação e a apresentação ao vivo não mudou.', 'Mudanças da premiação só valem depois de Salvar. Ao abrir a apresentação ao vivo com mudanças sem salvar, o painel pergunta se quer salvar antes.'],
    ],
  },
  {
    id: 'videos', t: 'Fotos e vídeos: recorte e trecho', ic: 'video',
    intro: 'Onde cabe uma foto, quase sempre cabe também um vídeo: o primeiro quadro de cada indicado, a abertura e o vencedor da categoria e as performances. Ao enviar, você enquadra a foto ou escolhe o trecho do vídeo ali mesmo.',
    steps: [
      ['Envie a foto ou o vídeo', 'Use "Enviar foto ou vídeo" no quadro. O vídeo toca no lugar da foto; Tirar o vídeo traz a foto de volta.'],
      ['Enquadre a foto', 'O recorte abre no próprio quadro: arraste para enquadrar, use − e + (ou a roda do mouse, ou dois dedos) e confirme com ✓.'],
      ['Escolha o trecho do vídeo', 'Embaixo aparece a faixa com os quadros do vídeo e a janela dourada do trecho. Arraste a janela, puxe as bordas para mudar o tamanho ou toque na faixa para levar o trecho até lá.'],
      ['Confirme', '✓ guarda o trecho (e o enquadramento); ✕ cancela. Só o trecho vai para o banco, cortado ali mesmo e sem perder qualidade: depois dá para enquadrar de novo, mas para trocar o trecho envie o vídeo outra vez.'],
    ],
    feats: [
      ['clock', 'Limites', 'Vídeo do indicado: até 15 segundos. Clipe da canção: até 3 minutos, com som (a música de fundo para enquanto ele toca).'],
      ['cut', 'Só o trecho ou o vídeo inteiro', 'Por padrão, só o trecho escolhido vai para o banco, o que economiza muito espaço. Para guardar o vídeo inteiro e poder trocar o trecho depois, ligue Configurações → Premiação → Som da apresentação → Guardar o vídeo inteiro. Ao atualizar o painel, os vídeos inteiros já guardados passam sozinhos a guardar só o trecho, e o arquivo inteiro sai do banco. Vídeo WebM vai inteiro, porque não dá para cortar sem refazer o vídeo.'],
      ['crop', 'Enquadrar vídeos', 'Nos vídeos que ocupam um quadro 16:9, dá para enquadrar como nas fotos: arrastar e − e +.'],
      ['play', 'Na apresentação', 'O vídeo começa no início do trecho, com o enquadramento e o zoom escolhidos. No fim do trecho, o som baixa devagar e a apresentação passa sozinha para a próxima tela (se a narração ainda estiver falando, espera ela terminar; vídeo com defeito também não trava). Com a narração ligada, ela fala por cima, com o som do vídeo baixinho, que sobe quando ela termina. No quadro do painel, o trecho toca em loop.'],
      ['mic', 'Vídeo de apresentador', 'Para quem não pode estar lá, na abertura da categoria: vertical ou horizontal, com som, em MP4, de até 50 MB. O vídeo do vencedor lê o vencedor; depois, o card dele cresce até a tela inteira.'],
    ],
    faq: [
      ['O vídeo foi recusado por não ter som.', 'Grave de novo com o microfone ligado ou exporte com áudio (MP4, H.264 + AAC).'],
    ],
  },
  {
    id: 'narracao', t: 'Som e narração', ic: 'volume',
    intro: 'Em Som e narração você controla separadamente cada momento da apresentação: abertura da categoria, indicados, anúncio do vencedor e tela do vencedor. Por padrão, os indicados e a tela do vencedor vêm ligados, e você pode ativar ou desativar qualquer um deles. Aqui ficam também a música de fundo e a voz.',
    steps: [
      ['Escolha o que será narrado', 'Em Apresentação → Som e narração, ligue ou desligue separadamente: abertura da categoria (nome e apresentador), indicados, anúncio do vencedor (na tela de todos os indicados) e tela do vencedor (curiosidades ou histórico enquanto o vencedor aparece). Depois aperte Salvar.'],
      ['Escolha a voz', 'Na lista de vozes, cada uma mostra o idioma de origem e se é multilíngue. Vale para as vozes geradas daqui em diante.'],
      ['Gere ou grave as vozes', 'Em Apresentação → Conteúdo, nos quadros Texto lido de cada categoria e indicado: gere a voz (abra antes o generate-voices.bat no computador), grave com o microfone ou envie um áudio pronto. "Gerar as vozes que faltam" gera as dos momentos ligados que tiverem texto.'],
      ['Ponha a música de fundo', 'Envie o arquivo e aperte Salvar. Na apresentação ao vivo, ela entra no primeiro clique ou tecla, em loop, bem baixinha (música ambiente), abaixa ainda mais na narração e nos envelopes e para enquanto um vídeo toca.'],
    ],
    feats: [
      ['globe', 'Vozes multilíngues', 'Thalita (português do Brasil, a recomendada), Andrew, Ava, Brian e Emma (inglês dos EUA) são multilíngues: também falam outros idiomas, o que ajuda nos títulos e nomes estrangeiros. As que vêm do inglês falam português com sotaque.'],
      ['mic', 'Vozes só em português', 'Francisca e Antônio (português do Brasil) leem tudo como português.'],
      ['script', 'Pronúncia dos títulos', 'O título estrangeiro fica sozinho na linha dele, para a voz acertar a pronúncia.'],
      ['video', 'Narração por cima do vídeo', 'Quando o indicado tem vídeo (ou o clipe da canção), a narração fala por cima: o som do vídeo fica bem baixinho (ou mudo, conforme "Vídeo do indicado enquanto a narração fala") e sobe aos poucos até o volume normal quando ela termina.'],
      ['volumeX', 'Silenciar', 'Na apresentação ao vivo, o botão de nota musical (ou a tecla N) silencia o som: a música de fundo e o som dos vídeos juntos. A narração tem o botão dela, e M liga ou desliga (desligada, o vídeo volta ao som normal).'],
    ],
    faq: [
      ['Aparece "Gerador de vozes fechado".', 'Abra o generate-voices.bat (precisa do Python com "pip install edge-tts") e deixe a janela aberta enquanto gera as vozes.'],
      ['Dá para gerar a voz da IA no celular?', 'Não. No celular dá para gravar, ouvir e enviar um áudio pronto.'],
      ['A música de fundo não toca.', 'Confira se salvou depois de enviar o arquivo. O navegador só deixa tocar som depois do primeiro clique ou tecla na apresentação.'],
    ],
  },
  {
    id: 'aovivo', t: 'Apresentação ao vivo', ic: 'tv',
    intro: 'Menu → Apresentação ao vivo abre a cerimônia em tela cheia no computador ou no celular (no celular, abre na horizontal por padrão, com os mesmos controles do computador para testar ou apresentar).',
    steps: [
      ['Abra no telão ou no celular', 'No computador ligado ao telão, aperte F para a tela cheia. No celular, a apresentação abre na horizontal automaticamente: toque nos cantos esquerdo e direito para voltar ou avançar sem mostrar os botões, e toque no meio da tela para abrir os controles.'],
      ['Avance', '→, espaço ou Enter avançam; ← volta. C abre a lista para pular direto para uma categoria. No celular, use os botões de voltar, avançar e a lista de categorias na barra de controle.'],
      ['Siga a sequência', 'Em cada categoria: o nome da categoria, cada indicado em tela cheia (áudio e vídeo terminam juntos numa transição suave), todos juntos, o card do vencedor crescendo até a tela inteira e a tela do vencedor.'],
      ['Ou deixe passar sozinha', 'Em Apresentação → Passagem das telas, ligue a apresentação automática e escolha quantos segundos cada tipo de tela fica (abertura, transição, nome da categoria, cada indicado, todos os indicados, vencedor, pódio do bolão). As marcadas como Manual esperam você; a dos indicados lado a lado, onde o envelope é lido, já vem manual. P pausa e retoma.'],
      ['Encerre', 'Depois de Melhor Filme: a marca sozinha, o resultado do bolão (a cada clique surge o 3º, o 2º e o 1º lugar) e a tela final.'],
    ],
    feats: [
      ['clock', 'Narração no tempo da tela', 'Na apresentação automática, a narração mais longa que o tempo da tela fala mais rápido para caber (até 2 vezes); se nem assim couber, a tela espera ela terminar. Telas com vídeo passam suavemente quando o vídeo acaba.'],
      ['more', 'Botões que somem', 'Mexa o mouse (ou toque na tela no celular) para aparecerem os botões (sair, tela cheia, som, narração, ir para, voltar, avançar); eles somem sozinhos.'],
      ['estatueta', 'Abertura', 'Só a marca, grande, em duas linhas. A mesma tela aparece entre uma categoria e a seguinte.'],
      ['list', 'Nomes das categorias', 'Aparecem em maiúsculas na apresentação, nos envelopes e nas imagens.'],
    ],
  },
  {
    id: 'divulgacao', t: 'Divulgação', ic: 'share',
    intro: 'Gera as imagens no tamanho do story do Instagram, com os indicados atuais e as fotos, títulos e subtítulos da Apresentação → Conteúdo. Divulgação abre os cartões Convite e fases, Indicados, Resultados e Fotos da festa.',
    steps: [
      ['Abra uma seção', 'Toque no cartão: as imagens daquela parte são geradas na hora.'],
      ['Edite uma imagem', 'Passe o mouse sobre ela e aperte Editar: arraste cada foto dentro do anel, use − e + para o zoom, troque a foto ou o título. "Salvar e gerar de novo" grava e refaz.'],
      ['Baixe ou compartilhe', 'Passe o mouse sobre a imagem para Compartilhar ou Baixar. No cabeçalho, dá para gerar de novo e baixar todas da seção.'],
    ],
    feats: [
      ['mail', 'Convite e fases', 'Convite oficial, abertura e último dia de cada fase, cada um com o seu desenho (3 opções por fase) e um espaço para o adesivo de link do Instagram.'],
      ['film', 'Indicados', 'Melhor Filme com as fotos e as outras categorias sempre de duas em duas (a Canção Original por último; a letra diminui para caber); os mais indicados da edição e, quando houver, o filme mais indicado da história.'],
      ['trophy', 'Resultados', 'Uma imagem por vencedor, com a foto de quem apresentou; as categorias de 4 em 4, em três estilos; os maiores vencedores da noite e o pódio do bolão.'],
      ['camera', 'Fotos da festa', 'Escolha as fotos e um modelo (1, 4 ou 6 fotos, ovais, diagonal, faixas). Sai uma imagem por grupo, em alta qualidade. As fotos ficam só neste navegador.'],
      ['users', 'Apresentadores', 'Até 2 por categoria, com nome e foto. "Escolher" reaproveita alguém que apresenta mais de uma categoria.'],
    ],
  },
  {
    id: 'envelopes', t: 'Cartões dos envelopes', ic: 'mail',
    intro: 'Divulgação → Cartões dos envelopes traz um cartão por categoria, com o vencedor da votação e o título e o subtítulo da Apresentação → Conteúdo, em fundo branco, no visual da apresentação.',
    steps: [
      ['Confira os avisos', 'Categoria sem vencedor aparece marcada na lateral; resolva na Apuração. Categoria empatada também aparece, avisando que o cartão leva todos os nomes.'],
      ['Imprima', 'Papel A4, paisagem, escala 100% ("tamanho real"), sem margens extras. Para guardar, escolha "Salvar como PDF".'],
      ['Corte', 'Ligue com uma régua as marcas cinza das bordas que estão em lados opostos da folha.'],
    ],
    feats: [
      ['trophy', 'Empate', 'Numa categoria empatada, o cartão leva os nomes de todos os vencedores, um embaixo do outro, ligados por "e".'],
      ['grid', 'Tamanho', '14,1 × 9,7 cm, a proporção do envelope de 16 × 11 cm, com folga para entrar e sair fácil. Cabem 4 por folha A4.'],
    ],
  },
  {
    id: 'offline', t: 'Sem internet', ic: 'download',
    intro: 'Só a votação precisa de internet. O resto do painel, a apresentação ao vivo, a divulgação e os envelopes funcionam sem conexão, no computador onde o painel já foi aberto uma vez com internet.',
    steps: [
      ['Abra o painel com internet antes', 'Entre no painel uma vez com internet, no computador e no navegador que vai usar. Ele guarda uma cópia dos dados, do app e das fotos, vídeos e áudios da apresentação.'],
      ['Use normalmente', 'Sem conexão, o menu lateral mostra "Sem internet" e quantas mudanças esperam para ir ao servidor. Dá para editar, apurar, montar a apresentação e abrir a apresentação ao vivo.'],
      ['Instale no computador (opcional)', 'Na pasta do app, abra o instalador do seu sistema: install-app.bat no Windows (atalho na área de trabalho e no menu Iniciar), install-app.command no Mac (o app na área de trabalho e em Aplicativos; se o Mac não deixar, botão direito → Abrir) ou install-app.sh no Linux (no terminal: sh install-app.sh; atalho na área de trabalho e na lista de aplicativos). O atalho abre o painel numa janela própria, sem barra do navegador, e o ícone e o nome dele acompanham os da premiação (Configurações → Identidade). Precisa do Node.js ou do Python.'],
      ['Deixe a internet voltar', 'Quando a conexão volta, as mudanças sobem sozinhas, na ordem em que foram feitas (fotos e vídeos novos primeiro), e o painel avisa.'],
    ],
    feats: [
      ['video', 'Apresentação sem travar', 'Com internet, o painel já guarda as fotos, vídeos e áudios da apresentação neste navegador, e ela roda inteira sem conexão.'],
      ['upload', 'Arquivos novos', 'Fotos, vídeos e áudios enviados sem internet ficam no navegador e sobem quando a conexão voltar.'],
      ['globe', 'No site (GitHub Pages)', 'O site também funciona sem internet depois de aberto uma vez, e dá para instalar o painel como app pelo navegador (o ícone da instalação ao lado do endereço). O ícone do app acompanha o da premiação.'],
      ['lock', 'Computador compartilhado', 'Ao tocar em Sair, a cópia dos dados (votantes, e-mails e votos) é apagada deste navegador. Ela só fica se ainda houver mudanças esperando a internet: nesse caso, conecte, espere subir e saia de novo.'],
      ['info', 'O que precisa de internet', 'A votação (os votantes votam pelo site), as cópias de segurança, liberar um PIN novo, os administradores, a voz gerada por IA e as fotos que nunca foram abertas.'],
    ],
    faq: [
      ['Aparece "este navegador ainda não tem uma cópia dos dados".', 'O painel nunca foi aberto com internet neste navegador. Abra uma vez com conexão e deixe carregar.'],
      ['Os votos que chegaram enquanto eu estava sem internet aparecem?', 'Sim, quando a conexão volta: o painel atualiza sozinho depois de enviar as suas mudanças.'],
    ],
  },
  {
    id: 'copias', t: 'Cópias de segurança', ic: 'lock',
    intro: 'O painel guarda cópias de tudo (votantes, cadastros, votos, finalistas, configurações e apresentação), para dar para voltar se algo der errado.',
    steps: [
      ['Faça uma cópia', 'Em Configurações → Cópias de segurança, aperte "Fazer uma cópia agora". O painel também faz uma por dia, sozinho.'],
      ['Baixe as importantes', '"Baixar" salva a cópia num arquivo .json. Guarde as importantes fora do Supabase também.'],
      ['Restaure', 'Restaurar troca os dados de agora pelos da cópia, com duas confirmações. Antes, o estado atual vira uma cópia, então dá para desfazer.'],
    ],
    feats: [
      ['clock', 'Quando é feita', 'Uma vez por dia ao abrir o painel, antes de publicar os finalistas, antes de cada restauração e quando você pede. Ficam as 60 mais recentes.'],
      ['upload', 'Restaurar de um arquivo', 'Usa um .json baixado antes, por exemplo se o banco tiver sido apagado.'],
      ['lock', 'Proteções', 'O site não apaga votantes, cadastros, votos, configurações nem arquivos, nem pelo admin. Tirar uma foto, voz ou vídeo só tira da tela. A exceção são os vídeos inteiros que passam a guardar só o trecho: o arquivo inteiro sai do banco, porque o trecho fica guardado no lugar dele. Apagar o resto de verdade, só pelo SQL Editor do Supabase.'],
      ['info', 'Dados com problema', 'Linhas estragadas (categoria desconhecida, voto vazio) ficam fora da apuração, sem travar o painel, e aparece o aviso "Dados com problema".'],
    ],
  },
  {
    id: 'painel', t: 'Usar o painel', ic: 'home',
    intro: 'O jeito de navegar é o mesmo em todo o painel: cartões que abrem telas, a barra de filtro no cabeçalho e os botões de cada tela ao lado de Atualizar (no computador, só ícones: passe o mouse para ver o que cada um faz).',
    steps: [
      ['Abra pelos cartões', 'Configurações, Resultados, Apresentação e Divulgação abrem uma tela de cartões; cada cartão abre a sua tela.'],
      ['Volte', 'No computador, o botão à esquerda do cabeçalho mostra o nome da tela anterior; no celular, é a seta ao lado do menu (ou arrastar da borda esquerda). O voltar do navegador faz o mesmo.'],
      ['Use os filtros', 'No computador, a barra de filtro fica no cabeçalho e encolhe até os ícones ao rolar. No celular, fica numa barra flutuante na base.'],
    ],
    feats: [
      ['settings', 'Chaves em destaque', 'Chaves de liga e desliga ficam numa linha com ícone e título: tocar em qualquer parte da linha liga ou desliga, e a situação aparece à esquerda da chave.'],
      ['list', 'Listas de escolha', 'Toda lista abre um pop-up do app: no computador, ele nasce do botão; no celular, sobe da base da tela.'],
      ['more', 'Botões no celular', 'O cabeçalho mostra no máximo 2 botões; os outros ficam nos três pontinhos (Mais opções).'],
      ['check', 'Salvar', 'Mudanças da premiação só valem depois de Salvar. Recarregar ou fechar a aba com mudanças sem salvar avisa antes.'],
    ],
  },
  {
    id: 'publicar', t: 'Colocar no ar', ic: 'globe',
    intro: 'O app tem duas partes: o banco de dados, que recebe os votos (Supabase, grátis), e o site, que quem vota abre pelo link. O site é só um conjunto de arquivos (a pasta web): qualquer hospedagem de site estático serve, com ou sem GitHub.',
    steps: [
      ['O jeito fácil: o instalador', 'Na pasta do app, rode go-live.bat (Windows), go-live.command (Mac) ou sh go-live.sh (Linux); precisa do Node.js. Ele pede uma chave do Supabase (supabase.com/dashboard/account/tokens → Generate new token) e, para publicar, uma do GitHub (github.com/settings/tokens/new, com repo e workflow marcados). Ele cria o banco, configura o login, publica o site e mostra o link e o código de administrador. Os passos abaixo são o jeito manual.'],
      ['Crie o banco no Supabase', 'Em supabase.com, crie um projeto grátis e rode, no SQL Editor, o arquivo supabase/instalar.sql. No fim aparece o seu código de administrador. Em Project Settings → API, copie o endereço e a chave anon para o web/js/config.js.'],
      ['Diga ao Supabase o endereço do site', 'Em Authentication → URL Configuration, ponha o link do site em Site URL e o mesmo link com ** no fim em Redirect URLs. É para lá que levam os links dos e-mails (confirmação da conta de admin e Esqueci meu PIN).'],
      ['Escolha onde pôr o site', 'Sem GitHub, o jeito mais simples é o Netlify Drop (app.netlify.com/drop): arraste a pasta web para a página e ele devolve um link na hora. Com GitHub, use o GitHub Pages. Também servem o Cloudflare Pages e o Vercel, entre outros.'],
      ['Entre no painel', 'Abra o link do site com /admin.html no fim, digite o seu e-mail e escolha uma senha (o painel cria a conta sozinho), toque no link que chega no e-mail e digite o código de administrador.'],
      ['Mande o link para quem vota', 'O link do site (sem /admin.html) é o que vai para os amigos. O painel e a apresentação ao vivo ficam só com você.'],
    ],
    feats: [
      ['globe', 'Netlify Drop (sem GitHub)', 'Grátis, sem instalar nada: arraste a pasta web em app.netlify.com/drop. Para atualizar depois, arraste a pasta de novo no mesmo site (com uma conta grátis do Netlify, o link continua o mesmo).'],
      ['globe', 'GitHub Pages', 'Grátis, com o projeto num repositório público do GitHub: Settings → Pages → publicar a partir da branch principal. O README explica passo a passo.'],
      ['globe', 'Cloudflare Pages e Vercel', 'Grátis, aceitam enviar a pasta direto pelo site deles (Cloudflare: Workers & Pages → Create → Pages → Upload assets).'],
      ['link', 'Outras opções', 'Qualquer serviço que hospede site estático funciona (só arquivos HTML, CSS e JS, sem servidor). Pesquise por "hospedagem de site estático grátis" e compare: vale ver limite de visitas, se o link é fixo e se dá para usar um domínio próprio.'],
      ['lock', 'Seus dados não vão junto', 'Em qualquer uma delas, o site só leva o código. Votos, e-mails e PINs ficam no seu Supabase, protegidos.'],
    ],
    faq: [
      ['Preciso do GitHub?', 'Não. O GitHub é só um dos lugares para pôr o site. O Netlify Drop, por exemplo, funciona arrastando a pasta web.'],
      ['Dá para usar sem internet?', 'O painel e a apresentação funcionam sem internet no computador onde já foram abertos (veja Sem internet). A votação precisa do site no ar e do Supabase.'],
      ['Dá para usar outro banco em vez do Supabase?', 'Hoje não: o app foi feito para o Supabase, que tem plano grátis suficiente para uma premiação.'],
    ],
  },
  {
    id: 'demo', t: 'Modo de teste e versão limpa', ic: 'sparkles',
    intro: 'O modo de teste deixa experimentar tudo com dados de exemplo, sem mexer no banco. A versão limpa é a cópia do projeto pronta para publicar, sem arquivos de trabalho nem dados privados.',
    steps: [
      ['Abra o modo de teste', 'Na tela de entrada do painel, digite o e-mail e a senha de admin e toque em Modo de teste. No seu computador, o abrir-demonstracao-admin.bat abre direto. Quem vota nunca vê essa opção.'],
      ['Teste à vontade', 'Tudo fica só neste navegador. "Sair", na etiqueta do modo de teste, apaga tudo e volta ao normal.'],
      ['Gere a versão limpa', 'O gerar-versao-limpa.bat cria a pasta nauan-awards-limpo ao lado do projeto, pronta para o GitHub, já ligada ao seu Supabase.'],
    ],
    feats: [
      ['lock', 'Nada vai para o banco', 'No modo de teste, votos, fotos e configurações ficam só neste navegador.'],
    ],
  },
];

// As seções da lista de cartões (como em Configurações)
export const HELP_SECS = [
  ['Começar', ['comecar', 'fases', 'bancadas', 'painel']],
  ['Votação', ['geral', 'votantes', 'resultados']],
  ['Apresentação', ['conteudo', 'videos', 'narracao', 'aovivo']],
  ['Divulgação', ['divulgacao', 'envelopes']],
  ['Dados', ['banco', 'planilhas', 'aparencia', 'copias', 'offline', 'publicar', 'demo']],
];
