import re
from io import BytesIO

from pypdf import PdfReader

from app.models import ExtractedSkill, ResumeParsePayload
from app.services.skills_engine import engine


def extract_pdf_text(pdf_bytes: bytes) -> str:
    reader = PdfReader(BytesIO(pdf_bytes))
    chunks: list[str] = []
    for page in reader.pages:
        text = page.extract_text() or ""
        if text.strip():
            chunks.append(text)
    return "\n".join(chunks).strip()


def fallback_parse_resume(text: str) -> ResumeParsePayload:
    """Deterministic keyword & context extraction when Gemini is disabled or offline."""
    lowered = text.lower()
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    extracted: list[ExtractedSkill] = []

    for skill in engine.list_skills():
        terms = [skill["name"], skill["id"].replace("_", " "), *skill.get("aliases", [])]
        matched_line = ""
        hits = 0
        for term in terms:
            pattern = r"\b" + re.escape(term.lower()) + r"\b"
            matches = re.findall(pattern, lowered)
            if matches:
                hits += len(matches)
                if not matched_line:
                    for ln in lines:
                        if re.search(pattern, ln.lower()):
                            matched_line = ln
                            break
        if hits > 0:
            evidence_words = matched_line.split()[:14]
            evidence = " ".join(evidence_words) if evidence_words else f"Mentioned {skill['name']} in resume"
            # Estimate level heuristically from frequency and context keywords
            level = 45
            if any(k in matched_line.lower() for k in ("built", "project", "developed", "implemented", "deployed")):
                level = 70
            elif any(k in matched_line.lower() for k in ("intern", "work", "experience", "certified", "led")):
                level = 80
            elif hits >= 2:
                level = 60
            extracted.append(
                ExtractedSkill(
                    name=skill["name"],
                    level=level,
                    evidence=evidence,
                )
            )

    education = ""
    for ln in lines:
        if any(deg in ln.lower() for deg in ("b.e", "b.tech", "bachelor", "b.sc", "m.tech", "computer science", "university", "college")):
            education = ln[:120]
            break

    return ResumeParsePayload(skills=extracted, education=education)
