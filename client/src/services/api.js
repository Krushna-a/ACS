import axios from "axios";
import toast from "react-hot-toast";

const api = axios.create({
  baseURL: "/api",
  timeout: 30000,
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message = err.response?.data?.error || "Something went wrong";
    if (err.response?.status === 401) {
      // Clear auth and redirect
      localStorage.removeItem("acs-auth");
      window.location.href = "/login";
    } else if (err.response?.status !== 404) {
      toast.error(message);
    }
    return Promise.reject(err);
  },
);

export default api;
