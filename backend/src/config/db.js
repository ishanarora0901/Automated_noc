import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/digital_noc');
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    console.log('NOTE: Since this is a demonstration environment, if MongoDB Atlas connection fails, ensure your IP is whitelisted or a local instance is running.');
  }
};
