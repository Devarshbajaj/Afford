const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
}

/**
 * Authentication Middleware
 * Verifies JWT token from Authorization header
 * Format: Authorization: Bearer <token>
 */
const authMiddleware = (req, res, next) => {
  const startTime = Date.now();
  
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      const duration = Date.now() - startTime;
      console.log(`[AUTH] ❌ No token provided - ${duration}ms`);
      
      fs.appendFileSync(
        path.join(logsDir, 'auth.log'),
        JSON.stringify({
          timestamp: new Date().toISOString(),
          status: 'FAILURE',
          reason: 'No token provided',
          duration_ms: duration,
          ip: req.ip,
        }) + '\n'
      );

      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_secret_key');
    req.user = decoded;
    
    const duration = Date.now() - startTime;
    console.log(`[AUTH] ✅ Token verified for user ${decoded.user_id} - ${duration}ms`);
    
    fs.appendFileSync(
      path.join(logsDir, 'auth.log'),
      JSON.stringify({
        timestamp: new Date().toISOString(),
        status: 'SUCCESS',
        user_id: decoded.user_id,
        duration_ms: duration,
      }) + '\n'
    );

    next();
  } catch (error) {
    const duration = Date.now() - startTime;
    console.log(`[AUTH] ❌ Token verification failed - ${duration}ms - ${error.message}`);
    
    fs.appendFileSync(
      path.join(logsDir, 'auth.log'),
      JSON.stringify({
        timestamp: new Date().toISOString(),
        status: 'FAILURE',
        reason: error.message,
        duration_ms: duration,
        ip: req.ip,
      }) + '\n'
    );

    res.status(401).json({ error: 'Invalid or expired token' });
  }
};

module.exports = authMiddleware;
