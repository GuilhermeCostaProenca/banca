"""Anthropic Claude provider using structured outputs validated with Pydantic."""

import logging
from typing import Any, TypeVar

import anthropic
from pydantic import BaseModel, ValidationError

from app.domain.rubric import Grade
from app.llm import prompts
from app.llm.base import (
    GeneratedQuestion,
    GradeRequest,
    LLMError,
    QuestionRequest,
    StudyPlan,
    StudyRequest,
)

log = logging.getLogger(__name__)
T = TypeVar("T", bound=BaseModel)

MAX_ATTEMPTS = 2


class ClaudeProvider:
    name = "claude"

    def __init__(self, api_key: str, model: str, client: Any | None = None, max_tokens: int = 4000):
        if client is None and not api_key:
            raise LLMError("ANTHROPIC_API_KEY is not set (use LLM_PROVIDER=fake to run offline)")
        self.client = client or anthropic.Anthropic(api_key=api_key)
        self.model = model
        self.max_tokens = max_tokens

    def _call(self, schema: type[T], system: str, user: str) -> T:
        """One structured call. Retries once if the output does not validate."""
        feedback = ""
        for attempt in range(1, MAX_ATTEMPTS + 1):
            try:
                response = self.client.messages.parse(
                    model=self.model,
                    max_tokens=self.max_tokens,
                    system=system,
                    messages=[{"role": "user", "content": user + feedback}],
                    output_format=schema,
                )
            except ValidationError as exc:
                feedback = f"\n\nYour previous output was invalid: {exc.errors()[:3]}. Fix it."
                log.warning("claude output failed validation (attempt %s)", attempt)
                continue
            except anthropic.APIError as exc:
                raise LLMError(f"Claude API error: {exc}") from exc
            parsed = getattr(response, "parsed_output", None)
            if isinstance(parsed, schema):
                return parsed
            if getattr(response, "stop_reason", None) == "refusal":
                raise LLMError("The model declined to answer this request")
            feedback = "\n\nYour previous output could not be parsed. Return only the JSON object."
        raise LLMError("The model did not return valid structured output")

    def generate_question(self, req: QuestionRequest) -> GeneratedQuestion:
        system, user = prompts.question_prompts(req)
        return self._call(GeneratedQuestion, system, user)

    def grade_answer(self, req: GradeRequest) -> Grade:
        return self._call(Grade, prompts.grade_system(req.config), prompts.grade_user(req))

    def study_plan(self, req: StudyRequest) -> StudyPlan:
        return self._call(StudyPlan, prompts.study_system(req.config), prompts.study_user(req))
