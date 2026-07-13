const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const { cloudinary } = require('../config/cloudinary');
const AppError = require('../utils/appError');

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return cb(new AppError('Only JPG and PNG image files are allowed.', 400), false);
  }
  cb(null, true);
};

/**
 * Builds a multer instance that streams directly to a Cloudinary folder,
 * with per-asset-type size limits per SRS Section 15 (photos 5MB, banners 8MB).
 */
const buildUploader = (folder, maxSizeMb) => {
  const storage = new CloudinaryStorage({
    cloudinary,
    params: {
      folder: `cricheroes-clone/${folder}`,
      allowed_formats: ['jpg', 'jpeg', 'png'],
      transformation: [{ quality: 'auto', fetch_format: 'auto' }],
    },
  });

  return multer({
    storage,
    fileFilter,
    limits: { fileSize: maxSizeMb * 1024 * 1024 },
  });
};

const uploadPlayerPhoto = buildUploader('players', 5).single('photo');
const uploadTeamLogo = buildUploader('teams', 5).single('logo');
const uploadTournamentBanner = buildUploader('tournaments', 8).single('banner');

/** Wraps a multer .single() handler so multer's own errors flow through our error middleware. */
const wrap = (multerHandler) => (req, res, next) => {
  multerHandler(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return next(new AppError('File is too large.', 400));
      }
      return next(err);
    }
    next();
  });
};

module.exports = {
  uploadPlayerPhoto: wrap(uploadPlayerPhoto),
  uploadTeamLogo: wrap(uploadTeamLogo),
  uploadTournamentBanner: wrap(uploadTournamentBanner),
};
