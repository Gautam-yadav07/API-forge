const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    method: {
      type: String,
      required: true,
      enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],
    },
    url: {
      type: String,
      default: '',
    },
    // Authorization Configuration
    auth: {
      type: { type: String, enum: ['none', 'bearer', 'basic', 'apikey'], default: 'none' },
      bearerToken: { type: String, default: '' },
      basicUsername: { type: String, default: '' },
      basicPassword: { type: String, default: '' },
      apiKeyKey: { type: String, default: '' },
      apiKeyValue: { type: String, default: '' },
      apiKeyAddTo: { type: String, enum: ['header', 'queryParams'], default: 'header' },
    },
    
    // Headers & Params
    headers: {
      type: Array, // Expected: [{ key, value, description, enabled }]
      default: [],
    },
    queryParams: {
      type: Array, // Expected: [{ key, value, description, enabled }]
      default: [],
    },

    // Body Configuration
    bodyType: {
      type: String, 
      enum: ['none', 'json', 'raw', 'xml', 'html', 'binary', 'form-data', 'urlencoded'], 
      default: 'none'
    },
    body: {
      type: String, // Stringified JSON, Raw, XML, HTML, etc.
      default: '',
    },
    formData: {
      type: Array, // Expected: [{ key, value, type: 'text'|'file', enabled, description }]
      default: [],
    },
    urlencoded: {
      type: Array, // Expected: [{ key, value, enabled, description }]
      default: [],
    },
    
    collectionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'Collection',
    },
    folderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Folder',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

const Request = mongoose.model('Request', requestSchema);
module.exports = Request;
