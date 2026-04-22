import { apiClient } from "./apiClient";
import { setTokens } from "../lib/tokens";

export const shopApi = {
  register: async (payload) => {
    const resp = await apiClient.post("/auth/register", payload);
    return resp.data;
  },
  login: async (payload) => {
    const resp = await apiClient.post("/auth/login", payload);
    const { accessToken, refreshToken } = resp.data || {};
    if (accessToken && refreshToken) setTokens({ accessToken, refreshToken });
    return resp.data;
  },
  me: async () => {
    const resp = await apiClient.get("/auth/me");
    return resp.data;
  },
  listProducts: async () => {
    const resp = await apiClient.get("/products");
    return resp.data;
  },
  getProduct: async (id) => {
    const resp = await apiClient.get(`/products/${id}`);
    return resp.data;
  },
  createProduct: async (payload) => {
    const resp = await apiClient.post("/products", payload);
    return resp.data;
  },
  updateProduct: async (id, payload) => {
    const resp = await apiClient.put(`/products/${id}`, payload);
    return resp.data;
  },
  deleteProduct: async (id) => {
    const resp = await apiClient.delete(`/products/${id}`);
    return resp.data;
  },
  listUsers: async () => {
    const resp = await apiClient.get("/users");
    return resp.data;
  },
  updateUser: async (id, payload) => {
    const resp = await apiClient.put(`/users/${id}`, payload);
    return resp.data;
  },
  blockUser: async (id) => {
    const resp = await apiClient.delete(`/users/${id}`);
    return resp.data;
  },
};

