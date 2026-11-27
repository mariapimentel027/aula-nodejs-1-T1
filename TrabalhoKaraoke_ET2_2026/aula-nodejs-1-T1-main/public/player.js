const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let musicaAtual = null;
let idMusicaEmEdicao = null;

// Elementos adaptados com os IDs exatos do index.html
const listaEl = document.getElementById('lista-musicas');
const tituloEl = document.getElementById('nomeMusica');
const artistaEl = document.getElementById('artista');
const tagEl = document.getElementById('tag');
const letraEl = document.getElementById('letra');
const contadorEl = document.getElementById('contador');
const btnTocar = document.getElementById('btnTocar');
const btnEditar = document.getElementById('btnEditar');
const btnExcluir = document.getElementById('btnExcluir');

// 1. Busca a lista de músicas do servidor
async function carregarPlaylist() {
  if (!listaEl) return;

  try {
    const resposta = await fetch('/api/musicas');
    const musicas = await resposta.json();

    listaEl.innerHTML = '';
    musicas.forEach((musica) => {
      const item = document.createElement('li');
      item.textContent = `${musica.nome} — ${musica.artista}`;
      item.style.cursor = 'pointer';
      
      item.addEventListener('click', () => escolherMusica(musica.id));
      listaEl.appendChild(item);
    });
  } catch (erro) {
    console.error('Erro ao carregar playlist:', erro);
  }
}

// 2. Busca os detalhes da música selecionada pelo ID
async function escolherMusica(id) {
  try {
    const resposta = await fetch(`/api/musicas/${id}`);
    musicaAtual = await resposta.json();
    const temPartes = Array.isArray(musicaAtual.partes)
      && musicaAtual.partes.length > 0;

    if (tituloEl) tituloEl.textContent = musicaAtual.nome;
    if (artistaEl) artistaEl.textContent = musicaAtual.artista;
    if (tagEl) tagEl.textContent = '';
    if (letraEl) {
      letraEl.textContent = temPartes
        ? 'Clique em Tocar para iniciar...'
        : 'Esta música ainda não possui partes para tocar.';
    }
    if (contadorEl) contadorEl.textContent = '';

    if (btnTocar) btnTocar.disabled = !temPartes;
     if (btnEditar) btnEditar.disabled = false;
     if (btnExcluir) btnExcluir.disabled = false;
  } catch (erro) {
    console.error('Erro ao escolher música:', erro);
  }
  
}

// 3. Toca as letras da música no palco
async function tocar() {
  if (!musicaAtual || !musicaAtual.partes) return;

  if (btnTocar) btnTocar.disabled = true;

  for (let i = 0; i < musicaAtual.partes.length; i++) {
    const parte = musicaAtual.partes[i];

    if (tagEl) tagEl.textContent = parte.tag || '';
    if (letraEl) letraEl.textContent = parte.letra;
    if (contadorEl) contadorEl.textContent = `Parte ${i + 1} de ${musicaAtual.partes.length}`;

    await sleep(parte.tempoEspera);
  }

  if (tagEl) tagEl.textContent = 'FIM';
  if (letraEl) letraEl.textContent = '🎤 Fim! Escolha outra música.';
  if (btnTocar) btnTocar.disabled = false;
}

if (btnTocar) {
  btnTocar.addEventListener('click', tocar);
}

document.addEventListener('DOMContentLoaded', carregarPlaylist);


// Formulário de cadastro e edição
const formMusica = document.getElementById('form-musica');
const mensagemCadastroEl = document.getElementById('mensagem-cadastro');
const btnCancelarEdicao = document.getElementById('btnCancelarEdicao');
const botaoEnviar = formMusica.querySelector('button[type="submit"]');

btnEditar.addEventListener('click', () => {
  if (!musicaAtual) return;

  idMusicaEmEdicao = musicaAtual.id;
  document.getElementById('nome-musica').value = musicaAtual.nome;
  document.getElementById('artista-musica').value = musicaAtual.artista;

  botaoEnviar.textContent = 'Salvar alterações';
  btnCancelarEdicao.hidden = false;
  mensagemCadastroEl.textContent = `Editando música ID ${musicaAtual.id}.`;
});

btnCancelarEdicao.addEventListener('click', () => {
  idMusicaEmEdicao = null;
  formMusica.reset();
  botaoEnviar.textContent = 'Cadastrar música';
  btnCancelarEdicao.hidden = true;
  mensagemCadastroEl.textContent = '';
});
btnExcluir.addEventListener('click', async () => {
  if (!musicaAtual) return;

  const confirmou = window.confirm(
    `Deseja excluir "${musicaAtual.nome}" — ${musicaAtual.artista}?`
  );

  if (!confirmou) return;

  try {
    const resposta = await fetch(`/api/musicas/${musicaAtual.id}`, {
      method: 'DELETE'
    });

    const resultado = await resposta.json();

    if (!resposta.ok) {
      throw new Error(resultado.erro || 'Não foi possível excluir a música.');
    }

    mensagemCadastroEl.textContent =
      `Música "${resultado.musica.nome}" excluída com sucesso.`;

    musicaAtual = null;
    idMusicaEmEdicao = null;
    formMusica.reset();
    botaoEnviar.textContent = 'Cadastrar música';
    btnCancelarEdicao.hidden = true;

    tituloEl.textContent = 'Escolha uma música';
    artistaEl.textContent = '';
    tagEl.textContent = '';
    letraEl.textContent = '';
    contadorEl.textContent = '';

    btnTocar.disabled = true;
    btnEditar.disabled = true;
    btnExcluir.disabled = true;

    await carregarPlaylist();
  } catch (erro) {
    mensagemCadastroEl.textContent = `Erro ao excluir: ${erro.message}`;
  }
});

formMusica.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const nome = document.getElementById('nome-musica').value.trim();
  const artista = document.getElementById('artista-musica').value.trim();

  if (!nome || !artista) {
    mensagemCadastroEl.textContent = 'Preencha o nome e o artista.';
    return;
  }

  const estaEditando = idMusicaEmEdicao !== null;
  const url = estaEditando
    ? `/api/musicas/${idMusicaEmEdicao}`
    : '/api/musicas';
  const metodo = estaEditando ? 'PUT' : 'POST';

  try {
    const resposta = await fetch(url, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome, artista })
    });

    const musicaSalva = await resposta.json();

    if (!resposta.ok) {
      throw new Error(
        musicaSalva.erro || 'Não foi possível salvar a música.'
      );
    }

    const idSalvo = musicaSalva.id;
    mensagemCadastroEl.textContent = estaEditando
      ? `Música ID ${idSalvo} atualizada com sucesso.`
      : `Música cadastrada! ID: ${idSalvo}`;

    idMusicaEmEdicao = null;
    formMusica.reset();
    botaoEnviar.textContent = 'Cadastrar música';
    btnCancelarEdicao.hidden = true;

    await carregarPlaylist();
    await escolherMusica(idSalvo);
  } catch (erro) {
    mensagemCadastroEl.textContent = erro instanceof TypeError
      ? 'Falha de conexão com o servidor. Verifique a conexão e tente novamente.'
      : `Erro ao salvar: ${erro.message}`;
  }
});
