# Known Limitations for Kalandurai v2

## Limitations
- The LiveKit integration is not configured until the necessary credentials are provided.
- The app does not relay media itself; it relies on the LiveKit WebRTC media server.
- The backend generates short-lived LiveKit access tokens signed with the LIVEKIT_API_SECRET, which must be kept secure.
- The app does not support more than 50 participants in a meeting.
- The admin web app does not support real-time monitoring of meetings.