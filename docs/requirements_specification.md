# Requirements Specification

## Functional Requirements

1. **User Sign Up and Log In with Email and Password, with Optional MFA**
   - Users can register and log in using their email and password.
   - Optional Multi-Factor Authentication (MFA) is supported for enhanced security.

2. **Create Instant or Scheduled Meetings**
   - Users can create meetings with a unique meeting ID, passcode, and shareable invite link.
   - Meetings can be scheduled for a specific time or created instantly.

3. **Join Meetings from the App or a Browser**
   - Users can join meetings using the Android app or a web browser.

4. **HD Video and Audio for Up to 50 Participants**
   - Meetings support high-definition video and audio for up to 50 participants.

5. **Mute and Camera Toggles, Front/Back Camera Switch, Speaker and Grid Views**
   - Users can toggle their microphone and camera on/off.
   - Users can switch between front and back cameras.
   - Users can choose between speaker view and grid view.

6. **Screen Sharing, In-Meeting Chat, Raise Hand, Reactions, and Participant List**
   - Users can share their screen with others in the meeting.
   - In-meeting chat is available for real-time communication.
   - Users can raise their hand to signal they want to speak.
   - Reactions (e.g., thumbs up, clapping) are supported.
   - A participant list is displayed to show who is in the meeting.

7. **Hosts Can Manage Participants (Admit, Mute, Remove), Lock Meetings, and End Meetings**
   - Hosts can admit, mute, or remove participants from the meeting.
   - Hosts can lock meetings to prevent unauthorized entry.
   - Hosts can end meetings at any time.

8. **Admin Web App to Manage Users, Roles, View Live and Past Meetings, Set Meeting Policies, and Export Usage Reports as CSV**
   - The admin web app allows administrators to manage users and their roles.
   - Administrators can view live and past meetings.
   - Administrators can set meeting policies (e.g., mute on entry, lock meetings).
   - Usage reports can be exported as CSV files.

9. **Public Website Explaining Kalandurai and Linking to Google Play**
   - A public website is provided to explain the Kalandurai app and provide a link to the Google Play Store.

## Non-Functional Requirements

1. **Join in Under 5 Seconds on 4G**
   - Users should be able to join a meeting within 5 seconds on a 4G network.

2. **Reconnect Automatically After a Network Change**
   - The app should automatically reconnect to the meeting if the user's network changes.

3. **End-to-End TLS**
   - All communications must be encrypted using end-to-end TLS.

4. **Audit Log of Admin Actions**
   - All actions performed by administrators must be logged for audit purposes.

5. **GDPR Data Export and Deletion**
   - Users must be able to export their data and request its deletion in accordance with GDPR regulations.

## Acceptance Criteria

- **AC-01**: A host schedules a meeting, two participants join from Android phones, see and hear each other.
- **AC-02**: One participant shares their screen, and it is visible to others.
- **AC-03**: The host removes one participant, and the meeting is updated accordingly.
- **AC-04**: The meeting appears in the admin web app with its duration.

## Personas

1. **End User**
   - A typical user who wants to join meetings, share their screen, and interact with others.

2. **Host**
   - A user who creates and manages meetings, including admitting, muting, and removing participants.

3. **Admin**
   - An administrator who manages users, roles, and meeting policies, and can view live and past meetings.

4. **Developer**
   - A developer who builds and maintains the app, ensuring it meets all functional and non-functional requirements.

5. **Security Officer**
   - A security officer who ensures the app meets all security requirements, including end-to-end TLS and GDPR compliance.
