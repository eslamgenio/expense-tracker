/**
 * Profile Page JavaScript
 * Handles profile viewing, editing, password change, and data export
 */

// Check authentication on page load
async function checkAuth() {
    try {
        const response = await fetch('/api/auth/me');
        if (!response.ok) {
            window.location.href = '/login';
            return null;
        }
        const data = await response.json();
        return data.user; // Extract user object from response
    } catch (error) {
        console.error('Auth check failed:', error);
        window.location.href = '/login';
        return null;
    }
}

// Load user profile
async function loadProfile() {
    try {
        const user = await checkAuth();
        if (!user) return;

        // Populate form fields
        document.getElementById('email').value = user.email;
        document.getElementById('display-name').value = user.display_name || '';
        document.getElementById('role').value = user.role;
        document.getElementById('created-at').value = new Date(user.created_at).toLocaleDateString();

        // Update user menu
        document.getElementById('user-display-name').textContent = user.display_name || user.email;

    } catch (error) {
        console.error('Failed to load profile:', error);
        showMessage('Failed to load profile', 'error');
    }
}

// Update profile
async function updateProfile(event) {
    event.preventDefault();

    const displayName = document.getElementById('display-name').value;

    try {
        const response = await fetch('/api/user/profile', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ display_name: displayName })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to update profile');
        }

        showMessage('Profile updated successfully', 'success');

        // Update user menu
        document.getElementById('user-display-name').textContent = displayName;

    } catch (error) {
        console.error('Failed to update profile:', error);
        showMessage(error.message, 'error');
    }
}

// Change password
async function changePassword(event) {
    event.preventDefault();

    const currentPassword = document.getElementById('current-password').value;
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    // Validate passwords match
    if (newPassword !== confirmPassword) {
        showMessage('New passwords do not match', 'error');
        return;
    }

    // Validate password length
    if (newPassword.length < 6) {
        showMessage('Password must be at least 6 characters', 'error');
        return;
    }

    try {
        const response = await fetch('/api/user/password', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                current_password: currentPassword,
                new_password: newPassword
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to change password');
        }

        showMessage('Password changed successfully', 'success');

        // Clear password fields
        document.getElementById('current-password').value = '';
        document.getElementById('new-password').value = '';
        document.getElementById('confirm-password').value = '';

    } catch (error) {
        console.error('Failed to change password:', error);
        showMessage(error.message, 'error');
    }
}

// Export all data
async function exportData() {
    try {
        const response = await fetch('/api/user/export');

        if (!response.ok) {
            throw new Error('Failed to export data');
        }

        // Get filename from response headers or use default
        const disposition = response.headers.get('Content-Disposition');
        let filename = 'expense_tracker_data.zip';
        if (disposition && disposition.includes('filename=')) {
            filename = disposition.split('filename=')[1].replace(/"/g, '');
        }

        // Download the file
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        showMessage('Data exported successfully', 'success');

    } catch (error) {
        console.error('Failed to export data:', error);
        showMessage(error.message, 'error');
    }
}

// Logout
async function logout() {
    try {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/login';
    } catch (error) {
        console.error('Logout failed:', error);
        window.location.href = '/login';
    }
}

// Show message
function showMessage(message, type) {
    const messageDiv = document.getElementById('message');
    messageDiv.textContent = message;
    messageDiv.className = `message ${type}`;
    messageDiv.style.display = 'block';

    setTimeout(() => {
        messageDiv.style.display = 'none';
    }, 5000);
}

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
    loadProfile();

    document.getElementById('profile-form').addEventListener('submit', updateProfile);
    document.getElementById('password-form').addEventListener('submit', changePassword);
    document.getElementById('export-data-btn').addEventListener('click', exportData);
    document.getElementById('logout-link').addEventListener('click', (e) => {
        e.preventDefault();
        logout();
    });
});
