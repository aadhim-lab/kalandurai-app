const { checkLiveKit } = require('../../backend/health-check');

describe('LiveKit Integration', () => {
  test('should return warning when LiveKit is not configured', async () => {
    // Mock environment variables to be undefined
    process.env.LIVEKIT_URL = undefined;
    process.env.LIVEKIT_API_KEY = undefined;
    process.env.LIVEKIT_API_SECRET = undefined;
    
    const result = await checkLiveKit();
    expect(result.status).toBe('warning');
    expect(result.details.message).toBe('LiveKit integration not configured');
  });

  test('should return unhealthy when LiveKit credentials are invalid', async () => {
    // Mock environment variables with invalid values
    process.env.LIVEKIT_URL = 'https://test.livekit.com';
    process.env.LIVEKIT_API_KEY = 'invalid_key';
    process.env.LIVEKIT_API_SECRET = 'invalid_secret';
    
    const result = await checkLiveKit();
    expect(result.status).toBe('unhealthy');
  });
});