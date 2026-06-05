const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const connectDB = require('./config/db');

// Load env vars
dotenv.config();

// Connect to database
connectDB();

const app = express();

// Middleware
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());
app.use(morgan('dev'));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/workspaces', require('./routes/workspaceRoutes'));
app.use('/api/collections', require('./routes/collectionRoutes'));
app.use('/api/requests', require('./routes/requestRoutes'));
app.use('/api/folders', require('./routes/folderRoutes'));
app.use('/api/environments', require('./routes/environmentRoutes'));
app.use('/api/history', require('./routes/historyRoutes'));
app.use('/api/proxy', require('./routes/proxyRoutes'));
app.use('/api/database', require('./routes/databaseRoutes'));

app.get('/', (req, res) => {
  res.send('API Testing Tool Backend is running');
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

