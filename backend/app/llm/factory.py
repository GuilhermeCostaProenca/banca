from app.config import Settings
from app.llm.base import LLMError, LLMProvider
from app.llm.claude import ClaudeProvider
from app.llm.fake import FakeProvider


def build_provider(settings: Settings) -> LLMProvider:
    name = settings.llm_provider.lower()
    if name == "fake":
        return FakeProvider()
    if name == "claude":
        return ClaudeProvider(settings.anthropic_api_key, settings.anthropic_model)
    raise LLMError(f"Unknown LLM_PROVIDER '{settings.llm_provider}' (use 'fake' or 'claude')")
