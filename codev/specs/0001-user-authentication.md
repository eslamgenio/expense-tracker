# Specification: User Authentication and User Management

## Metadata
- **ID**: 0001-user-authentication
- **Status**: approved
- **Created**: 2025-10-17
- **Approved**: 2025-10-17

## Clarifying Questions Asked
**Q: What authentication method should we use?**
A: Email + password authentication (traditional approach, no external dependencies)

**Q: Should users self-register or admin-controlled?**
A: Admin-controlled - only admins can create new user accounts (no self-registration)

**Q: How should data be isolated?**
A: Each user should have their own private expenses, budgets, and recurring expenses

**Q: What user information should we store?**
A: Email (required for login), display name, role (admin/user), created date, and basic account settings

**Q: Should we have password recovery?**
A: Admin can reset user passwords (no email-based recovery needed)

**Q: What security features?**
A: Account lockout after failed attempts, "Remember Me" option, password hashing with bcrypt (no email verification)

**Q: What account management features?**
A: Users can change their own password, update their profile. Admins can manage all users.

**Q: Do we need admin capabilities?**
A: Yes - admin role with user management UI (create, edit, delete users, reset passwords)

## Problem Statement
The current Expense Tracker application has no user authentication system. All users share the same database, which means:
- No privacy - anyone accessing the application can see everyone's expenses
- No multi-user support - the app can only be used by one person or requires trust among all users
- No personalization - no user-specific settings or preferences
- No data security - no way to restrict access to financial data

This makes the application unsuitable for:
- Deployment as a public web service
- Use by multiple family members with separate finances
- Any scenario requiring data privacy and security

## Current State
- Single SQLite database with Expense, Budget, and RecurringExpense tables
- No User model or authentication
- No login/logout functionality
- No session management
- No access control on API endpoints
- All data is globally accessible to anyone with access to the application
- Frontend has no user registration or login pages

## Desired State
A fully functional multi-user expense tracker where:
- Admins can create new user accounts with email/password
- Users must log in to access the application
- Each user sees only their own expenses, budgets, and recurring expenses
- Users can manage their profile and change their password
- Admins can manage all users (create, edit, delete, reset passwords)
- Passwords are securely hashed and stored
- Sessions are managed securely with optional "Remember Me"
- Failed login attempts are tracked and accounts locked after threshold
- Role-based access control (admin vs regular user)

## Stakeholders
- **Primary Users**: Individual users tracking personal expenses
- **Secondary Users**: Future family/shared account users (out of scope for this spec)
- **Technical Team**: Development and maintenance team
- **Business Owners**: Product owner deciding feature priority

## Success Criteria
- [ ] Admins can create new user accounts with email and password
- [ ] Admins can edit user information and reset passwords
- [ ] Admins can delete user accounts (cascade deletes all related data)
- [ ] Users can log in with email/password credentials
- [ ] Users can log out and sessions are properly terminated
- [ ] Each user sees only their own expenses, budgets, and recurring expenses
- [ ] Admins can view user list and manage all users
- [ ] Passwords are hashed using bcrypt with appropriate salt rounds
- [ ] Users can change their own password when logged in
- [ ] Users can update their own profile information
- [ ] Account lockout after 5 failed login attempts within 15 minutes
- [ ] "Remember Me" functionality extends session duration
- [ ] Role-based access control enforced (admin-only endpoints protected)
- [ ] All API endpoints require authentication (except login)
- [ ] All tests pass with >90% coverage
- [ ] No security vulnerabilities in authentication flow
- [ ] Documentation updated with authentication setup instructions

## Constraints
### Technical Constraints
- Must use Flask framework (existing stack)
- Must use SQLAlchemy ORM (existing stack)
- Must maintain compatibility with existing SQLite database
- Frontend uses vanilla JavaScript (no framework changes)
- No external authentication services (self-contained solution)
- Must work with existing expense tracking features without breaking them

### Business Constraints
- No external services required (no email system needed)
- Must be implementable without external paid services
- Should maintain simple deployment process
- Need to preserve existing data structure and migrations
- First user created should be admin (or create via CLI command)

## Assumptions
- Users have valid email addresses for login
- Admins will be responsible for user onboarding
- Session storage using Flask-Login or similar is acceptable
- HTTPS will be used in production (secure cookie transmission)
- Database migration tools (Flask-Migrate/Alembic) will be added
- At least one admin user exists (created via CLI or migration)

## Solution Approaches

### Approach 1: Flask-Login with Role-Based Access Control (Recommended)
**Description**: Use Flask-Login for session management with admin role for user management, bcrypt for password hashing.

**Technical Design**:
- Add User model with email, password_hash, role (admin/user), is_active fields
- Use Flask-Login for session management and @login_required decorator
- Create custom @admin_required decorator for admin-only endpoints
- Add foreign key user_id to Expense, Budget, RecurringExpense models
- Create authentication blueprints for login, logout endpoints
- Create admin blueprints for user management (CRUD operations)
- Add middleware to filter all queries by current_user.id (except for admins viewing user list)

**Pros**:
- Flask-Login is battle-tested and widely used
- Built-in session management and user loading
- @login_required decorator makes protecting routes simple
- No external dependencies needed (no email system)
- Integrates seamlessly with Flask ecosystem
- Well-documented with extensive community support
- Simpler than email-based verification

**Cons**:
- Session-based auth (not stateless like JWT)
- Need to ensure first admin user creation
- Admin must manually create all users

**Estimated Complexity**: Medium
**Risk Level**: Low

### Approach 2: JWT (JSON Web Tokens) Authentication
**Description**: Use JWT tokens for stateless authentication, stored in localStorage/cookies on frontend.

**Technical Design**:
- Add User model with email, password_hash fields
- Use PyJWT library for token generation/validation
- Store JWT in localStorage or httpOnly cookies
- Add middleware to validate JWT on each request
- Refresh token mechanism for extended sessions

**Pros**:
- Stateless authentication (scalable for distributed systems)
- No server-side session storage needed
- Works well for API-first applications
- Easy to implement "Remember Me" with refresh tokens

**Cons**:
- More complex implementation
- Token invalidation is harder (can't revoke until expiry)
- Need to handle token refresh logic
- localStorage has XSS vulnerability concerns
- httpOnly cookies need CSRF protection
- Overkill for single-server application

**Estimated Complexity**: Medium-High
**Risk Level**: Medium

### Approach 3: Flask-Security-Too (All-in-One)
**Description**: Use Flask-Security-Too which provides authentication, authorization, registration, and more out of the box.

**Technical Design**:
- Install Flask-Security-Too package
- Configure with existing SQLAlchemy models
- Extends User and Role models automatically
- Built-in views for register, login, password reset
- Configurable security features

**Pros**:
- Comprehensive security features included
- Less code to write (uses built-in views)
- Handles email verification, password reset, role-based access
- Well-maintained package

**Cons**:
- Opinionated framework (less flexibility)
- Heavier dependency with many features we don't need
- More complex configuration
- Built-in templates may not match our UI design
- Harder to customize specific behaviors

**Estimated Complexity**: Low (setup) / High (customization)
**Risk Level**: Low-Medium

**Selected Approach**: **Approach 1 - Flask-Login with Role-Based Access Control**

**Rationale**: Best balance of simplicity, security, and flexibility. Flask-Login is lightweight but powerful, integrates naturally with Flask, and gives us full control over the UI/UX while handling session management reliably. Admin-controlled user management eliminates the need for email verification and external email services, simplifying deployment and maintenance.

## Open Questions

### Critical (Blocks Progress)
- [ ] None identified - all critical questions answered

### Important (Affects Design)
- [ ] Should we implement rate limiting on login/register endpoints? (Recommendation: Yes, use Flask-Limiter)
- [ ] What should be the session timeout duration? (Recommendation: 30 days with Remember Me, 1 day without)
- [ ] Should we log login attempts for security auditing? (Recommendation: Yes, add login_attempts table)

### Nice-to-Know (Optimization)
- [ ] Should we add OAuth2 support later (Google/GitHub login)?
- [ ] Should we implement role-based access control (RBAC) now or later?
- [ ] Should we add two-factor authentication (2FA) in future?

## Performance Requirements
- **Response Time**: Login/Register endpoints <500ms p95
- **Throughput**: Handle 100 concurrent login attempts
- **Resource Usage**: <50MB additional memory for session management
- **Availability**: No impact on existing 99.9% uptime target
- **Database**: Add indexes on user.email, user.is_active for fast lookups

## Security Considerations
### Authentication
- Passwords hashed with bcrypt (cost factor 12)
- Minimum password length: 8 characters
- Admin sets initial passwords when creating users
- Users can change their own passwords after first login

### Authorization
- All expense data filtered by user_id (row-level security)
- API endpoints protected with @login_required decorator
- Admin endpoints protected with @admin_required decorator
- Role-based access control (admin vs user)
- Admins cannot see other users' expenses (only manage users)
- CSRF protection enabled on all POST/PUT/DELETE endpoints
- Session cookies set with httpOnly, secure (in production), and sameSite flags

### Data Privacy
- Passwords never stored in plain text
- Email addresses are unique identifiers
- User can delete account and all associated data (GDPR right to erasure)
- User can export all their data (GDPR right to data portability)

### Audit Requirements
- Track failed login attempts per user/IP
- Log account creation, deletion, and password changes
- Store timestamp of last login
- Implement account lockout after 5 failed attempts in 15 minutes

## Test Scenarios
### Functional Tests
1. **Admin Creates User Happy Path**
   - Admin logs in
   - Admin navigates to user management
   - Admin creates new user with email and password
   - New user can log in with credentials

2. **User Login Happy Path**
   - User enters correct credentials
   - Session created and user redirected to dashboard
   - User sees only their own expenses

3. **Admin Password Reset Flow**
   - Admin navigates to user management
   - Admin resets user password
   - User can log in with new password
   - User should change password after first login

4. **Account Lockout**
   - User enters wrong password 5 times
   - Account locked for 15 minutes
   - User cannot log in even with correct password during lockout
   - Lockout clears after 15 minutes

5. **Data Isolation**
   - User A creates expenses
   - User B logs in
   - User B cannot see User A's expenses
   - User B can only see their own data

6. **Role-Based Access Control**
   - Regular user attempts to access /admin/users
   - Access denied, redirected to dashboard
   - Admin can access admin panel and manage users

### Edge Cases
1. Duplicate email attempt (should fail gracefully during user creation)
2. Admin attempts to delete themselves (should show warning or prevent)
3. Session expiry while user is active (should redirect to login)
4. Remember Me cookie after session expires (should auto-login)
5. Non-admin user attempts to call admin API endpoints (should return 403)
6. Admin deletes user with data (cascade delete should remove all user data)

### Non-Functional Tests
1. **Security Testing**
   - SQL injection attempts on login form
   - XSS attempts in registration fields
   - CSRF token validation
   - Password hash strength verification
   - Session fixation prevention

2. **Performance Testing**
   - 100 concurrent user logins
   - Database query performance with user_id filtering
   - Password hashing performance (should be <1s per hash)

3. **Load Testing**
   - 1000 users with separate data
   - Query performance with multi-user data
   - Session storage scalability

## Database Schema Changes

### New Table: users
```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email VARCHAR(120) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(100),
    role VARCHAR(20) DEFAULT 'user',  -- 'admin' or 'user'
    is_active BOOLEAN DEFAULT TRUE,
    failed_login_attempts INTEGER DEFAULT 0,
    locked_until DATETIME,
    last_login DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_is_active ON users(is_active);
CREATE INDEX idx_users_role ON users(role);
```

### Modified Tables: Add user_id Foreign Key
```sql
-- Add to expenses table
ALTER TABLE expenses ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
CREATE INDEX idx_expenses_user_id ON expenses(user_id);

-- Add to budgets table
ALTER TABLE budgets ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
CREATE INDEX idx_budgets_user_id ON budgets(user_id);

-- Add to recurring_expenses table
ALTER TABLE recurring_expenses ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
CREATE INDEX idx_recurring_expenses_user_id ON recurring_expenses(user_id);
```

### New Table: login_attempts (for auditing)
```sql
CREATE TABLE login_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email VARCHAR(120) NOT NULL,
    ip_address VARCHAR(45),
    success BOOLEAN NOT NULL,
    attempted_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_login_attempts_email ON login_attempts(email);
CREATE INDEX idx_login_attempts_attempted_at ON login_attempts(attempted_at);
```

## API Endpoints

### Authentication Endpoints
- `POST /api/auth/login` - Login with email/password
- `POST /api/auth/logout` - Logout current user
- `GET /api/auth/me` - Get current user info and role

### User Profile Endpoints (Regular Users)
- `GET /api/user/profile` - Get current user profile
- `PUT /api/user/profile` - Update own profile (display_name only)
- `PUT /api/user/password` - Change own password (requires current password)
- `GET /api/user/export` - Export all own user data (CSV)

### Admin User Management Endpoints (Admin Only)
- `GET /api/admin/users` - List all users
- `GET /api/admin/users/<id>` - Get specific user details
- `POST /api/admin/users` - Create new user (set email, password, role)
- `PUT /api/admin/users/<id>` - Update user (email, display_name, role, is_active)
- `PUT /api/admin/users/<id>/password` - Reset user password (admin sets new password)
- `DELETE /api/admin/users/<id>` - Delete user and all their data
- `GET /api/admin/stats` - Get system-wide statistics

### Modified Existing Endpoints
All existing expense endpoints will require authentication and filter by user_id:
- `GET /api/expenses` - Now returns only current user's expenses
- `POST /api/expenses` - Creates expense for current user
- `PUT /api/expenses/<id>` - Only if expense belongs to current user
- `DELETE /api/expenses/<id>` - Only if expense belongs to current user
- Similar changes for `/api/budgets/*` and `/api/recurring-expenses/*`

## Frontend Changes Required

### New Pages
1. **Login Page** (`/login`)
   - Email and password input fields
   - "Remember Me" checkbox
   - Error message display
   - Simple, clean design

2. **User Profile Page** (`/profile`)
   - Display user information (email, display name, role)
   - Edit profile form (display name only)
   - Change password section (requires current password)
   - Export data button

3. **Admin User Management Page** (`/admin/users`) - Admin Only
   - List all users in a table (email, display name, role, status, created date)
   - Search/filter users
   - Create new user button
   - Edit user button for each row
   - Delete user button for each row
   - Reset password button for each row

4. **Admin Create/Edit User Modal/Page** - Admin Only
   - Email input field
   - Display name input field
   - Role selector (admin/user)
   - Password field (for new users or reset)
   - Confirm password field
   - Is Active toggle
   - Save/Cancel buttons

### Existing Pages Modifications
- Add user menu in navigation (display name, role badge, profile link, logout button)
- Add "Admin Panel" link in navigation (only visible to admins)
- Redirect to login if not authenticated
- Show loading state during auth check
- Handle session expiry gracefully
- Add role-based UI element visibility (show/hide admin features)

## Dependencies
### New Python Packages
- `Flask-Login==0.6.3` - Session management
- `Flask-Migrate==4.0.5` - Database migrations
- `bcrypt==4.1.2` - Password hashing
- `Flask-Limiter==3.5.0` - Rate limiting (recommended)

### Configuration Requirements
- Secret key for session encryption
- Session timeout settings
- Rate limiting configuration
- Initial admin user creation (via CLI or migration)

## Migration Strategy
1. **Phase 1**: Add User model and authentication endpoints (create admin user via CLI)
2. **Phase 2**: Add login UI and test authentication flow
3. **Phase 3**: Add admin user management UI (CRUD operations)
4. **Phase 4**: Add user_id columns to existing tables (nullable initially)
5. **Phase 5**: Create default admin user and assign existing data to admin (or allow admin to assign)
6. **Phase 6**: Make user_id NOT NULL and enforce authentication on all endpoints
7. **Phase 7**: Add user profile features (edit profile, change password, export data)

## Risks and Mitigation
| Risk | Probability | Impact | Mitigation Strategy |
|------|------------|--------|-------------------|
| No admin user exists | Medium | High | Provide CLI command to create first admin, include in setup documentation, add migration to create default admin |
| Admin forgets password | Medium | High | Provide CLI command to reset admin password, document recovery procedure |
| Admin accidentally deletes themselves | Low | High | Prevent self-deletion in UI and API, require confirmation |
| Session fixation attacks | Low | High | Use Flask-Login's session protection, regenerate session on login |
| Existing data loss during migration | Low | High | Backup database before migration, test migration thoroughly, provide rollback script |
| Performance degradation with user_id filtering | Low | Medium | Add indexes on user_id columns, test with realistic data volume |
| Brute force login attacks | High | Medium | Implement account lockout, add rate limiting |
| Privilege escalation | Low | High | Validate role on every admin request, use @admin_required decorator consistently |

## Consultation Log
**Protocol**: Spider-Solo (no multi-agent consultation)
**Reason**: Zen MCP server not available - proceeding with single-agent development

**Self-Review Notes**:
- Flask-Login approach chosen for balance of simplicity and security
- Admin-controlled user management eliminates need for email system
- Role-based access control (admin/user) for proper authorization
- Database schema designed for clean data isolation per user
- Migration strategy accounts for existing data preservation and initial admin creation
- Security considerations follow OWASP best practices
- Test coverage plan ensures >90% coverage requirement
- CLI commands provided for admin user management (create, reset password)

## Approval
- [x] Technical Lead Review (User) - Approved 2025-10-17
- [x] Product Owner Review (User) - Approved 2025-10-17
- [x] Stakeholder Sign-off (User) - Approved 2025-10-17

## Notes
- This specification uses Flask-Login as the recommended approach for simplicity and flexibility
- Admin-controlled user management simplifies deployment (no email server required)
- Role-based access control (RBAC) with admin and user roles
- The system is designed to be extended with OAuth2, 2FA, and additional roles in future iterations
- All sensitive user data (passwords) follow security best practices
- CLI commands will be provided for critical admin operations (create admin, reset password)
- First admin user must be created via CLI command or migration before system use
