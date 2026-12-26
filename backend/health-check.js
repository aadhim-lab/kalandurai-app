const http = require('http');
const { Pool } = require('pg');
const axios = require('axios');

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// LiveKit configuration
const LIVEKIT_URL = process.env.LIVEKIT_URL;
const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY;
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET;

// Health check response structure
function healthResponse(status, details = {}) {
  return {
    status,
    timestamp: new Date().toISOString(),
    details
  };
}

// Check database connectivity
async function checkDatabase() {
  try {
    const client = await pool.connect();
    await client.query('SELECT NOW()');
    client.release();
    return healthResponse('healthy', { service: 'database' });
  } catch (error) {
    return healthResponse('unhealthy', { 
      service: 'database', 
      error: error.message 
    });
  }
}

// Check LiveKit connectivity
async function checkLiveKit() {
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
    return healthResponse('warning', { 
      service: 'livekit', 
      message: 'LiveKit integration not configured' 
    });
  }

  try {
    // Test API key/secret validity by attempting to list rooms (a basic operation)
    const response = await axios.get(`${LIVEKIT_URL}/rooms`, {
      timeout: 5000,
      headers: {
        'Authorization': `Bearer ${LIVEKIT_API_KEY}:${LIVEKIT_API_SECRET}`
      }
    });
    
    if (response.status === 200) {
      // Additional validation: attempt to create a test room to verify full integration
      try {
        const testRoom = {
          name: 'health-check-test-room',
          emptyTimeout: 30,
        };
        
        await axios.post(`${LIVEKIT_URL}/rooms`, testRoom, {
          headers: {
            'Authorization': `Bearer ${LIVEKIT_API_KEY}:${LIVEKIT_API_SECRET}`
          }
        });
        
        // Clean up the test room
        await axios.delete(`${LIVEKIT_URL}/rooms/${testRoom.name}`, {
          headers: {
            'Authorization': `Bearer ${LIVEKIT_API_KEY}:${LIVEKIT_API_SECRET}`
          }
        });
        
        return healthResponse('healthy', { service: 'livekit' });
      } catch (createError) {
        // If we can't create a room, it's still a connectivity issue
        return healthResponse('unhealthy', { 
          service: 'livekit', 
          error: `Cannot create test room: ${createError.message}` 
        });
      }
    } else {
      return healthResponse('unhealthy', { 
        service: 'livekit', 
        error: `Unexpected status code: ${response.status}` 
      });
    }
  } catch (error) {
    // Check if it's an authentication error
    if (error.response && error.response.status === 401) {
      return healthResponse('unhealthy', { 
        service: 'livekit', 
        error: 'Invalid LiveKit API key or secret' 
      });
    }
    
    return healthResponse('unhealthy', { 
      service: 'livekit', 
      error: error.message 
    });
  }
}

// Main health check function
async function healthCheck() {
  const [dbStatus, liveKitStatus] = await Promise.all([
    checkDatabase(),
    checkLiveKit()
  ]);

  // Determine overall status
  let overallStatus = 'healthy';
  if (dbStatus.status === 'unhealthy' || liveKitStatus.status === 'unhealthy') {
    overallStatus = 'unhealthy';
  } else if (liveKitStatus.status === 'warning') {
    // Warning is acceptable for LiveKit
    overallStatus = 'warning';
  }

  const response = {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    checks: [
      dbStatus,
      liveKitStatus
    ]
  };

  // Send HTTP response
  const server = http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(response));
    } else {
      res.writeHead(404);
      res.end();
    }
  });

  const port = process.env.PORT || 3000;
  server.listen(port, () => {
    console.log(`Health check server running on port ${port}`);
  });
}

// Run health check
healthCheck();
