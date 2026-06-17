// =============================================================================
// AEROBOOK - SISTEMA DE RESERVAS DE VOOS
// =============================================================================

// PARTE 1: VALIDACAO
function verPreenche(campo) { // Verifica se o campo existe e nao esta vazio.
    if (!campo || campo.value == null || campo.value.trim() === "") {
        return false;
    }
    return true;
}
function validarEmail(endereco) { // Verifica se o email contem "@" e ".".
    if (!endereco) return false;
    var posAt = endereco.value.indexOf("@");
    var posPonto = endereco.value.lastIndexOf(".");
    if (posAt < 1 || posPonto - posAt < 2) {
        return false;
    }
    return true;
}

// PARTE 2: GESTAO DE DADOS - LOCALSTORAGE
const DB = { // Guarda dados locais quando a API nao e usada.
    init: function() {
        const exists = localStorage.getItem('aerobook_db');
        if (!exists) {
            const dados = {
                utilizadores: [
                    { id: 1, nome: 'Demo', email: 'demo@aerobook.pt', password: '123456', contacto: '+351 912345678' }
                ],
                voos: [
                    { id: 1, origem: 'Lisboa', destino: 'Paris', data: '2026-06-15', partida: '10:30', chegada: '13:00', companhia: 'TAP', classe: 'Turistica', lugares: 120, lugaresDiponiveis: 115, preco: 85.00, tripulacao: 'TP001', escalas: 'Direto' },
                    { id: 2, origem: 'Porto', destino: 'Londres', data: '2026-07-20', partida: '14:00', chegada: '16:30', companhia: 'Ryanair', classe: 'Turistica', lugares: 180, lugaresDiponiveis: 170, preco: 65.00, tripulacao: 'RY001', escalas: 'Direto' }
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

    criarUtilizador: function(nome, email, password, contacto) { // Cria um novo utilizador, evitando emails duplicados.
        const dados = this.get();
        if (dados.utilizadores.find(u => u.email === email)) {
            return { sucesso: false, msg: 'Email ja registado!' };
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

        if (!voo) return { sucesso: false, msg: 'Voo nao encontrado' };
        if (!utilizador) return { sucesso: false, msg: 'Utilizador nao encontrado' };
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

// PARTE 3: SESSAO E COOKIE OPCIONAL DA PASSWORD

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

function deleteCookie(name) {
    document.cookie = encodeURIComponent(name) + '=; Max-Age=0; Path=/; SameSite=Lax';
}

function limparCookiesNaoPermitidos() {
    // A aplicacao permite apenas a cookie opcional que guarda a password.
    document.cookie
        .split(';')
        .map(c => c.trim().split('=')[0])
        .filter(Boolean)
        .forEach(nome => {
            if (decodeURIComponent(nome) !== 'aerobook_password') {
                deleteCookie(nome);
            }
        });
}

function preencherPasswordGuardada() {
    const passInput = document.getElementById('modal-pass');
    const guardarInput = document.getElementById('guardar-password');
    const passwordGuardada = getCookie('aerobook_password');
    if (passInput && passwordGuardada && !passInput.value) {
        passInput.value = passwordGuardada;
    }
    if (guardarInput) {
        guardarInput.checked = Boolean(passwordGuardada);
    }
}

function perguntarGuardarPassword(password) {
    const guardarInput = document.getElementById('guardar-password');
    const guardar = guardarInput ? guardarInput.checked : window.confirm('Quer guardar a password neste browser?');
    if (guardar) {
        setCookie('aerobook_password', password, 30);
    } else {
        deleteCookie('aerobook_password');
    }
    limparCookiesNaoPermitidos();
}

function prepararOpcaoGuardarPassword() {
    const passInput = document.getElementById('modal-pass');
    if (!passInput || document.getElementById('guardar-password')) return;

    const wrapper = document.createElement('label');
    wrapper.style.cssText = 'display:flex; align-items:center; gap:10px; margin:10px 0 16px; color: var(--text-dim); font-weight:600; cursor:pointer;';
    wrapper.innerHTML = '<input type="checkbox" id="guardar-password" style="width:auto;"> Guardar password neste browser';

    const field = passInput.closest('.field');
    if (field) {
        field.insertAdjacentElement('afterend', wrapper);
    }
    preencherPasswordGuardada();
}

const SESSAO = { 
    criar: function(utilizador) {
        // sessionStorage mantem o login apenas nesta sessao do browser.
        if (!utilizador) return false;
        sessionStorage.setItem('aerobook_sessao', JSON.stringify({
            id: utilizador.id,
            email: utilizador.email,
            nome: utilizador.nome
        }));
        return true;
    },

    get: function() {
        const stored = sessionStorage.getItem('aerobook_sessao');
        if (!stored) return null;
        try {
            return JSON.parse(stored);
        } catch (erro) {
            sessionStorage.removeItem('aerobook_sessao');
            return null;
        }
    },

    ativa: function() { 
        return this.get() !== null;
    },

    destruir: async function() {
        try {
            await fetch('/companhia/api/auth/logout/', {
                method: 'POST',
            });
        } catch (erro) {
            // Se o servidor nao responder, limpamos a sessao no browser na mesma.
        }
        sessionStorage.removeItem('aerobook_sessao');
        limparCookiesNaoPermitidos();
        window.location.href = '/companhia/';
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

    // Mostrar ou esconder elementos com base no estado da sessao.
    btnsEntrar.forEach(btn => btn.style.display = ativa ? 'none' : '');
    btnsRegistar.forEach(btn => btn.style.display = ativa ? 'none' : 'inline-block');
    // Areas de utilizador aparecem se a sessao estiver ativa.
    areasUser.forEach(area => {
        area.style.display = ativa ? 'flex' : 'none';
    });
    nomesUser.forEach(nome => {
        if (ativa) nome.textContent = sessao.nome;
    });
    document.querySelectorAll('[data-btn-logout]').forEach(btn => {
        btn.textContent = 'Logout';
    });
}

function atualizarPermissoesAdmin() {
    // Centraliza a apresentacao de controlos protegidos por login ou por admin.
    const sessao = SESSAO.get();
    const temLogin = Boolean(sessao);
    const isAdmin = Boolean(sessao && sessao.email === 'admin@aerobook.pt');

    document.querySelectorAll('[data-session-email]').forEach(input => {
        input.value = sessao ? sessao.email : '';
    });
    document.querySelectorAll('[data-admin-only]').forEach(area => {
        area.style.display = isAdmin ? 'block' : 'none';
    });
    document.querySelectorAll('[data-admin-warning]').forEach(area => {
        area.style.display = isAdmin ? 'none' : 'block';
    });
    document.querySelectorAll('[data-user-action]').forEach(area => {
        area.style.display = temLogin ? 'block' : 'none';
    });
    document.querySelectorAll('[data-admin-delete]').forEach(area => {
        area.style.display = isAdmin ? 'block' : 'none';
    });
    document.querySelectorAll('a[href*="/companhia/companhias/"]').forEach(link => {
        const itemMenu = link.closest('li');
        (itemMenu || link).style.display = isAdmin ? '' : 'none';
    });

    if (document.body.hasAttribute('data-admin-page') && !isAdmin) {
        // Impede utilizadores normais de permanecerem em paginas administrativas.
        window.location.replace('/companhia/');
    }

    if (document.body.hasAttribute('data-auth-page') && !temLogin) {
        // As paginas privadas enviam o utilizador para o inicio e pedem login.
        window.location.replace('/companhia/?login=1');
    }
}

function abrirLoginPedidoPeloUrl() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('login') !== '1') return;

    const modal = document.getElementById('show-login');
    if (modal) {
        modal.checked = true;
        mudarParaAba('login');
    }
    window.history.replaceState({}, '', window.location.pathname);
}
// Funcao para mostrar mensagens de sucesso ou erro.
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

// PARTE 5: AUTENTICACAO
async function submeterAutenticacao() {
    const btnSubmeter = document.getElementById('btn-modal-submeter');
    const isRegistro = btnSubmeter && btnSubmeter.textContent.includes('Criar Conta');

    const emailInput = document.getElementById('modal-email');
    const passInput = document.getElementById('modal-pass');

    if (!isRegistro) {
        if (!verPreenche(emailInput)) { mostrarMensagem('erro', 'Preencha o email!'); emailInput?.focus(); return; }
        if (!verPreenche(passInput)) { mostrarMensagem('erro', 'Preencha a password!'); passInput?.focus(); return; }
        if (!validarEmail(emailInput)) { mostrarMensagem('erro', 'Email invalido!'); emailInput?.focus(); return; }

        const resposta = await fetch('/companhia/api/auth/login/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: emailInput.value.trim(),
                password: passInput.value,
            }),
        });
        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            mostrarMensagem('erro', resultado.msg || 'Email ou password errados!');
            return;
        }

        mostrarMensagem('sucesso', `Bem-vindo, ${resultado.utilizador.nome}!`);
        SESSAO.criar(resultado.utilizador);
        atualizarNavegacao();
        atualizarPermissoesAdmin();
        perguntarGuardarPassword(passInput.value);
        
        const checkbox = document.getElementById('show-login');
        if (checkbox) checkbox.checked = false;
        
        setTimeout(() => location.reload(), 1000);
    } else {
        const nomeInput = document.getElementById('modal-nome');
        const contactoInput = document.getElementById('modal-contacto');

        if (!verPreenche(nomeInput)) { mostrarMensagem('erro', 'Preencha o nome!'); nomeInput?.focus(); return; }
        if (!verPreenche(emailInput)) { mostrarMensagem('erro', 'Preencha o email!'); emailInput?.focus(); return; }
        if (!verPreenche(passInput)) { mostrarMensagem('erro', 'Preencha a password!'); passInput?.focus(); return; }
        if (!validarEmail(emailInput)) { mostrarMensagem('erro', 'Email invalido!'); emailInput?.focus(); return; }
        if (passInput.value.length < 4) { mostrarMensagem('erro', 'Password muito curta!'); return; }

        const resposta = await fetch('/companhia/api/auth/registar/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                nome: nomeInput.value.trim(),
                email: emailInput.value.trim(),
                password: passInput.value,
                contacto: contactoInput?.value.trim() || '',
            }),
        });
        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            mostrarMensagem('erro', resultado.msg || 'Nao foi possivel criar a conta.');
            return;
        }

        SESSAO.criar(resultado.utilizador);
        atualizarNavegacao();
        atualizarPermissoesAdmin();
        perguntarGuardarPassword(passInput.value);
        mostrarMensagem('sucesso', 'Conta criada! A entrar...');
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

// PARTE 6: PAGINA DE VOOS
async function carregarVoosDjango(filtros = {}) {
    const params = new URLSearchParams();
    Object.entries(filtros).forEach(([chave, valor]) => {
        if (valor) params.append(chave, valor);
    });

    const query = params.toString();
    const resposta = await fetch(`/companhia/api/voos/${query ? '?' + query : ''}`);
    if (!resposta.ok) {
        throw new Error('Erro ao carregar voos.');
    }

    const dados = await resposta.json();
    return dados.voos || [];
}

async function listarVoos(filtros = {}) {
    const container = document.getElementById('lista-voos');

    if (!container) return;

    container.innerHTML = '<p style="color: var(--text-dim); text-align: center; width:100%;">A carregar voos...</p>';

    let voos = [];
    try {
        voos = await carregarVoosDjango(filtros);
    } catch (erro) {
        container.innerHTML = '<p style="color: var(--text-dim); text-align: center; width:100%;">Nao foi possivel carregar os voos.</p>';
        return;
    }

    if (voos.length === 0) {
        container.innerHTML = '<p style="color: gray; text-align: center; width:100%;">Nenhum voo encontrado.</p>';
        return;
    }

    container.innerHTML = voos.map(voo => `
        <div class="card" style="background: var(--bg-card); padding: 20px; border-radius: var(--radius); margin-bottom: 15px; box-shadow: var(--shadow);">
            <h3 style="color: var(--text-main); margin-bottom: 10px;">${voo.origem} -> ${voo.destino}</h3>
            <p style="color: var(--text-dim);"><strong>Data:</strong> ${voo.data} | <strong>Hora:</strong> ${voo.partida}</p>
            <p style="color: var(--text-dim);"><strong>Companhia:</strong> ${voo.companhia} | <strong>Classe:</strong> ${voo.classe}</p>
            <p style="color: var(--text-dim);"><strong>Preco:</strong> EUR ${Number(voo.preco).toFixed(2)}</p>
            <p style="color: var(--text-dim); margin-bottom: 15px;"><strong>Lugares Disponiveis:</strong> ${voo.lugaresDiponiveis}/${voo.lugares}</p>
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

async function abrirReserva(voId) {
    if (!SESSAO.ativa()) {
        mostrarMensagem('erro', 'Faca login para reservar!');
        const modalCheck = document.getElementById('show-login');
        if (modalCheck) modalCheck.checked = true;
        return;
    }

    let voo = null;
    try {
        const voos = await carregarVoosDjango({ id: voId });
        voo = voos[0];
    } catch (erro) {
        mostrarMensagem('erro', 'Nao foi possivel carregar o voo.');
        return;
    }

    if (!voo) {
        mostrarMensagem('erro', 'Voo nao encontrado.');
        return;
    }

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
            <h2 style="margin-bottom: 15px;">${voo.origem} -> ${voo.destino}</h2>
            <div class="field" style="margin-top: 20px; display: flex; flex-direction: column;">
                <label style="margin-bottom: 5px; font-weight: bold; color: var(--primary);">Numero de Passageiros</label>
                <input type="number" id="num-pass" min="1" max="${voo.lugaresDiponiveis}" value="1" style="padding: 12px; background: var(--bg-main); border: 1px solid rgba(255,255,255,0.1); border-radius: 10px; color: white;">
            </div>
            <p style="margin-top: 15px; color: var(--text-dim);">Preco: EUR ${Number(voo.preco).toFixed(2)} x <span id="preco-mult">1</span> = <strong style="color: white;">EUR <span id="preco-total">${Number(voo.preco).toFixed(2)}</span></strong></p>
            <button class="primary full" style="margin-top: 20px; width: 100%;" id=\"btn-confirmar-final\">Confirmar Reserva</button>
            <button style="width: 100%; margin-top: 10px; padding: 12px; background: rgba(255,255,255,0.05); border: none; border-radius: 10px; color: white; cursor: pointer;" onclick="this.parentElement.parentElement.remove()">Cancelar</button>
        </div>
    `;

    document.body.appendChild(modal);

    const inputPass = modal.querySelector('#num-pass');
    inputPass.addEventListener('input', (e) => {
        let val = parseInt(e.target.value) || 1;
        if(val > voo.lugaresDiponiveis) val = voo.lugaresDiponiveis;
        const total = (Number(voo.preco) * val).toFixed(2);
        modal.querySelector('#preco-total').textContent = total;
        modal.querySelector('#preco-mult').textContent = val;
    });

    modal.querySelector('#btn-confirmar-final').addEventListener('click', async function() {
        const numPass = parseInt(inputPass.value) || 1;
        const sessao = SESSAO.get();
        const resposta = await fetch('/companhia/api/reservas/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email: sessao.email, vooId: voId, numeroPassageiros: numPass }),
        });
        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            mostrarMensagem('erro', resultado.msg);
            return;
        }

        mostrarMensagem('sucesso', `Reserva criada! Codigo: ${resultado.codigo}`);
        modal.remove();
        setTimeout(() => { window.location.href = '/companhia/reservas/'; }, 1000);
    });
}

// PARTE 7: PAGINA DE RESERVAS
async function listarReservas() {
    // As reservas so sao pedidas a API depois de existir uma sessao autenticada.
    const sessao = SESSAO.get();
    const container = document.getElementById('lista-reservas');

    if (!container) return;

    if (!sessao) {
        container.innerHTML = '<p style="color: var(--text-dim); text-align: center; width: 100%;">Faca login para gerir as suas reservas.</p>';
        return;
    }

    let reservas = [];
    try {
        const params = new URLSearchParams({ email: sessao.email });
        const resposta = await fetch(`/companhia/api/reservas/?${params.toString()}`);
        const dados = await resposta.json();
        if (!resposta.ok || !dados.sucesso) {
            throw new Error(dados.msg || 'Erro ao carregar reservas.');
        }
        reservas = dados.reservas || [];
    } catch (erro) {
        container.innerHTML = '<p style="color: var(--text-dim); text-align: center; width: 100%;">Nao foi possivel carregar as reservas.</p>';
        return;
    }

    if (reservas.length === 0) {
        container.innerHTML = '<p style="color: var(--text-dim); text-align: center; width: 100%;">Ainda nao efetuou nenhuma reserva.</p>';
        return;
    }

    container.innerHTML = reservas.map(r => {
        // O estado recebido da API controla o texto e a existencia do botao.
        let estadoCheckIn = '<span style="color:var(--text-dim);">Check-in indisponivel</span>';
        if (r.checkIn) {
            estadoCheckIn = '<span style="color:#10b981; font-weight:700;">Check-in concluido</span>';
        } else if (r.checkInDisponivel) {
            estadoCheckIn = '<span style="color:var(--primary); font-weight:700;">Check-in disponivel</span>';
        }

        return `
        <div class="card" style="background: var(--bg-card); padding: 20px; border-radius: var(--radius); margin-bottom: 15px; box-shadow: var(--shadow);">
            <h3 style="color: var(--text-main); margin-bottom: 10px;">${r.voo ? r.voo.origem : 'N/A'} -> ${r.voo ? r.voo.destino : 'N/A'}</h3>
            <p style="color: var(--text-dim);"><strong>Codigo de Reserva:</strong> <span style="color: var(--primary); font-weight: bold;">${r.codigo}</span></p>
            <p style="color: var(--text-dim);"><strong>Data:</strong> ${r.voo ? r.voo.data : 'N/A'} | <strong>Passageiros:</strong> ${r.numeroPassageiros}</p>
            <p style="color: var(--text-dim);"><strong>Preco Total:</strong> EUR ${Number(r.preco).toFixed(2)}</p>
            <p style="margin-top:8px;"><strong>Check-in:</strong> ${estadoCheckIn}</p>
            <div style="display:flex; gap:10px; margin-top:14px;">
                <a class="btn-primary" href="/companhia/reserva/${r.id}/">Ver detalhes</a>
                ${r.checkInDisponivel ? `<button class="primary" data-checkin-reserva="${r.codigo}">Fazer check-in</button>` : ''}
            </div>
        </div>
        `;
    }).join('');

    container.querySelectorAll('[data-checkin-reserva]').forEach(botao => {
        // Cada botao fica associado ao codigo publico da respetiva reserva.
        botao.addEventListener('click', () => realizarCheckIn(botao.dataset.checkinReserva));
    });

    const nomeEl = document.getElementById('nome-utilizador');
    if (nomeEl) nomeEl.textContent = `Passageiro: ${sessao.nome}`;
    
    const totalEl = document.getElementById('total-reservas');
    if (totalEl) totalEl.textContent = `Reservas ativas: ${reservas.length}`;
}

async function realizarCheckIn(codigo) {
    // Envia o email da sessao para o backend validar o proprietario da reserva.
    const sessao = SESSAO.get();
    if (!sessao) {
        window.location.replace('/companhia/?login=1');
        return;
    }

    const resposta = await fetch('/companhia/api/reservas/check-in/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ codigo, email: sessao.email }),
    });
    const resultado = await resposta.json();

    if (!resposta.ok || !resultado.sucesso) {
        mostrarMensagem('erro', resultado.msg || 'Nao foi possivel fazer check-in.');
        return;
    }

    mostrarMensagem('sucesso', 'Check-in realizado com sucesso!');
    listarReservas();
}

// PARTE 8: PAGINA DE COMPANHIAS
async function listarVoosCompanhia() {
    const filtroCompanhia = document.getElementById('filtro-companhia')?.value.trim() || '';
    const filtroClasse = document.getElementById('filtro-classe')?.value || '';

    const container = document.getElementById('lista-voos-companhia');

    if (!container) return;

    container.innerHTML = '<p style="color: var(--text-dim); text-align: center; width: 100%;">A carregar voos...</p>';

    let voos = [];
    try {
        voos = await carregarVoosDjango({ companhia: filtroCompanhia, classe: filtroClasse });
    } catch (erro) {
        container.innerHTML = '<p style="color: var(--text-dim); text-align: center; width: 100%;">Nao foi possivel carregar os voos.</p>';
        return;
    }

    if (voos.length === 0) {
        container.innerHTML = '<p style="color: var(--text-dim); text-align: center; width: 100%;">Nenhum voo publicado para estes filtros.</p>';
        return;
    }

    container.innerHTML = voos.map(voo => `
        <div class="card" style="background: var(--bg-card); padding: 20px; border-radius: var(--radius); margin-bottom: 15px; box-shadow: var(--shadow);">
            <h3 style="color: var(--text-main); margin-bottom: 10px;">${voo.origem} -> ${voo.destino}</h3>
            <p style="color: var(--text-dim);"><strong>Data:</strong> ${voo.data} | <strong>Horario:</strong> ${voo.partida} - ${voo.chegada}</p>
            <p style="color: var(--text-dim);"><strong>Companhia:</strong> ${voo.companhia} | <strong>Classe:</strong> ${voo.classe}</p>
            <p style="color: var(--text-dim);"><strong>Preco:</strong> EUR ${Number(voo.preco).toFixed(2)} | <strong>Lugares:</strong> ${voo.lugaresDiponiveis}/${voo.lugares}</p>
        </div>
    `).join('');
}

async function publicarVoo() {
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
        mostrarMensagem('erro', 'Preencha todos os campos obrigatorios!');
        return;
    }

    const resposta = await fetch('/companhia/api/voos/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ origem, destino, data, partida, chegada, companhia, classe, lugares, preco, tripulacao, escalas }),
    });

    const resultado = await resposta.json();
    if (!resposta.ok || !resultado.sucesso) {
        mostrarMensagem('erro', resultado.msg || 'Nao foi possivel publicar o voo.');
        return;
    }

    mostrarMensagem('sucesso', 'Voo publicado no Django com sucesso!');
    
    ['c-origem', 'c-destino', 'c-data', 'c-partida', 'c-chegada', 'c-companhia', 'c-preco', 'c-lugares', 'c-tripulacao'].forEach(id => {
        const el = document.getElementById(id);
        if(el) el.value = '';
    });

    listarVoosCompanhia();
}

// PARTE 9: INICIALIZACAO E EVENTOS
document.addEventListener('DOMContentLoaded', () => {
    DB.init();
    limparCookiesNaoPermitidos();
    prepararOpcaoGuardarPassword();
    preencherPasswordGuardada();
    atualizarNavegacao();
    atualizarPermissoesAdmin();
    abrirLoginPedidoPeloUrl();

    // 2. Eventos globais de autenticacao / logout.
    document.querySelectorAll('[data-btn-logout]').forEach(btn => {
        btn.addEventListener('click', logout); // Botoes de logout em qualquer pagina.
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

    // Abas do modal e submissao.
    const tabLogin = document.getElementById('tab-login');
    const tabRegisto = document.getElementById('tab-registo');
    if (tabLogin) tabLogin.addEventListener('click', () => mudarParaAba('login'));
    if (tabRegisto) tabRegisto.addEventListener('click', () => mudarParaAba('registo'));

    // Verificacao de seguranca para o botao de submissao.
    const btnSubmeter = document.getElementById('btn-modal-submeter');
    if (btnSubmeter) {
        btnSubmeter.addEventListener('click', submeterAutenticacao);
    }

    // Inicializacao da listagem de voos no Index e na pagina de Voos.
    if (document.getElementById('lista-voos')) {
        listarVoos();
        const btnPesquisarVoos = document.getElementById('btn-pesquisar-voos');
        if (btnPesquisarVoos) {
            btnPesquisarVoos.addEventListener('click', pesquisarVoos);
        }
    }

    // Inicializacao da listagem de reservas.
    if (document.getElementById('lista-reservas')) {
        listarReservas();
        const btnCheckIn = document.getElementById('btn-check-in');
        if (btnCheckIn) {
            btnCheckIn.addEventListener('click', async () => {
                const codigo = document.getElementById('checkin-codigo')?.value.trim();
                if (!codigo) {
                    mostrarMensagem('erro', 'Indique o codigo da reserva.');
                    return;
                }

                await realizarCheckIn(codigo);
            });
        }
    }

    // Inicializacao da listagem de voos para companhias.
    if (document.getElementById('lista-voos-companhia')) {
        listarVoosCompanhia();
        const btnPublicar = document.getElementById('btn-publicar-voo');
        if (btnPublicar) btnPublicar.addEventListener('click', publicarVoo);
        const btnFiltrar = document.getElementById('btn-filtrar');
        if (btnFiltrar) btnFiltrar.addEventListener('click', listarVoosCompanhia);
    }
});
