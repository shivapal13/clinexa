from celery import Celery
from app.core.config import settings

_redis_url = (settings.REDIS_URL or "").strip()
_use_redis = bool(_redis_url) and not _redis_url.startswith("memory://")

celery_app = Celery(
    "clinexa",
    broker=_redis_url if _use_redis else "memory://",
    backend=_redis_url if _use_redis else None,
    include=[
        "app.tasks.email_tasks",
        "app.tasks.reminder_tasks",
    ],
)

celery_app.conf.timezone = "Asia/Kolkata"
celery_app.conf.broker_connection_retry_on_startup = False
if _use_redis:
    celery_app.conf.broker_transport_options = {
        "socket_connect_timeout": 1.5,
        "socket_timeout": 1.5,
    }

celery_app.conf.beat_schedule = {
    "check-upcoming-appointments-every-minutes": {
        "task": "app.tasks.reminder_tasks.check_upcoming_appointments",
        "schedule": 60.0,
    },
}
