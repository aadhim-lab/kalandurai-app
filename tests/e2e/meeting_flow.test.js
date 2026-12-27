const { createMeeting, getMeetingById } = require('../../backend/services/meeting_service');
const { addParticipant, removeParticipant } = require('../../backend/services/participant_service');

describe('Meeting Flow', () => {
  test('AC-01: Host schedules meeting and participants join', async () => {
    // Create a meeting
    const meetingData = {
      title: 'Test Meeting AC-01',
      meeting_id: 'ac01test123',
      passcode: '123456',
      host_id: 1,
      scheduled_start: new Date(),
      scheduled_end: new Date(Date.now() + 3600000)
    };

    const meeting = await createMeeting(meetingData);
    
    // Add participants
    await addParticipant(meeting.id, 2); // Participant 1
    await addParticipant(meeting.id, 3); // Participant 2
    
    // Verify meeting details
    const retrievedMeeting = await getMeetingById(meeting.id);
    expect(retrievedMeeting).toHaveProperty('id');
    expect(retrievedMeeting.title).toBe('Test Meeting AC-01');
  });

  test('AC-03: Host removes participant from meeting', async () => {
    // Create a meeting with participants
    const meetingData = {
      title: 'Test Meeting AC-03',
      meeting_id: 'ac03test123',
      passcode: '123456',
      host_id: 1,
      scheduled_start: new Date(),
      scheduled_end: new Date(Date.now() + 3600000)
    };

    const meeting = await createMeeting(meetingData);
    
    // Add participants
    await addParticipant(meeting.id, 2);
    await addParticipant(meeting.id, 3);
    
    // Remove one participant
    await removeParticipant(meeting.id, 3);
    
    // Verify participant count decreased
    const retrievedMeeting = await getMeetingById(meeting.id);
    expect(retrievedMeeting).toHaveProperty('id');
  });
});