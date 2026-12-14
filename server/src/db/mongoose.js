const mongoose = require('mongoose');

let isConnected = false;

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.log('[DB] MONGO_URI not set — running in fast in-memory seedData mode.');
    return false;
  }
  if (isConnected || mongoose.connection.readyState === 1) {
    return true;
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    isConnected = true;
    console.log('[DB] Connected to MongoDB successfully.');
    return true;
  } catch (err) {
    console.warn(`[DB] MongoDB connection failed (${err.message}). Falling back to in-memory seedData mode.`);
    return false;
  }
}

const UserSchema = new mongoose.Schema({
  phone: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  role: { type: String, enum: ['farmer', 'worker', 'buyer', 'admin'], required: true },
  state: String,
  district: String,
  landSizeAcres: Number,
  cropsGrown: [String],
  digilockerVerified: { type: Boolean, default: false },
  aadhaarSimVerified: { type: Boolean, default: false },
}, { timestamps: true });

const CropListingSchema = new mongoose.Schema({
  farmerId: { type: String, required: true },
  farmerName: String,
  cropName: { type: String, required: true },
  variety: String,
  quantity: { type: Number, required: true },
  unit: String,
  askingPrice: { type: Number, required: true },
  mspPrice: Number,
  forecastPrice: Number,
  images: [String],
  state: String,
  district: String,
  status: { type: String, default: 'AVAILABLE' },
}, { timestamps: true });
CropListingSchema.index({ state: 1, cropName: 1, status: 1 });

const OrderSchema = new mongoose.Schema({
  buyerId: { type: String, required: true },
  listingId: { type: String, required: true },
  quantity: { type: Number, required: true },
  agreedPrice: Number,
  totalAmount: Number,
  status: { type: String, default: 'ESCROW_HELD' },
  paymentId: String,
  deliveryStatus: { type: String, default: 'PICKUP_SCHEDULED' },
  deliveryAddress: String,
}, { timestamps: true });

const JobPostingSchema = new mongoose.Schema({
  farmerId: { type: String, required: true },
  taskType: { type: String, required: true },
  wageOffered: { type: Number, required: true },
  workersNeeded: { type: Number, required: true },
  state: String,
  district: String,
  status: { type: String, default: 'OPEN' },
  applicants: [{ workerId: String, status: String, appliedAt: Date }],
}, { timestamps: true });
JobPostingSchema.index({ status: 1, state: 1 });

const ChatMessageSchema = new mongoose.Schema({
  contextId: { type: String, required: true, index: true },
  senderId: { type: String, required: true },
  senderName: String,
  message: { type: String, required: true },
}, { timestamps: true });

const ReviewSchema = new mongoose.Schema({
  targetUserId: { type: String, required: true, index: true },
  reviewerId: { type: String, required: true },
  reviewerName: String,
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: String,
}, { timestamps: true });

module.exports = {
  connectDB,
  models: {
    User: mongoose.models.User || mongoose.model('User', UserSchema),
    CropListing: mongoose.models.CropListing || mongoose.model('CropListing', CropListingSchema),
    Order: mongoose.models.Order || mongoose.model('Order', OrderSchema),
    JobPosting: mongoose.models.JobPosting || mongoose.model('JobPosting', JobPostingSchema),
    ChatMessage: mongoose.models.ChatMessage || mongoose.model('ChatMessage', ChatMessageSchema),
    Review: mongoose.models.Review || mongoose.model('Review', ReviewSchema),
  }
};
