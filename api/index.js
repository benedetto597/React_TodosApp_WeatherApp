'use strict';

require('../backend/node_modules/reflect-metadata');
require('../backend/node_modules/pg');

const serverlessModule = require('../backend/dist/serverless');
const handler = serverlessModule.default || serverlessModule;

module.exports = async (req, res) => {
  try {
    return await handler(req, res);
  } catch (err) {
    console.error('Serverless handler error:', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          statusCode: 500,
          message: 'Internal server error',
        }),
      );
    }
  }
};
