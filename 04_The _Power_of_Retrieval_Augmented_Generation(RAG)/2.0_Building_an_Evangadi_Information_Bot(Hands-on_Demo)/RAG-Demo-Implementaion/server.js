import dotenv from 'dotenv';
import express from 'express';
import {db} from './db/db.config.js';

dotenv.config();
const app = express();
app.use(express.json());

const StartServer = async () =>{
 
  const connectDB = await db.getConnection();

  if(connectDB){
    console.log('Database connected successfully');
  }

  app.listen(process.env.PORT, () => {
  console.log(`Server is running on port ${process.env.PORT}`);
})
}


StartServer();