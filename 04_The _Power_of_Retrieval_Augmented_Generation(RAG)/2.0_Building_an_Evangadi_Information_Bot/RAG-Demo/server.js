import dotenv from 'dotenv';
import cors from 'cors';
import express from 'express';
import {db} from './db/db.config.js';
import { mainRouter } from './src/modules/mainRouter/mainRouter.js';
import { errorHandler } from './src/middleware/error-handler.js';
dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());
// Parse incoming JSON request bodies into req.body
app.use(express.json());
// Parse URL-encoded form bodies (e.g. HTML form submissions)
app.use(express.urlencoded({ extended: true }));


// Simple liveness probe to confirm the server is up
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

// Mount all feature routes under the /api prefix
app.use('/api', mainRouter);
// Centralized error handler must be registered LAST, after all routes
app.use(errorHandler);

// Verify the DB connection before accepting traffic, then start listening
const startServer = async () => {
  try {
    // Grab a connection from the pool to prove the DB is reachable...
    const connection = await db.getConnection();
    if(connection) {
      console.log('Successfully connected to MySQL database.');
    }
    // ...then immediately return it to the pool
    connection.release();
    app.listen(process.env.PORT, () => {
      console.log(`RAG demo server running at http://localhost:${process.env.PORT}`);
    });
  } catch (error) {
    // Fail fast: if MySQL is unreachable, don't start a broken server
    console.error(
      'Failed to connect to MySQL. Server not started.',
      error.message,
    );
    process.exit(1);
  }
};


startServer();