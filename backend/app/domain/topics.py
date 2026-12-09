"""Static catalog: roles, levels, topics and languages the interview can be configured with."""

from enum import StrEnum


class Role(StrEnum):
    AI_ENGINEER = "ai_engineer"
    BACKEND = "backend"
    FULLSTACK = "fullstack"
    SOFTWARE_ENGINEER = "software_engineer"


class Level(StrEnum):
    JUNIOR = "junior"
    MID = "mid"
    SENIOR = "senior"


class Language(StrEnum):
    PT_BR = "pt-BR"
    EN = "en"


class Topic(StrEnum):
    PYTHON = "python"
    APIS = "apis"
    SQL = "sql"
    SYSTEM_DESIGN = "system_design"
    LLM = "llm"
    BEHAVIORAL = "behavioral"
    CV = "cv"  # only used when the candidate pastes a CV ("my CV mode")


# Topics the user can pick on the setup screen (CV is enabled by pasting a CV instead).
SELECTABLE_TOPICS: tuple[Topic, ...] = (
    Topic.PYTHON,
    Topic.APIS,
    Topic.SQL,
    Topic.SYSTEM_DESIGN,
    Topic.LLM,
    Topic.BEHAVIORAL,
)

TOPIC_LABELS: dict[Topic, dict[str, str]] = {
    Topic.PYTHON: {"pt-BR": "Python", "en": "Python"},
    Topic.APIS: {"pt-BR": "APIs / FastAPI", "en": "APIs / FastAPI"},
    Topic.SQL: {"pt-BR": "SQL e bancos de dados", "en": "SQL & databases"},
    Topic.SYSTEM_DESIGN: {"pt-BR": "System design", "en": "System design"},
    Topic.LLM: {"pt-BR": "LLMs / RAG / agentes", "en": "LLMs / RAG / agents"},
    Topic.BEHAVIORAL: {"pt-BR": "Comportamental", "en": "Behavioral"},
    Topic.CV: {"pt-BR": "Meu currículo", "en": "My CV"},
}

ROLE_LABELS: dict[Role, dict[str, str]] = {
    Role.AI_ENGINEER: {"pt-BR": "Engenheiro(a) de IA", "en": "AI Engineer"},
    Role.BACKEND: {"pt-BR": "Backend", "en": "Backend"},
    Role.FULLSTACK: {"pt-BR": "Full-stack", "en": "Full-stack"},
    Role.SOFTWARE_ENGINEER: {"pt-BR": "Engenheiro(a) de Software", "en": "Software Engineer"},
}

LEVEL_LABELS: dict[Level, dict[str, str]] = {
    Level.JUNIOR: {"pt-BR": "Júnior", "en": "Junior"},
    Level.MID: {"pt-BR": "Pleno", "en": "Mid-level"},
    Level.SENIOR: {"pt-BR": "Sênior", "en": "Senior"},
}
