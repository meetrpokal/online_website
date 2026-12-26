import { v2 as cloudinary } from 'cloudinary';

const PLACEHOLDERS = ['your_cloud_name', 'your_api_key', 'your_api_secret'];

export const isCloudinaryConfigured = () => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) return false;
  if (
    PLACEHOLDERS.includes(cloudName) ||
    PLACEHOLDERS.includes(apiKey) ||
    PLACEHOLDERS.includes(apiSecret)
  ) {
    return false;
  }
  return true;
};

export const configureCloudinary = () => {
  if (!isCloudinaryConfigured()) return false;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
    secure: true,
  });
  return true;
};

export const uploadBufferToCloudinary = (buffer, folder = 'artificial-jewellery-store/products') =>
  new Promise((resolve, reject) => {
    if (!configureCloudinary()) {
      const err = new Error(
        'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env.'
      );
      err.status = 503;
      reject(err);
      return;
    }

    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
        });
      }
    );

    stream.end(buffer);
  });
