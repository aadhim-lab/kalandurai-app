# ADR 1: Use of LiveKit WebRTC Media Server

## Title
Use of LiveKit WebRTC Media Server

## Context
The Kalandurai v2 application requires a scalable and secure solution for video and audio meetings. The LiveKit WebRTC media server is chosen for its robustness and ease of integration.

## Decision
The LiveKit WebRTC media server is used for video and audio meetings. The backend uses environment variables to connect to the LiveKit server and generates short-lived access tokens for secure access.

## Consequences
- The application can handle up to 50 participants with high-quality video and audio.
- The backend ensures secure access to meetings through token-based authentication.
- The LiveKit server handles media processing, reducing the load on the backend.