# Kalandurai v2 Architecture Document

## Overview
Kalandurai v2 is a microservices-based enterprise video meeting app with an admin interface and public website. The architecture is designed to be scalable, secure, and user-friendly, meeting all functional and non-functional requirements.

## Components
- **Frontend**: Flutter (Android app), React (Admin web app), HTML/CSS/JS (Public website)
- **Backend**: Node.js for user authentication and meeting management
- **Database**: PostgreSQL for user, meeting, and admin data
- **Hosting**: AWS or Google Cloud
- **Video and Audio Meetings**: LiveKit WebRTC media server

## Integration
- The backend uses environment variables (LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET) to connect to the LiveKit WebRTC media server.
- The Flutter app uses the livekit_client package for video and audio functionality.
- The admin web app uses livekit-client for browser-based video and audio functionality.

## Security
- End-to-end TLS is implemented for secure communication.
- Audit logs of admin actions are maintained.
- GDPR data export and deletion are supported.

## Scalability
- The microservices architecture allows for independent deployment and scaling of components.
- The LiveKit WebRTC media server handles media processing, ensuring low latency and high-quality video and audio.

## Deployment
- The application is hosted on AWS or Google Cloud, ensuring high availability and scalability.
- The admin web app provides a centralized interface for managing users, roles, and meeting policies.
- The public website provides information about Kalandurai and links to the Google Play store.