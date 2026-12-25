// src/store/index.js
import { configureStore } from "@reduxjs/toolkit";
import { api } from "./api";
import authReducer from "./authSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    [api.reducerPath]: api.reducer,   // ← add this
  },
  middleware: (getDefault) =>
    getDefault().concat(api.middleware),               // ← and this
});