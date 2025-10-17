# Specification: User Authentication and User Management

## Metadata
- **ID**: 0001-user-authentication
- **Status**: draft
- **Created**: 2025-10-17

## Clarifying Questions Asked
**Q: What authentication method should we use?**
A: Email + password authentication (traditional approach, no external dependencies)

**Q: Should users self-register or admin-controlled?**
A: Self-registration - users can create their own accounts

**Q: How should data be isolated?**
A: Each user should have their own private expenses, budgets, and recurring expenses

**Q: What user information should we store?**
A: Email (required for login), display name, created date, and basic account settings

**Q: Should we have password recovery?**
A: Yes, via email reset link

**Q: What security features?**
A: Email verification required, account lockout after failed attempts, "Remember Me" option, password hashing with bcrypt

**Q: What account management features?**
A: Users can change password, update profile, delete account, and export their data

**Q: Do we need admin capabilities?**
A: Not initially - can be added in future enhancement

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
- Users can register new accounts with email/password
- Users must log in to access the application
- Each user sees only their own expenses, budgets, and recurring expenses
- Users can manage their profile and account settings
- Passwords are securely hashed and stored
- Email verification prevents fake accounts
- Password recovery allows users to reset forgotten passwords
- Sessions are managed securely with optional "Remember Me"
- Failed login attempts are tracked and accounts locked after threshold
- Users can delete their account and export their data (GDPR compliance)

## Stakeholders
- **Primary Users**: Individual users tracking personal expenses
- **Secondary Users**: Future family/shared account users (out of scope for this spec)
- **Technical Team**: Development and maintenance team
- **Business Owners**: Product owner deciding feature priority

## Success Criteria
- [ ] Users can register new accounts with email and password
- [ ] Email verification required before account activation
- [ ] Users can log in with email/password credentials
- [ ] Users can log out and sessions are properly terminated
- [ ] Each user sees only their own expenses, budgets, and recurring expenses
- [ ] Passwords are hashed using bcrypt with appropriate salt rounds
- [ ] Password recovery via email reset link works correctly
- [ ] Users can change their password when logged in
- [ ] Users can update their profile information
- [ ] Users can delete their account (cascade deletes all related data)
- [ ] Account lockout after 5 failed login attempts within 15 minutes
- [ ] "Remember Me" functionality extends session duration
- [ ] All API endpoints require authentication (except register/login/password-reset)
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
- Should not require SMTP configuration for development (use file-based email in dev)
- Must be implementable without external paid services
- Should maintain simple deployment process
- Need to preserve existing data structure and migrations

## Assumptions
- Users have valid email addresses
- Email delivery system is available (or file-based for dev)
- Users understand basic email verification flow
- Session storage using Flask-Login or similar is acceptable
- HTTPS will be used in production (secure cookie transmission)
- Database migration tools (Flask-Migrate/Alembic) will be added

## Solution Approaches

### Approach 1: Flask-Login with Email Verification (Recommended)
**Description**: Use Flask-Login for session management, Flask-Mail for email, itsdangerous for secure tokens, and bcrypt for password hashing.

**Technical Design**:
- Add User model with email, password_hash, is_verified, is_active fields
- Use Flask-Login for session management and @login_required decorator
- Use itsdangerous URLSafeTimedSerializer for verification/reset tokens
- Add foreign key user_id to Expense, Budget, RecurringExpense models
- Create authentication blueprints for register, login, logout, verify, reset endpoints
- Add middleware to filter all queries by current_user.id

**Pros**:
- Flask-Login is battle-tested and widely used
- Built-in session management and user loading
- @login_required decorator makes protecting routes simple
- itsdangerous tokens are cryptographically secure
- Integrates seamlessly with Flask ecosystem
- Well-documented with extensive community support

**Cons**:
- Adds multiple dependencies (Flask-Login, Flask-Mail, bcrypt, itsdangerous)
- Requires email configuration (though can use file-based in dev)
- Session-based auth (not stateless like JWT)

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

**Selected Approach**: **Approach 1 - Flask-Login with Email Verification**

**Rationale**: Best balance of simplicity, security, and flexibility. Flask-Login is lightweight but powerful, integrates naturally with Flask, and gives us full control over the UI/UX while handling session management reliably. We only add what we need without bloat.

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
- Email verification required before account activation
- Secure token generation for email verification (itsdangerous)
- Password reset tokens expire after 1 hour

### Authorization
- All expense data filtered by user_id (row-level security)
- API endpoints protected with @login_required decorator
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
1. **User Registration Happy Path**
   - User provides valid email and password
   - Verification email sent
   - User clicks verification link
   - Account activated and user can log in

2. **User Login Happy Path**
   - Registered verified user enters correct credentials
   - Session created and user redirected to dashboard
   - User sees only their own expenses

3. **Password Reset Flow**
   - User requests password reset
   - Reset email sent with token link
   - User clicks link and sets new password
   - User can log in with new password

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

### Edge Cases
1. Duplicate email registration attempt (should fail gracefully)
2. Expired verification token (should show error, allow resend)
3. Expired password reset token (should show error, allow new request)
4. Login attempt on unverified account (should show verification required message)
5. Session expiry while user is active (should redirect to login)
6. Remember Me cookie after session expires (should auto-login)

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
    is_verified BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    verification_token VARCHAR(255),
    verification_sent_at DATETIME,
    reset_token VARCHAR(255),
    reset_sent_at DATETIME,
    failed_login_attempts INTEGER DEFAULT 0,
    locked_until DATETIME,
    last_login DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_is_active ON users(is_active);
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
- `POST /api/auth/register` - Register new user account
- `POST /api/auth/login` - Login with email/password
- `POST /api/auth/logout` - Logout current user
- `GET /api/auth/verify/<token>` - Verify email with token
- `POST /api/auth/resend-verification` - Resend verification email
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password/<token>` - Reset password with token
- `GET /api/auth/me` - Get current user info

### User Management Endpoints
- `GET /api/user/profile` - Get current user profile
- `PUT /api/user/profile` - Update user profile
- `PUT /api/user/password` - Change password (requires current password)
- `DELETE /api/user/account` - Delete account and all data
- `GET /api/user/export` - Export all user data (CSV)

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
   - "Forgot Password?" link
   - "Don't have an account? Register" link
   - Error message display

2. **Registration Page** (`/register`)
   - Email, password, confirm password fields
   - Password strength indicator
   - "Already have an account? Login" link
   - Terms of service acceptance (optional)
   - Success message with verification instructions

3. **Email Verification Page** (`/verify/<token>`)
   - Success/failure message
   - Automatic redirect to login on success
   - Resend verification option on failure

4. **Forgot Password Page** (`/forgot-password`)
   - Email input field
   - Submit button
   - Success message with instructions

5. **Reset Password Page** (`/reset-password/<token>`)
   - New password and confirm password fields
   - Password strength indicator
   - Submit button

6. **User Profile Page** (`/profile`)
   - Display user information
   - Edit profile form
   - Change password section
   - Delete account button (with confirmation)
   - Export data button

### Existing Pages Modifications
- Add user menu in navigation (display name, logout button)
- Redirect to login if not authenticated
- Show loading state during auth check
- Handle session expiry gracefully

## Dependencies
### New Python Packages
- `Flask-Login==0.6.3` - Session management
- `Flask-Mail==0.9.1` - Email sending
- `Flask-Migrate==4.0.5` - Database migrations
- `bcrypt==4.1.2` - Password hashing
- `itsdangerous==2.1.2` - Token generation (already included with Flask)
- `Flask-Limiter==3.5.0` - Rate limiting (recommended)
- `email-validator==2.1.0` - Email validation

### Configuration Requirements
- SMTP settings (or file-based email backend for development)
- Secret key for session encryption
- Token expiry settings
- Rate limiting configuration

## Migration Strategy
1. **Phase 1**: Add User model and authentication endpoints (no data migration yet)
2. **Phase 2**: Add login/register UI and test with new users
3. **Phase 3**: Add user_id columns to existing tables (nullable initially)
4. **Phase 4**: Create default user for existing data or allow admin to assign
5. **Phase 5**: Make user_id NOT NULL and enforce authentication on all endpoints
6. **Phase 6**: Add user management features (profile, delete, export)

## Risks and Mitigation
| Risk | Probability | Impact | Mitigation Strategy |
|------|------------|--------|-------------------|
| Password reset email not delivered | Medium | High | Implement file-based email in dev, provide clear SMTP setup docs, add email delivery logging |
| Session fixation attacks | Low | High | Use Flask-Login's session protection, regenerate session on login |
| Existing data loss during migration | Low | High | Backup database before migration, test migration thoroughly, provide rollback script |
| User lockout from forgotten password | Medium | Medium | Ensure password reset flow is well-tested, provide support contact |
| Performance degradation with user_id filtering | Low | Medium | Add indexes on user_id columns, test with realistic data volume |
| Email enumeration vulnerability | Medium | Low | Use same response for existing/non-existing emails in forgot password |
| Brute force login attacks | High | Medium | Implement account lockout, add rate limiting, use CAPTCHA if needed |

## Consultation Log
**Protocol**: Spider-Solo (no multi-agent consultation)
**Reason**: Zen MCP server not available - proceeding with single-agent development

**Self-Review Notes**:
- Flask-Login approach chosen for balance of simplicity and security
- Email verification adds security layer but can be disabled in dev
- Database schema designed for clean data isolation per user
- Migration strategy accounts for existing data preservation
- Security considerations follow OWASP best practices
- Test coverage plan ensures >90% coverage requirement

## Approval
- [ ] Technical Lead Review (User)
- [ ] Product Owner Review (User)
- [ ] Stakeholder Sign-off (User)

## Notes
- This specification uses Flask-Login as the recommended approach for simplicity and flexibility
- Email verification is required for security, but can be disabled in development via config
- The system is designed to be extended with OAuth2, 2FA, and RBAC in future iterations
- All sensitive user data (passwords, tokens) follow security best practices
- GDPR compliance considered with data export and account deletion features
