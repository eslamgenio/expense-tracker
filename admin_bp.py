from flask import Blueprint, request, jsonify
from flask_login import login_required, current_user
from models import db, User, LoginAttempt
from decorators import admin_required
from datetime import datetime

admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')

@admin_bp.route('/users', methods=['GET'])
@login_required
@admin_required
def get_users():
    """Get all users (admin only)"""
    search = request.args.get('search', '').lower()
    role_filter = request.args.get('role')
    status_filter = request.args.get('status')

    query = User.query

    # Apply filters
    if search:
        query = query.filter(
            db.or_(
                User.email.ilike(f'%{search}%'),
                User.display_name.ilike(f'%{search}%')
            )
        )

    if role_filter:
        query = query.filter_by(role=role_filter)

    if status_filter == 'active':
        query = query.filter_by(is_active=True)
    elif status_filter == 'inactive':
        query = query.filter_by(is_active=False)

    users = query.order_by(User.created_at.desc()).all()
    return jsonify([user.to_dict() for user in users])


@admin_bp.route('/users/<int:user_id>', methods=['GET'])
@login_required
@admin_required
def get_user(user_id):
    """Get specific user details (admin only)"""
    user = User.query.get_or_404(user_id)
    return jsonify(user.to_dict())


@admin_bp.route('/users', methods=['POST'])
@login_required
@admin_required
def create_user():
    """Create new user (admin only)"""
    data = request.get_json()

    # Validate required fields
    if not data or 'email' not in data or 'password' not in data:
        return jsonify({'error': 'Email and password required'}), 400

    # Check if user already exists
    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'User with this email already exists'}), 400

    try:
        user = User(
            email=data['email'],
            display_name=data.get('display_name', ''),
            role=data.get('role', 'user'),
            is_active=data.get('is_active', True)
        )
        user.set_password(data['password'])

        db.session.add(user)
        db.session.commit()

        return jsonify(user.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400


@admin_bp.route('/users/<int:user_id>', methods=['PUT'])
@login_required
@admin_required
def update_user(user_id):
    """Update user details (admin only)"""
    user = User.query.get_or_404(user_id)
    data = request.get_json()

    try:
        # Update allowed fields
        if 'display_name' in data:
            user.display_name = data['display_name']

        if 'role' in data:
            user.role = data['role']

        if 'is_active' in data:
            user.is_active = data['is_active']

        # Clear failed attempts and lockout if reactivating
        if data.get('is_active') and not user.is_active:
            user.failed_login_attempts = 0
            user.locked_until = None

        user.updated_at = datetime.utcnow()
        db.session.commit()

        return jsonify(user.to_dict())
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400


@admin_bp.route('/users/<int:user_id>/password', methods=['PUT'])
@login_required
@admin_required
def reset_user_password(user_id):
    """Reset user password (admin only)"""
    user = User.query.get_or_404(user_id)
    data = request.get_json()

    if not data or 'password' not in data:
        return jsonify({'error': 'Password required'}), 400

    try:
        user.set_password(data['password'])
        user.failed_login_attempts = 0
        user.locked_until = None
        user.updated_at = datetime.utcnow()

        db.session.commit()

        return jsonify({'message': 'Password reset successfully'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400


@admin_bp.route('/users/<int:user_id>', methods=['DELETE'])
@login_required
@admin_required
def delete_user(user_id):
    """Delete user (admin only)"""
    # Prevent self-deletion
    if user_id == current_user.id:
        return jsonify({'error': 'Cannot delete your own account'}), 400

    user = User.query.get_or_404(user_id)

    try:
        db.session.delete(user)
        db.session.commit()

        return jsonify({'message': 'User deleted successfully'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400


@admin_bp.route('/stats', methods=['GET'])
@login_required
@admin_required
def get_admin_stats():
    """Get system statistics (admin only)"""
    total_users = User.query.count()
    active_users = User.query.filter_by(is_active=True).count()
    admin_users = User.query.filter_by(role='admin').count()

    # Recent login attempts (last 24 hours)
    from datetime import timedelta
    yesterday = datetime.utcnow() - timedelta(days=1)
    recent_attempts = LoginAttempt.query.filter(
        LoginAttempt.attempted_at >= yesterday
    ).count()

    failed_attempts = LoginAttempt.query.filter(
        LoginAttempt.attempted_at >= yesterday,
        LoginAttempt.success == False
    ).count()

    locked_users = User.query.filter(
        User.locked_until != None,
        User.locked_until > datetime.utcnow()
    ).count()

    return jsonify({
        'total_users': total_users,
        'active_users': active_users,
        'admin_users': admin_users,
        'inactive_users': total_users - active_users,
        'recent_login_attempts': recent_attempts,
        'failed_login_attempts': failed_attempts,
        'locked_users': locked_users
    })
