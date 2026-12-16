import logging
from fastapi_mail import FastMail, MessageSchema, ConnectionConfig, MessageType
from app.core.config import settings

logger = logging.getLogger(__name__)


def _get_fast_mail() -> FastMail | None:
    if (
        not settings.MAIL_FROM
        or "@" not in settings.MAIL_FROM
        or not settings.MAIL_SERVER
    ):
        return None

    conf = ConnectionConfig(
        MAIL_USERNAME=settings.MAIL_USERNAME,
        MAIL_PASSWORD=settings.MAIL_PASSWORD,
        MAIL_FROM=settings.MAIL_FROM,
        MAIL_PORT=settings.MAIL_PORT,
        MAIL_SERVER=settings.MAIL_SERVER,
        MAIL_STARTTLS=settings.MAIL_STARTTLS,
        MAIL_SSL_TLS=settings.MAIL_SSL_TLS,
        USE_CREDENTIALS=bool(settings.MAIL_USERNAME and settings.MAIL_PASSWORD),
    )
    return FastMail(conf)


async def send_email(
    recipients: list[str],
    subject: str,
    body: str,
):
    fast_mail = _get_fast_mail()
    if fast_mail is None:
        logger.warning(
            "Skipping email '%s' because SMTP / MAIL_FROM settings are not configured",
            subject,
        )
        return

    message = MessageSchema(
        subject=subject,
        recipients=recipients,
        body=body,
        subtype=MessageType.html,
    )

    await fast_mail.send_message(message)
