import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

const initialState = {
  user: null,
  token: localStorage.getItem("token") || null,
  loading: false,
  error: null,
  updateLoading: false,
  updateError: null,
};

export const fetchDoctorProfile = createAsyncThunk(
  "doctor/fetchProfile",
  async (_, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.token;
      const res = await fetch("https://shefaa-backend.vercel.app/api/doctor/profile", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data.message);
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateDoctorProfile = createAsyncThunk(
  "doctor/updateProfile",
  async (formData, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.token;

      // formData is either a FormData object (with image) or a plain object
      const isFormData = formData instanceof FormData;

      const res = await fetch("https://shefaa-backend.vercel.app/api/doctor/profile", {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          // ❌ Don't set Content-Type when sending FormData —
          // the browser sets it automatically with the correct boundary.
          // For plain JSON we set it manually.
          ...(!isFormData && { "Content-Type": "application/json" }),
        },
        body: isFormData ? formData : JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) return rejectWithValue(data.message);
      return data.doctor;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState,

  reducers: {
    setUser: (state, action) => {
      state.user = action.payload;
    },
    setToken: (state, action) => {
      state.token = action.payload;
      localStorage.setItem("token", action.payload);
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      localStorage.removeItem("token");
    },
  },

  extraReducers: (builder) => {
    builder
      // ── fetch ──
      .addCase(fetchDoctorProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDoctorProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
      })
      .addCase(fetchDoctorProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // ── update ──
      .addCase(updateDoctorProfile.pending, (state) => {
        state.updateLoading = true;
        state.updateError = null;
      })
      .addCase(updateDoctorProfile.fulfilled, (state, action) => {
        state.updateLoading = false;
        // Merge the updated doctor fields into the existing user object
        state.user = { ...state.user, ...action.payload };
      })
      .addCase(updateDoctorProfile.rejected, (state, action) => {
        state.updateLoading = false;
        state.updateError = action.payload;
      });
  },
});

export const { setUser, setToken, logout } = authSlice.actions;
export default authSlice.reducer;