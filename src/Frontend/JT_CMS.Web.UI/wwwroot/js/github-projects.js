(() => {
    "use strict";

    /* =====================================================
       CONFIGURAÇÕES
    ===================================================== */

    const CONFIG = {
        githubUser: "mrjalves",

        // Repositórios que devem aparecer primeiro.
        // Os nomes precisam corresponder ao nome real no GitHub.
        featuredRepositories: [
            "JT_CMS",
            "JT_Finance",
            "Agentes"
        ],

        repositoriesPerPage: 100,

        // Quantidade máxima de tecnologias por projeto.
        maxTechnologiesPerProject: 7,

        // Quantidade de projetos carregados simultaneamente.
        concurrency: 5,

        githubApi: "https://api.github.com"
    };


    /* =====================================================
       ELEMENTOS DA PÁGINA
    ===================================================== */

    let elements = {};

    function refreshElements() {
        elements = {
            grid: document.getElementById("github-project-grid"),
            filters: document.getElementById("projects-filters"),
            loading: document.getElementById("projects-loading"),
            error: document.getElementById("projects-error"),
            projectCount: document.getElementById("projects-count"),
            technologyCount: document.getElementById("technologies-count")
        };
        return Boolean(elements.grid);
    }


    /* =====================================================
       ESTADO
    ===================================================== */

    const state = {
        projects: [],
        activeFilter: "all",
        availableFilters: [],
        technologies: new Set(),
        loadingPromise: null
    };


    /* =====================================================
       CATÁLOGO DE TECNOLOGIAS
       
       As tecnologias só serão exibidas quando encontradas
       nos dados de linguagens, tópicos ou README.
    ===================================================== */

    const TECHNOLOGIES = [
        { name: ".NET", patterns: [".net", "dotnet", "asp.net", "aspnet"] },
        { name: "C#", patterns: ["c#", "csharp"] },
        { name: "VB.NET", patterns: ["vb.net", "visual basic"] },
        { name: "Python", patterns: ["python"] },
        { name: "JavaScript", patterns: ["javascript", "js"] },
        { name: "TypeScript", patterns: ["typescript"] },
        { name: "HTML", patterns: ["html"] },
        { name: "CSS", patterns: ["css"] },
        { name: "Blazor", patterns: ["blazor"] },
        { name: "ASP.NET Core", patterns: ["asp.net core", "aspnetcore"] },
        { name: "Entity Framework", patterns: ["entity framework", "entityframework", "ef core"] },
        { name: "WinForms", patterns: ["winforms", "windows forms"] },
        { name: "WPF", patterns: ["wpf"] },
        { name: "MAUI", patterns: [".net maui", "maui"] },
        { name: "React", patterns: ["react", "reactjs"] },
        { name: "Node.js", patterns: ["node.js", "nodejs"] },
        { name: "Angular", patterns: ["angular"] },
        { name: "Vue.js", patterns: ["vue.js", "vuejs"] },
        { name: "SQL Server", patterns: ["sql server", "mssql"] },
        { name: "MySQL", patterns: ["mysql"] },
        { name: "PostgreSQL", patterns: ["postgresql", "postgres"] },
        { name: "SQLite", patterns: ["sqlite"] },
        { name: "Firebase", patterns: ["firebase"] },
        { name: "Azure", patterns: ["azure"] },
        { name: "Docker", patterns: ["docker"] },
        { name: "REST API", patterns: ["rest api", "restful", "rest"] },
        { name: "SOAP", patterns: ["soap"] },
        { name: "LangChain", patterns: ["langchain"] },
        { name: "LangGraph", patterns: ["langgraph"] },
        { name: "LLM", patterns: ["llm", "large language model"] },
        { name: "OpenAI", patterns: ["openai", "gpt"] },
        { name: "Pandas", patterns: ["pandas"] },
        { name: "NumPy", patterns: ["numpy"] },
        { name: "FastAPI", patterns: ["fastapi"] },
        { name: "Flask", patterns: ["flask"] },
        { name: "Git", patterns: ["git"] },
        { name: "Power BI", patterns: ["power bi", "powerbi"] }
    ];


    /* =====================================================
       CATEGORIAS E ÍCONES
    ===================================================== */

    const CATEGORIES = {
        finance: {
            label: "Financeiro",
            icon: "bi-cash-stack",
            patterns: [
                "finance", "financeiro", "financial",
                "contabil", "despesa", "expense"
            ]
        },

        cms: {
            label: "CMS e Web",
            icon: "bi-window-stack",
            patterns: [
                "cms", "content management",
                "website", "site", "portal"
            ]
        },

        food: {
            label: "Comercial e Pedidos",
            icon: "bi-cart3",
            patterns: [
                "food", "pedido", "order",
                "restaurant", "delivery", "ecommerce"
            ]
        },

        inventory: {
            label: "Estoque e Gestão",
            icon: "bi-box-seam",
            patterns: [
                "estoque", "inventory",
                "stock", "warehouse"
            ]
        },

        analytics: {
            label: "Dados e BI",
            icon: "bi-bar-chart-line",
            patterns: [
                "bi", "analytics", "data",
                "dados", "dashboard", "relatorio"
            ]
        },

        ai: {
            label: "Inteligência Artificial",
            icon: "bi-robot",
            patterns: [
                "agente", "agent", "ai",
                "artificial intelligence", "inteligencia artificial",
                "llm", "langchain", "langgraph",
                "machine learning"
            ]
        },

        automation: {
            label: "Automação",
            icon: "bi-lightning-charge",
            patterns: [
                "automacao", "automation",
                "crawler", "scraper", "robot",
                "bot", "workflow"
            ]
        },

        api: {
            label: "APIs e Integrações",
            icon: "bi-braces",
            patterns: [
                "api", "integration", "integracao",
                "webservice", "web service"
            ]
        },

        mobile: {
            label: "Aplicações Mobile",
            icon: "bi-phone",
            patterns: [
                "mobile", "android", "ios",
                "maui", "app"
            ]
        },

        database: {
            label: "Banco de Dados",
            icon: "bi-database",
            patterns: [
                "database", "banco de dados",
                "sql", "db"
            ]
        },

        web: {
            label: "Desenvolvimento Web",
            icon: "bi-globe2",
            patterns: [
                "web", "frontend", "backend",
                "fullstack", "full stack"
            ]
        },

        software: {
            label: "Desenvolvimento de Software",
            icon: "bi-code-square",
            patterns: []
        }
    };


    /* =====================================================
       UTILITÁRIOS
    ===================================================== */

    function normalize(value) {
        return String(value || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();
    }


    function escapeHtml(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }


    function showLoading(show) {
        if (elements.loading) {
            elements.loading.hidden = !show;
        }
    }


    function showError(message) {
        showLoading(false);

        if (!elements.error) return;

        elements.error.hidden = false;

        const paragraph = elements.error.querySelector("p");

        if (paragraph) {
            paragraph.textContent = message;
        }
    }


    function getHeaders() {
        return {
            "Accept": "application/vnd.github+json"
        };
    }


    async function githubFetch(url) {
        const response = await fetch(url, {
            headers: getHeaders()
        });

        if (!response.ok) {
            const error = new Error(
                `GitHub retornou HTTP ${response.status}`
            );

            error.status = response.status;

            throw error;
        }

        return response.json();
    }


    /* =====================================================
       FILA DE EXECUÇÃO CONCORRENTE
    ===================================================== */

    async function mapWithConcurrency(items, limit, callback) {
        const results = new Array(items.length);
        let currentIndex = 0;

        async function worker() {
            while (true) {
                const index = currentIndex++;

                if (index >= items.length) return;

                try {
                    results[index] = await callback(items[index], index);
                } catch (error) {
                    console.warn(
                        "[Projects] Falha ao processar item:",
                        items[index]?.name,
                        error
                    );

                    results[index] = null;
                }
            }
        }

        const workers = Array.from(
            { length: Math.min(limit, items.length) },
            () => worker()
        );

        await Promise.all(workers);

        return results;
    }


    /* =====================================================
       BUSCAR REPOSITÓRIOS
    ===================================================== */

    async function getRepositories() {
        const url =
            `${CONFIG.githubApi}/users/${CONFIG.githubUser}/repos` +
            `?type=owner&sort=updated&direction=desc` +
            `&per_page=${CONFIG.repositoriesPerPage}`;

        const repositories = await githubFetch(url);

        return repositories
            .filter(repo =>
                !repo.fork &&
                !repo.private &&
                repo.owner.login.toLowerCase() ===
                    CONFIG.githubUser.toLowerCase()
            );
    }


    /* =====================================================
       BUSCAR README
    ===================================================== */

    async function getReadme(repository) {
        const url =
            `${CONFIG.githubApi}/repos/${CONFIG.githubUser}/` +
            `${encodeURIComponent(repository.name)}/readme`;

        try {
            const response = await fetch(url, {
                headers: {
                    ...getHeaders(),
                    "Accept": "application/vnd.github.raw+json"
                }
            });

            if (!response.ok) return null;

            const contentType = response.headers.get("content-type") || "";

            if (contentType.includes("application/json")) {
                const data = await response.json();

                if (data.content && data.encoding === "base64") {
                    return decodeBase64Utf8(data.content);
                }

                if (data.download_url) {
                    const raw = await fetch(data.download_url);

                    if (raw.ok) {
                        return raw.text();
                    }
                }

                return null;
            }

            return await response.text();

        } catch (error) {
            console.warn(
                `[Projects] README indisponível: ${repository.name}`,
                error
            );

            return null;
        }
    }


    function decodeBase64Utf8(value) {
        const binary = atob(value.replace(/\s/g, ""));

        const bytes = Uint8Array.from(
            binary,
            character => character.charCodeAt(0)
        );

        return new TextDecoder("utf-8").decode(bytes);
    }


    /* =====================================================
       BUSCAR LINGUAGENS
    ===================================================== */

    async function getRepositoryLanguages(repository) {
        const url =
            `${CONFIG.githubApi}/repos/${CONFIG.githubUser}/` +
            `${encodeURIComponent(repository.name)}/languages`;

        try {
            return await githubFetch(url);
        } catch (error) {
            console.warn(
                `[Projects] Linguagens indisponíveis: ${repository.name}`,
                error
            );

            return {};
        }
    }


    /* =====================================================
       PROCESSAR README
    ===================================================== */

    function removeMarkdownNoise(markdown) {
        return String(markdown || "")
            .replace(/^---[\s\S]*?---\s*/m, "")
            .replace(/<img[^>]*>/gi, " ")
            .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
            .replace(/^\s*\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)\s*$/gm, "")
            .replace(/```[\s\S]*?```/g, " ")
            .replace(/`([^`]+)`/g, "$1")
            .replace(/<[^>]+>/g, " ")
            .replace(/^\s*[-*_]{3,}\s*$/gm, " ")
            .replace(/\r/g, "");
    }


    function getReadmeDescription(markdown) {
        if (!markdown) {
            return "Este repositório ainda não possui uma apresentação disponível.";
        }

        let content = removeMarkdownNoise(markdown);

        const lines = content
            .split("\n")
            .map(line => line.trim())
            .filter(Boolean);

        const paragraphs = [];

        for (const line of lines) {
            // Ignora títulos, badges e listas.
            if (
                /^#{1,6}\s/.test(line) ||
                /^[-*+]\s/.test(line) ||
                /^\d+\.\s/.test(line) ||
                /^>\s/.test(line) ||
                /^\[.*\]\(.*\)$/.test(line)
            ) {
                continue;
            }

            const cleanLine = line
                .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
                .replace(/\*\*(.*?)\*\*/g, "$1")
                .replace(/\*(.*?)\*/g, "$1")
                .replace(/~~(.*?)~~/g, "$1")
                .trim();

            if (cleanLine.length > 35) {
                paragraphs.push(cleanLine);
            }

            if (paragraphs.join(" ").length >= 600) {
                break;
            }
        }

        let description = paragraphs.join(" ");

        if (!description) {
            description = "Consulte o README para conhecer os detalhes deste projeto.";
        }

        if (description.length > 650) {
            description = description.substring(0, 647).trim() + "...";
        }

        return description;
    }


    /* =====================================================
       IDENTIFICAR TECNOLOGIAS
    ===================================================== */

    function detectTechnologies(repository, languages, readme) {
        const technologies = new Set();

        // 1. Linguagens efetivamente identificadas pelo GitHub.
        Object.keys(languages || {}).forEach(language => {
            technologies.add(language);
        });

        // 2. Tópicos cadastrados no repositório.
        (repository.topics || []).forEach(topic => {
            const match = TECHNOLOGIES.find(technology =>
                technology.patterns.some(pattern =>
                    normalize(topic).includes(normalize(pattern))
                )
            );

            if (match) {
                technologies.add(match.name);
            }
        });

        // 3. Identificação por termos encontrados no README.
        const content = normalize(readme);

        TECHNOLOGIES.forEach(technology => {
            const found = technology.patterns.some(pattern => {
                const normalizedPattern = normalize(pattern);

                // Evita correspondências por substring em palavras maiores.
                const escaped = normalizedPattern.replace(
                    /[.*+?^${}()|[\]\\]/g,
                    "\\$&"
                );

                const expression = new RegExp(
                    `(^|[^a-z0-9])${escaped}($|[^a-z0-9])`,
                    "i"
                );

                return expression.test(content);
            });

            if (found) {
                technologies.add(technology.name);
            }
        });

        // Ordena priorizando as linguagens informadas pela API.
        const languageNames = Object.keys(languages || {});

        return Array.from(technologies)
            .sort((a, b) => {
                const aIsLanguage = languageNames.includes(a);
                const bIsLanguage = languageNames.includes(b);

                if (aIsLanguage && !bIsLanguage) return -1;
                if (!aIsLanguage && bIsLanguage) return 1;

                return a.localeCompare(b);
            })
            .slice(0, CONFIG.maxTechnologiesPerProject);
    }


    /* =====================================================
       IDENTIFICAR CATEGORIA E ÍCONE
    ===================================================== */

    function identifyCategory(repository, readme, technologies) {
        const searchableText = normalize([
            repository.name,
            repository.description,
            ...(repository.topics || []),
            readme,
            ...technologies
        ].join(" "));

        const priority = [
            "ai",
            "finance",
            "cms",
            "food",
            "inventory",
            "analytics",
            "automation",
            "mobile",
            "api",
            "database",
            "web"
        ];

        for (const categoryKey of priority) {
            const category = CATEGORIES[categoryKey];

            if (!category) continue;

            const matched = category.patterns.some(pattern =>
                searchableText.includes(normalize(pattern))
            );

            if (matched) {
                return {
                    key: categoryKey,
                    ...category
                };
            }
        }

        return {
            key: "software",
            ...CATEGORIES.software
        };
    }


    /* =====================================================
       MONTAR MODELO DO PROJETO
    ===================================================== */

    function buildProject(repository, readme, languages) {
        const technologies = detectTechnologies(
            repository,
            languages,
            readme
        );

        const category = identifyCategory(
            repository,
            readme,
            technologies
        );

        const featuredNames = CONFIG.featuredRepositories.map(normalize);

        const isFeatured = featuredNames.includes(
            normalize(repository.name)
        );

        return {
            id: repository.id,
            name: repository.name,
            title: repository.name
                .replace(/[-_]/g, " ")
                .replace(/\b\w/g, letter => letter.toUpperCase()),

            url: repository.html_url,
            updatedAt: repository.updated_at,
            description: getReadmeDescription(readme),
            readme,
            language: repository.language || "Não especificada",
            languages,
            topics: repository.topics || [],
            technologies,
            category,
            stars: repository.stargazers_count || 0,
            isFeatured
        };
    }


    /* =====================================================
       CRIAR TAGS DE TECNOLOGIA
    ===================================================== */

    function createTechnologyTags(technologies) {
        if (!technologies.length) {
            return `
                <div class="project-technologies">
                    <span class="technology-tag">
                        Tecnologia não identificada
                    </span>
                </div>
            `;
        }

        return `
            <div class="project-technologies">
                ${technologies.map(technology => `
                    <span class="technology-tag">
                        <i class="bi bi-tag"></i>
                        ${escapeHtml(technology)}
                    </span>
                `).join("")}
            </div>
        `;
    }


    /* =====================================================
       CRIAR CARD
    ===================================================== */

    function createProjectCard(project) {
        const article = document.createElement("article");

        article.className = "github-project-card";

        article.dataset.category = project.category.key;
        article.dataset.technologies =
            project.technologies.map(normalize).join("|");

        const featuredLabel = project.isFeatured
            ? `<span class="project-featured-label">
                   <i class="bi bi-star-fill"></i>
                   Destaque
               </span>`
            : "";

        article.innerHTML = `
            <div class="project-card-content">

                <div class="project-card-meta">

                    <span class="project-language">
                        <span class="project-language-dot"></span>
                        ${escapeHtml(project.language)}
                    </span>

                    <span class="project-stars">
                        <i class="bi bi-star-fill"></i>
                        ${project.stars}
                    </span>

                </div>

                <div class="project-card-icon">
                    <i class="bi ${escapeHtml(project.category.icon)}"></i>
                </div>

                ${featuredLabel}

                <h3>
                    ${escapeHtml(project.title)}
                </h3>

                <div class="project-category-label">
                    ${escapeHtml(project.category.label)}
                </div>

                <div class="project-readme">
                    <p>${escapeHtml(project.description)}</p>
                </div>

                ${createTechnologyTags(project.technologies)}

            </div>

            <div class="project-card-footer">

                <span>
                    <i class="bi bi-file-earmark-text"></i>
                    README.md
                </span>

                <a href="${escapeHtml(project.url)}"
                   target="_blank"
                   rel="noopener noreferrer">

                    Ver projeto
                    <i class="bi bi-arrow-up-right"></i>

                </a>

            </div>
        `;

        return article;
    }


    /* =====================================================
       FILTROS
    ===================================================== */

    function buildFilters(projects) {
        if (!elements.filters) return;

        const filters = new Map();

        filters.set("all", {
            label: "Todos"
        });

        // Categorias encontradas nos projetos.
        projects.forEach(project => {
            filters.set(project.category.key, {
                label: project.category.label
            });
        });

        // Tecnologias encontradas nos projetos.
        const technologies = new Set();

        projects.forEach(project => {
            project.technologies.forEach(technology => {
                technologies.add(technology);
            });
        });

        technologies.forEach(technology => {
            filters.set(`tech:${technology}`, {
                label: technology
            });
        });

        state.availableFilters = Array.from(filters.entries());

        elements.filters.innerHTML = "";

        state.availableFilters.forEach(([key, filter]) => {
            const button = document.createElement("button");

            button.type = "button";
            button.className =
                `project-filter ${key === state.activeFilter ? "active" : ""}`;

            button.dataset.filter = key;
            button.textContent = filter.label;

            button.addEventListener("click", () => {
                setActiveFilter(key);
            });

            elements.filters.appendChild(button);
        });
    }


    function setActiveFilter(filter) {
        state.activeFilter = filter;

        elements.filters
            ?.querySelectorAll(".project-filter")
            .forEach(button => {
                button.classList.toggle(
                    "active",
                    button.dataset.filter === filter
                );
            });

        renderProjects();
    }


    function matchesFilter(project, filter) {
        if (filter === "all") return true;

        if (filter.startsWith("tech:")) {
            const technology = filter.substring(5);

            return project.technologies.includes(technology);
        }

        return project.category.key === filter;
    }


    /* =====================================================
       RENDERIZAR PROJETOS
    ===================================================== */

    function renderProjects() {
        const filtered = state.projects.filter(project =>
            matchesFilter(project, state.activeFilter)
        );

        elements.grid.innerHTML = "";

        if (!filtered.length) {
            elements.grid.innerHTML = `
                <div class="projects-empty">
                    <i class="bi bi-search"></i>
                    <p>Nenhum projeto encontrado para este filtro.</p>
                </div>
            `;

            return;
        }

        const featured = filtered.filter(project => project.isFeatured);
        const others = filtered.filter(project => !project.isFeatured);

        // Se não houver destaque configurado, mostra todos
        // normalmente, sem deixar a seção vazia.
        if (!featured.length) {
            appendSection(
                "Todos os projetos",
                "Repositórios públicos próprios",
                filtered
            );

            return;
        }

        appendSection(
            "Projetos em destaque",
            "Projetos selecionados para apresentar meu trabalho.",
            featured
        );

        if (others.length) {
            appendSection(
                "Outros projetos",
                "Mais experimentações, estudos e soluções.",
                others
            );
        }
    }


    function appendSection(title, description, projects) {
        const heading = document.createElement("div");

        heading.className = "projects-group-heading";

        heading.innerHTML = `
            <h3>${escapeHtml(title)}</h3>
            <p>${escapeHtml(description)}</p>
        `;

        elements.grid.appendChild(heading);

        projects.forEach(project => {
            elements.grid.appendChild(
                createProjectCard(project)
            );
        });
    }


    /* =====================================================
       CONTADORES
    ===================================================== */

    function updateCounters() {
        if (elements.projectCount) {
            elements.projectCount.textContent =
                state.projects.length;
        }

        const technologies = new Set();

        state.projects.forEach(project => {
            project.technologies.forEach(technology => {
                technologies.add(technology);
            });
        });

        if (elements.technologyCount) {
            elements.technologyCount.textContent =
                technologies.size;
        }
    }


    /* =====================================================
       PROCESSAR TODOS OS PROJETOS
    ===================================================== */

    async function processRepository(repository) {
        const [readme, languages] = await Promise.all([
            getReadme(repository),
            getRepositoryLanguages(repository)
        ]);

        // Projetos sem README não entram no portfólio.
        if (!readme || !readme.trim()) {
            return null;
        }

        return buildProject(
            repository,
            readme,
            languages
        );
    }


    /* =====================================================
       INICIALIZAÇÃO
    ===================================================== */

    async function initialize() {
        if (!refreshElements()) return;
        if (elements.grid.dataset.initialized === "true") return;

        elements.grid.dataset.initialized = "true";

        try {
            showLoading(true);

            if (elements.error) {
                elements.error.hidden = true;
            }

            if (!state.projects.length) {
                if (!state.loadingPromise) {
                    state.loadingPromise = (async () => {
                        const repositories = await getRepositories();

                        const processed = await mapWithConcurrency(
                            repositories,
                            CONFIG.concurrency,
                            processRepository
                        );

                        state.projects = processed
                            .filter(Boolean)
                            .sort((a, b) => {
                                if (a.isFeatured && !b.isFeatured) return -1;
                                if (!a.isFeatured && b.isFeatured) return 1;

                                return new Date(b.updatedAt) -
                                       new Date(a.updatedAt);
                            });
                    })().finally(() => {
                        state.loadingPromise = null;
                    });
                }

                await state.loadingPromise;
            }

            if (!refreshElements()) return;

            if (!state.projects.length) {
                showLoading(false);

                elements.grid.innerHTML = `
                    <div class="projects-empty">
                        <i class="bi bi-folder2-open"></i>
                        <p>
                            Nenhum repositório público com README
                            foi encontrado.
                        </p>
                    </div>
                `;

                return;
            }

            buildFilters(state.projects);
            updateCounters();
            renderProjects();

            showLoading(false);

            console.info(
                `[Projects] ${state.projects.length} projetos carregados.`,
                state.projects
            );

        } catch (error) {
            console.error("[Projects] Erro ao carregar GitHub:", error);

            if (elements.grid) {
                delete elements.grid.dataset.initialized;
            }

            if (error.status === 403) {
                showError(
                    "O limite de consultas públicas do GitHub foi atingido. Tente novamente mais tarde."
                );
            } else {
                showError(
                    "Não foi possível consultar os repositórios públicos do GitHub."
                );
            }
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialize);
    } else {
        initialize();
    }

    document.addEventListener("JT_CMS:afterenhanced", initialize);

})();
