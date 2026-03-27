import axios from "axios";
import getToken from "./tokenService";

const setupAxiosInterceptor = () => {
  axios.interceptors.request.use(async (config) => {
    const token = await getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  }, (error) => Promise.reject(error));
};

export default setupAxiosInterceptor;