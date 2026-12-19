import axios from "axios";

// ---- 1- CREATE AXIOS INSTANCE ----
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL, 
  withCredentials: true, 
});

// ---- 2- FLAGS TO CONTROL REFRESH PROCESS ----
let isRefreshing = false;
let failedQueue = [];

// ---- 3- FUNCTION TO PROCESS QUEUE ----
const processQueue = (error, token = null) => {
  failedQueue.forEach((req) => {
    if (error) {
      req.reject(error);
    } else {
      req.resolve(api(req.config));
    }
  });

  failedQueue = [];
};

// ---- 4- RESPONSE INTERCEPTOR ----
api.interceptors.response.use(
  (response) => {
    return response; 
  },

  async (error) => {
    const originalRequest = error.config;

    // If user is unauthorized
    if (error.response?.status === 401 && error.response?.data?.errorCode === 'TOKEN_EXPIRED' && !originalRequest._retry) {
      originalRequest._retry = true;

      // If refresh already in progress → queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject, config: originalRequest });
        });
      }

      // Otherwise start refresh
      isRefreshing = true;

      try {
        await api.post("/auth/refresh");

        processQueue(null);
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError);
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // If error is not 401, just reject normally
    return Promise.reject(error);
  }
);

export default api;
