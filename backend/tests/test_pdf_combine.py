from __future__ import annotations

import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))

from utils.pdf_parser import combine_policy_documents


def test_combine_policy_documents_adds_headers():
    combined = combine_policy_documents(
        [
            ("A.pdf", "Section one text."),
            ("B.pdf", "Section two text."),
        ]
    )
    assert "=== Document: A.pdf ===" in combined
    assert "=== Document: B.pdf ===" in combined
    assert "Section one text." in combined
    assert "Section two text." in combined
