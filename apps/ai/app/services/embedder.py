import hashlib
import re
from typing import List
import numpy as np
from app.config import settings

class EmbedderService:
    def __init__(self):
        self._model = None
        self.model_name = settings.MODEL_NAME
        self.dim = settings.EMBEDDING_DIM

    def _get_model(self):
        if self._model is None:
            try:
                from sentence_transformers import SentenceTransformer
                self._model = SentenceTransformer(self.model_name)
            except Exception as e:
                print(f"[EmbedderService] Notice: Loading fallback tokenizer: {e}")
                self._model = "FALLBACK"
        return self._model

    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        if not texts:
            return []

        model = self._get_model()
        if model != "FALLBACK":
            embeddings = model.encode(texts, normalize_embeddings=True)
            return embeddings.tolist()

        # Deterministic hashing-trick fallback (words + character 4-grams) for offline use.
        # Python's built-in hash() is salted per process, so md5 is used to keep
        # vectors stable across restarts and identical to what was stored earlier.
        return [self._hash_embed(t) for t in texts]

    def _hash_embed(self, text: str) -> List[float]:
        vec = np.zeros(self.dim)
        words = re.findall(r"[a-z0-9]+", text.lower())
        if not words:
            vec[0] = 1.0
            return vec.tolist()
        for w in words:
            self._add(vec, w, 1.5 if len(w) > 4 else 1.0)
            padded = f"#{w}#"
            for i in range(len(padded) - 3):
                self._add(vec, "g:" + padded[i:i + 4], 0.35)
        norm = np.linalg.norm(vec) or 1.0
        return (vec / norm).tolist()

    def _add(self, vec: np.ndarray, token: str, weight: float) -> None:
        h = int(hashlib.md5(token.encode("utf-8")).hexdigest()[:8], 16)
        vec[h % self.dim] += weight if (h >> 3) % 2 == 0 else -weight

    @property
    def using_fallback(self) -> bool:
        return self._get_model() == "FALLBACK"

embedder_service = EmbedderService()
