import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'demo_cloud',
  api_key: process.env.CLOUDINARY_API_KEY || '123456789012345',
  api_secret: process.env.CLOUDINARY_API_SECRET || 'demo_secret_key',
});

// Create local uploads directory as fallback
const uploadDir = path.resolve('uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Using disk storage so we can upload locally and optionally push to Cloudinary or serve directly
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  },
});

export const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

export const uploadToCloudinary = async (filePath) => {
  try {
    if (process.env.CLOUDINARY_CLOUD_NAME === 'demo_cloud' || !process.env.CLOUDINARY_API_SECRET) {
      // Return simulated URL pointing to local server static route if cloudinary isn't fully configured
      const fileName = path.basename(filePath);
      return {
        secure_url: `/uploads/${fileName}`,
        public_id: `local_${fileName}`
      };
    }
    const result = await cloudinary.uploader.upload(filePath, {
      folder: 'digital_noc',
      resource_type: 'auto',
    });
    return result;
  } catch (error) {
    console.error('Cloudinary upload error, falling back to local file:', error);
    const fileName = path.basename(filePath);
    return {
      secure_url: `/uploads/${fileName}`,
      public_id: `local_${fileName}`
    };
  }
};
