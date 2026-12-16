import { io } from "socket.io-client";

// "http://localhost:5000/api" → "http://localhost:5000"
const SERVER_URL = import.meta.env.VITE_API_URL.replace(/\/api$/, "");

export const createSocket = () =>
  io(SERVER_URL, {
    auth: { token: localStorage.getItem("token") },
  });