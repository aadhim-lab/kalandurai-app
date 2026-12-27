# Security Review for Kalandurai v2

## Threat Model (STRIDE)

### Data Flow Diagram

```
[User] → (HTTP/TLS) → [Flutter App] → (HTTP/TLS) → [Backend] → (HTTP/TLS) → [LiveKit]
                                      ↓ (HTTP/TLS)
                                 [PostgreSQL]
                                      ↓ (HTTP/TLS)
                                 [Admin Web App]
                                      ↓ (HTTP/TLS)
                                 [Public Website]
```

### Threat Categories

#### Spoofing
- **Risk**: Unauthorized access to user accounts or admin interfaces.
- **Mitigation**: Multi-factor authentication (MFA) for admin actions, proper session management.

#### Tampering
- **Risk**: Manipulation of meeting data, participant lists, or audit logs.
- **Mitigation**: End-to-end TLS, input validation, and proper parameterization of SQL queries.

#### Repudiation
- **Risk**: Users or admins denying actions they performed.
- **Mitigation**: Comprehensive audit logging with timestamps, user IDs, IP addresses, and user agents.

#### Information Disclosure
- **Risk**: Exposure of sensitive data (meeting details, user information, API keys).
- **Mitigation**: Role-based access control (RBAC), proper encryption, and secure storage of secrets.

#### Denial of Service
- **Risk**: Overloading the system to disrupt meetings or services.
- **Mitigation**: Rate limiting, proper resource management, and health checks.

#### Elevation of Privilege
- **Risk**: Users gaining unauthorized access to admin functions or other users' data.
- **Mitigation**: RBAC, proper authentication, and authorization checks.

## Security Review Findings

### Database Layer

#### SQL Injection
- **Files**: `db/data_access_layer/meetings.js`, `db/data_access_layer/admin.js`
- **Issue**: Multiple functions use non-parameterized queries, risking SQL injection.
- **Status**: Partially addressed in fixes (T-FIX38, T-FIX79, T-FIX51, T-FIX82, T-FIX112, T-FIX113), but some queries still need review.

#### Missing RBAC Checks
- **Files**: `db/data_access_layer/admin.js`
- **Issue**: Admin functions lack proper role validation before executing sensitive operations.
- **Status**: Partially addressed in fixes (T-FIX79, T-FIX82, T-FIX112, T-FIX113), but needs comprehensive review.

### Backend Layer

#### Health Check Issues
- **Files**: `backend/health-check.js`
- **Issue**: Health check attempts to create and delete test rooms in LiveKit, which could fail in production and expose system state.
- **Status**: Addressed in fixes (T-FIX37, T-FIX80), but needs validation.

#### Missing RBAC in Roles
- **Files**: `src/config/roles.js`
- **Issue**: Lack of role-based access control for admin actions.
- **Status**: Addressed in fixes (T-FIX50, T-FIX83).

### Mobile Client

#### LiveKit API Secret Exposure
- **Files**: `mobile/lib/screens/meeting_room_screen.dart`
- **Issue**: Direct reference to LiveKit API secret in client-side code, violating security best practices.
- **Status**: Addressed in fixes (T-FIX81, T-FIX78), but needs verification.

### CI/CD Pipeline

#### Dependency Scanning
- **Files**: `ci/pipeline.yaml`
- **Issue**: Pipeline includes dependency scanning but lacks enforcement of security policies.
- **Status**: Addressed in fixes (T-FIX37, T-FIX80), but needs review.

## Recommendations

1. **Database Layer**:
   - Ensure all SQL queries use parameterized inputs.
   - Implement comprehensive RBAC checks for all admin functions.

2. **Backend Layer**:
   - Review health check logic to avoid disruptive operations in production.
   - Ensure RBAC is properly implemented for all admin actions.

3. **Mobile Client**:
   - Verify that LiveKit API secrets are never exposed in client-side code.
   - Ensure token minting is handled exclusively by the backend.

4. **CI/CD Pipeline**:
   - Enforce security policies in dependency scanning.
   - Ensure secrets are properly managed and not hardcoded.

5. **General**:
   - Conduct regular security audits and penetration testing.
   - Implement automated security testing in the CI/CD pipeline.
   - Ensure all sensitive data is encrypted at rest and in transit.
