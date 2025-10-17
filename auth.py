from flask import Blueprint, request, jsonify
from flask_login import login_user, logout_user, current_user, login_required
from models import db, User, LoginAttempt
from datetime import datetime, timedelta

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')

# Account lockout configuration
MAX_FAILED_ATTEMPTS = 5
LOCKOUT_DURATION_MINUTES = 15


def record_login_attempt(email, success, ip_address=None):
    """Record a login attempt for security auditing"""
    attempt = LoginAttempt(
        email=email,
        success=success,
        ip_address=ip_address
    )
    db.session.add(attempt)
    db.session.commit()


def handle_failed_login(user):
    """Handle failed login attempt and account lockout logic"""
    user.failed_login_attempts += 1

    if user.failed_login_attempts >= MAX_FAILED_ATTEMPTS:
        user.locked_until = datetime.utcnow() + timedelta(minutes=LOCKOUT_DURATION_MINUTES)
        db.session.commit()
        return True  # Account is now locked

    db.session.commit()
    return False  # Not locked yet


def reset_failed_attempts(user):
    """Reset failed login attempts on successful login"""
    user.failed_login_attempts = 0
    user.locked_until = None
    db.session.commit()


@auth_bp.route('/login', methods=['POST'])
def login():
    """Login endpoint"""
    data = request.get_json()

    if not data or 'email' not in data or 'password' not in data:
        return jsonify({'error': 'Email and password required'}), 400

    email = data['email']
    password = data['password']
    remember = data.get('remember', False)

    # Get client IP for logging
    ip_address = request.remote_addr

    # Find user
    user = User.query.filter_by(email=email).first()

    if not user:
        # Don't reveal whether user exists
        record_login_attempt(email, False, ip_address)
        return jsonify({'error': 'Invalid credentials'}), 401

    # Check if account is locked
    if user.is_locked():
        record_login_attempt(email, False, ip_address)
        minutes_left = int((user.locked_until - datetime.utcnow()).total_seconds() / 60)
        return jsonify({'error': f'Account locked. Try again in {minutes_left} minutes'}), 403

    # Check if account is active
    if not user.is_active:
        record_login_attempt(email, False, ip_address)
        return jsonify({'error': 'Account is inactive'}), 403

    # Verify password
    if not user.check_password(password):
        record_login_attempt(email, False, ip_address)

        # Handle failed attempt and check if now locked
        is_locked = handle_failed_login(user)

        if is_locked:
            return jsonify({'error': f'Account locked due to too many failed attempts. Try again in {LOCKOUT_DURATION_MINUTES} minutes'}), 403

        attempts_left = MAX_FAILED_ATTEMPTS - user.failed_login_attempts
        return jsonify({
            'error': 'Invalid credentials',
            'attempts_left': attempts_left
        }), 401

    # Successful login
    record_login_attempt(email, True, ip_address)
    reset_failed_attempts(user)

    # Update last login time
    user.last_login = datetime.utcnow()
    db.session.commit()

    # Log the user in
    login_user(user, remember=remember)

    return jsonify({
        'message': 'Login successful',
        'user': user.to_dict()
    }), 200


@auth_bp.route('/logout', methods=['POST'])
@login_required
def logout():
    """Logout endpoint"""
    logout_user()
    return jsonify({'message': 'Logout successful'}), 200


@auth_bp.route('/me', methods=['GET'])
@login_required
def get_current_user():
    """Get current user information"""
    return jsonify({
        'user': current_user.to_dict()
    }), 200
