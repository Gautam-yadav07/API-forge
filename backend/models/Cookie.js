const mongoose = require('mongoose');

const cookieSchema = new mongoose.Schema({
  workspaceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace',
    required: true,
  },
  domain: {
    type: String, // e.g. "localhost", "example.com"
    required: true,
  },
  key: {
    type: String, // e.g. "token"
    required: true,
  },
  value: {
    type: String,
    required: true,
  },
  expires: {
    type: Date,
  },
  path: {
    type: String,
    default: '/',
  }
}, { timestamps: true });

// Ensure uniqueness per workspace, domain, and cookie key
cookieSchema.index({ workspaceId: 1, domain: 1, key: 1 }, { unique: true });

module.exports = mongoose.model('Cookie', cookieSchema);
