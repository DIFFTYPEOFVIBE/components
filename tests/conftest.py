from __future__ import annotations

import os

# Disable SQLAlchemy Cython extensions to avoid Python 3.14 pre-release bug in _cache_key_cy
os.environ["DISABLE_SQLALCHEMY_CEXT"] = "1"

try:
    from sqlalchemy.sql.cache_key import HasCacheKey

    _orig_generate_cache_key = HasCacheKey._generate_cache_key

    def _safe_generate_cache_key(self):
        try:
            return _orig_generate_cache_key(self)
        except TypeError:
            return None

    HasCacheKey._generate_cache_key = _safe_generate_cache_key
except Exception:
    pass


