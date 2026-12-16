from urllib.parse import urlparse
from sqlalchemy.orm import sessionmaker, declarative_base
from sqlalchemy import create_engine
from app.core.config import settings

DATABASE_URL = settings.DATABASE_URL

# Render and older Heroku connection strings start with postgres://, which
# SQLAlchemy 1.4+ rejects. Normalize to postgresql://
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

_local_hosts = {"localhost", "host.docker.internal", "127.0.0.1", "db", "postgres"}

parsed = urlparse(DATABASE_URL)
hostname = (parsed.hostname or "").lower()
is_sqlite = DATABASE_URL.startswith("sqlite")
has_ssl_in_url = "sslmode=" in DATABASE_URL or "ssl=" in DATABASE_URL
is_local_or_docker = hostname in _local_hosts

if is_sqlite or has_ssl_in_url or is_local_or_docker:
    engine = create_engine(DATABASE_URL)
else:
    engine = create_engine(
        DATABASE_URL,
        connect_args={"sslmode": "require"},
    )

SessionLocal = sessionmaker(
    autoflush=False,
    autocommit=False,
    bind=engine,
)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
