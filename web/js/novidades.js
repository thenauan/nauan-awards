// Tela de novidades do painel: aparece uma vez depois de uma atualização, no mesmo visual do app
// (como no Audiobook Player). Ao publicar uma versão, acrescente as novidades dela aqui no alto;
// sem novidades cadastradas para a versão atual, a tela não aparece.
import { esc } from './util.js';
import { I, BRAND } from './icons.js';
import { bg } from './ui.js';

export const VERSION = '2026.12.25';
const NOTES = {
  '2026.12.25': [
    'Transições no celular: todas as telas do painel e as trocas na barra de filtro agora usam a mesma animação suave do app',
    'Apresentação no celular: abre na horizontal por padrão, com todos os controles do computador para testar e apresentar direto do celular',
    'Narração da apresentação separada por momento: abertura da categoria, indicados, anúncio do vencedor e tela do vencedor podem ser ligados ou desligados à parte em Apresentação → Som e narração (por padrão, indicados e tela do vencedor vêm ligados)',
    'Transição entre vídeos na apresentação: áudio e vídeo agora terminam juntos numa passagem suave para o próximo indicado',
    'Desempate: o botão de desempatar usa ícone de filme, e os indicados escolhidos no desempate aparecem no mesmo destaque amarelo dos demais indicados',
  ],
  '2026.12.18': [
    'Fotos: os pôsteres dos filmes e as fotos das pessoas aparecem na votação, no bolão, nos resultados, na apresentação e na divulgação. Sem foto, entra a foto genérica',
    'Configurações → Fotos busca as fotos na Wikipédia, sem precisar de chave. Com a chave do TMDB (opcional), vêm primeiro de lá. Dá para trocar qualquer uma por uma foto sua',
    'Nas indicações, as sugestões mostram a foto pequena ao lado do nome, só quando a maioria da categoria tem foto',
    'Nada mais sai das caixas nem fica por cima de botão: os nomes longos diminuem ou são resumidos para caber, inclusive no botão de voltar do topo',
    'Na tela inicial, o botão de idioma fica sozinho no canto de cima, separado do acesso do administrador',
    'Ao rolar a tela, o título do topo fica direto sobre o desfoque, sem destaque de fundo',
    'Na apresentação, a narração, os vídeos e as músicas tocam todos na mesma altura: a narração não fica mais sumida perto das músicas, e o som do vídeo continua abaixando enquanto ela fala',
  ],
  '2026.12.17': [
    'Fases novas, como uma pré-lista entre as Indicações e a Votação: Configurações → Fases. A lista de cada categoria sai da apuração das indicações, e da apuração da pré-lista saem os finalistas',
    'Bancadas: grupos de votantes pelo e-mail, como um júri (Configurações → Bancadas e convites). Uma pessoa pode estar em mais de uma',
    'Quem vota: todo mundo, só algumas bancadas ou só pessoas escolhidas, em cada fase e, se quiser, em cada categoria (Configurações → Quem vota). O banco confere: quem não pode votar é recusado mesmo chamando o servidor direto',
    'Código de convite: quem está numa bancada recebe um código e só se cadastra com ele, para ninguém votar no lugar de um jurado',
    'Votos de quem saiu de uma bancada ficam de fora da apuração, sem ser apagados: mudando a regra, eles voltam',
    'No site de votação, a Versão leve e o idioma ficam juntos em Opções, no menu lateral',
    'Desempate num pop-up só, preso ao botão: com uma vaga, um toque escolhe; com mais vagas, marque quantos entram e confirme. Os escolhidos aparecem junto dos indicados, em destaque',
    'Visão geral: as fases numa barra de filtro, com os números da fase como subtítulo',
    'Telas de entrada, login e configuração inicial com tudo no lugar: o nome da premiação no topo, o título logo abaixo e os botões fixos embaixo; só o meio rola, se precisar',
    'Nos pop-ups, uma opção que abre outra lista mostra a setinha e o valor escolhido em cinza; a lista seguinte tem o botão de voltar com o nome da anterior',
    'Desempate com um toque: num empate na última vaga das indicações, abre uma janela com os empatados para você escolher quem entra (em Finalistas, na Apuração e ao publicar)',
    'Empate na vitória: continua valendo todos vencem, mas agora dá para escolher um vencedor só (Resultados → Apuração → Escolher um vencedor)',
    'Movimento da marca na apresentação: além de chegar perto e se afastar, as letras podem se separar e se juntar, as duas linhas podem passar uma pela outra ou subir e descer (Configurações → Aparência)',
    'Atualize o banco: rode de novo o supabase/instalar.sql no SQL Editor (não apaga nada e faz uma cópia de segurança antes)',
  ],
  '2026.12.14': [
    'Vídeos: só o trecho escolhido vai para o banco, cortado no próprio painel e sem perder qualidade (um vídeo de 12 MB pode virar 2 MB)',
    'Os vídeos inteiros que já estavam no banco passam sozinhos a guardar só o trecho, e o arquivo inteiro sai do banco',
    'Para guardar o vídeo inteiro e poder trocar o trecho depois: Configurações → Premiação → Som da apresentação → Guardar o vídeo inteiro',
    'Divulgação: as categorias dos indicados vão sempre de duas em duas na mesma imagem (a Canção Original não fica mais sozinha)',
    'Os arquivos que se abrem na pasta do app agora têm nome em inglês: go-live (o antigo colocar-no-ar), install-app, open-site, build-movie-db e generate-voices',
    'Os instaladores (go-live e install-app) agora falam inglês',
    'Novo ícone para a premiação: troféu (Configurações → Premiação → Identidade)',
    'Atualize o banco: rode de novo o supabase/instalar.sql no SQL Editor (não apaga nada)',
  ],
  '2026.12.13': [
    'Data da cerimônia na tela inicial do site (só a data e o horário; o local continua privado)',
    'Configuração inicial com os botões fixos no topo (no celular, embaixo), sempre clicáveis, e com os modelos em colunas',
    'Instalador: o go-live cria o Supabase, configura o login e publica o site, no Windows, Mac e Linux',
    'Entrada do painel com um botão só: o painel percebe se é o primeiro acesso e cria a conta',
    'Login mais esperto: depois de criar a conta, o painel entra sozinho quando o e-mail é confirmado, e lembra o seu e-mail',
    'Banco num arquivo só: supabase/instalar.sql junta todos os outros',
    'Esqueci meu PIN funciona com o link que o Supabase manda, sem configurar nada',
    'Avisos e erros com letra maiúscula e em português claro',
    'Campos de senha com o olho, para ver o que foi digitado',
    'Na entrada do painel, os botões ficam em duas colunas',
    'Idioma: português ou inglês, em Configurações → Este aparelho (no site, na tela inicial e no menu); sem escolha, segue o idioma do navegador',
    'Versão leve: sem desfoque, brilhos e luzes animadas, e com animações curtas, para aparelhos mais simples (Configurações → Este aparelho; no site, pelo menu)',
    'O botão de voltar mostra sempre o mesmo nome do título da tela anterior (por exemplo, Resultados)',
    'Pop-ups perto do fim da tela sobem para caber inteiros; nomes longos quebram a linha em vez de serem cortados',
    'Cabeçalho no computador: os botões do alto da tela são só ícones; passe o mouse para ver o que cada um faz',
    'Fotos e vídeos: cole (Ctrl+V) ou arraste o arquivo e solte em cima de qualquer quadro de envio',
    'Música de fundo da apresentação um pouco mais alta (nos dois níveis, baixinho e médio)',
    'Tela de novidades: com muitas novidades, a lista rola por dentro e o botão Continuar fica sempre à vista',
    'Círculos de luz: novo efeito da apresentação, com anéis de luz desfocados que explodem devagar no fundo',
    'Reflexos nos textos: em vez de riscos soltos pela tela, um clarão de luz corre entre a marca e a categoria e entre o nome e os créditos, e um brilho passa pelas letras',
    'Minhas apostas: todas as categorias, com o Melhor Filme, numa grade com as fotos alinhadas (uma ou no máximo duas imagens)',
    'Imagens de votos e apostas com muitas categorias mantêm as fotos (até 5 colunas)',
    'Cartões dos envelopes com empate: os dois ou três vencedores diminuem juntos até caber, sem encostar na categoria',
    'App no Mac (install-app.command) e no Linux (install-app.sh), com o ícone e o nome da premiação, como no Windows',
    'Segurança: até a primeira conta só vira admin com o código que aparece no Supabase (rode o supabase/07_primeiro_admin.sql)',
    'Privacidade: ao sair do painel, a cópia offline dos votantes e votos é apagada deste computador',
  ],
  '2026.12.11': [
    'Capa na votação: cada indicado tem a capa que aparece no site da votação; por padrão é a foto do oval, mas dá para trocar só ela (em todas as categorias do filme ou só nesta)',
  ],
  '2026.12.10.2': [
    'Indicados sempre em ordem alfabética (no site, em cada tela e nos ovais lado a lado): pelo sobrenome nas categorias de pessoas, pelo país em Filme Internacional e pelo título nas outras',
    'Fotos da apresentação em resolução maior (até 4K) e sem perder qualidade numa segunda compressão',
    "Em todas as categorias agora troca também as que estavam como só nesta",
    'Fotos e vídeos do filme valem em todas as categorias em que ele concorre; ao mudar, escolha em todas (o padrão) ou só nesta categoria',
    'Apresentação automática (Apresentação → Passagem das telas): o tempo de cada tipo de tela, e as que você quer passar na mão; a narração mais longa que a tela fala mais rápido para caber',
    'No fim de cada vídeo, o som baixa devagar e a apresentação passa sozinha para a próxima tela (nunca fica parada, nem com vídeo com defeito)',
    'Instalar no computador: o install-app.bat cria um atalho que abre o painel numa janela própria, com o ícone e o nome da premiação',
    'O ícone da aba e do app instalado acompanham o ícone escolhido para a premiação',
    'Lista de novidades com bolinhas',
    'Sem internet: o painel, a apresentação ao vivo, a divulgação e os envelopes funcionam sem conexão (só a votação precisa dela); as mudanças sobem sozinhas quando a internet volta',
    'Fontes guardadas no próprio app, sem depender do Google',
    'Demonstração: o trecho, o enquadramento e as vozes dos vídeos voltam a chegar à apresentação (o navegador enchia com cópias de segurança antigas e parava de salvar sem avisar)',
    'Narração por cima do vídeo: no indicado com vídeo ou clipe da canção, a narração fala com o som do vídeo bem baixinho (ou mudo), que sobe aos poucos quando ela termina',
    'Música de fundo bem mais baixa, como música ambiente, e parando enquanto qualquer vídeo toca',
    'Um botão só para o som na apresentação: silencia a música de fundo e o som dos vídeos juntos (a narração continua com o botão dela)',
  ],
  '2026.12.10': [
    'Empates: na última vaga das indicações, você escolhe quem entra (o app não decide); na votação, o empate vale, e o envelope, a apresentação e a divulgação mostram todos os vencedores',
    'Como usar em cartões: cada tópico abre a sua tela, com o passo a passo, os detalhes e as perguntas frequentes',
    'Voz da narração: cada voz mostra o idioma e se é multilíngue',
    'Roteiro Adaptado: a obra de origem e quem a escreveu (aba Obras de origem do banco de sugestões) aparecem embaixo do roteirista, no site e na apresentação',
    'Configuração inicial: na primeira vez, um passo a passo para dar nome, marca, modelo de premiação e datas',
    'Narração: grave a sua voz pelo microfone, gere com IA ou envie um áudio pronto, direto da caixa do texto lido',
    'Todo campo de texto mostra quantos caracteres já foram digitados e o limite',
    'Título e subtítulo da apresentação já vêm preenchidos para só editar; apagar tudo volta ao padrão',
    'No computador, a barra de filtro fica no cabeçalho com ícone e texto e encolhe com animação até ficar só nos ícones ao rolar (no celular, fica sempre no rodapé)',
    'Divulgação, Resultados e Apresentação abrem com cartões que levam a cada parte; Salvar e os outros botões de cada tela ficam no cabeçalho',
    'Planilha do banco de sugestões fica pendente até confirmar; ao abrir a apresentação ao vivo com mudanças sem salvar (como a música de fundo), o painel pergunta se quer salvar antes',
    'Pop-ups que viram outros mudam de tamanho com mola e ganham o botão Voltar',
    'No celular, os botões extras do cabeçalho ficam no menu de três pontinhos',
    'Gravação de voz compacta: pausar, retomar, salvar ou cancelar sem sair da caixa do texto lido',
    'Música de fundo na apresentação, que abaixa nos envelopes e nos clipes; botões para silenciar música e narração',
    'Clipes de até 1 minuto nas canções originais',
    'Escolhas de sim ou não viraram chaves de ligar e desligar',
    'Créditos como no Oscar: direção só onde faz sentido; roteiro adaptado mostra a obra de origem',
    'Textos que se adaptam ao tipo de premiação (filmes, livros, jogos…)',
    'Configurações em cartões: cada parte abre a sua tela, sem rolagem longa',
    'Resultados junta Apuração, Finalistas e Votos numa barra de filtro',
    'Apresentação separada em Conteúdo (Textos, Fotos, Vídeos) e Ajustes',
  ],
};
const KEY = 'na-admin-version';

// Quem nunca abriu o painel (configuração inicial) não vê: a versão atual já conta como vista
export function maybeNews({ firstTime = false } = {}) {
  let seen = null; try { seen = localStorage.getItem(KEY); } catch { return; }
  if (seen === VERSION) return;
  try { localStorage.setItem(KEY, VERSION); } catch { /* sem armazenamento */ }
  if (firstTime || !NOTES[VERSION]) return;
  openNews(NOTES[VERSION]);
}
function openNews(notes) {
  const ov = document.createElement('div');
  ov.className = 'ovl ovl-news'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Novidades');
  ov.innerHTML = `${bg()}<div class="ovl-in">
    <div class="ovl-brand">${BRAND}</div>
    <h2 class="ovl-t">Novidades do painel</h2>
    <ul class="ovl-list">${notes.map((n, i) => `<li style="--i:${i}"><i class="dot" aria-hidden="true"></i><span>${esc(n)}</span></li>`).join('')}</ul>
    <button class="btn accent ovl-go" data-go><span class="bl">Continuar</span>${I.next}</button></div>`;
  document.body.append(ov);
  const close = () => { ov.classList.add('closing'); setTimeout(() => ov.remove(), 320); };
  ov.querySelector('[data-go]').addEventListener('click', close);
  ov.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  requestAnimationFrame(() => ov.querySelector('[data-go]').focus({ preventScroll: true }));
}
