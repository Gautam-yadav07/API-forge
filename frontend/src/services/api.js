import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api', // Make sure proxy and backend are running here
  withCredentials: true, // Send cookies with every request
});

export default api;
