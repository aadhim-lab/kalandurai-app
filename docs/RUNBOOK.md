# Runbook: Kalandurai v2

## Deployment

### Prerequisites
- PostgreSQL database
- LiveKit media server (LiveKit Cloud or self-hosted)
- Kubernetes cluster
- AWS or Google Cloud for hosting

### Steps
1. Set up environment variables in `.env.example` and `.env.production`.
2. Build and push Docker images using the CI/CD pipeline.
3. Deploy backend, admin, and public services using Kubernetes manifests.
4. Configure ingress and load balancer for public access.
5. Verify health checks for backend, admin, and public services.

## Backup

### Database Backup
1. Use PostgreSQL tools to back up the database.
2. Store backups in a secure location.

### LiveKit Backup
1. Ensure LiveKit media server is backed up separately.
2. Follow LiveKit documentation for backup procedures.

## Restore

### Database Restore
1. Restore the PostgreSQL database from the latest backup.
2. Verify data integrity and consistency.

### LiveKit Restore
1. Restore LiveKit media server from the latest backup.
2. Ensure media server is configured correctly.

## Rollback

### Rollback Plan
1. Use versioned Docker images from the container registry.
2. Roll back Kubernetes deployments to a previous version.
3. Verify that the rollback is successful and the system is stable.

## Monitoring

### Health Checks
- Backend: `http://kalandurai-backend:3000/health`
- Admin: `http://kalandurai-admin:80/health`
- Public: `http://kalandurai-public:80/health`

### Logs
- Monitor logs for backend, admin, and public services.
- Use Kubernetes logging tools for centralized logging.

### Metrics
- Use Prometheus and Grafana for monitoring system metrics.
- Set up alerts for critical metrics like CPU, memory, and network usage.