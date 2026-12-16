import axios from 'axios';

// Temel Axios nesnesini oluştur (.env dosyasından URL'i çek)
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
});

// REQUEST INTERCEPTOR: Giden her isteğin arasına girip Token'ı otomatik ekler
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      // Spring Boot standartlarına uygun Bearer token eklemesi
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// RESPONSE INTERCEPTOR: Gelen cevapların arasına girip hataları (Örn: Süresi biten Token) yakalar
axiosInstance.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Eğer backend 401 (Yetkisiz) dönerse, token patlamış/süresi dolmuş demektir
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login'; // Kullanıcıyı güvenli bir şekilde login'e atar
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;