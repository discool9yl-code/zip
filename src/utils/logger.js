'use strict';

function write(level, message, ...args) {
  const time = new Date().toISOString();
  const line = `[${time}] [${level}] ${message}`;
  if (level === 'ERROR') console.error(line, ...args);
  else if (level === 'WARN') console.warn(line, ...args);
  else console.log(line, ...args);
}

const logger = {
  info: (message, ...args) => write('INFO', message, ...args),
  warn: (message, ...args) => write('WARN', message, ...args),
  error: (message, ...args) => write('ERROR', message, ...args),
};

module.exports = { logger };
