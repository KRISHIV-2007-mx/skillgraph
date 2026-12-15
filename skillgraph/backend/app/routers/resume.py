from typing import Any

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.auth import get_current_user
from app.models import ResumeUploadResponse
from app.services.gemini import parse_resume_with_ai
from app.services.resume_parser import extract_pdf_text

router = APIRouter(prefix="/api/resume", tags=["resume"])

MAX_PDF_BYTES = 5 * 1024 * 1024


@router.post("/upload", response_model=ResumeUploadResponse)
async def upload_resume(
    file: UploadFile = File(...),
    _user: dict[str, Any] = Depends(get_current_user),
) -> ResumeUploadResponse:
    filename = (file.filename or "").lower()
    content_type = (file.content_type or "").lower()
    if not filename.endswith(".pdf") and "pdf" not in content_type:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"error": {"code": "invalid_file", "message": "Please upload a PDF file."}},
        )

    raw = await file.read()
    if len(raw) > MAX_PDF_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail={"error": {"code": "file_too_large", "message": "Resume PDF must be 5 MB or smaller."}},
        )
    if not raw:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"error": {"code": "empty_file", "message": "Uploaded PDF is empty."}},
        )

    try:
        text = extract_pdf_text(raw)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"error": {"code": "unreadable_pdf", "message": "Could not read text from this PDF."}},
        )

    if not text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"error": {"code": "no_text", "message": "No selectable text found in PDF. Add skills manually instead."}},
        )

    parsed, source = parse_resume_with_ai(text)
    return ResumeUploadResponse(
        skills=parsed.skills,
        education=parsed.education,
        source=source,  # type: ignore[arg-type]
    )
