const http = require('http');
const axios = require('axios');

// Health check response structure
function healthResponse(status, details = {}) {
  return {
    status,
    timestamp: new Date().toISOString(),
    details
  };
}

// Check backend API connectivity
async function checkBackend() {
  const backendUrl = process.env.BACKEND_URL || 'http://kalandurai-backend:3000';
  
  try {
    const response = await axios.get(`${backendUrl}/health`, {
      timeout: 5000
    });
    
    if (response.status === 200) {
      return healthResponse('healthy', { service: 'backend-api' });
    } else {
      return healthResponse('unhealthy', { 
        service: 'backend-api', 
        error: `Unexpected status code: ${response.status}` 
      });
    }
  } catch (error) {
    return healthResponse('unhealthy', { 
      service: 'backend-api', 
      error: error.message 
    });
  }
}

// Check CDN connectivity
async function checkCDN() {
  const cdnUrl = process.env.CDN_URL || 'https://cdn.kalandurai.com';
  
  try {
    const response = await axios.get(`${cdnUrl}/health`, {
      timeout: 5000
    });
    
    if (response.status === 200) {
      return healthResponse('healthy', { service: 'cdn' });
    } else {
      return healthResponse('unhealthy', { 
        service: 'cdn', 
        error: `Unexpected status code: ${response.status}` 
      });
    }
  } catch (error) {
    return healthResponse('unhealthy', { 
      service: 'cdn', 
      error: error.message 
    });
  }
}

// Main health check function
async function healthCheck() {
  const [backendStatus, cdnStatus] = await Promise.all([
    checkBackend(),
    checkCDN()
  ]);
  
  // Determine overall status
  let overallStatus = 'healthy';
  if (backendStatus.status === 'unhealthy' || cdnStatus.status === 'unhealthy') {
    overallStatus = 'unhealthy';
  }

  const response = {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    checks: [
      backendStatus,
      cdnStatus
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

  const port = process.env.PORT || 80;
  server.listen(port, () => {
    console.log(`Public health check server running on port ${port}`);
  });
}

// Run health check
healthCheck();