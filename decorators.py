from functools import wraps
from flask import jsonify
from flask_login import current_user


def admin_required(f):
    """
    Decorator to require admin role for a route.
    Must be used after @login_required decorator.
    """
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if not current_user.is_authenticated:
            return jsonify({'error': 'Authentication required'}), 401

        if not current_user.is_admin():
            return jsonify({'error': 'Admin privileges required'}), 403

        return f(*args, **kwargs)
    return decorated_function
