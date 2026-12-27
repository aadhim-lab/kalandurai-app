const { createMeeting, getMeetingById, updateMeetingStart, updateMeetingEnd } = require('../../backend/services/meeting_service');

describe('Meeting Service', () => {
  test('should create a new meeting successfully', async () => {
    const meetingData = {
      title: 'Test Meeting',
      meeting_id: 'test123',
      passcode: '123456',
      host_id: 1,
      scheduled_start: new Date(),
      scheduled_end: new Date(Date.now() + 3600000)
    };

    const result = await createMeeting(meetingData);
    expect(result).toHaveProperty('id');
    expect(result.title).toBe('Test Meeting');
    expect(result.meeting_id).toBe('test123');
  });

  test('should update meeting start time', async () => {
    const meetingId = 1;
    const result = await updateMeetingStart(meetingId);
    expect(result).toHaveProperty('actual_start');
    expect(result.actual_start).not.toBeNull();
  });

  test('should update meeting end time', async () => {
    const meetingId = 1;
    const result = await updateMeetingEnd(meetingId);
    expect(result).toHaveProperty('actual_end');
    expect(result.actual_end).not.toBeNull();
  });
});