const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const isCloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
);

if (!isCloudinaryConfigured) {
  console.warn(
    '[cloudinary] Credentials are not fully configured. Media upload endpoints will return an error until CLOUDINARY_* env vars are set.'
  );
}

module.exports = { cloudinary, isCloudinaryConfigured };
