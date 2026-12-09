"""Question bank for the deterministic FakeProvider (used by tests and offline demos).

Each point is (label_pt, label_en, match_terms). Terms are accent-less lowercase substrings
separated by '|'; a point counts as covered when any term appears in the answer.
"""

Point = tuple[str, str, str]
Entry = tuple[str, str, list[Point]]  # (question_pt, question_en, points)

BANK: dict[str, list[Entry]] = {
    "python": [
        (
            "Como funciona o GIL em CPython e como você lidaria com uma carga CPU-bound versus I/O-bound?",
            "How does the GIL work in CPython, and how would you handle CPU-bound versus I/O-bound workloads?",
            [
                (
                    "o GIL permite uma thread executando bytecode por vez",
                    "the GIL allows one thread to run bytecode at a time",
                    "gil|global interpreter lock",
                ),
                (
                    "I/O-bound: threads ou asyncio",
                    "I/O-bound: threads or asyncio",
                    "asyncio|thread",
                ),
                (
                    "CPU-bound: multiprocessing ou extensões nativas",
                    "CPU-bound: multiprocessing or native extensions",
                    "multiprocessing|processo|process|numpy|c extension|extensao",
                ),
                (
                    "medir antes de otimizar (profiling)",
                    "measure before optimizing (profiling)",
                    "profil|medir|measure|benchmark",
                ),
            ],
        ),
        (
            "Explique a diferença entre listas, geradores e iteradores, e quando você usaria cada um.",
            "Explain the difference between lists, generators and iterators, and when you would use each.",
            [
                (
                    "listas materializam tudo em memória",
                    "lists materialize everything in memory",
                    "memoria|memory",
                ),
                (
                    "geradores são lazy e usam yield",
                    "generators are lazy and use yield",
                    "yield|lazy|preguic",
                ),
                (
                    "o protocolo de iteração (__iter__/__next__)",
                    "the iteration protocol (__iter__/__next__)",
                    "__iter__|__next__|protocolo|protocol",
                ),
                (
                    "pipelines de streaming para dados grandes",
                    "streaming pipelines for large data",
                    "stream|pipeline|grande|large",
                ),
            ],
        ),
        (
            "Como você estrutura e testa um projeto Python de médio porte? Fale de tipagem, dependências e testes.",
            "How do you structure and test a mid-sized Python project? Cover typing, dependencies and tests.",
            [
                (
                    "type hints e checagem estática (mypy/pyright)",
                    "type hints and static checking (mypy/pyright)",
                    "mypy|pyright|type hint|tipagem|typing",
                ),
                (
                    "ambientes isolados e lockfile",
                    "isolated environments and a lockfile",
                    "venv|poetry|uv|lock|virtualenv",
                ),
                (
                    "pytest com fixtures e mocks nas bordas",
                    "pytest with fixtures and mocks at the boundaries",
                    "pytest|fixture|mock",
                ),
                ("lint/format e CI", "lint/format and CI", "ruff|lint|ci|black"),
            ],
        ),
    ],
    "apis": [
        (
            "Como você desenharia a validação, o tratamento de erros e a versão de uma API REST em FastAPI?",
            "How would you design validation, error handling and versioning for a REST API in FastAPI?",
            [
                (
                    "modelos Pydantic para validar entrada e saída",
                    "Pydantic models to validate input and output",
                    "pydantic|schema|validac|validation",
                ),
                (
                    "códigos HTTP corretos e payload de erro padronizado",
                    "correct HTTP status codes and a standard error payload",
                    "status|http|422|404|erro padr|error payload",
                ),
                (
                    "versionamento (prefixo /v1 ou header)",
                    "versioning (/v1 prefix or header)",
                    "v1|versao|version",
                ),
                (
                    "injeção de dependências para auth e sessão",
                    "dependency injection for auth and sessions",
                    "depends|dependenc|injec",
                ),
            ],
        ),
        (
            "O que é idempotência numa API e como você a garantiria num endpoint de pagamento?",
            "What is idempotency in an API and how would you guarantee it on a payment endpoint?",
            [
                (
                    "repetir a mesma requisição produz o mesmo efeito",
                    "repeating the same request has the same effect",
                    "mesmo efeito|same effect|repet|retry|retent",
                ),
                (
                    "chave de idempotência enviada pelo cliente",
                    "client-supplied idempotency key",
                    "idempotency key|chave de idempot",
                ),
                (
                    "armazenar o resultado associado à chave",
                    "store the result tied to the key",
                    "armazen|store|persist|salv",
                ),
                (
                    "concorrência: constraint única ou lock",
                    "concurrency: unique constraint or lock",
                    "unique|unica|lock|concorr",
                ),
            ],
        ),
        (
            "Como você protegeria uma API pública contra abuso e como lidaria com autenticação?",
            "How would you protect a public API against abuse, and how would you handle authentication?",
            [
                (
                    "rate limiting por cliente",
                    "per-client rate limiting",
                    "rate limit|limite de taxa|throttl",
                ),
                (
                    "autenticação com tokens (JWT/OAuth2)",
                    "token authentication (JWT/OAuth2)",
                    "jwt|oauth|token",
                ),
                (
                    "autorização por recurso/escopo",
                    "per-resource/scope authorization",
                    "escopo|scope|autoriza|authoriz|rbac",
                ),
                (
                    "validação de entrada e logs de auditoria",
                    "input validation and audit logs",
                    "log|auditoria|audit|sanitiz",
                ),
            ],
        ),
    ],
    "sql": [
        (
            "Quando um índice ajuda e quando atrapalha? Como você investigaria uma consulta lenta?",
            "When does an index help and when does it hurt? How would you investigate a slow query?",
            [
                (
                    "índices aceleram leitura mas custam escrita e espaço",
                    "indexes speed up reads but cost writes and space",
                    "escrita|write|espaco|space",
                ),
                (
                    "EXPLAIN/EXPLAIN ANALYZE para ver o plano",
                    "EXPLAIN/EXPLAIN ANALYZE to see the plan",
                    "explain|plano|plan",
                ),
                (
                    "seletividade e índices compostos (ordem das colunas)",
                    "selectivity and composite indexes (column order)",
                    "seletiv|selectiv|composto|composite",
                ),
                (
                    "evitar full scan, funções na coluna e N+1",
                    "avoid full scans, functions on columns and N+1",
                    "full scan|seq scan|n+1|funcao|function",
                ),
            ],
        ),
        (
            "Explique níveis de isolamento de transação e um problema que cada um previne.",
            "Explain transaction isolation levels and a problem each one prevents.",
            [
                (
                    "read committed evita dirty reads",
                    "read committed prevents dirty reads",
                    "dirty|read committed",
                ),
                (
                    "repeatable read evita non-repeatable reads",
                    "repeatable read prevents non-repeatable reads",
                    "repeatable|non-repeatable",
                ),
                (
                    "serializable evita phantom reads e anomalias",
                    "serializable prevents phantom reads and anomalies",
                    "serializ|phantom|fantasma",
                ),
                (
                    "custo: concorrência versus consistência",
                    "cost: concurrency versus consistency",
                    "concorr|concurren|consist",
                ),
            ],
        ),
        (
            "Como você modelaria e migraria um esquema relacional em produção sem downtime?",
            "How would you model and migrate a relational schema in production without downtime?",
            [
                (
                    "normalização e chaves/constraints",
                    "normalization and keys/constraints",
                    "normaliz|chave|constraint|foreign key",
                ),
                (
                    "migrações versionadas (Alembic/Flyway)",
                    "versioned migrations (Alembic/Flyway)",
                    "alembic|flyway|migra",
                ),
                (
                    "expand/contract: mudanças compatíveis em etapas",
                    "expand/contract: backwards-compatible steps",
                    "expand|contract|compativel|backward|etapas|steps",
                ),
                (
                    "backfill em lotes e plano de rollback",
                    "batched backfill and a rollback plan",
                    "backfill|lote|batch|rollback",
                ),
            ],
        ),
    ],
    "system_design": [
        (
            "Projete um encurtador de URLs que atenda 10 mil leituras por segundo. Quais são os componentes e gargalos?",
            "Design a URL shortener that serves 10k reads per second. What are the components and bottlenecks?",
            [
                (
                    "geração de ID curto (base62/contador/hash)",
                    "short ID generation (base62/counter/hash)",
                    "base62|hash|contador|counter|id",
                ),
                ("cache para leituras quentes", "cache for hot reads", "cache|redis"),
                (
                    "leitura muito maior que escrita: réplicas",
                    "read-heavy workload: replicas",
                    "replica|read-heavy|leitura",
                ),
                (
                    "banco chave-valor e particionamento (sharding)",
                    "key-value store and partitioning (sharding)",
                    "shard|particion|partition|key-value|chave-valor",
                ),
            ],
        ),
        (
            "Como você tornaria um serviço resiliente a falhas de uma dependência externa lenta?",
            "How would you make a service resilient to a slow external dependency?",
            [
                ("timeouts explícitos", "explicit timeouts", "timeout"),
                (
                    "retries com backoff e jitter",
                    "retries with backoff and jitter",
                    "retry|backoff|jitter|retent",
                ),
                ("circuit breaker", "circuit breaker", "circuit"),
                (
                    "degradação graciosa e filas/bulkheads",
                    "graceful degradation and queues/bulkheads",
                    "fallback|degrada|fila|queue|bulkhead",
                ),
            ],
        ),
        (
            "Quando você escolheria uma fila de mensagens em vez de chamadas síncronas? Quais garantias e riscos?",
            "When would you choose a message queue over synchronous calls? What guarantees and risks?",
            [
                (
                    "desacoplamento e absorção de picos",
                    "decoupling and absorbing spikes",
                    "desacopl|decoupl|pico|spike|buffer",
                ),
                (
                    "entrega at-least-once exige consumidores idempotentes",
                    "at-least-once delivery requires idempotent consumers",
                    "at-least-once|idempot",
                ),
                (
                    "dead-letter queue e reprocessamento",
                    "dead-letter queue and reprocessing",
                    "dead|dlq|reprocess",
                ),
                (
                    "ordenação e observabilidade do atraso",
                    "ordering and observing lag",
                    "ordem|order|lag|atraso",
                ),
            ],
        ),
    ],
    "llm": [
        (
            "Como você construiria um sistema de RAG e mediria se ele está funcionando bem?",
            "How would you build a RAG system and measure whether it is working well?",
            [
                (
                    "chunking, embeddings e índice vetorial",
                    "chunking, embeddings and a vector index",
                    "chunk|embedding|vetor|vector",
                ),
                (
                    "recuperação híbrida e reranking",
                    "hybrid retrieval and reranking",
                    "hibrid|hybrid|rerank|bm25",
                ),
                (
                    "citar fontes e instruir o modelo a não inventar",
                    "cite sources and instruct the model not to guess",
                    "fonte|source|citac|citation|alucin|halluc",
                ),
                (
                    "avaliação: recall da recuperação e fidelidade da resposta",
                    "evaluation: retrieval recall and answer faithfulness",
                    "avalia|eval|recall|fidelidade|faithful|golden",
                ),
            ],
        ),
        (
            "Como você projetaria um agente que usa ferramentas (tool use) de forma confiável em produção?",
            "How would you design a tool-using agent that is reliable in production?",
            [
                (
                    "ferramentas com schema estrito e validação",
                    "tools with strict schemas and validation",
                    "schema|valida",
                ),
                (
                    "limites: máximo de passos, timeouts e orçamento",
                    "limits: max steps, timeouts and budget",
                    "limite|limit|max|orcamento|budget|timeout",
                ),
                (
                    "tratamento de erro devolvido ao modelo",
                    "tool errors fed back to the model",
                    "erro|error",
                ),
                (
                    "observabilidade/tracing e avaliações end-to-end",
                    "observability/tracing and end-to-end evals",
                    "trac|observab|log|eval|avalia",
                ),
            ],
        ),
        (
            "Como você reduz alucinações e garante saída estruturada de um LLM?",
            "How do you reduce hallucinations and guarantee structured output from an LLM?",
            [
                (
                    "saída estruturada com JSON schema e validação",
                    "structured output with JSON schema and validation",
                    "json|schema|pydantic|estrutur|structured",
                ),
                (
                    "fundamentar em contexto recuperado",
                    "ground answers in retrieved context",
                    "contexto|context|rag|ground|fundament",
                ),
                (
                    "retry/reparo quando a validação falha",
                    "retry/repair when validation fails",
                    "retry|repar|retent",
                ),
                (
                    "conjunto de avaliação para medir regressões",
                    "an eval set to catch regressions",
                    "eval|avalia|regress",
                ),
            ],
        ),
    ],
    "behavioral": [
        (
            "Conte sobre um projeto técnico que deu errado. O que você aprendeu e o que mudou depois?",
            "Tell me about a technical project that went wrong. What did you learn and what changed afterwards?",
            [
                (
                    "contexto e responsabilidade assumida",
                    "context and ownership taken",
                    "eu |i |responsab|ownership|assumi",
                ),
                (
                    "causa raiz, não apenas o sintoma",
                    "root cause, not just the symptom",
                    "causa|root|raiz",
                ),
                (
                    "ação concreta tomada",
                    "concrete action taken",
                    "implement|criei|created|mudei|changed|corrig|fixed",
                ),
                (
                    "resultado e aprendizado aplicado depois",
                    "result and learning applied later",
                    "aprend|learn|resultado|result",
                ),
            ],
        ),
        (
            "Descreva uma situação em que você discordou tecnicamente de alguém. Como resolveu?",
            "Describe a time you disagreed technically with someone. How did you resolve it?",
            [
                (
                    "entender o ponto de vista do outro",
                    "understanding the other person's view",
                    "entend|understand|ouvi|listen",
                ),
                (
                    "decidir com dados/protótipo",
                    "deciding with data/a prototype",
                    "dados|data|prototipo|prototype|benchmark",
                ),
                (
                    "critérios e trade-offs explícitos",
                    "explicit criteria and trade-offs",
                    "trade-off|criterio|criteria",
                ),
                (
                    "alinhar e seguir em frente (disagree and commit)",
                    "aligning and moving on (disagree and commit)",
                    "alinh|align|commit|consenso|consensus",
                ),
            ],
        ),
        (
            "Como você prioriza quando tem várias demandas urgentes e pouco tempo?",
            "How do you prioritize when you have several urgent demands and little time?",
            [
                (
                    "critério claro de impacto versus esforço",
                    "a clear impact versus effort criterion",
                    "impacto|impact|esforco|effort",
                ),
                (
                    "comunicar expectativas aos envolvidos",
                    "communicating expectations to stakeholders",
                    "comunic|communicat|stakeholder|envolvidos",
                ),
                (
                    "dizer não ou renegociar escopo",
                    "saying no or renegotiating scope",
                    "nao|no |escopo|scope|renegoc",
                ),
                (
                    "revisar prioridades quando o contexto muda",
                    "revisiting priorities as context changes",
                    "revis|revisit|muda|chang",
                ),
            ],
        ),
    ],
}

# Generic follow-ups used by the fake provider for PROBE / DEEPEN questions.
PROBE_TEMPLATE = {
    "pt-BR": 'Vamos voltar a um ponto: você não abordou "{focus}". Pode explicar isso com mais detalhe?',
    "en": 'Let\'s go back to one point: you did not cover "{focus}". Can you explain it in more detail?',
}
PROBE_FALLBACK_FOCUS = {"pt-BR": "o ponto principal da pergunta", "en": "the core of the question"}
DEEPEN_TEMPLATE = {
    "pt-BR": "Boa resposta. Agora aprofunde: o que muda se o volume crescer 100 vezes e como isso falharia em produção?",
    "en": "Good answer. Go deeper: what changes if the volume grows 100x, and how would it fail in production?",
}

# CV deep-dive.
CV_QUESTION = {
    "pt-BR": 'No seu currículo você escreve: "{claim}". Explique a arquitetura e as decisões por trás disso e como você mediu o resultado.',
    "en": 'Your CV says: "{claim}". Explain the architecture and the decisions behind it and how you measured the result.',
}
CV_POINTS: list[Point] = [
    (
        "descrever a arquitetura e os componentes",
        "describe the architecture and components",
        "arquitetura|architecture|componente|component|servico|service",
    ),
    (
        "justificar decisões e trade-offs",
        "justify decisions and trade-offs",
        "decis|decision|trade-off|escolh|chose|alternativ",
    ),
    (
        "explicar como o resultado foi medido",
        "explain how the result was measured",
        "medi|measur|metric|baseline|antes|before|benchmark",
    ),
    (
        "seu papel pessoal e o que faria diferente",
        "your personal role and what you would do differently",
        "eu |i |meu papel|my role|diferente|different",
    ),
]
