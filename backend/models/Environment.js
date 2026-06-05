const mongoose = require('mongoose');

const environmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'Workspace',
    },
    variables: [
      {
        key: { type: String, required: true },
        value: { type: String, default: '' },
        enabled: { type: Boolean, default: true },
      },
    ],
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

const Environment = mongoose.model('Environment', environmentSchema);
module.exports = Environment;
