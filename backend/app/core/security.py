"""Checks the login tokens (JWTs) that Supabase gives to signed-in users."""

import logging
from dataclasses import dataclass
from functools import lru_cache
from uuid import UUID

import jwt

from app.core.config import get_settings
from app.core.errors import NotAuthenticatedError, ServiceUnavailableError

logger = logging.getLogger(__name__)

# Only public-key algorithms. Accepting HS256 too would open the door to forged tokens.
ALGORITHMS = ["ES256", "RS256"]
AUDIENCE = "authenticated"
KEY_CACHE_SECONDS = 600
KEY_FETCH_TIMEOUT_SECONDS = 5
CLOCK_SKEW_SECONDS = 10


@dataclass(frozen=True)
class TokenUser:
    id: UUID
    email: str


class TokenVerifier:
    def __init__(self, supabase_url: str) -> None:
        self._issuer = f"{supabase_url}/auth/v1"
        self._keys = jwt.PyJWKClient(
            f"{self._issuer}/.well-known/jwks.json",
            lifespan=KEY_CACHE_SECONDS,
            timeout=KEY_FETCH_TIMEOUT_SECONDS,
        )

    def verify(self, token: str) -> TokenUser:
        try:
            key = self._keys.get_signing_key_from_jwt(token)
            claims = jwt.decode(
                token,
                key,
                algorithms=ALGORITHMS,
                audience=AUDIENCE,
                issuer=self._issuer,
                leeway=CLOCK_SKEW_SECONDS,
                options={"require": ["exp", "sub", "aud", "iss"]},
            )
            return TokenUser(id=UUID(claims["sub"]), email=claims.get("email") or "")
        except jwt.PyJWKClientConnectionError as error:
            logger.warning("Could not fetch the Supabase signing keys: %s", error)
            raise ServiceUnavailableError(
                "Login can't be checked right now. Try again in a minute."
            ) from error
        except (jwt.PyJWTError, ValueError) as error:
            # The reason is logged, but never the token itself.
            logger.info("Rejected a login token: %s", type(error).__name__)
            raise NotAuthenticatedError("Your session has ended. Sign in again.") from error


@lru_cache
def get_token_verifier() -> TokenVerifier:
    supabase_url = get_settings().supabase_url
    if not supabase_url:
        raise ServiceUnavailableError("Login isn't set up yet. Add the Supabase URL to .env.")
    return TokenVerifier(supabase_url)
