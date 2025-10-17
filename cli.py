import click
from flask.cli import with_appcontext
from models import db, User


@click.command('create-admin')
@click.option('--email', prompt=True, help='Admin email address')
@click.option('--password', prompt=True, hide_input=True, confirmation_prompt=True, help='Admin password')
@click.option('--name', prompt='Display name', help='Admin display name')
@with_appcontext
def create_admin(email, password, name):
    """Create a new admin user"""
    # Check if user already exists
    existing_user = User.query.filter_by(email=email).first()
    if existing_user:
        click.echo(f'Error: User with email {email} already exists')
        return

    # Create admin user
    user = User(
        email=email,
        display_name=name,
        role='admin',
        is_active=True
    )
    user.set_password(password)

    db.session.add(user)
    db.session.commit()

    click.echo(f'✓ Admin user created successfully: {email}')


@click.command('reset-password')
@click.option('--email', prompt=True, help='User email address')
@click.option('--password', prompt=True, hide_input=True, confirmation_prompt=True, help='New password')
@with_appcontext
def reset_password(email, password):
    """Reset a user's password"""
    user = User.query.filter_by(email=email).first()

    if not user:
        click.echo(f'Error: User with email {email} not found')
        return

    user.set_password(password)
    user.failed_login_attempts = 0
    user.locked_until = None

    db.session.commit()

    click.echo(f'✓ Password reset successfully for: {email}')


@click.command('list-users')
@with_appcontext
def list_users():
    """List all users"""
    users = User.query.all()

    if not users:
        click.echo('No users found')
        return

    click.echo('\nUsers:')
    click.echo('-' * 80)
    click.echo(f'{"ID":<5} {"Email":<30} {"Name":<20} {"Role":<10} {"Active":<10}')
    click.echo('-' * 80)

    for user in users:
        active_status = '✓' if user.is_active else '✗'
        click.echo(f'{user.id:<5} {user.email:<30} {user.display_name or "-":<20} {user.role:<10} {active_status:<10}')

    click.echo(f'\nTotal users: {len(users)}')


@click.command('activate-user')
@click.option('--email', prompt=True, help='User email address')
@with_appcontext
def activate_user(email):
    """Activate a user account (unlock and enable)"""
    user = User.query.filter_by(email=email).first()

    if not user:
        click.echo(f'Error: User with email {email} not found')
        return

    user.is_active = True
    user.failed_login_attempts = 0
    user.locked_until = None

    db.session.commit()

    click.echo(f'✓ User activated successfully: {email}')


def register_commands(app):
    """Register CLI commands with the Flask app"""
    app.cli.add_command(create_admin)
    app.cli.add_command(reset_password)
    app.cli.add_command(list_users)
    app.cli.add_command(activate_user)
