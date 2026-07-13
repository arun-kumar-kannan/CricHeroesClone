const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');

dotenv.config({ path: __dirname + '/../../.env' });

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const adminEmail = 'admin@cricheroes.com';
    const existingAdmin = await User.findOne({ email: adminEmail });

    if (existingAdmin) {
      console.log('Admin user already exists:', adminEmail);
      process.exit(0);
    }

    const adminUser = await User.create({
      name: 'System Admin',
      email: adminEmail,
      password: 'password123',
      role: 'admin',
      isVerified: true,
    });

    console.log('Admin user seeded successfully:');
    console.log(`Email: ${adminUser.email}`);
    console.log(`Password: password123`);

    process.exit(0);
  } catch (err) {
    console.error('Error seeding admin:', err);
    process.exit(1);
  }
};

seedAdmin();
