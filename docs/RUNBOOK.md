# Runbook: Kalandurai v2

## Deployment

### Prerequisites
- Ensure that the LiveKit WebRTC media server is configured and accessible.
- Set up PostgreSQL for user, meeting, and admin data.
- Configure environment variables for backend, admin, and public services.
- Set up a Kubernetes cluster for orchestration.

### Steps to Deploy
1. Clone the repository and navigate to the root directory.
2. Set up the environment variables using `.env.example` as a template.
3. Build the backend, admin, and public services using the provided Dockerfiles.
4. Push the Docker images to the container registry.
5. Deploy the services to the Kubernetes cluster using the provided Kubernetes manifests.
6. Verify the deployment by checking the health status of the services.

## Backup

### Database Backup
- Use PostgreSQL tools to back up the database regularly.
- Ensure that the backup includes all user, meeting, and admin data.

### LiveKit Backup
- Ensure that the LiveKit media server is backed up regularly.
- Follow the LiveKit documentation for backup procedures.

## Restore

### Database Restore
- Use PostgreSQL tools to restore the database from the latest backup.
- Ensure that the restore process includes all user, meeting, and admin data.

### LiveKit Restore
- Follow the LiveKit documentation for restore procedures.
- Ensure that the LiveKit media server is restored to a working state.

## Rollback

### Rollback Strategy
- Use versioned Docker images and Kubernetes manifests to roll back to a previous version.
- Ensure that the rollback process includes restoring the database and LiveKit media server to a previous state.

## Monitoring

- Monitor the health of the backend, admin, and public services using the provided health check endpoints.
- Monitor the LiveKit media server for performance and availability.
- Monitor the PostgreSQL database for performance and availability.
- Use Kubernetes metrics to monitor the overall health of the cluster.