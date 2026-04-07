// 1. Carregar chave da API via fetch ou mock fallback
let GROQ_API_KEY = "";

async function loadEnv() {
    try {
        const response = await fetch('.env');
        const text = await response.text();
        const linhaChave = text.split('\n').find(linha => linha.startsWith('GROQ_API_KEY='));
        if (linhaChave) {
            GROQ_API_KEY = linhaChave.split('=')[1].trim();
        }
    } catch (e) {
        console.warn("Não foi possível carregar o .env. Usando fallback.");
    }
}
loadEnv();

// 2. Sistema de Navbar Header
window.addEventListener('scroll', () => {
    const header = document.getElementById('cabecalho');
    if (window.scrollY > 50) {
        header.classList.add('scrolled');
    } else {
        header.classList.remove('scrolled');
    }
});

// 3. Sistema de Login e Sincronização Inteligente
let bancoFileHandle = null; // Variável mágica para salvar no arquivo ao vivo!

async function pedirPermissaoDeGravacao() {
    try {
        // Pede ao usuário para clicar uma vez no banco.json e deixar a porta aberta
        [bancoFileHandle] = await window.showOpenFilePicker({
            types: [{ description: 'Arquivo JSON', accept: {'application/json': ['.json']} }],
            multiple: false
        });
        alert("Banco de Dados conectado com sucesso! Agora tudo será salvo dinamicamente no arquivo físico.");
    } catch (e) {
        console.log("Conexão com arquivo cancelada.");
    }
}

// Função que grava direto no arquivo do computador
async function gravarNoDiscoAutomatico(usuariosMemoria) {
    if (bancoFileHandle) {
        try {
            const writable = await bancoFileHandle.createWritable();
            const payload = JSON.stringify({ usuarios: usuariosMemoria }, null, 4);
            await writable.write(payload);
            await writable.close();
        } catch(e) {
            console.error("Erro ao escrever dinamicamente", e);
        }
    }
}

async function sincBanco() {
    try {
        const res = await fetch('banco.json');
        const data = await res.json();
        const usuariosFisicos = data.usuarios || [];
        
        let usuariosMemoria = JSON.parse(localStorage.getItem("banco_usuarios") || "[]");
        
        usuariosFisicos.forEach(u_fisico => {
            const index = usuariosMemoria.findIndex(u_mem => u_mem.username === u_fisico.username);
            if (index === -1) {
                usuariosMemoria.push(u_fisico);
            }
        });
        
        localStorage.setItem("banco_usuarios", JSON.stringify(usuariosMemoria));
    } catch(err) {
        console.warn("banco.json falhou na leitura.", err);
    }
}
sincBanco();

if (!localStorage.getItem("historico_cliques")) {
    localStorage.setItem("historico_cliques", JSON.stringify([])); 
}

const btnLogin = document.getElementById('btn-login');
const btnLogout = document.getElementById('btn-logout');
const modalAuth = document.getElementById('modal-auth');
const authForm = document.getElementById('auth-form');
const authTitle = document.getElementById('auth-title');
const toggleAuth = document.getElementById('toggle-auth');
const userWelcome = document.getElementById('user-welcome');

let isLoginMode = true;
let currentUser = null;

btnLogin.addEventListener('click', () => modalAuth.classList.remove('hidden'));
modalAuth.addEventListener('click', (e) => {
    if (e.target === modalAuth) modalAuth.classList.add('hidden');
});

toggleAuth.addEventListener('click', (e) => {
    if(e.target.classList.contains("link")) {
        isLoginMode = !isLoginMode;
        authTitle.innerText = isLoginMode ? "Entrar" : "Cadastrar-se";
        document.getElementById('auth-submit').innerText = isLoginMode ? "Entrar" : "Cadastrar";
        e.target.innerText = isLoginMode ? "Cadastre-se" : "Faça Login";
        toggleAuth.innerHTML = isLoginMode ? "Não tem conta? <span class='link'>Cadastre-se</span>" : "Já tem conta? <span class='link'>Faça Login</span>";
    }
});

authForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('auth-username').value.trim();
    const password = document.getElementById('auth-password').value.trim();
    const usuarios = JSON.parse(localStorage.getItem('banco_usuarios') || "[]");

    if (isLoginMode) {
        const user = usuarios.find(u => u.username === username && u.password === password);
        if (user) {
            currentUser = user;
            alert("Login efetuado!");
            fecharELogar(user.username);
        } else {
            alert("Usuário ou senha incorretos.");
        }
    } else {
        if(usuarios.find(u => u.username === username)) {
            alert("Usuário já existe!");
        } else {
            const newUser = { username, password, historico_livros: [] };
            usuarios.push(newUser);
            localStorage.setItem('banco_usuarios', JSON.stringify(usuarios));
            gravarNoDiscoAutomatico(usuarios); // Salva ao vivo no JSON!
            alert("Cadastrado com sucesso!");
            currentUser = newUser;
            fecharELogar(newUser.username);
        }
    }
});

function fecharELogar(username) {
    modalAuth.classList.add('hidden');
    btnLogin.classList.add('hidden');
    btnLogout.classList.remove('hidden');
    userWelcome.innerText = `Olá, ${username}`;
}

btnLogout.addEventListener('click', () => {
    currentUser = null;
    btnLogin.classList.remove('hidden');
    btnLogout.classList.add('hidden');
    userWelcome.innerText = 'Bem-vindo visitante';
});

// 4. Modal de Leitura de Livro e Captura de História (Aprendizado de Máquina Simulada)
const modalBook = document.getElementById('modal-book');
const btnCloseBook = document.getElementById('btn-close-book');
const btnReadFake = document.getElementById('btn-read-fake');
let urlLeituraAtual = ""; // Variável Global que guarda o link do livro selecionado

btnCloseBook.addEventListener('click', () => modalBook.classList.add('hidden'));

btnReadFake.addEventListener('click', () => {
    if(urlLeituraAtual) {
        window.open(urlLeituraAtual, '_blank');
        modalBook.classList.add('hidden');
    } else {
        alert("Link de leitura não encontrado na base de dados.");
    }
});

modalBook.addEventListener('click', (e) => {
    if (e.target === modalBook) modalBook.classList.add('hidden');
});

function abrirLivroERegistrarHistorico(livro, coverUrl, desc, readLink) {
    // Atualiza váriavel do link e exibe o modal
    urlLeituraAtual = readLink;

    document.getElementById('modal-book-img').src = coverUrl;
    document.getElementById('modal-book-title').innerText = livro.titulo;
    document.getElementById('modal-book-author').innerText = livro.autor;
    document.getElementById('modal-book-desc').innerText = desc || "Nenhuma sinopse disponível.";
    modalBook.classList.remove('hidden');

    // MÁGICA 1: Aprende genérico para sessões de visitantes
    const historico = JSON.parse(localStorage.getItem('historico_cliques') || '[]');
    const temaClick = `Livro: ${livro.titulo} (Autor: ${livro.autor})`; 
    
    if(!historico.includes(temaClick)) {
        historico.push(temaClick);
        if (historico.length > 10) historico.shift(); 
        localStorage.setItem('historico_cliques', JSON.stringify(historico));
    }
    
    // MÁGICA 2: Mapeia fisicamente para o histórico de quem clicou
    if (currentUser) {
        const usuarios = JSON.parse(localStorage.getItem('banco_usuarios') || '[]');
        const indiceUsuario = usuarios.findIndex(u => u.username === currentUser.username);
        if (indiceUsuario !== -1) {
            if (!usuarios[indiceUsuario].historico_livros) usuarios[indiceUsuario].historico_livros = [];
            if (!usuarios[indiceUsuario].historico_livros.includes(temaClick)) {
                usuarios[indiceUsuario].historico_livros.push(temaClick);
                localStorage.setItem('banco_usuarios', JSON.stringify(usuarios));
                gravarNoDiscoAutomatico(usuarios); // Salva a leitura direto no JSON físico!
                currentUser = usuarios[indiceUsuario]; // Re-hidrata o estado da sessão local
            }
        }
    }
}

// 5. Carregamento Automático Inicial (Harry Potter & Alta)
// Criaremos uma função auxiliar para gerar links de leitura no Google Books
const makeReadLink = (titulo) => `https://www.google.com/search?tbm=bks&q=${encodeURIComponent(titulo)}`;

const hpBooks = [
    { titulo: "Harry Potter e a Pedra Filosofal", autor: "J.K. Rowling", imagem: "https://m.media-amazon.com/images/I/81ibfYk4qmL._AC_UF1000,1000_QL80_.jpg", sinopse: "Harry descobre que é um bruxo e vai para Hogwarts.", link: makeReadLink("Harry Potter e a Pedra Filosofal") },
    { titulo: "Harry Potter e a Câmara Secreta", autor: "J.K. Rowling", imagem: "https://m.media-amazon.com/images/I/81OthjkJBuL._AC_UF1000,1000_QL80_.jpg" , sinopse: "Um monstro aterroriza os alunos no segundo ano de Hogwarts.", link: makeReadLink("Harry Potter e a Câmara Secreta")},
    { titulo: "Harry Potter e o Prisioneiro de Azkaban", autor: "J.K. Rowling", imagem: "https://m.media-amazon.com/images/I/81lAPl9Fl0L._AC_UF1000,1000_QL80_.jpg" , sinopse: "O fugitivo Sirius Black está atrás de Harry.", link: makeReadLink("Harry Potter e o Prisioneiro de Azkaban")},
    { titulo: "Harry Potter e o Cálice de Fogo", autor: "J.K. Rowling", imagem: "https://m.media-amazon.com/images/I/81t2CVWEsUL._AC_UF1000,1000_QL80_.jpg", sinopse: "O torneio tribruxo e o retorno de Você-Sabe-Quem.", link: makeReadLink("Harry Potter e o Cálice de Fogo") },
    { titulo: "Harry Potter e a Ordem da Fênix", autor: "J.K. Rowling", imagem: "https://m.media-amazon.com/images/I/81a4yXpXjnL._AC_UF1000,1000_QL80_.jpg", sinopse: "A rebelião secreta contra o Ministério da Magia.", link: makeReadLink("Harry Potter e a Ordem da Fênix") },
    { titulo: "Harry Potter e o Enigma do Príncipe", autor: "J.K. Rowling", imagem: "https://m.media-amazon.com/images/I/81p2+4nYtkL._AC_UF1000,1000_QL80_.jpg", sinopse: "O segredo do passado de Voldemort é revelado.", link: makeReadLink("Harry Potter e o Enigma do Príncipe") },
    { titulo: "Harry Potter e as Relíquias da Morte", autor: "J.K. Rowling", imagem: "https://m.media-amazon.com/images/I/81S2RVbzaWL._AC_UF1000,1000_QL80_.jpg", sinopse: "A batalha final pela sobrevivência do mundo bruxo.", link: makeReadLink("Harry Potter e as Relíquias da Morte") }
];

const emAltaBooks = [
    { titulo: "Duna", autor: "Frank Herbert", imagem: "https://m.media-amazon.com/images/I/81zN7uc6NlL._AC_UF1000,1000_QL80_.jpg", sinopse: "A épica saga em Arrakis e a especiaria Melange.", link: makeReadLink("Duna Frank Herbert") },
    { titulo: "O Senhor dos Anéis", autor: "J.R.R. Tolkien", imagem: "https://m.media-amazon.com/images/I/71jLBXtWJWL._AC_UF1000,1000_QL80_.jpg", sinopse: "A sociedade tenta destruir o Um Anel.", link: makeReadLink("Senhor dos Anéis Tolkien") },
    { titulo: "1984", autor: "George Orwell", imagem: "https://m.media-amazon.com/images/I/71kXa1lCEL._AC_UF1000,1000_QL80_.jpg", sinopse: "O Grande Irmão zela por ti na distopia autoritária.", link: makeReadLink("1984 George Orwell Livro") },
    { titulo: "E Não Sobrou Nenhum", autor: "Agatha Christie", imagem: "https://m.media-amazon.com/images/I/91N+Bv5K5WL._AC_UF1000,1000_QL80_.jpg", sinopse: "Dez pessoas presas numa ilha com um assassino.", link: makeReadLink("E Não Sobrou Nenhum Livro") },
    { titulo: "O Problema dos Três Corpos", autor: "Cixin Liu", imagem: "https://m.media-amazon.com/images/I/81w+rP2UeAL._AC_UF1000,1000_QL80_.jpg", sinopse: "A humanidade se prepara para o primeiro contato alienígena.", link: makeReadLink("O Problema dos Três Corpos Livro") },
];

window.addEventListener('DOMContentLoaded', async () => {
    // Preenche as vitrines
    exibirLivros(hpBooks, document.getElementById('livros-harry-potter'));
    exibirLivros(emAltaBooks, document.getElementById('livros-em-alta'));
});


// 6. Lógica de Busca Groq (COM APRENDIZADO DE HISTÓRICO)
const btnRecommend = document.getElementById('btn-recommend');
const userTasteInput = document.getElementById('user-taste');
const loadingIA = document.getElementById('loading-ia');
const secaoIa = document.getElementById('secao-ia');
const rowRecomendados = document.getElementById('livros-recomendados');

btnRecommend.addEventListener('click', async () => {
    const taste = userTasteInput.value.trim();
    if (!taste) {
        alert("Por favor, digite o que você gosta de ler antes!");
        return;
    }

    if (!GROQ_API_KEY || GROQ_API_KEY === "coloque_sua_chave_aqui") {
        alert("Chave do Groq API ausente no arquivo .env");
        return;
    }

    loadingIA.classList.remove('hidden');
    secaoIa.classList.add('hidden');
    rowRecomendados.innerHTML = ''; 

    // Lê o histórico oculto do usuário
    const historico = JSON.parse(localStorage.getItem('historico_cliques') || '[]');
    let mensagemPrompt = `O usuário procura agora de forma explícita por: "${taste}". `;
    if(historico.length > 0) {
        mensagemPrompt += `\n\nLEMBRE-SE: No histórico de navegação deste usuário, ele abriu recentemente estes itens: ${historico.join(', ')}. Use isso silenciosamente para cruzar informações e dar uma indicação ainda mais precisa ao gosto dele, misturando com o que ele pediu agora.`;
    }

    try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${GROQ_API_KEY}`
            },
            body: JSON.stringify({
                model: "llama3-8b-8192", 
                messages: [
                    {
                        role: "system",
                        content: `Você é um recomendador de livros. 
                        Analise o que o usuário quer agora E o histórico dele fornecido no prompt.
                        Devolva APENAS um JSON válido de uma array literal chamada 'livros' contendo objetos com: 'titulo' (string) e 'autor' (string). 
                        Retorne EXATAMENTE 6 livros. SEM texto fora do JSON.`
                    },
                    {
                        role: "user",
                        content: mensagemPrompt
                    }
                ],
                temperature: 0.7
            })
        });

        const data = await response.json();
        let aiText = data.choices[0].message.content;
        aiText = aiText.replace(/```json/g, '').replace(/```/g, '').trim();
        const iaJson = JSON.parse(aiText);
        
        secaoIa.classList.remove('hidden'); // Revela a seção
        await exibirLivros(iaJson.livros || iaJson, rowRecomendados);

    } catch (e) {
        console.error(e);
        alert("Erro ao consultar a IA. Verifique sua chave no DevTools ou tente de novo.");
    } finally {
        loadingIA.classList.add('hidden');
        // Scrollar até a área recomendada
        secaoIa.scrollIntoView({ behavior: 'smooth' });
    }
});

// Modificada Função exibirLivros para aceitar o container e adicionar o clique do card
async function exibirLivros(listaLivros, container) {
    container.innerHTML = ''; // limpa o aviso de "Carregando..."

    for (const livro of listaLivros) {
        const bookCard = document.createElement('div');
        bookCard.className = 'book-card';
        bookCard.innerHTML = `<div style="padding: 20px; color: white;">Buscando dados...</div>`;
        container.appendChild(bookCard);

        let coverUrl = livro.imagem || "https://via.placeholder.com/200x300.png?text=Sem+Capa";
        let desc = livro.sinopse ? livro.sinopse : "Sinopse rápida indisponível.";
        let fullDesc = livro.sinopse ? livro.sinopse : "Nenhuma sinopse completa na base.";
        let readLink = livro.link || `https://www.google.com/search?tbm=bks&q=${encodeURIComponent(livro.titulo + " " + livro.autor)}`;

        // Sempre tenta enriquecer com dados do Google Books se for uma recomendação da IA ou se faltar imagem
        try {
            const q = encodeURIComponent(`${livro.titulo} intitle:${livro.titulo} inauthor:${livro.autor}`);
            const gResponse = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${q}&maxResults=1`);
            const gData = await gResponse.json();

            if (gData.items && gData.items.length > 0) {
                const info = gData.items[0].volumeInfo;
                if (!livro.imagem && info.imageLinks && info.imageLinks.thumbnail) {
                    coverUrl = info.imageLinks.thumbnail.replace('http:', 'https:');
                }
                if (!livro.sinopse && info.description) {
                    fullDesc = info.description;
                    desc = info.description.substring(0, 80) + '...';
                }
                // Pega o link válido do Google Books de amostra ou leitura
                if (!livro.link && info.infoLink) {
                    readLink = info.infoLink;
                }
            }
        } catch(e) {
            console.warn("API de livros atingiu limite ou falhou, mantendo dados estáticos.");
        }

        // Renderiza Final. Para garantir que as capas que quebram sejam subtituidas, usamos onerror.
        bookCard.innerHTML = `
            <img src="${coverUrl}" alt="Capa de ${livro.titulo}" loading="lazy" onerror="this.onerror=null; this.src='https://via.placeholder.com/200x300.png?text=Sem+Capa';">
            <div class="book-info">
                <h3>${livro.titulo}</h3>
                <p><strong>${livro.autor}</strong></p>
            </div>
        `;

        // Ouve o clique para abrir o Modal e Registrar Histórico
        bookCard.addEventListener('click', () => {
            abrirLivroERegistrarHistorico(livro, coverUrl, fullDesc, readLink);
        });
    }
}

// 7. Sistema de Carrossel Animado
window.scrollCarousel = function(containerId, direction) {
    const container = document.getElementById(containerId);
    if(container) {
        const scrollAmount = 600; 
        container.scrollBy({ left: direction * scrollAmount, behavior: 'smooth' });
    }
};

// 8. PAINEL DE CONTROLE DO ADMINISTRADOR
const btnAdmin = document.getElementById('btn-admin');
const modalAdmin = document.getElementById('modal-admin');
const btnCloseAdmin = document.getElementById('btn-close-admin');
const btnExportBanco = document.getElementById('btn-export-banco');

// Abre apenas se o usuário tiver a senha matriz
btnAdmin.addEventListener('click', () => {
    const pass = prompt("Digite a senha do Administrador para acessar a central de controle.");
    if (pass === "francisco") {
        abrirPainelAdmin();
    } else if (pass !== null) {
        alert("Senha incorreta, acesso negado!");
    }
});

btnCloseAdmin.addEventListener('click', () => {
    modalAdmin.classList.add('hidden');
});

// Fecha clicando no escuro
modalAdmin.addEventListener('click', (e) => {
    if (e.target === modalAdmin) modalAdmin.classList.add('hidden');
});

function abrirPainelAdmin() {
    modalAdmin.classList.remove('hidden');
    const container = document.getElementById('admin-user-list');
    const usuarios = JSON.parse(localStorage.getItem('banco_usuarios') || '[]');
    
    if(usuarios.length === 0){
        container.innerHTML = "<i>Nenhum cadastro encontrado.</i>";
        return;
    }

    let html = `<table class="admin-table">
        <tr>
            <th>Usuário do Leitor</th>
            <th>Senha</th>
            <th>Livros/Temas Lidos</th>
        </tr>`;
    
    usuarios.forEach(u => {
        let livrosHTML = (u.historico_livros && u.historico_livros.length > 0) 
            ? u.historico_livros.map(l => `<p>${l}</p>`).join('') 
            : "<i>Nenhum livro aberto ainda</i>";

        html += `<tr>
            <td><strong>${u.username}</strong></td>
            <td>${u.password}</td>
            <td>${livrosHTML}</td>
        </tr>`;
    });
    
    html += `</table>`;
    container.innerHTML = html;
}

// Lógica de exportação final para repopular banco.json no PC real
btnExportBanco.addEventListener('click', () => {
    // Agora isso servirá como atalho para ativar o Live Gravação Nativo
    pedirPermissaoDeGravacao();
});
