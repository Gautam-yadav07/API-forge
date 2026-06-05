const mongoose = require('mongoose');

const historySchema = new mongoose.Schema(
  {
    requestName: { type: String, default: 'History Request' },
    method: { type: String, required: true },
    url: { type: String, required: true },
    auth: { type: Object, default: {} },
    headers: { type: Array, default: [] },
    queryParams: { type: Array, default: [] },
    bodyType: { type: String, default: 'none' },
    body: { type: String, default: '' },
    formData: { type: Array, default: [] },
    urlencoded: { type: Array, default: [] },

    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const History = mongoose.model('History', historySchema);
module.exports = History;
