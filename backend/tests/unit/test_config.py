import pytest
from app.core.config import Settings
from pydantic import ValidationError


def make(**kw: object) -> Settings:
    return Settings(_env_file=None, **kw)  # type: ignore[arg-type]


def test_development_allows_missing_supabase() -> None:
    s = make(app_env="development")
    assert s.supabase_configured is False
    assert s.jwt_issuer is None


def test_production_requires_supabase_and_cors() -> None:
    with pytest.raises(ValidationError, match="missing required settings"):
        make(app_env="production")


def test_production_rejects_wildcard_cors() -> None:
    with pytest.raises(ValidationError, match="wildcard"):
        make(
            app_env="production",
            supabase_url="https://x.example",
            supabase_anon_key="k",
            supabase_jwt_jwks_url="https://x.example/jwks",
            cors_allowed_origins="*",
        )


def test_csv_parsing_and_issuer_derivation() -> None:
    s = make(
        cors_allowed_origins="http://a.test, http://b.test",
        supabase_url="https://p.example/",
        supabase_anon_key="k",
        supabase_jwt_jwks_url="https://p.example/jwks",
    )
    assert s.cors_allowed_origins == ["http://a.test", "http://b.test"]
    assert s.jwt_issuer == "https://p.example/auth/v1"
    assert s.rest_base_url == "https://p.example/rest/v1"


@pytest.mark.parametrize("algs", ["HS256", "none", "ES256,HS512"])
def test_symmetric_algorithms_rejected(algs: str) -> None:
    with pytest.raises(ValidationError, match="asymmetric"):
        make(supabase_jwt_algorithms=algs)


def test_invalid_timezone_and_language() -> None:
    with pytest.raises(ValidationError, match="timezone"):
        make(default_timezone="Mars/Olympus")
    with pytest.raises(ValidationError, match="SUPPORTED_LANGUAGES"):
        make(default_language="fr")


def test_blank_values_become_none() -> None:
    s = make(supabase_url="", supabase_anon_key=" ")
    assert s.supabase_url is None and s.supabase_anon_key is None


def test_secrets_not_in_repr() -> None:
    s = make(supabase_anon_key="super-secret-value")
    assert "super-secret-value" not in repr(s)
