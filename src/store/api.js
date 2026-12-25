// src/store/api.js
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const BASE = "https://shefaa-backend.vercel.app/api";

export const api = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: BASE,
    // ✅ cache: "no-store" tells the browser's fetch() to never use the
    // disk cache — so the server always gets a real request and returns
    // a fresh 200 + body instead of a 304 with an empty body.
    // This works at the fetch() layer and does NOT add any request
    // headers, so it is safe with your backend's CORS policy.
    fetchFn: (input, init) =>
      fetch(input, { ...init, cache: "no-store" }),
    prepareHeaders: (headers) => {
      const token = localStorage.getItem("token");
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  keepUnusedDataFor: 300,
  tagTypes: ["User", "Clinic", "Patients", "Reviews", "Payments", "Appointments", "Slots"],
  endpoints: (builder) => ({
    // ── Auth ──
    getMe: builder.query({
      query: () => "/auth/me",
      providesTags: ["User"],
    }),

    // ── Doctor Profile ──
    getDoctorProfile: builder.query({
      query: () => "/doctor/profile",
      providesTags: ["User", "Clinic"],
    }),

    // PUT /doctor/profile
    updateDoctorProfile: builder.mutation({
      query: (formData) => ({
        url: "/doctor/profile",
        method: "PUT",
        body: formData,
      }),
      invalidatesTags: ["User"],
    }),

    // ── Clinics ──
    getClinic: builder.query({
      query: (id) => `/clinic/${id}`,
      providesTags: (result, error, id) => [{ type: "Clinic", id }],
    }),

    createClinic: builder.mutation({
      query: (payload) => ({
        url: "/clinic",
        method: "POST",
        body: payload,
      }),
      invalidatesTags: ["User", "Clinic"],
    }),

    editClinic: builder.mutation({
      query: ({ id, ...payload }) => ({
        url: `/clinic/${id}`,
        method: "PUT",
        body: payload,
      }),
      invalidatesTags: (result, error, { id }) => ["User", "Clinic", { type: "Clinic", id }],
    }),

    deleteClinic: builder.mutation({
      query: (id) => ({
        url: `/clinic/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["User", "Clinic"],
    }),

    // ── Day Slots ──
    getDaySlots: builder.query({
      query: ({ clinicId, date }) => `/clinic/${clinicId}/day-slots?date=${date}`,
      providesTags: (result, error, { clinicId, date }) => [
        { type: "Slots", id: `${clinicId}-${date}` },
      ],
      keepUnusedDataFor: 60,
    }),

    // ── Patients ──
    getPatients: builder.query({
      query: () => "/patients",
      providesTags: ["Patients"],
    }),

    // ── Reviews ──
    getReviews: builder.query({
      query: (doctorId) => `/reviews/doctor/${doctorId}`,
      providesTags: ["Reviews"],
    }),

    // ── Payments ──
    getPayments: builder.query({
      query: () => "/payments",
      providesTags: ["Payments"],
    }),

    // ── Appointments ──
    getAppointments: builder.query({
      query: () => "/appointments/my",
      keepUnusedDataFor: 300,
      providesTags: ["Appointments"],
    }),

    // ── AI Chat ──
    sendAIChatMessage: builder.mutation({
      query: ({ message, history }) => ({
        url: "/doctor/ai/chat",
        method: "POST",
        body: { message, history },
      }),
    }),

    // ── AI Daily Brief ──
    getAIBrief: builder.query({
      query: (lang) => `/doctor/ai/brief?lang=${lang}`,
    }),

    // ── AI Financial Analysis ──
    getAIFinancials: builder.query({
      query: (lang) => `/doctor/ai/financials?lang=${lang}`,
    }),
    // ── Billing ──
   // ── Billing ──
    getBillingSummary: builder.query({
      query: ({ month, year }) => `/doctor/summary?month=${month}&year=${year}`,
      providesTags: ["Payments"],
    }),

    payPlatformFee: builder.mutation({
      query: ({ month, year }) => ({
        url: "/doctor/pay",
        method: "POST",
        body: { month, year },
      }),
      invalidatesTags: ["Payments"],
    }),

    getBillingHistory: builder.query({
      query: () => "/doctor/history",
      providesTags: ["Payments"],
    }),
  }),
});
export const {
  useGetMeQuery,
  useGetDoctorProfileQuery,
  useUpdateDoctorProfileMutation,
  useGetClinicQuery,
  useCreateClinicMutation,
  useEditClinicMutation,
  useDeleteClinicMutation,
  useGetDaySlotsQuery,
  useGetPatientsQuery,
  useGetReviewsQuery,
  useGetPaymentsQuery,
  useGetAppointmentsQuery,
  useSendAIChatMessageMutation,
  useGetAIBriefQuery,
  useGetAIFinancialsQuery,
  useGetBillingSummaryQuery,
  usePayPlatformFeeMutation,
  useGetBillingHistoryQuery,
} = api;