import sys
from pathlib import Path

import environ

BASE_DIR = Path(__file__).resolve().parent.parent

sys.path.insert(0, str(BASE_DIR / "apps"))

env = environ.Env(
    DEBUG=(bool, True),
    SECRET_KEY=(str, "django-insecure-change-me-in-production"),
    ALLOWED_HOSTS=(list, ["*"]),
    DATABASE_URL=(str, f"sqlite:///{BASE_DIR / 'db.sqlite3'}"),
)

environ.Env.read_env(BASE_DIR / ".env")

SECRET_KEY = env("SECRET_KEY")
DEBUG = env.bool("DEBUG", default=False)
ALLOWED_HOSTS = env("ALLOWED_HOSTS")

# --- SSL / Proxy (Rule 1) ---
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

# --- Cookie isolation (ecosystem) ---
SESSION_COOKIE_NAME = "draw_sessionid"
CSRF_COOKIE_NAME = "draw_csrftoken"

# --- Authentication ---
AUTHENTICATION_BACKENDS = [
    "apps.core.auth_pkce.PKCEAuthenticationBackend",
    "django.contrib.auth.backends.ModelBackend",
]

LOGIN_REDIRECT_URL = "/"
LOGIN_REDIRECT_URL_FAILURE = "/"
LOGOUT_REDIRECT_URL = "/"
LOGIN_URL = "oidc_authentication_init"

# --- OIDC Relying Party (Secretless PKCE) ---
OIDC_RP_CLIENT_ID = env("OIDC_RP_CLIENT_ID", default="iyou-draw-satellite-client")
OIDC_RP_CLIENT_SECRET = None  # Secretless PKCE
OIDC_RP_SIGN_ALGO = "RS256"
IDP_BASE_PUBLIC_URL = env("IDP_BASE_PUBLIC_URL", default="https://iyou.me")

# Federated logout redirect & loop-safe prompt=none silent SSO defaults
IDP_LOGOUT_RETURN_URL = env.str("IDP_LOGOUT_RETURN_URL", default="/")
SSO_SILENT_ENABLED = env.bool("SSO_SILENT_ENABLED", default=True)
OIDC_OP_AUTHORIZATION_ENDPOINT = env(
    "OIDC_OP_AUTHORIZATION_ENDPOINT",
    default=f"{IDP_BASE_PUBLIC_URL}/openid/authorize/",
)
OIDC_OP_TOKEN_ENDPOINT = env(
    "OIDC_OP_TOKEN_ENDPOINT",
    default=f"{IDP_BASE_PUBLIC_URL}/openid/token/",
)
OIDC_OP_USER_ENDPOINT = env(
    "OIDC_OP_USER_ENDPOINT",
    default=f"{IDP_BASE_PUBLIC_URL}/openid/userinfo/",
)
OIDC_OP_JWKS_ENDPOINT = env(
    "OIDC_OP_JWKS_ENDPOINT",
    default=f"{IDP_BASE_PUBLIC_URL}/openid/jwks/",
)
OIDC_RP_SCOPES = "openid profile email"
OIDC_USE_PKCE = True
OIDC_PKCE_CODE_CHALLENGE_METHOD = "S256"
OIDC_USE_NONCE = False
OIDC_AUTHENTICATION_CALLBACK_URL = "oidc_authentication_callback"
OIDC_CREATE_USER = True
ADMIN_DID = env(
    "ADMIN_DID", default="did:key:z6MknA51zaT8CpPx3qvAoqHDiXpSZnp4EqpQnw8FKbnbR5YV"
)

# --- Sticker vault (iyou_baba satellite) ---
# The browser never talks to iyou_baba directly: it is reached server-side so the
# dev loopback address resolves on the host, CORS/PNA preflights are irrelevant,
# and the upstream schema is normalised (and escaped) exactly once.
default_baba_url = "http://127.0.0.1:8016" if DEBUG else "https://baba.iyou.me"
BABA_BASE_URL = env("BABA_BASE_URL", default=default_baba_url).rstrip("/")
BABA_TIMEOUT_SECONDS = env.float("BABA_TIMEOUT_SECONDS", default=3.0)
BABA_CACHE_SECONDS = env.int("BABA_CACHE_SECONDS", default=300)
# Drawers change less often than the canonical pack, so they get a shorter TTL.
BABA_DRAWER_CACHE_SECONDS = env.int("BABA_DRAWER_CACHE_SECONDS", default=60)

DATABASES = {"default": env.db("DATABASE_URL")}

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "core",
    "canvas",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "apps.core.auth_pkce.SilentSSOMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
                "core.context_processors.user_identity",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STATICFILES_DIRS = [BASE_DIR / "static"]

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
