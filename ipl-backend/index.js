// Importing required packages
import express from 'express';              // Web framework for Node.js
import mongoose from 'mongoose';            // ODM (Object Data Modeling) library for MongoDB
import dotenv from 'dotenv';                // Loads environment variables from .env file
import bodyParser from 'body-parser';       // Middleware to parse incoming request bodies (JSON, URL-encoded, etc.)
import cors from 'cors';                    // Middleware to allow cross-origin requests
import matchRoutes from './routes/matchRoutes.js'; // Import custom route handlers for match APIs


dotenv.config();


const app = express();

app.use(cors());


app.use(bodyParser.json());


app.use('/api/matches', matchRoutes);


mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log('MongoDB connected');  

       
        app.listen(process.env.PORT, () => {
            console.log(`Server running on port ${process.env.PORT}`);
        });
    })
    .catch(err => console.log(err));  // Log connection error if any
