// =============================================================================
// AEROBOOK - SISTEMA DE RESERVAS DE VOOS
// =============================================================================

// PARTE 1: VALIDAÇÃO 
function verPreenche(campo) { // Verifica se o campo existe, não é nulo e não é apenas espaços em branco
    if (!campo || campo.value == null || campo.value.trim() === "") {  // Se o campo não existir, for nulo ou tiver apenas espaços, retorna falso
        return false;
    }
    return true;
}
function validarEmail(endereco) {// Verifica se o campo de email é válido (contém "@" e ".")
    if (!endereco) return false;
    var posAt = endereco.value.indexOf("@");
    var posPonto = endereco.value.lastIndexOf(".");
    if (posAt < 1 || posPonto - posAt < 2) {
        return false;
    }
    return true;
}

// PARTE 2: GESTÃO DE DADOS - LOCALSTORAGE
const DB = { // O objeto DB é responsável por toda a interação com o localStorage, funcionando como uma "base de dados" simples para o nosso projeto.
    init: function() {
        const exists = localStorage.getItem('aerobook_db');
        if (!exists) {
            const dados = {
                utilizadores: [
                    { id: 1, nome: 'Demo', email: 'demo@aerobook.pt', password: '123456', contacto: '+351 912345678' }
                ],
                voos: [
                    { id: 1, origem: 'Lisboa', destino: 'Paris', data: '2026-06-15', partida: '10:30', chegada: '13:00', companhia: 'TAP', classe: 'Turística', lugares: 120, lugaresDiponiveis: 115, preco: 85.00, tripulacao: 'TP001', escalas: 'Direto' },
                    { id: 2, origem: 'Porto', destino: 'Londres', data: '2026-07-20', partida: '14:00', chegada: '16:30', companhia: 'Ryanair', classe: 'Turística', lugares: 180, lugaresDiponiveis: 170, preco: 65.00, tripulacao: 'RY001', escalas: 'Direto' }
                ],
                reservas: []
            };
            localStorage.setItem('aerobook_db', JSON.stringify(dados));
        }
    },

    get: function() {
        return JSON.parse(localStorage.getItem('aerobook_db'));
    },

    save: function(dados) {// Converte o objeto de dados para string e guarda no localStorage
        localStorage.setItem('aerobook_db', JSON.stringify(dados));
    },

    criarUtilizador: function(nome, email, password, contacto) { // Cria um novo utilizador, verificando se o email já existe para evitar duplicados
        const dados = this.get();
        if (dados.utilizadores.find(u => u.email === email)) {
            return { sucesso: false, msg: 'Email já registado!' };
        }
        const novoId = Math.max(...dados.utilizadores.map(u => u.id), 0) + 1;
        dados.utilizadores.push({ id: novoId, nome, email, password, contacto });
        this.save(dados);
        return { sucesso: true, msg: 'Utilizador criado!' };
    },

    getUtilizador: function(email) {
        const dados = this.get();
        return dados.utilizadores.find(u => u.email === email);
    },

    getVoos: function(filtros = {}) {
        const dados = this.get();
        let voos = dados.voos;

        if (filtros.origem) voos = voos.filter(v => v.origem.toLowerCase().includes(filtros.origem.toLowerCase()));
        if (filtros.destino) voos = voos.filter(v => v.destino.toLowerCase().includes(filtros.destino.toLowerCase()));
        if (filtros.data) voos = voos.filter(v => v.data === filtros.data);
        if (filtros.classe && filtros.classe !== '') voos = voos.filter(v => v.classe === filtros.classe);
        if (filtros.companhia) voos = voos.filter(v => v.companhia.toLowerCase().includes(filtros.companhia.toLowerCase()));

        return voos;
    },

    adicionarVoo: function(voo) {
        const dados = this.get();
        const novoId = Math.max(...dados.voos.map(v => v.id), 0) + 1;
        voo.id = novoId;
        voo.lugaresDiponiveis = voo.lugares;
        dados.voos.push(voo);
        this.save(dados);
        return { sucesso: true, id: novoId };
    },

    criarReserva: function(emailUtilizador, voId, numeroPassageiros = 1) {
        const dados = this.get();
        const voo = dados.voos.find(v => v.id === parseInt(voId));
        const utilizador = dados.utilizadores.find(u => u.email === emailUtilizador);

        if (!voo) return { sucesso: false, msg: 'Voo não encontrado' };
        if (!utilizador) return { sucesso: false, msg: 'Utilizador não encontrado' };
        if (voo.lugaresDiponiveis < numeroPassageiros) return { sucesso: false, msg: 'Lugares insuficientes' };

        const codigo = 'RES' + Date.now().toString().slice(-8);
        const novaReserva = {
            id: Math.max(...dados.reservas.map(r => r.id || 0), 0) + 1,
            codigo: codigo,
            utilizadorId: utilizador.id,
            voId: voo.id,
            numeroPassageiros: numeroPassageiros,
            dataReserva: new Date().toISOString(),
            status: 'confirmada',
            checkIn: false,
            preco: voo.preco * numeroPassageiros
        };

        voo.lugaresDiponiveis -= numeroPassageiros;
        dados.reservas.push(novaReserva);
        this.save(dados);

        return { sucesso: true, codigo: codigo, msg: 'Reserva criada!' };
    },

    getReservasUtilizador: function(emailUtilizador) {
        const dados = this.get();
        const utilizador = dados.utilizadores.find(u => u.email === emailUtilizador);
        if (!utilizador) return [];

        return dados.reservas
            .filter(r => r.utilizadorId === utilizador.id)
            .map(r => {
                const voo = dados.voos.find(v => v.id === r.voId);
                return { ...r, voo: voo };
            });
    }
};

// PARTE 3: GESTÃO DE SESSÃO (COM COOKIES)//

// 1. Funções de Cookies 
function setCookie(cookie_name, cookie_value, validade, opcoes = {}) { 
    const enc = encodeURIComponent;
    let cookie = enc(cookie_name) + '=' + enc(cookie_value);

    if (typeof validade === 'number') {
        cookie += '; Max-Age=' + validade * 24 * 60 * 60;
    }
    cookie += '; Path=' + (opcoes.path || '/');
    cookie += '; SameSite=' + (opcoes.sameSite || 'Lax');

    if (opcoes.secure) cookie += '; Secure';
    document.cookie = cookie;
}

function getCookie(name) { 
    const enc = encodeURIComponent;
    const prefix = enc(name) + "=";
    return document.cookie
        .split(';')
        .map(c => c.trim())
        .filter(c => c.startsWith(prefix))
        .map(c => decodeURIComponent(c.substring(prefix.length)))[0] || null;
}

// 2. Adaptação do teu objeto SESSAO
const SESSAO = { 
    criar: function(email) {
        const utilizador = DB.getUtilizador(email);
        if (!utilizador) return false;


        const dadosSessao = JSON.stringify({
            id: utilizador.id,
            email: utilizador.email,
            nome: utilizador.nome
        });
        
        // Guardar o cookie com o nome 'aerobook_sessao' válido por 1 dia
        setCookie('aerobook_sessao', dadosSessao, 1);
        return true;
    },

    get: function() {
        const stored = getCookie('aerobook_sessao'); 
        // Se existir cookie, convertemos de volta para objeto
        return stored ? JSON.parse(stored) : null;
        },

    ativa: function() { 
        return this.get() !== null;
    },

    destruir: function() {
        // Para destruir o cookie e fazer logout, forçamos um Max-Age zero (0)
        setCookie('aerobook_sessao', '', 0);
        location.reload(); // Recarrega a página para atualizar a interface após logout
    }
};

// PARTE 4: UI - INTERFACE
function atualizarNavegacao() { 
    const ativa = SESSAO.ativa();
    const sessao = SESSAO.get();

    const btnsEntrar = document.querySelectorAll('[data-btn-entrar]');
    const btnsRegistar = document.querySelectorAll('[data-btn-registar]');
    const areasUser = document.querySelectorAll('[data-user-area]');
    const nomesUser = document.querySelectorAll('[data-user-nome]');

    // Mostrar ou esconder elementos com base no estado da sessão
    btnsEntrar.forEach(btn => btn.style.display = ativa ? 'none' : 'inline-block');
    btnsRegistar.forEach(btn => btn.style.display = ativa ? 'none' : 'inline-block');
    // Áreas de utilizador (como "Minhas Reservas", "Publicar Voo", etc.) só aparecem se a sessão estiver ativa
    areasUser.forEach(area => area.style.display = ativa ? 'flex' : 'none');
    nomesUser.forEach(nome => {
        if (ativa) nome.textContent = sessao.nome;
    });
}
// Função para mostrar mensagens de sucesso ou erro de forma elegante e temporária
function mostrarMensagem(tipo, texto) {
    const div = document.createElement('div');
    div.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 8px;
        color: white;
        font-weight: bold;
        z-index: 9999;
        background: ${tipo === 'sucesso' ? '#10b981' : '#ef4444'};
    `;
    div.textContent = texto;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 3000);
}

// PARTE 5: AUTENTICAÇÃO
function submeterAutenticacao() {
    const btnSubmeter = document.getElementById('btn-modal-submeter');
    const isRegistro = btnSubmeter && btnSubmeter.textContent.includes('Criar Conta');

    const emailInput = document.getElementById('modal-email');
    const passInput = document.getElementById('modal-pass');

    if (!isRegistro) {
        if (!verPreenche(emailInput)) { mostrarMensagem('erro', 'Preencha o email!'); emailInput?.focus(); return; }
        if (!verPreenche(passInput)) { mostrarMensagem('erro', 'Preencha a password!'); passInput?.focus(); return; }
        if (!validarEmail(emailInput)) { mostrarMensagem('erro', 'Email inválido!'); emailInput?.focus(); return; }

        const utilizador = DB.getUtilizador(emailInput.value.trim());
        if (!utilizador || utilizador.password !== passInput.value) {
            mostrarMensagem('erro', 'Email ou password errados!');
            return;
        }

        SESSAO.criar(emailInput.value.trim());
        mostrarMensagem('sucesso', `Bem-vindo, ${utilizador.nome}!`);
        
        const checkbox = document.getElementById('show-login');
        if (checkbox) checkbox.checked = false;
        
        setTimeout(() => location.reload(), 1000);
    } else {
        const nomeInput = document.getElementById('modal-nome');
        const contactoInput = document.getElementById('modal-contacto');

        if (!verPreenche(nomeInput)) { mostrarMensagem('erro', 'Preencha o nome!'); nomeInput?.focus(); return; }
        if (!verPreenche(emailInput)) { mostrarMensagem('erro', 'Preencha o email!'); emailInput?.focus(); return; }
        if (!verPreenche(passInput)) { mostrarMensagem('erro', 'Preencha a password!'); passInput?.focus(); return; }
        if (!validarEmail(emailInput)) { mostrarMensagem('erro', 'Email inválido!'); emailInput?.focus(); return; }
        if (passInput.value.length < 4) { mostrarMensagem('erro', 'Password muito curta!'); return; }

        const resultado = DB.criarUtilizador(
            nomeInput.value.trim(),
            emailInput.value.trim(),
            passInput.value,
            contactoInput?.value.trim() || ''
        );

        if (!resultado.sucesso) {
            mostrarMensagem('erro', resultado.msg);
            return;
        }

        mostrarMensagem('sucesso', 'Conta criada! A entrar...');
        SESSAO.criar(emailInput.value.trim());
        setTimeout(() => location.reload(), 1000);
    }
}

function logout() {
    SESSAO.destruir();
}

function mudarParaAba(aba) {
    const tabLogin = document.getElementById('tab-login');
    const tabRegisto = document.getElementById('tab-registo');
    const btnSubmeter = document.getElementById('btn-modal-submeter');
    const fieldNome = document.getElementById('modal-nome-field');
    const fieldContacto = document.getElementById('modal-contacto-field');

    if (aba === 'login') {
        if (tabLogin) tabLogin.style.color = 'var(--primary)';
        if (tabRegisto) tabRegisto.style.color = 'gray';
        if (btnSubmeter) btnSubmeter.textContent = 'Entrar';
        if (fieldNome) fieldNome.style.display = 'none';
        if (fieldContacto) fieldContacto.style.display = 'none';
    } else {
        if (tabLogin) tabLogin.style.color = 'gray';
        if (tabRegisto) tabRegisto.style.color = 'var(--primary)';
        if (btnSubmeter) btnSubmeter.textContent = 'Criar Conta';
        if (fieldNome) fieldNome.style.display = 'block';
        if (fieldContacto) fieldContacto.style.display = 'block';
    }
}

// PARTE 6: PÁGINA DE VOOS
function listarVoos(filtros = {}) {
    const voos = DB.getVoos(filtros);
    const container = document.getElementById('lista-voos');

    if (!container) return;

    if (voos.length === 0) {
        container.innerHTML = '<p style="color: gray; text-align: center; width:100%;">Nenhum voo encontrado.</p>';
        return;
    }

    container.innerHTML = voos.map(voo => `
        <div class="card" style="background: var(--bg-card); padding: 20px; border-radius: var(--radius); margin-bottom: 15px; box-shadow: var(--shadow);">
            <h3 style="color: var(--text-main); margin-bottom: 10px;">${voo.origem} → ${voo.destino}</h3>
            <p style="color: var(--text-dim);"><strong>Data:</strong> ${voo.data} | <strong>Hora:</strong> ${voo.partida}</p>
            <p style="color: var(--text-dim);"><strong>Companhia:</strong> ${voo.companhia} | <strong>Classe:</strong> ${voo.classe}</p>
            <p style="color: var(--text-dim);"><strong>Preço:</strong> €${voo.preco.toFixed(2)}</p>
            <p style="color: var(--text-dim); margin-bottom: 15px;"><strong>Lugares Disponíveis:</strong> ${voo.lugaresDiponiveis}/${voo.lugares}</p>
            <button class="primary full" style="width: 100%;" onclick="abrirReserva(${voo.id})">Reservar Voo</button>
        </div>
    `).join('');
}

function pesquisarVoos() {
    const origem = document.getElementById('origem')?.value.trim() || '';
    const destino = document.getElementById('destino')?.value.trim() || '';
    const data = document.getElementById('data-pesquisa')?.value || '';
    const classe = document.getElementById('voos-classe')?.value || '';

    listarVoos({ origem, destino, data, classe });
}

function abrirReserva(voId) {
    if (!SESSAO.ativa()) {
        mostrarMensagem('erro', 'Faça login para reservar!');
        const modalCheck = document.getElementById('show-login');
        if (modalCheck) modalCheck.checked = true;
        return;
    }

    const dados = DB.get();
    const voo = dados.voos.find(v => v.id === voId);

    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.75);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
    `;

    modal.innerHTML = `
        <div style="background: var(--bg-card); padding: 2rem; border-radius: var(--radius); max-width: 400px; width: 90%; color: var(--text-main); box-shadow: var(--shadow);">
            <h2 style="margin-bottom: 15px;">${voo.origem} → ${voo.destino}</h2>
            <div class="field" style="margin-top: 20px; display: flex; flex-direction: column;">
                <label style="margin-bottom: 5px; font-weight: bold; color: var(--primary);">Número de Passageiros</label>
                <input type="number" id="num-pass" min="1" max="${voo.lugaresDiponiveis}" value="1" style="padding: 12px; background: var(--bg-main); border: 1px solid rgba(255,255,255,0.1); border-radius: 10px; color: white;">
            </div>
            <p style="margin-top: 15px; color: var(--text-dim);">Preço: €${voo.preco.toFixed(2)} × <span id="preco-mult">1</span> = <strong style="color: white;">€<span id="preco-total">${voo.preco.toFixed(2)}</span></strong></p>
            <button class="primary full" style="margin-top: 20px; width: 100%;" id=\"btn-confirmar-final\">Confirmar Reserva</button>
            <button style="width: 100%; margin-top: 10px; padding: 12px; background: rgba(255,255,255,0.05); border: none; border-radius: 10px; color: white; cursor: pointer;" onclick="this.parentElement.parentElement.remove()">Cancelar</button>
        </div>
    `;

    document.body.appendChild(modal);

    const inputPass = modal.querySelector('#num-pass');
    inputPass.addEventListener('input', (e) => {
        let val = parseInt(e.target.value) || 1;
        if(val > voo.lugaresDiponiveis) val = voo.lugaresDiponiveis;
        const total = (voo.preco * val).toFixed(2);
        modal.querySelector('#preco-total').textContent = total;
        modal.querySelector('#preco-mult').textContent = val;
    });

    modal.querySelector('#btn-confirmar-final').addEventListener('click', function() {
        const numPass = parseInt(inputPass.value) || 1;
        const resultado = DB.criarReserva(SESSAO.get().email, voId, numPass);

        if (!resultado.sucesso) {
            mostrarMensagem('erro', resultado.msg);
            return;
        }

        mostrarMensagem('sucesso', `Reserva Criada! Código: ${resultado.codigo}`);
        modal.remove();
        setTimeout(() => { window.location.href = 'reservas.html'; }, 1000);
    });
}

// PARTE 7: PÁGINA DE RESERVAS
function listarReservas() {
    const sessao = SESSAO.get();
    const container = document.getElementById('lista-reservas');

    if (!container) return;

    if (!sessao) {
        container.innerHTML = '<p style="color: var(--text-dim); text-align: center; width: 100%;">Faça login para gerir as suas reservas.</p>';
        return;
    }

    const reservas = DB.getReservasUtilizador(sessao.email);

    if (reservas.length === 0) {
        container.innerHTML = '<p style="color: var(--text-dim); text-align: center; width: 100%;">Ainda não efetuou nenhuma reserva.</p>';
        return;
    }

    container.innerHTML = reservas.map(r => `
        <div class="card" style="background: var(--bg-card); padding: 20px; border-radius: var(--radius); margin-bottom: 15px; box-shadow: var(--shadow);">
            <h3 style="color: var(--text-main); margin-bottom: 10px;">${r.voo ? r.voo.origem : 'N/A'} → ${r.voo ? r.voo.destino : 'N/A'}</h3>
            <p style="color: var(--text-dim);"><strong>Código de Reserva:</strong> <span style="color: var(--primary); font-weight: bold;">${r.codigo}</span></p>
            <p style="color: var(--text-dim);"><strong>Data:</strong> ${r.voo ? r.voo.data : 'N/A'} | <strong>Passageiros:</strong> ${r.numeroPassageiros}</p>
            <p style="color: var(--text-dim);"><strong>Preço Total:</strong> €${r.preco.toFixed(2)}</p>
        </div>
    `).join('');

    const nomeEl = document.getElementById('nome-utilizador');
    if (nomeEl) nomeEl.textContent = `Passageiro: ${sessao.nome}`;
    
    const totalEl = document.getElementById('total-reservas');
    if (totalEl) totalEl.textContent = `Reservas ativas: ${reservas.length}`;
}

// PARTE 8: PÁGINA DE COMPANHIAS
function listarVoosCompanhia() {
    const filtroCompanhia = document.getElementById('filtro-companhia')?.value.trim() || '';
    const filtroClasse = document.getElementById('filtro-classe')?.value || '';

    const voos = DB.getVoos({ companhia: filtroCompanhia, classe: filtroClasse });
    const container = document.getElementById('lista-voos-companhia');

    if (!container) return;

    if (voos.length === 0) {
        container.innerHTML = '<p style="color: var(--text-dim); text-align: center; width: 100%;">Nenhum voo publicado para estes filtros.</p>';
        return;
    }

    container.innerHTML = voos.map(voo => `
        <div class="card" style="background: var(--bg-card); padding: 20px; border-radius: var(--radius); margin-bottom: 15px; box-shadow: var(--shadow);">
            <h3 style="color: var(--text-main); margin-bottom: 10px;">${voo.origem} → ${voo.destino}</h3>
            <p style="color: var(--text-dim);"><strong>Data:</strong> ${voo.data} | <strong>Horário:</strong> ${voo.partida} - ${voo.chegada}</p>
            <p style="color: var(--text-dim);"><strong>Companhia:</strong> ${voo.companhia} | <strong>Classe:</strong> ${voo.classe}</p>
            <p style="color: var(--text-dim);"><strong>Preço:</strong> €${voo.preco.toFixed(2)} | <strong>Lugares:</strong> ${voo.lugaresDiponiveis}/${voo.lugares}</p>
        </div>
    `).join('');
}

function publicarVoo() {
    const origem = document.getElementById('c-origem')?.value.trim();
    const destino = document.getElementById('c-destino')?.value.trim();
    const data = document.getElementById('c-data')?.value;
    const partida = document.getElementById('c-partida')?.value;
    const chegada = document.getElementById('c-chegada')?.value;
    const companhia = document.getElementById('c-companhia')?.value.trim();
    const classe = document.getElementById('c-classe')?.value;
    const lugares = parseInt(document.getElementById('c-lugares')?.value);
    const preco = parseFloat(document.getElementById('c-preco')?.value);
    const tripulacao = document.getElementById('c-tripulacao')?.value.trim();
    const escalas = document.getElementById('c-escalas')?.value;

    if (!origem || !destino || !data || !partida || !chegada || !companhia || !lugares || !preco) {
        mostrarMensagem('erro', 'Preencha todos os campos obrigatórios!');
        return;
    }

    DB.adicionarVoo({ origem, destino, data, partida, chegada, companhia, classe, lugares, preco, tripulacao, escalas });
    mostrarMensagem('sucesso', 'Voo publicado com sucesso!');
    
    ['c-origem', 'c-destino', 'c-data', 'c-partida', 'c-chegada', 'c-companhia', 'c-preco', 'c-lugares', 'c-tripulacao'].forEach(id => {
        const el = document.getElementById(id);
        if(el) el.value = '';
    });

    listarVoosCompanhia();
}

// PARTE 9: INICIALIZAÇÃO E EVENTOS
document.addEventListener('DOMContentLoaded', () => {
    DB.init();
    atualizarNavegacao();

    // 1. PROTEÇÃO DE ROTAS: Impede acesso a reservas sem login
    if (document.getElementById('lista-reservas') && !SESSAO.ativa()) {
        mostrarMensagem('erro', 'Acesso restrito. Por favor, faça login.');
        setTimeout(() => { window.location.href = 'index.html'; }, 1500);
        return; // Para a execução do resto do script nesta página
    }

    // 2. Eventos Globais de Autenticação / Logout
    document.querySelectorAll('[data-btn-logout]').forEach(btn => {
        btn.addEventListener('click', logout); // Botões de logout em qualquer página
    });

    document.querySelectorAll('[data-btn-entrar]').forEach(btn => {
        btn.addEventListener('click', () => {
            const modal = document.getElementById('show-login');
            if (modal) modal.checked = true;
            mudarParaAba('login');
        });
    });

    document.querySelectorAll('[data-btn-registar]').forEach(btn => {
        btn.addEventListener('click', () => {
            const modal = document.getElementById('show-login');
            if (modal) modal.checked = true;
            setTimeout(() => mudarParaAba('registo'), 50);
        });
    });

    // Abas do modal e submissão
    const tabLogin = document.getElementById('tab-login');
    const tabRegisto = document.getElementById('tab-registo');
    if (tabLogin) tabLogin.addEventListener('click', () => mudarParaAba('login'));
    if (tabRegisto) tabRegisto.addEventListener('click', () => mudarParaAba('registo'));

    // Verificação de segurança para o botão de submissão
    const btnSubmeter = document.getElementById('btn-modal-submeter');
    if (btnSubmeter) {
        btnSubmeter.addEventListener('click', submeterAutenticacao);
    }

    // Inicialização da listagem de voos no Index e na página de Voos
    if (document.getElementById('lista-voos')) {
        listarVoos();
        const btnPesquisarVoos = document.getElementById('btn-pesquisar-voos');
        if (btnPesquisarVoos) {
            btnPesquisarVoos.addEventListener('click', pesquisarVoos);
        }
    }

    // Inicialização da listagem de reservas
    if (document.getElementById('lista-reservas')) {
        listarReservas();
    }

    // Inicialização da listagem de voos para companhias
    if (document.getElementById('lista-voos-companhia')) {
        listarVoosCompanhia();
        const btnPublicar = document.getElementById('btn-publicar-voo');
        if (btnPublicar) btnPublicar.addEventListener('click', publicarVoo);
        const btnFiltrar = document.getElementById('btn-filtrar');
        if (btnFiltrar) btnFiltrar.addEventListener('click', listarVoosCompanhia);
    }
});