const fs = require('fs');
const path = require('path');

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
}

/**
 * Logger Middleware
 * Logs all incoming requests and outgoing responses
 * Format: [timestamp] METHOD PATH STATUS DURATION_MS
 */
const loggerMiddleware = (req, res, next) => {
  const startTime = Date.now();
  
  const logEntry = {
    timestamp: new Date().toISOString(),
    method: req.method,
    path: req.path,
    query: Object.keys(req.query).length > 0 ? req.query : undefined,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  };

  // Override res.send to capture response
  const originalSend = res.send;
  res.send = function (data) {
    const duration = Date.now() - startTime;
    logEntry.statusCode = res.statusCode;
    logEntry.duration_ms = duration;
    logEntry.responseSize = Buffer.byteLength(JSON.stringify(data));
    
    console.log(
      `[${logEntry.timestamp}] ${logEntry.method} ${logEntry.path} ${logEntry.statusCode} ${duration}ms`
    );
    
    // Write to file
    fs.appendFileSync(
      path.join(logsDir, 'access.log'),
      JSON.stringify(logEntry) + '\n'
    );

    return originalSend.call(this, data);
  };

  // Also override res.json for JSON responses
  const originalJson = res.json;
  res.json = function (data) {
    const duration = Date.now() - startTime;
    logEntry.statusCode = res.statusCode;
    logEntry.duration_ms = duration;
    logEntry.responseSize = Buffer.byteLength(JSON.stringify(data));
    
    console.log(
      `[${logEntry.timestamp}] ${logEntry.method} ${logEntry.path} ${logEntry.statusCode} ${duration}ms`
    );
    
    fs.appendFileSync(
      path.join(logsDir, 'access.log'),
      JSON.stringify(logEntry) + '\n'
    );

    return originalJson.call(this, data);
  };

  next();
};

module.exports = loggerMiddleware;
