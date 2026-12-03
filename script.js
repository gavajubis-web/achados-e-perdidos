
import {
    createClient
} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";


/* =========================================================
   CONFIGURAÇÃO DO SUPABASE
   ========================================================= */

const supabaseUrl =
    "https://hehvfgiinpskmhivboju.supabase.co";

const supabaseKey =
    "sb_publishable_Fvrqesmaq-tUImz0J1s8bg_neJymJpH";

const supabase = createClient(
    supabaseUrl,
    supabaseKey
);


/* =========================================================
   VARIÁVEIS
   ========================================================= */

let itens = [];
let itemSelecionado = null;
let solicitacoesAluno = [];
let usuarioAlunoId = null;


/* =========================================================
   NAVEGAÇÃO
   ========================================================= */

window.entrar = function () {
    window.location.href = "login.html";
};

window.irPerdidos = function () {
    window.location.href = "perdidos.html";
};

window.irEncontrados = function () {
    window.location.href = "encontrados.html";
};

window.voltar = function () {
    window.location.href = "menu.html";
};

window.voltarInicio = function () {
    window.location.href = "index.html";
};


/* =========================================================
   MENSAGENS
   ========================================================= */

function mostrarMensagem(
    titulo,
    mensagem,
    tipo = "sucesso"
) {
    const container =
        document.getElementById("toastContainer");

    if (!container) {
        alert(`${titulo}\n\n${mensagem}`);
        return;
    }

    const toast =
        document.createElement("div");

    toast.className =
        `toast ${tipo === "erro" ? "erro" : ""}`;

    toast.innerHTML = `
        <div>
            <strong>${escaparHTML(titulo)}</strong>
            <p>${escaparHTML(mensagem)}</p>
        </div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateX(20px)";

        setTimeout(() => {
            toast.remove();
        }, 250);
    }, 3500);
}


/* =========================================================
   AUTENTICAÇÃO E PERFIL
   ========================================================= */

async function obterPerfil() {
    const {
        data: { user },
        error: erroUsuario
    } = await supabase.auth.getUser();

    if (erroUsuario) {
        throw erroUsuario;
    }

    if (!user) {
        return null;
    }

    const {
        data: perfil,
        error
    } = await supabase
        .from("perfis")
        .select("id, tipo, status")
        .eq("id", user.id)
        .single();

    if (error) {
        throw error;
    }

    return {
        user,
        perfil
    };
}

window.obterPerfil = obterPerfil;


/* =========================================================
   LOGIN
   ========================================================= */

window.fazerLogin = async function (
    email,
    senha
) {
    try {
        const {
            error
        } = await supabase.auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password: senha
        });

        if (error) {
            throw error;
        }

        const dados = await obterPerfil();

        if (!dados || !dados.perfil) {
            await supabase.auth.signOut();

            throw new Error(
                "Não foi possível localizar seu perfil."
            );
        }

        const { perfil } = dados;

        if (perfil.status !== "aprovado") {
            await supabase.auth.signOut();

            if (perfil.status === "pendente") {
                throw new Error(
                    "Seu cadastro ainda aguarda aprovação da coordenação."
                );
            }

            throw new Error(
                "Seu acesso não está autorizado."
            );
        }

        if (perfil.tipo === "coordenacao") {
            window.location.href =
                "painel-coordenacao.html";

            return;
        }

        if (perfil.tipo === "aluno") {
            window.location.href =
                "menu.html";

            return;
        }

        await supabase.auth.signOut();

        throw new Error(
            "Tipo de usuário não reconhecido."
        );

    } catch (error) {
        console.error("Erro no login:", error);

        mostrarMensagem(
            "Não foi possível entrar",
            error.message || "Verifique seus dados.",
            "erro"
        );
    }
};


/* =========================================================
   CADASTRO DE ALUNO
   ========================================================= */

window.cadastrarAluno = async function (
    email,
    senha
) {
    try {
        const emailAluno =
            email.trim().toLowerCase();

        if (
            !emailAluno.endsWith(
                "@aluno.educacao.sp.gov.br"
            )
        ) {
            throw new Error(
                "Utilize seu e-mail institucional de aluno."
            );
        }

        if (!senha || senha.length < 8) {
            throw new Error(
                "A senha deve ter pelo menos 8 caracteres."
            );
        }

        const {
            data,
            error
        } = await supabase.auth.signUp({
            email: emailAluno,
            password: senha,
            options: {
                emailRedirectTo:
                    "https://gavajubis-web.github.io/achados-e-perdidos/"
            }
        });

        if (error) {
            throw error;
        }

        if (data.session) {
            await supabase.auth.signOut();
        }

        mostrarMensagem(
            "Cadastro realizado!",
            "Confira seu e-mail institucional para confirmar o cadastro. Depois, aguarde a aprovação da coordenação."
        );

    } catch (error) {
        console.error("Erro no cadastro:", error);

        mostrarMensagem(
            "Não foi possível cadastrar",
            error.message || "Tente novamente.",
            "erro"
        );
    }
};


/* =========================================================
   SAIR DA CONTA
   ========================================================= */

window.sair = async function () {
    const {
        error
    } = await supabase.auth.signOut();

    if (error) {
        mostrarMensagem(
            "Erro ao sair",
            error.message,
            "erro"
        );

        return;
    }

    window.location.href = "index.html";
};


/* =========================================================
   PREVIEW DA IMAGEM
   ========================================================= */

function configurarPreview() {
    const input =
        document.getElementById("imagem");

    const previewContainer =
        document.getElementById("previewContainer");

    const previewImagem =
        document.getElementById("previewImagem");

    if (
        !input ||
        !previewContainer ||
        !previewImagem
    ) {
        return;
    }

    input.addEventListener("change", () => {
        const file = input.files[0];

        if (!file) {
            previewContainer.classList.remove("ativo");
            return;
        }

        if (!file.type.startsWith("image/")) {
            mostrarMensagem(
                "Arquivo inválido",
                "Selecione uma imagem.",
                "erro"
            );

            input.value = "";
            previewContainer.classList.remove("ativo");
            return;
        }

        const url = URL.createObjectURL(file);

        previewImagem.src = url;
        previewContainer.classList.add("ativo");
    });
}


/* =========================================================
   SALVAR OBJETO
   ========================================================= */

async function salvarObjeto(event) {
    event.preventDefault();

    const objeto =
        document.getElementById("objeto");

    const local =
        document.getElementById("local");

    const imagem =
        document.getElementById("imagem");

    const botao =
        document.getElementById("btnSalvar");

    if (!objeto || !local || !imagem) {
        return;
    }

    const nomeObjeto = objeto.value.trim();
    const localEncontrado = local.value.trim();
    const imagemFile = imagem.files[0];

    if (!nomeObjeto) {
        mostrarMensagem(
            "Campo obrigatório",
            "Informe o nome do objeto.",
            "erro"
        );

        objeto.focus();
        return;
    }

    if (!localEncontrado) {
        mostrarMensagem(
            "Campo obrigatório",
            "Informe onde o objeto foi encontrado.",
            "erro"
        );

        local.focus();
        return;
    }

    if (!imagemFile) {
        mostrarMensagem(
            "Foto obrigatória",
            "Adicione uma foto do objeto.",
            "erro"
        );

        return;
    }

    const tamanhoMaximo = 5 * 1024 * 1024;

    if (imagemFile.size > tamanhoMaximo) {
        mostrarMensagem(
            "Imagem muito grande",
            "Escolha uma imagem de até 5 MB.",
            "erro"
        );

        return;
    }

    let textoOriginal = "";

    if (botao) {
        textoOriginal = botao.textContent;
        botao.disabled = true;
        botao.textContent = "Salvando...";
    }

    try {
        const nomeArquivo =
            `${Date.now()}-${Math.random()
                .toString(36)
                .substring(2)}-${imagemFile.name}`;

        const caminhoArquivo =
            `objetos/${nomeArquivo}`;

        const {
            error: erroUpload
        } = await supabase.storage
            .from("imagens")
            .upload(
                caminhoArquivo,
                imagemFile,
                {
                    contentType: imagemFile.type,
                    upsert: false
                }
            );

        if (erroUpload) {
            throw erroUpload;
        }

        const {
            data: urlData
        } = supabase.storage
            .from("imagens")
            .getPublicUrl(caminhoArquivo);

        const imagemUrl = urlData.publicUrl;

        const {
            error
        } = await supabase
            .from("itens")
            .insert([
                {
                    objeto: nomeObjeto,
                    local: localEncontrado,
                    imagem: imagemUrl
                }
            ]);

        if (error) {
            throw error;
        }

        mostrarMensagem(
            "Objeto cadastrado!",
            "O objeto foi registrado com sucesso."
        );

        const formulario =
            document.getElementById("formObjeto");

        if (formulario) {
            formulario.reset();
        }

        const preview =
            document.getElementById("previewContainer");

        if (preview) {
            preview.classList.remove("ativo");
        }

        setTimeout(() => {
            window.location.href = "perdidos.html";
        }, 1200);

    } catch (error) {
        console.error("Erro ao salvar objeto:", error);

        mostrarMensagem(
            "Não foi possível salvar",
            error.message ||
            "Ocorreu um erro ao cadastrar o objeto.",
            "erro"
        );

    } finally {
        if (botao) {
            botao.disabled = false;
            botao.textContent = textoOriginal;
        }
    }
}


/* =========================================================
   ESCAPAR TEXTO
   ========================================================= */

function escaparHTML(texto) {
    const div = document.createElement("div");

    div.textContent = texto ?? "";

    return div.innerHTML;
}


/* =========================================================
   CARREGAR OBJETOS E SOLICITAÇÕES DO ALUNO
   ========================================================= */

async function carregarItens() {
    const container =
        document.getElementById("lista");

    if (!container) {
        return;
    }

    try {
        const {
            data: { user },
            error: erroUsuario
        } = await supabase.auth.getUser();

        if (erroUsuario) {
            throw erroUsuario;
        }

        usuarioAlunoId = user ? user.id : null;
        solicitacoesAluno = [];

        if (usuarioAlunoId) {
            const {
                data: solicitacoes,
                error: erroSolicitacoes
            } = await supabase
                .from("solicitacoes")
                .select("item_id, status, created_at")
                .eq("aluno_id", usuarioAlunoId)
                .order("created_at", {
                    ascending: false
                });

            if (erroSolicitacoes) {
                throw erroSolicitacoes;
            }

            solicitacoesAluno = solicitacoes || [];
        }

        const {
            data,
            error
        } = await supabase
            .from("itens")
            .select("*")
            .eq("status", "disponivel")
            .order("id", {
                ascending: false
            });

        if (error) {
            throw error;
        }

        itens = data || [];

        renderizarItens(itens);

    } catch (error) {
        console.error("Erro ao carregar objetos:", error);

        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">⚠️</div>
                <h3>Não foi possível carregar</h3>
                <p>${escaparHTML(error.message)}</p>
                <br>
                <button id="btnTentarNovamente">
                    Tentar novamente
                </button>
            </div>
        `;

        const tentarNovamente =
            document.getElementById("btnTentarNovamente");

        if (tentarNovamente) {
            tentarNovamente.addEventListener(
                "click",
                carregarItens
            );
        }
    }
}


/* =========================================================
   RENDERIZAR OBJETOS
   ========================================================= */

function renderizarItens(lista) {
    const container =
        document.getElementById("lista");

    const resultadoInfo =
        document.getElementById("resultadoInfo");

    if (!container) {
        return;
    }

    if (resultadoInfo) {
        if (lista.length === 0) {
            resultadoInfo.textContent =
                "Nenhum objeto encontrado.";
        } else if (lista.length === 1) {
            resultadoInfo.textContent =
                "1 objeto encontrado";
        } else {
            resultadoInfo.textContent =
                `${lista.length} objetos encontrados`;
        }
    }

    if (lista.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📦</div>
                <h3>Nenhum objeto encontrado</h3>
                <p>
                    Ainda não há objetos disponíveis
                    ou sua pesquisa não encontrou resultados.
                </p>
            </div>
        `;

        return;
    }

    const grid = document.createElement("div");
    grid.className = "lista-itens";

    lista.forEach(item => {
        const card = document.createElement("article");
        card.className = "item";

        const imagem = escaparHTML(item.imagem);
        const objeto = escaparHTML(item.objeto);
        const local = escaparHTML(item.local);

        const solicitacao = solicitacoesAluno.find(
            s => String(s.item_id) === String(item.id)
        );

        let textoBotao = "Esse objeto é meu";
        let textoStatus = "";
        let classeStatus = "";
        let botaoDesativado = false;

        if (solicitacao?.status === "pendente") {
            textoBotao = "Aguardando aprovação";
            textoStatus =
                "Sua solicitação foi enviada para a coordenação.";
            classeStatus = "pendente";
            botaoDesativado = true;
        }

        if (solicitacao?.status === "aprovado") {
            textoBotao =
                "Aprovado! Retire na coordenação.";
            textoStatus =
                "Sua retirada foi aprovada.";
            classeStatus = "aprovado";
            botaoDesativado = true;
        }

        card.innerHTML = `
            <img
                class="item-imagem"
                src="${imagem}"
                alt="Foto de ${objeto}"
                loading="lazy"
            >

            <div class="item-conteudo">
                <h3>${objeto}</h3>

                <div class="item-local">
                    <span>📍</span>
                    <span>
                        Encontrado em: ${local}
                    </span>
                </div>

                <button class="btn-item"
                    ${botaoDesativado ? "disabled" : ""}>
                    ${textoBotao}
                </button>

                ${
                    textoStatus
                        ? `<p class="status-solicitacao">${textoStatus}</p>`
                        : ""
                }
            </div>
        `;

        const botao =
            card.querySelector(".btn-item");

        if (classeStatus === "pendente") {
            card.style.border = "2px solid #d97706";
            card.style.background = "#fff7ed";

            botao.style.background = "#d97706";
            botao.style.color = "#ffffff";
            botao.style.cursor = "not-allowed";
        }

        if (classeStatus === "aprovado") {
            card.style.border = "2px solid #2f5d50";

            botao.style.background = "#2f5d50";
            botao.style.color = "#ffffff";
            botao.style.cursor = "not-allowed";
        }

        if (!botaoDesativado) {
            botao.addEventListener("click", () => {
                abrirModal(item.id);
            });
        }

        grid.appendChild(card);
    });

    container.innerHTML = "";
    container.appendChild(grid);
}


/* =========================================================
   PESQUISA
   ========================================================= */

function configurarPesquisa() {
    const pesquisa =
        document.getElementById("pesquisa");

    if (!pesquisa) {
        return;
    }

    pesquisa.addEventListener("input", () => {
        const termo =
            pesquisa.value.trim().toLowerCase();

        if (!termo) {
            renderizarItens(itens);
            return;
        }

        const filtrados = itens.filter(item => {
            const objeto =
                String(item.objeto || "").toLowerCase();

            const local =
                String(item.local || "").toLowerCase();

            return (
                objeto.includes(termo) ||
                local.includes(termo)
            );
        });

        renderizarItens(filtrados);
    });
}


/* =========================================================
   MODAL
   ========================================================= */

function abrirModal(id) {
    const item = itens.find(
        objeto => String(objeto.id) === String(id)
    );

    if (!item) {
        return;
    }

    itemSelecionado = id;

    const modal =
        document.getElementById("modalConfirmacao");

    if (modal) {
        modal.classList.add("ativo");
    }
}


/* =========================================================
   FECHAR MODAL
   ========================================================= */

function fecharModal() {
    const modal =
        document.getElementById("modalConfirmacao");

    if (modal) {
        modal.classList.remove("ativo");
    }

    itemSelecionado = null;
}

window.fecharModal = fecharModal;


/* =========================================================
   SOLICITAR RETIRADA
   ========================================================= */

async function confirmarRetirada() {
    if (itemSelecionado === null) {
        return;
    }

    const botao =
        document.getElementById("btnConfirmar");

    if (botao) {
        botao.disabled = true;
        botao.textContent = "Processando...";
    }

    try {
        const dados = await obterPerfil();

        if (!dados) {
            throw new Error(
                "Entre na sua conta para solicitar a retirada."
            );
        }

        const { user, perfil } = dados;

        if (
            perfil.tipo !== "aluno" ||
            perfil.status !== "aprovado"
        ) {
            throw new Error(
                "Somente alunos aprovados podem solicitar a retirada."
            );
        }

        const idItem = itemSelecionado;

        const {
            data,
            error
        } = await supabase
            .from("solicitacoes")
            .insert({
                item_id: idItem,
                aluno_id: user.id,
                status: "pendente"
            })
            .select("item_id, status, created_at")
            .single();

        if (error) {
            if (error.code === "23505") {
                throw new Error(
                    "Você já possui uma solicitação para esse objeto."
                );
            }

            throw error;
        }

        solicitacoesAluno.unshift(data);

        fecharModal();

        const pesquisa =
            document.getElementById("pesquisa");

        const termo = pesquisa
            ? pesquisa.value.trim().toLowerCase()
            : "";

        const listaAtualizada = termo
            ? itens.filter(item =>
                String(item.objeto || "").toLowerCase().includes(termo) ||
                String(item.local || "").toLowerCase().includes(termo)
            )
            : itens;

        renderizarItens(listaAtualizada);

        mostrarMensagem(
            "Solicitação enviada!",
            "A coordenação recebeu sua solicitação. O objeto está aguardando aprovação."
        );

    } catch (error) {
        console.error(
            "Erro ao solicitar retirada:",
            error
        );

        mostrarMensagem(
            "Não foi possível solicitar",
            error.message || "Tente novamente.",
            "erro"
        );

    } finally {
        if (botao) {
            botao.disabled = false;
            botao.textContent = "Enviar solicitação";
        }
    }
}

window.confirmarRetirada = confirmarRetirada;


/* =========================================================
   DECISÃO DA COORDENAÇÃO
   ========================================================= */

window.decidirSolicitacao = async function (
    solicitacaoId,
    decisao
) {
    try {
        const dados = await obterPerfil();

        if (
            !dados ||
            dados.perfil.tipo !== "coordenacao" ||
            dados.perfil.status !== "aprovado"
        ) {
            throw new Error(
                "Apenas a coordenação pode analisar solicitações."
            );
        }

        if (
            !["aprovado", "recusado"].includes(decisao)
        ) {
            throw new Error("Decisão inválida.");
        }

        const {
            error
        } = await supabase.rpc(
            "decidir_solicitacao",
            {
                p_solicitacao_id: solicitacaoId,
                p_decisao: decisao
            }
        );

        if (error) {
            throw error;
        }

        mostrarMensagem(
            "Solicitação analisada!",
            decisao === "aprovado"
                ? "A retirada foi aprovada."
                : "A solicitação foi recusada."
        );

        await carregarItens();

        if (typeof window.carregarSolicitacoes === "function") {
            await window.carregarSolicitacoes();
        }

    } catch (error) {
        console.error(
            "Erro ao analisar solicitação:",
            error
        );

        mostrarMensagem(
            "Não foi possível concluir",
            error.message || "Tente novamente.",
            "erro"
        );
    }
};


/* =========================================================
   APROVAR OU RECUSAR CADASTRO DE ALUNO
   ========================================================= */

window.alterarStatusPerfil = async function (
    alunoId,
    novoStatus
) {
    try {
        const dados = await obterPerfil();

        if (
            !dados ||
            dados.perfil.tipo !== "coordenacao" ||
            dados.perfil.status !== "aprovado"
        ) {
            throw new Error(
                "Apenas a coordenação pode alterar cadastros."
            );
        }

        if (
            !["aprovado", "recusado"].includes(novoStatus)
        ) {
            throw new Error("Status inválido.");
        }

        const {
            error
        } = await supabase
            .from("perfis")
            .update({
                status: novoStatus
            })
            .eq("id", alunoId)
            .eq("tipo", "aluno");

        if (error) {
            throw error;
        }

        mostrarMensagem(
            "Cadastro atualizado!",
            novoStatus === "aprovado"
                ? "O aluno foi aprovado."
                : "O cadastro foi recusado."
        );

        if (typeof window.carregarPerfis === "function") {
            await window.carregarPerfis();
        }

    } catch (error) {
        console.error(
            "Erro ao alterar cadastro:",
            error
        );

        mostrarMensagem(
            "Não foi possível atualizar",
            error.message || "Tente novamente.",
            "erro"
        );
    }
};


/* =========================================================
   FECHAR MODAL CLICANDO FORA
   ========================================================= */

function configurarModal() {
    const modal =
        document.getElementById("modalConfirmacao");

    if (!modal) {
        return;
    }

    modal.addEventListener("click", event => {
        if (event.target === modal) {
            fecharModal();
        }
    });
}


/* =========================================================
   TECLA ESC
   ========================================================= */

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        fecharModal();
    }
});


/* =========================================================
   INICIALIZAÇÃO
   ========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    () => {
        configurarPreview();
        configurarPesquisa();
        configurarModal();

        const formulario =
            document.getElementById("formObjeto");

        if (formulario) {
            formulario.addEventListener(
                "submit",
                salvarObjeto
            );
        }

        carregarItens();
    }
);


/* =========================================================
   DISPONIBILIZAR FUNÇÕES
   ========================================================= */

window.carregarItens = carregarItens;
