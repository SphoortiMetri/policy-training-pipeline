from __future__ import annotations

from io import BytesIO

from pypdf import PdfReader


def extract_text_from_pdf(pdf_bytes: bytes) -> str:
    reader = PdfReader(BytesIO(pdf_bytes))
    pages: list[str] = []
    for page in reader.pages:
        text = page.extract_text()
        if text:
            pages.append(text)
    return "\n\n".join(pages)


def combine_policy_documents(sections: list[tuple[str, str]]) -> str:
    """Merge multiple PDF texts with document headers for the extractor."""
    parts: list[str] = []
    for file_name, text in sections:
        stripped = text.strip()
        if stripped:
            parts.append(f"=== Document: {file_name} ===\n\n{stripped}")
    return "\n\n".join(parts)
