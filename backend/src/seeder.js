import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { User } from './models/User.js';
import { NocRequest } from './models/NocRequest.js';
import { AuditLog } from './models/AuditLog.js';
import { connectDB } from './config/db.js';

dotenv.config();

const seedData = async () => {
  try {
    await connectDB();

    // Clear existing data
    await User.deleteMany();
    await NocRequest.deleteMany();
    await AuditLog.deleteMany();

    console.log('Existing database collections cleared.');

    // Create default users
    const users = await User.create([
      {
        name: 'Super Administrator',
        email: 'admin@digitalnoc.gov',
        password: 'password123',
        role: 'Admin',
        phone: '9876543210',
      },
      {
        name: 'Dr. Ramesh Sharma (Chief Medical Officer)',
        email: 'cmo@cityhospital.com',
        password: 'password123',
        role: 'Hospital',
        phone: '9876543211',
        hospitalName: 'City General Hospital',
        designation: 'Chief Medical Officer',
      },
      {
        name: 'Inspector Vijay Kumar',
        email: 'vijay@police.gov',
        password: 'password123',
        role: 'Police',
        phone: '9876543212',
        policeStation: 'Central Police Station',
        designation: 'Station House Officer',
      },
      {
        name: 'Amit Verma (Family Member)',
        email: 'amit@verma.com',
        password: 'password123',
        role: 'Family',
        phone: '9876543213',
        aadhaarNumber: '123456789012',
      },
    ]);

    console.log('Default users seeded successfully:');
    console.log('1. Admin: admin@digitalnoc.gov / password123');
    console.log('2. Hospital: cmo@cityhospital.com / password123');
    console.log('3. Police: vijay@police.gov / password123');
    console.log('4. Family: amit@verma.com / password123');

    process.exit();
  } catch (error) {
    console.error(`Seeding Error: ${error.message}`);
    process.exit(1);
  }
};

seedData();
