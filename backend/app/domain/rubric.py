"""The fixed grading rubric and the structured grade the grader must return.

The same Pydantic models are used as the JSON schema sent to the LLM and as the
validator of whatever comes back, so a malformed grade can never reach the database.
"""

from enum import StrEnum

from pydantic import BaseModel, Field


class Criterion(StrEnum):
    CORRECTNESS = "correctness"
    DEPTH = "depth"
    CLARITY = "clarity"
    COMMUNICATION = "communication"


# Relative weight of each criterion in the per-answer score (sums to 1.0).
WEIGHTS: dict[Criterion, float] = {
    Criterion.CORRECTNESS: 0.40,
    Criterion.DEPTH: 0.25,
    Criterion.CLARITY: 0.20,
    Criterion.COMMUNICATION: 0.15,
}

MAX_SCORE = 4

# Descriptions are sent to the model (grader prompt) and shown in the UI help.
SCALE_DESCRIPTION = (
    "0 = absent or wrong, 1 = major gaps, 2 = partially correct, "
    "3 = good with minor gaps, 4 = excellent for the target level"
)
CRITERION_DESCRIPTIONS: dict[Criterion, str] = {
    Criterion.CORRECTNESS: "Are the technical claims accurate and relevant to the question?",
    Criterion.DEPTH: "Does the answer go beyond definitions: trade-offs, edge cases, real examples?",
    Criterion.CLARITY: "Is the answer well structured and easy to follow?",
    Criterion.COMMUNICATION: "Concise, confident, adequate vocabulary for an interview setting?",
}


class CriterionScores(BaseModel):
    correctness: int = Field(ge=0, le=MAX_SCORE)
    depth: int = Field(ge=0, le=MAX_SCORE)
    clarity: int = Field(ge=0, le=MAX_SCORE)
    communication: int = Field(ge=0, le=MAX_SCORE)

    def as_dict(self) -> dict[Criterion, int]:
        return {c: getattr(self, c.value) for c in Criterion}


class Grade(BaseModel):
    """Structured grade for one answer."""

    scores: CriterionScores
    justification: str = Field(description="2-3 sentences explaining the scores.")
    missing: list[str] = Field(
        description="Key points a strong answer would include that were absent (max 4)."
    )
    model_answer: str = Field(description="A concise model answer (4-8 sentences).")

    @property
    def percent(self) -> float:
        total = sum(WEIGHTS[c] * s for c, s in self.scores.as_dict().items())
        return round(total / MAX_SCORE * 100, 1)
