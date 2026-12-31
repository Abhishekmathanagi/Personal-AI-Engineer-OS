"""row level security

Hosts such as Supabase put a public API in front of the database. With row level security on and no
rules, that API can't read or change anything. This app connects as the owner of the tables, and
the owner isn't affected.

Revision ID: 0006
Revises: 0005
"""

import sqlalchemy as sa

from alembic import op

revision = "0006"
down_revision = "0005"
branch_labels = None
depends_on = None


def upgrade() -> None:
    _for_every_table("ENABLE")


def downgrade() -> None:
    _for_every_table("DISABLE")


def _for_every_table(action: str) -> None:
    connection = op.get_bind()
    for table in sa.inspect(connection).get_table_names():
        name = connection.dialect.identifier_preparer.quote(table)
        op.execute(f"ALTER TABLE {name} {action} ROW LEVEL SECURITY")
