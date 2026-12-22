/*
  INSTRUÇÕES GERAIS DE MANUTENÇÃO E ATUALIZAÇÃO
  Script geral de funcionalidades do site.
  As seções estão organizadas por blocos funcionais comentados.
*/

document.addEventListener("DOMContentLoaded", function () {

  /* ======================== MENU RESPONSIVO ======================== */
  const mobileNavToggle = document.querySelector(".mobile-nav-toggle");
  const mainNavigation = document.getElementById("main-navigation");
  const mobileQuery = window.matchMedia("(max-width: 700px)");

  function closeMobileNavigation() {
    if (!mobileNavToggle || !mainNavigation) return;
    mobileNavToggle.setAttribute("aria-expanded", "false");
    mainNavigation.classList.remove("is-open");
  }

  mobileNavToggle?.addEventListener("click", () => {
    if (!mainNavigation) return;
    const willOpen = mobileNavToggle.getAttribute("aria-expanded") !== "true";
    mobileNavToggle.setAttribute("aria-expanded", String(willOpen));
    mainNavigation.classList.toggle("is-open", willOpen);
  });

  mainNavigation?.querySelectorAll("a, button").forEach((item) => {
    item.addEventListener("click", closeMobileNavigation);
  });

  mobileQuery.addEventListener?.("change", (event) => {
    if (!event.matches) closeMobileNavigation();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && mainNavigation?.classList.contains("is-open")) {
      closeMobileNavigation();
      mobileNavToggle?.focus();
    }
  });

  const pageFooter = document.querySelector("footer");
  if (pageFooter && "IntersectionObserver" in window) {
    const footerObserver = new IntersectionObserver((entries) => {
      document.body.classList.toggle("mobile-footer-visible", entries.some((entry) => entry.isIntersecting));
    }, { threshold: 0.05 });
    footerObserver.observe(pageFooter);
  }

  /* No celular, o botão do WhatsApp se recolhe durante a leitura e reaparece ao rolar para cima. */
  if (document.querySelector(".whatsapp-button")) {
    let posicaoAnterior = window.scrollY;
    const recolher = (sim) => document.body.classList.toggle("whatsapp-recolhido", sim);
    recolher(true);
    window.addEventListener("scroll", () => {
      const posicao = window.scrollY;
      if (posicao < 300) recolher(true);
      else if (Math.abs(posicao - posicaoAnterior) < 8) return;
      else recolher(posicao > posicaoAnterior);
      posicaoAnterior = posicao;
    }, { passive: true });
  }

  /* ======================== NOVIDADES NA PÁGINA INICIAL ======================== */
  /* Mostra até dois itens recentes por órgão; sem dados, o bloco permanece oculto.
     Só entram órgãos cuja data é a da publicação: nos demais, a lista traz páginas permanentes
     com a data da coleta, que não são novidades. */
  const ORGAOS_COM_DATA_REAL = ["TCU", "STJ", "TCE-SP", "PNCP"];
  const PAGINA_PERMANENTE = /^(pesquisa d|lei n|boletim de jurisprudência \|)/i;
  const novidades = document.getElementById("novidades");

  if (novidades) {
    fetch(novidades.dataset.json, { cache: "no-store", credentials: "omit" })
      .then((res) => {
        if (!res.ok) throw new Error("Falha ao carregar novidades.");
        return res.json();
      })
      .then((links) => {
        const porOrgao = {};
        const recentes = links
          .filter((i) => i && ORGAOS_COM_DATA_REAL.includes(i.source) && typeof i.title === "string" &&
            !PAGINA_PERMANENTE.test(i.title.replace(`${i.source} - `, "")) &&
            /^https?:\/\//i.test(i.url) && /^\d{4}-\d{2}-\d{2}$/.test(i.published_at))
          .sort((a, b) => b.published_at.localeCompare(a.published_at))
          .filter((i) => (porOrgao[i.source] = (porOrgao[i.source] || 0) + 1) <= 2)
          .slice(0, 6);
        if (!recentes.length) return;

        const lista = novidades.querySelector(".novidades-lista");
        recentes.forEach((item) => {
          const li = document.createElement("li");
          const a = document.createElement("a");
          const meta = document.createElement("span");
          const orgao = document.createElement("strong");
          const data = document.createElement("time");
          const texto = document.createElement("span");
          const prefixo = `${item.source} - `;

          a.href = item.url;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          meta.className = "novidades-meta";
          orgao.textContent = item.source;
          data.dateTime = item.published_at;
          data.textContent = item.published_at.split("-").reverse().join("/");
          texto.className = "novidades-texto";
          texto.textContent = item.title.startsWith(prefixo) ? item.title.slice(prefixo.length) : item.title;

          meta.append(orgao, data);
          a.append(meta, texto);
          li.append(a);
          lista.append(li);
        });
        novidades.hidden = false;
      })
      .catch((err) => console.error(err));
  }


  /* ======================== VÍDEO INSTITUCIONAL (ARQUIVO LOCAL) ======================== */
  /* Exibição por play do usuário via <video>, sem autoplay e sem integração automática com YouTube */

  /* ======================== CARROSSEL ======================== */
  const track = document.querySelector(".carousel-track");
  const items = document.querySelectorAll(".carousel-item");
  const carouselContainer = document.querySelector(".carousel-container");

  if (track && !track.id) track.id = "carousel-track";

  items.forEach((el) => {
    el.addEventListener("dragstart", (e) => e.preventDefault());
  });

  const prevBtn = document.querySelector(".carousel-prev");
  const nextBtn = document.querySelector(".carousel-next");
  const dotsWrap = document.querySelector(".carousel-dots");

  const totalItems = items.length;
  let indexSlide = 0;
  let intervaloSlide;
  let isHovered = false;
  let lastStart = 0;
  const RESTART_GAP_MS = 300;

  const AUTO_INTERVAL_MS = 4000;
  const SLIDE_MIN_GAP_MS = 900;
  let lastMoveAt = 0;

  function atualizarTransform() {
    if (!track) return;
    track.style.transform = `translate3d(-${indexSlide * 100}%, 0, 0)`;

    if (dotsWrap && dotsWrap.children.length === totalItems) {
      [...dotsWrap.children].forEach((btn, i) => {
        if (i === indexSlide) btn.setAttribute("aria-current", "true");
        else btn.removeAttribute("aria-current");
      });
    }
  }

  function goToSlide(n, manual = false) {
    if (!totalItems) return;

    const now = Date.now();
    if (!manual && now - lastMoveAt < SLIDE_MIN_GAP_MS) return;
    lastMoveAt = now;

    indexSlide = ((n % totalItems) + totalItems) % totalItems;
    atualizarTransform();
  }

  function iniciarCarrossel() {
    if (!track || totalItems <= 1 || isHovered) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const now = Date.now();
    if (now - lastStart < RESTART_GAP_MS) return;
    lastStart = now;

    pararCarrossel();
    intervaloSlide = setInterval(() => {
      goToSlide(indexSlide + 1);
    }, AUTO_INTERVAL_MS);
  }

  function pararCarrossel() {
    if (intervaloSlide) {
      clearInterval(intervaloSlide);
      intervaloSlide = null;
    }
  }

  if (prevBtn) {
    prevBtn.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
    });
    prevBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      pararCarrossel();
      goToSlide(indexSlide - 1, true);

      if (!isHovered) {
        setTimeout(() => { if (!isHovered) iniciarCarrossel(); }, 3000);
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
    });
    nextBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      pararCarrossel();
      goToSlide(indexSlide + 1, true);

      if (!isHovered) {
        setTimeout(() => { if (!isHovered) iniciarCarrossel(); }, 3000);
      }
    });
  }

  if (dotsWrap && totalItems > 1) {
    dotsWrap.innerHTML = "";
    for (let i = 0; i < totalItems; i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", `Ir para o slide ${i + 1}`);
      b.setAttribute("aria-controls", "carousel-track");
      b.addEventListener("click", () => {
        pararCarrossel();
        goToSlide(i, true);

        if (!isHovered) {
          setTimeout(() => { if (!isHovered) iniciarCarrossel(); }, 3000);
        }
      });
      dotsWrap.appendChild(b);
    }
  }

  if (carouselContainer && track && totalItems > 0) {
    iniciarCarrossel();

    let swipe = {
      dragging: false,
      startX: 0,
      deltaX: 0,
      width: 0,
      threshold: 0
    };

    carouselContainer.addEventListener("pointerdown", (e) => {
      isHovered = true;
      pararCarrossel();

      swipe.dragging = true;
      swipe.startX = e.clientX;
      swipe.width = carouselContainer.clientWidth || 1;
      swipe.threshold = Math.max(40, swipe.width * 0.12);
      swipe.deltaX = 0;

      track.style.transition = "none";

      try { carouselContainer.setPointerCapture(e.pointerId); } catch (_) { }
    });

    carouselContainer.addEventListener("pointermove", (e) => {
      if (!swipe.dragging) return;

      swipe.deltaX = e.clientX - swipe.startX;
      const deltaPct = (swipe.deltaX / swipe.width) * 100;

      track.style.transform =
        `translate3d(calc(${-indexSlide * 100}% + ${deltaPct}%), 0, 0)`;
    });

    function finalizarSwipe(commit) {
      track.style.transition = "";

      if (commit && Math.abs(swipe.deltaX) > swipe.threshold) {
        if (swipe.deltaX < 0) {
          goToSlide(indexSlide + 1);
        } else {
          goToSlide(indexSlide - 1);
        }
      } else {
        atualizarTransform();
      }

      swipe.dragging = false;
      swipe.startX = 0;
      swipe.deltaX = 0;
      isHovered = false;
      iniciarCarrossel();
    }

    carouselContainer.addEventListener("pointerup", () => finalizarSwipe(true));
    carouselContainer.addEventListener("pointercancel", () => finalizarSwipe(false));
    carouselContainer.addEventListener("pointerleave", () => {
      if (swipe.dragging) finalizarSwipe(false);
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) pararCarrossel();
      else if (!isHovered) iniciarCarrossel();
    });

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;

        if (entry.isIntersecting) {
          if (!isHovered) iniciarCarrossel();
        } else {
          pararCarrossel();
        }
      }, { root: null, threshold: 0.25 });

      io.observe(carouselContainer);
    }
  }

  if (carouselContainer) {
    carouselContainer.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goToSlide(indexSlide - 1, true);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goToSlide(indexSlide + 1, true);
      }
    });
  }

  atualizarTransform();

  /* ======================== FORMULÁRIO → E-MAIL ======================== */
  /* O Make recebe a mensagem, envia ao e-mail do escritório e devolve o visitante ao site com o
     resultado (?contato=enviado ou ?contato=erro). O envio navega pela página porque a política de
     segurança do site (connect-src) não permite chamadas em segundo plano a esse endereço. */
  const ENDERECO_FORMULARIO = "https://hook.us2.make.com/m6fd94txldsal8f871rupdqfr9n2t3v6";
  const RASCUNHO_FORMULARIO = "contato-rascunho";
  const form = document.getElementById("contato-form");

  if (form) {
    const campos = ["nome", "email", "mensagem"].map((id) => document.getElementById(id));
    const [campoNome, campoEmail, campoMensagem] = campos;
    const aviso = document.getElementById("mensagem-sucesso");
    const botao = form.querySelector('button[type="submit"]');

    const exibirAviso = (texto, erro) => {
      aviso.classList.toggle("mensagem-erro", erro);
      aviso.style.display = "block";
      aviso.textContent = texto;
    };

    const guardarRascunho = () => {
      try {
        sessionStorage.setItem(RASCUNHO_FORMULARIO, JSON.stringify(campos.map((c) => c.value)));
      } catch (_) { /* sem armazenamento, só não há recuperação do texto */ }
    };

    const recuperarRascunho = () => {
      try {
        const valores = JSON.parse(sessionStorage.getItem(RASCUNHO_FORMULARIO) || "[]");
        campos.forEach((c, i) => { c.value = valores[i] || c.value; });
      } catch (_) { /* idem */ }
    };

    const apagarRascunho = () => {
      try { sessionStorage.removeItem(RASCUNHO_FORMULARIO); } catch (_) { /* idem */ }
    };

    const resultado = new URLSearchParams(window.location.search).get("contato");

    if (resultado === "enviado") {
      apagarRascunho();
      exibirAviso("Mensagem enviada com sucesso. O recebimento não caracteriza contratação nem início de atendimento jurídico.", false);
    } else if (resultado === "erro") {
      recuperarRascunho();
      apagarRascunho();
      exibirAviso("Não foi possível enviar a mensagem. Tente novamente ou ", true);
      const texto = ["Contato pelo site", campoNome.value && `Nome: ${campoNome.value}`, campoMensagem.value]
        .filter(Boolean)
        .join("\n");
      const link = document.createElement("a");
      link.href = `${form.action}?text=${encodeURIComponent(texto)}`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "envie pelo WhatsApp";
      aviso.append(link, ".");
    }

    if (resultado) {
      window.history.replaceState(null, "", `${window.location.pathname}#contato`);
      window.addEventListener("load", () => setTimeout(() => aviso.scrollIntoView({ block: "center" }), 100));
    }

    /* Ao voltar pelo navegador, o botão precisa estar liberado. */
    window.addEventListener("pageshow", () => { botao.disabled = false; botao.textContent = "Enviar"; });

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      const dados = {
        nome: campoNome.value.trim(),
        email: campoEmail.value.trim(),
        mensagem: campoMensagem.value.trim(),
        website: document.getElementById("website").value
      };

      if (!dados.nome || !dados.mensagem || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(dados.email)) {
        exibirAviso("Por favor, preencha o nome, um e-mail válido e a mensagem.", true);
        return;
      }

      guardarRascunho();
      botao.disabled = true;
      botao.textContent = "Enviando…";

      const envio = document.createElement("form");
      envio.method = "post";
      envio.action = ENDERECO_FORMULARIO;
      envio.acceptCharset = "UTF-8";
      envio.style.display = "none";
      Object.entries(dados).forEach(([nome, valor]) => {
        const campo = document.createElement("textarea");
        campo.name = nome;
        campo.value = valor;
        envio.append(campo);
      });
      document.body.append(envio);
      envio.submit();
    });
  }

  /* ======================== LISTAS DE LINKS — PUBLICAÇÕES JURÍDICAS (JSON) ======================== */
  const listaPublicacoesLegada = document.getElementById("links-publicacoes");
  const gruposPublicacoes = {
    TCU: document.getElementById("links-publicacoes-tcu"),
    STJ: document.getElementById("links-publicacoes-stj"),
    "TCE-SP": document.getElementById("links-publicacoes-tce-sp"),
    "TCE-MG": document.getElementById("links-publicacoes-tce-mg"),
    "TCE-SC": document.getElementById("links-publicacoes-tce-sc"),
    "TCE-PE": document.getElementById("links-publicacoes-tce-pe"),
    PNCP: document.getElementById("links-publicacoes-pncp"),
    "TCM-BA": document.getElementById("links-publicacoes-tcm-ba"),
    "TCM-GO": document.getElementById("links-publicacoes-tcm-go"),
    Manual: document.getElementById("links-publicacoes-manual")
  };

  const listasPublicacoes = Object.entries(gruposPublicacoes).filter(([, el]) => el);

  /* Pesquisa por palavras, sem distinguir acentos, maiúsculas nem singular e plural.
     O ponto de milhar também é ignorado: "1564" encontra "1.564". */
  const normalizarBusca = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/(\d)\.(?=\d{3}(?!\d))/g, "$1").toLowerCase();
  const termosDaBusca = (valor) => normalizarBusca(valor).split(/\s+/).filter(Boolean)
    .map((t) => (t.length > 4 ? t.replace(/(ao|oes|aos|aes|s)$/, "") : t));

  const ativarBuscaBiblioteca = () => {
    const caixa = document.getElementById("busca-biblioteca");
    if (!caixa) return;

    const campo = document.getElementById("busca-biblioteca-campo");
    const resultado = document.getElementById("busca-biblioteca-resultado");
    const blocos = [...document.querySelectorAll(".publicacoes-orgao")].map((bloco) => ({
      bloco,
      itens: [...bloco.querySelectorAll("li")].map((li) => ({
        li,
        texto: normalizarBusca(`${bloco.querySelector("h2").textContent} ${li.textContent}`)
      }))
    }));

    campo.addEventListener("input", () => {
      const termos = termosDaBusca(campo.value);
      let total = 0;
      blocos.forEach(({ bloco, itens }) => {
        let achados = 0;
        itens.forEach(({ li, texto }) => {
          li.hidden = !termos.every((t) => texto.includes(t));
          if (!li.hidden) achados += 1;
        });
        bloco.hidden = achados === 0;
        total += achados;
      });

      if (!termos.length) resultado.textContent = "";
      else if (!total) resultado.textContent = "Nada encontrado na biblioteca. Tente outra palavra ou pesquise em Consultas oficiais.";
      else resultado.textContent = total === 1 ? "1 documento encontrado." : `${total} documentos encontrados.`;
    });

    caixa.hidden = false;
  };

  ativarBuscaBiblioteca();

  const ativarBuscaPublicacoes = (visiveis, aplicarRolagem) => {
    const caixa = document.getElementById("busca-publicacoes");
    if (!caixa) return;

    const campo = document.getElementById("busca-publicacoes-campo");
    const resultado = document.getElementById("busca-publicacoes-resultado");
    const grupos = listasPublicacoes
      .map(([orgao, lista]) => ({ orgao, lista, bloco: lista.closest(".publicacoes-orgao") }))
      .filter(({ bloco }) => bloco && !bloco.hidden)
      .map((g) => ({
        ...g,
        itens: [...g.lista.children].map((li) => ({ li, texto: normalizarBusca(li.textContent) }))
      }));

    campo.addEventListener("input", () => {
      const termos = termosDaBusca(campo.value);
      let total = 0;

      grupos.forEach(({ orgao, lista, bloco, itens }) => {
        let achados = 0;
        itens.forEach(({ li, texto }) => {
          li.hidden = !termos.every((t) => texto.includes(t));
          if (!li.hidden) achados += 1;
        });
        total += achados;
        bloco.hidden = achados === 0;
        lista.scrollTop = 0;
        if (termos.length) {
          lista.style.maxHeight = "";
          lista.style.overflowY = "";
        } else {
          aplicarRolagem(lista, visiveis[orgao] || 10);
        }
      });

      if (!termos.length) resultado.textContent = "";
      else if (!total) resultado.textContent = "Nada encontrado na lista atual. Tente outra palavra ou pesquise nos sistemas em Consultas oficiais.";
      else resultado.textContent = total === 1 ? "1 publicação encontrada." : `${total} publicações encontradas.`;
    });

    caixa.hidden = false;
  };

  const existeModoPorOrgao = listasPublicacoes.length > 0;
  const existeModoLegado = !!listaPublicacoesLegada;

  if (existeModoPorOrgao || existeModoLegado) {
    const elementoBase = existeModoPorOrgao ? listasPublicacoes[0][1] : listaPublicacoesLegada;
    const jsonUrl = elementoBase.getAttribute("data-json") || "/links-publicacoes.json";
    const LIMITES_POR_ORGAO = {
      TCU: 10,
      STJ: 10,
      "TCE-SP": 10,
      "TCE-MG": 10,
      "TCE-SC": 10,
      "TCE-PE": 10,
      PNCP: 30,
      "TCM-BA": 10,
      "TCM-GO": 10,
      Manual: 10
    };
    const ITENS_VISIVEIS_POR_ORGAO = {
      TCU: 10,
      STJ: 10,
      "TCE-SP": 10,
      "TCE-MG": 10,
      "TCE-SC": 10,
      "TCE-PE": 10,
      PNCP: 10,
      "TCM-BA": 10,
      "TCM-GO": 10,
      Manual: 10
    };    

    const LIMITE_JSON_LEGADO = 30;
    const ITENS_VISIVEIS_LEGADO = 10;

    const limparLista = (listaEl) => {
      listaEl.innerHTML = "";
      listaEl.style.maxHeight = "";
      listaEl.style.overflowY = "";
      listaEl.style.paddingRight = "";
    };

    const renderizarMensagemPadrao = (listaEl) => {
      limparLista(listaEl);

      const li = document.createElement("li");
      li.textContent = "Links em atualização.";
      listaEl.appendChild(li);
    };

    const aplicarRolagemInterna = (listaEl, itensVisiveis) => {
      const itens = Array.from(listaEl.querySelectorAll("li"));

      if (itens.length <= itensVisiveis) {
        listaEl.style.maxHeight = "";
        listaEl.style.overflowY = "";
        listaEl.style.paddingRight = "";
        return;
      }

      let altura = 0;

      itens.slice(0, itensVisiveis).forEach((item) => {
        const estilos = window.getComputedStyle(item);
        const margemInferior = parseFloat(estilos.marginBottom) || 0;
        altura += item.offsetHeight + margemInferior;
      });

      listaEl.style.maxHeight = `${Math.ceil(altura)}px`;
      listaEl.style.overflowY = "auto";
      listaEl.style.paddingRight = "0.5rem";
    };
    const normalizarFonte = (valor) => {
      if (typeof valor !== "string") return "";

      const fonte = valor.trim().toUpperCase();
      if (fonte === "TCU") return "TCU";
      if (fonte === "STJ") return "STJ";
      if (fonte === "TCE-SP" || fonte === "TCESP" || fonte === "TCE SP") return "TCE-SP";
      if (fonte === "TCE-MG" || fonte === "TCEMG" || fonte === "TCE MG") return "TCE-MG";
      if (fonte === "TCE-SC" || fonte === "TCESC" || fonte === "TCE SC") return "TCE-SC";
      if (fonte === "TCE-PE" || fonte === "TCEPE" || fonte === "TCE PE") return "TCE-PE";
      if (fonte === "PNCP") return "PNCP";
      if (fonte === "TCM-BA" || fonte === "TCMBA" || fonte === "TCM BA") return "TCM-BA";
      if (fonte === "TCM-GO" || fonte === "TCMGO" || fonte === "TCM GO") return "TCM-GO";
      if (fonte === "MANUAL" || fonte === "LINKS PERMANENTES" || fonte === "PERMANENTE") return "Manual";

      return "";

    };

    const inferirFonte = (item) => {
      const fonteDireta = normalizarFonte(item && item.source);
      if (fonteDireta) return fonteDireta;

      const titulo = typeof item?.title === "string" ? item.title.trim().toUpperCase() : "";
      if (titulo.startsWith("TCU -")) return "TCU";
      if (titulo.startsWith("STJ -")) return "STJ";
      if (titulo.startsWith("TCE-SP -") || titulo.startsWith("TCESP -") || titulo.startsWith("TCE SP -")) return "TCE-SP";
      if (titulo.startsWith("TCE-MG -") || titulo.startsWith("TCEMG -") || titulo.startsWith("TCE MG -")) return "TCE-MG";
      if (titulo.startsWith("TCE-SC -") || titulo.startsWith("TCESC -") || titulo.startsWith("TCE SC -")) return "TCE-SC";
      if (titulo.startsWith("TCE-PE -") || titulo.startsWith("TCEPE -") || titulo.startsWith("TCE PE -")) return "TCE-PE";
      if (titulo.startsWith("PNCP -")) return "PNCP";
      if (titulo.startsWith("TCM-BA -") || titulo.startsWith("TCMBA -") || titulo.startsWith("TCM BA -")) return "TCM-BA";
      if (titulo.startsWith("TCM-GO -") || titulo.startsWith("TCMGO -") || titulo.startsWith("TCM GO -")) return "TCM-GO";
      if (titulo.startsWith("MANUAL -") || titulo.startsWith("LINKS PERMANENTES -")) return "Manual";

      return "";

    };

    const criarItemLista = (item) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      const titulo = item.title.trim();
      const url = item.url.trim();

      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = titulo;
      a.title = titulo;

      li.appendChild(a);
      return li;
    };

    fetch(jsonUrl, {
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer"
    })
      .then((res) => {
        if (!res.ok) throw new Error("Falha ao carregar JSON de links.");
        return res.json();
      })
      .then((links) => {
        if (!Array.isArray(links)) {
          throw new Error("JSON de links em formato inválido.");
        }

        const validos = links
          .filter((item) =>
            item &&
            typeof item === "object" &&
            typeof item.title === "string" &&
            item.title.trim() &&
            typeof item.url === "string" &&
            /^https?:\/\//i.test(item.url.trim())
          )
          .map((item) => ({
            ...item,
            source: inferirFonte(item)
          }));

        if (existeModoPorOrgao) {
          const agrupados = {
            TCU: [],
            STJ: [],
            "TCE-SP": [],
            "TCE-MG": [],
            "TCE-SC": [],
            "TCE-PE": [],
            PNCP: [],
            "TCM-BA": [],
            "TCM-GO": [],
            Manual: []
          };

          validos.forEach((item) => {
            if (!item.source) return;
            agrupados[item.source].push(item);
          });

          listasPublicacoes.forEach(([orgao, listaEl]) => {
            limparLista(listaEl);

            const limite = LIMITES_POR_ORGAO[orgao] || 10;
            const itensVisiveis = ITENS_VISIVEIS_POR_ORGAO[orgao] || 10;
            const itens = (agrupados[orgao] || []).slice(0, limite);

            const blocoOrgao = listaEl.closest(".publicacoes-orgao");
            if (blocoOrgao) blocoOrgao.hidden = itens.length === 0;

            if (itens.length === 0) {
              renderizarMensagemPadrao(listaEl);
              return;
            }

            itens.forEach((item) => {
              listaEl.appendChild(criarItemLista(item));
            });

            requestAnimationFrame(() => aplicarRolagemInterna(listaEl, itensVisiveis));
          });

          ativarBuscaPublicacoes(ITENS_VISIVEIS_POR_ORGAO, aplicarRolagemInterna);
        }

        if (existeModoLegado) {
          limparLista(listaPublicacoesLegada);

          const itensLegados = validos.slice(0, LIMITE_JSON_LEGADO);

          if (itensLegados.length === 0) {
            renderizarMensagemPadrao(listaPublicacoesLegada);
            return;
          }

          itensLegados.forEach((item) => {
            listaPublicacoesLegada.appendChild(criarItemLista(item));
          });

          requestAnimationFrame(() => aplicarRolagemInterna(listaPublicacoesLegada, ITENS_VISIVEIS_LEGADO));
        }
      })
      .catch((err) => {
        console.error(err);

        if (existeModoPorOrgao) {
          listasPublicacoes.forEach(([, listaEl]) => {
            renderizarMensagemPadrao(listaEl);
          });
        }

        if (existeModoLegado) {
          renderizarMensagemPadrao(listaPublicacoesLegada);
        }
      });
  }
  /* ======================== RODAPÉ — ANO AUTOMÁTICO ======================== */
  const anoEl = document.getElementById("ano");
  if (anoEl) anoEl.textContent = new Date().getFullYear();

});
