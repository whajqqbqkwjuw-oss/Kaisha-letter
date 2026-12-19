import { zones, defaultZone } from '../public/js/time.js';
import mongoose from 'mongoose';
import { choices } from '../public/js/options.js';
import { limits, identifier, secret } from '../utils/validators.js';
const fields = Object.fromEntries(Object.entries(limits).map(([key, maxlength]) => [key, { type: String, maxlength, required: key !== 'description' }]));
const schema = new mongoose.Schema({
  ...fields, ...Object.fromEntries(Object.entries(choices).map(([key, values]) => [key, { type: String, enum: values, required: true, default: key === 'alignment' || key === 'background' ? values[0] : undefined }])),
  publicId: {type: String, required: true, unique: true, match: identifier},
  music: {type: String, default: null, match: secret}, gallery: {type: Boolean, default: false},
  shareHash: {type: String, select: false, match: secret}, managementHash: {type: String, required: true, select: false, match: secret},
  accessHash: {type: String, select: false, match: secret}, accessSalt: {type: String, select: false, match: identifier},
  timezone: {type: String, enum: zones, default: defaultZone},
  publishAt: {type: Date, default: null},
  retention: {type: Boolean, default: false},
  cleanupAt: {type: Date},
  expiresAt: {type: Date, default: null}, revoked: {type: Boolean, default: false}
}, {timestamps: true, optimisticConcurrency: true, strict: 'throw', bufferCommands: false});
schema.index({privacy: 1, gallery: 1, revoked: 1, createdAt: -1, publicId: 1});
schema.index({cleanupAt: 1}, {expireAfterSeconds: 0, partialFilterExpression: {retention: true}});
schema.index({privacy: 1, gallery: 1, revoked: 1, category: 1, createdAt: -1, publicId: 1});
export default mongoose.model('Letter', schema);
