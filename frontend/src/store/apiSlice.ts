import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { type UnknownAction, type ThunkDispatch, type TypedStartListening } from "@reduxjs/toolkit";
import { API_BASE, getToken, setToken, clearToken } from "@/lib/api";
import { setSellerSession, setAdminSession, setCustomerSession, logout as logoutAction } from "@/store/authSlice";
import type {
  ActivityLogFilters,
  ActivityLogPage,
  AdminBuyer,
  AdminOrderFilters,
  AdminOrdersPage,
  AdminReview,
  AdSettings,
  HomeSettings,
  Banner,
  BannerPlacement,
  BoostPricing,
  ChatMessage,
  Conversation,
  CreateOrderInput,
  Customer,
  DashboardMetrics,
  DataSummary,
  SearchInsights,
  SearchLogPage,
  SocialClickPeriod,
  SocialClickReport,
  AdminSocialClickRow,
  AnalyticsData,
  StorageUsage,
  StoreReviewItem,
  ManualPaymentSettings,
  ModerationStatus,
  Order,
  OrderStatus,
  Payment,
  PaymentRequest,
  PaymentRequestMethod,
  PaymentRequestStatus,
  Plan,
  PlanId,
  PlanConfigInput,
  PlanPaymentConfig,
  PaymentCurrency,
  SubscriptionSettings,
  Product,
  ProductReviews,
  ProductWithStore,
  Review,
  ReviewStatus,
  Seller,
  SellerStatus,
  Store,
  StoreLanding,
  StoreStatus,
  StorePayout,
  SubscriptionStatus,
} from "@/lib/types";
import type { SocialPlatform } from "@/lib/socials";

/* ── Types ──────────────────────────────────────────────────────────────── */

export interface SellerAuthResponse { token: string; seller: Seller }
export interface AdminAuthResponse { token: string; admin: { id: string; name: string; email: string } }
export interface CustomerAuthResponse { token: string; customer: Customer }
export interface SignupInput { name: string; phone: string; email: string; country: string; password: string }

type MeResponse =
  | { role: "seller"; seller: Seller; store: Store | null }
  | { role: "admin"; admin: { id: string; name: string; email: string } }
  | { role: "customer"; customer: Customer };

/* ── Base query with auth header ────────────────────────────────────────── */

const baseQuery = fetchBaseQuery({
  baseUrl: API_BASE,
  prepareHeaders: (headers) => {
    const token = getToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return headers;
  },
});

/* ── API slice ──────────────────────────────────────────────────────────── */

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: ["Product", "Store", "Seller", "Order", "Review", "Payment", "Banner", "PaymentRequest", "Wishlist", "Conversation", "AdSettings", "BoostConfig", "HomeSettings"],
  endpoints: (builder) => ({

    // ── Auth ──────────────────────────────────────────────────────────────
    loginSeller: builder.mutation<SellerAuthResponse, { email: string; password: string }>({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
    }),
    /** No session yet: the seller must click the emailed verification link. */
    signupSeller: builder.mutation<{ needsVerification: true; email: string }, SignupInput>({
      query: (body) => ({ url: "/auth/signup", method: "POST", body }),
    }),
    verifyEmail: builder.mutation<{ ok: true }, { token: string }>({
      // A stalled proxy/API must not leave the person on the verification
      // screen forever. The page handles this timeout and offers a retry path.
      query: (body) => ({ url: "/auth/verify-email", method: "POST", body, timeout: 15_000 }),
    }),
    resendVerification: builder.mutation<{ ok: true }, { email: string }>({
      query: (body) => ({ url: "/auth/resend-verification", method: "POST", body }),
    }),
    loginAdmin: builder.mutation<AdminAuthResponse, { email: string; password: string }>({
      query: (body) => ({ url: "/admin/login", method: "POST", body }),
    }),
    getMe: builder.query<MeResponse, void>({
      query: () => "/auth/me",
    }),
    loginCustomer: builder.mutation<CustomerAuthResponse, { email: string; password: string }>({
      query: (body) => ({ url: "/auth/customer/login", method: "POST", body }),
    }),
    signupCustomer: builder.mutation<CustomerAuthResponse, SignupInput>({
      query: (body) => ({ url: "/auth/customer/signup", method: "POST", body }),
    }),
    forgotPassword: builder.mutation<{ ok: true }, { email: string }>({
      query: (body) => ({ url: "/auth/forgot-password", method: "POST", body }),
    }),
    resetPassword: builder.mutation<{ ok: true; role: "seller" | "customer" }, { token: string; password: string }>({
      query: (body) => ({ url: "/auth/reset-password", method: "POST", body }),
    }),

    // ── Public / customer ─────────────────────────────────────────────────
    getPublicStores: builder.query<Store[], { q?: string; city?: string }>({
      query: (params) => ({ url: "/public/stores", params }),
      providesTags: ["Store"],
    }),
    getStoreBySlug: builder.query<Store | null, string>({
      query: (slug) => `/public/stores/${slug}`,
      providesTags: ["Store"],
    }),
    getStoreProducts: builder.query<Product[], { storeId: string; publicOnly?: boolean }>({
      query: ({ storeId, publicOnly }) => ({
        url: `/public/stores/${storeId}/products`,
        params: publicOnly ? { publicOnly: "true" } : {},
      }),
      providesTags: ["Product"],
    }),
    getProduct: builder.query<ProductWithStore | null, string>({
      query: (id) => `/public/products/${id}`,
      providesTags: ["Product"],
    }),
    getCities: builder.query<string[], void>({
      query: () => "/public/cities",
      providesTags: ["Store"],
    }),
    getRelatedProducts: builder.query<ProductWithStore[], string>({
      query: (id) => `/public/products/${id}/related`,
      providesTags: ["Product"],
    }),
    searchProducts: builder.query<ProductWithStore[], { q?: string; category?: string; city?: string; area?: string; country?: string; source?: string }>({
      query: (params) => ({ url: "/public/search", params }),
      providesTags: ["Product"],
    }),

    trackSocialClick: builder.mutation<{ ok: boolean }, { storeId: string; platform: SocialPlatform }>({
      query: ({ storeId, platform }) => ({ url: `/public/stores/${storeId}/social-click`, method: "POST", body: { platform } }),
    }),
    trackButtonClick: builder.mutation<{ ok: boolean }, { productId: string; button: "add_to_cart" | "buy_now" }>({
      query: ({ productId, button }) => ({
        url: `/public/products/${productId}/button-click`,
        method: "POST",
        body: { button },
      }),
    }),
    trackStoreWhatsappClick: builder.mutation<{ ok: boolean }, string>({
      query: (storeId) => ({ url: `/public/stores/${storeId}/whatsapp-click`, method: "POST" }),
    }),
    trackWhatsappClick: builder.mutation<{ ok: boolean }, string>({
      query: (productId) => ({ url: `/public/products/${productId}/whatsapp-click`, method: "POST" }),
    }),
    sendContactForm: builder.mutation<{ ok: true }, { name: string; email: string; subject: string; message: string }>({
      query: (body) => ({ url: "/public/contact", method: "POST", body }),
    }),

    // ── Reviews ───────────────────────────────────────────────────────────
    getProductReviews: builder.query<ProductReviews, string>({
      query: (productId) => `/public/products/${productId}/reviews`,
      providesTags: ["Review"],
    }),
    createReview: builder.mutation<Review, { productId: string; customerName: string; rating: number; comment?: string }>({
      query: ({ productId, ...body }) => ({ url: `/public/products/${productId}/reviews`, method: "POST", body }),
      invalidatesTags: ["Review", "Product"],
    }),

    // ── Orders ────────────────────────────────────────────────────────────
    createOrder: builder.mutation<Order, CreateOrderInput>({
      query: (body) => ({ url: "/public/orders", method: "POST", body }),
      invalidatesTags: ["Order"],
    }),
    getOrdersByIds: builder.query<Order[], string[]>({
      query: (ids) => ({ url: "/public/orders/by-ids", params: { ids: ids.join(",") } }),
      providesTags: ["Order"],
    }),
    getSellerOrders: builder.query<Order[], void>({
      query: () => "/seller/orders",
      providesTags: ["Order"],
    }),
    updateOrderStatus: builder.mutation<Order, { id: string; status: OrderStatus }>({
      query: ({ id, status }) => ({ url: `/seller/orders/${id}/status`, method: "PATCH", body: { status } }),
      invalidatesTags: ["Order"],
    }),

    // ── Customer account ─────────────────────────────────────────────────
    getMyOrdersCustomer: builder.query<Order[], void>({
      query: () => "/customer/orders",
      providesTags: ["Order"],
    }),
    getWishlist: builder.query<ProductWithStore[], void>({
      query: () => "/customer/wishlist",
      providesTags: ["Wishlist"],
    }),
    addToWishlist: builder.mutation<{ ok: boolean }, string>({
      query: (productId) => ({ url: "/customer/wishlist", method: "POST", body: { productId } }),
      invalidatesTags: ["Wishlist"],
    }),
    removeFromWishlist: builder.mutation<{ ok: boolean }, string>({
      query: (productId) => ({ url: `/customer/wishlist/${productId}`, method: "DELETE" }),
      invalidatesTags: ["Wishlist"],
    }),

    // ── Chat ──────────────────────────────────────────────────────────────
    startConversation: builder.mutation<Conversation, { storeId: string; productId?: string; productName?: string }>({
      query: (body) => ({ url: "/customer/conversations", method: "POST", body }),
      invalidatesTags: ["Conversation"],
    }),
    getMyConversations: builder.query<Conversation[], void>({
      query: () => "/customer/conversations",
      providesTags: ["Conversation"],
    }),
    getCustomerMessages: builder.query<ChatMessage[], string>({
      query: (conversationId) => `/customer/conversations/${conversationId}/messages`,
    }),
    getSellerConversations: builder.query<Conversation[], void>({
      query: () => "/seller/conversations",
      providesTags: ["Conversation"],
    }),
    getSellerMessages: builder.query<ChatMessage[], string>({
      query: (conversationId) => `/seller/conversations/${conversationId}/messages`,
    }),

    // ── Seller ────────────────────────────────────────────────────────────
    getSeller: builder.query<Seller, void>({
      query: () => "/seller/me",
      providesTags: ["Seller"],
    }),
    submitKyc: builder.mutation<Seller, { cnicFront: string; cnicBack: string }>({
      query: (body) => ({ url: "/seller/kyc", method: "POST", body }),
      invalidatesTags: ["Seller"],
    }),
    getMyStore: builder.query<Store | null, void>({
      query: () => "/seller/store",
      providesTags: ["Store"],
    }),
    getMyProducts: builder.query<Product[], void>({
      query: () => "/seller/products",
      providesTags: ["Product"],
    }),
    getMySocialClicks: builder.query<SocialClickReport, SocialClickPeriod>({
      query: (days) => ({ url: "/seller/social-clicks", params: { days } }),
    }),
    getDashboardMetrics: builder.query<DashboardMetrics, void>({
      query: () => "/seller/dashboard",
      providesTags: ["Product"],
    }),
    updateStoreLanding: builder.mutation<Store | null, StoreLanding>({
      query: (body) => ({ url: "/seller/store/landing", method: "PATCH", body }),
      invalidatesTags: ["Store"],
    }),
    updateStorePayout: builder.mutation<Store | null, StorePayout>({
      query: (body) => ({ url: "/seller/store/payout", method: "PATCH", body }),
      invalidatesTags: ["Store"],
    }),
    upsertStore: builder.mutation<Store, Partial<Store>>({
      query: (body) => ({ url: "/seller/store", method: "PUT", body }),
      invalidatesTags: ["Store", "Seller"],
    }),
    createProduct: builder.mutation<Product, Partial<Product>>({
      query: (body) => ({ url: "/seller/products", method: "POST", body }),
      invalidatesTags: ["Product"],
    }),
    updateProduct: builder.mutation<Product, { id: string; values: Partial<Product> }>({
      query: ({ id, values }) => ({ url: `/seller/products/${id}`, method: "PUT", body: values }),
      invalidatesTags: ["Product"],
    }),
    deleteProduct: builder.mutation<{ ok: boolean }, string>({
      query: (id) => ({ url: `/seller/products/${id}`, method: "DELETE" }),
      invalidatesTags: ["Product"],
    }),
    adminDeleteProduct: builder.mutation<{ ok: boolean }, string>({
      query: (id) => ({ url: `/admin/products/${id}`, method: "DELETE" }),
      invalidatesTags: ["Product"],
    }),
    adminUpdateProductTags: builder.mutation<Product, { id: string; tags: string[] }>({
      query: ({ id, tags }) => ({ url: `/admin/products/${id}/tags`, method: "PATCH", body: { tags } }),
      invalidatesTags: ["Product"],
    }),
    boostProduct: builder.mutation<
      Product,
      { id: string; days: number; method: PaymentRequestMethod; reference: string; proofUrl?: string }
    >({
      query: ({ id, ...body }) => ({ url: `/seller/products/${id}/boost`, method: "POST", body }),
      invalidatesTags: ["Product", "PaymentRequest"],
    }),
    getBoostPricing: builder.query<BoostPricing, void>({
      query: () => "/seller/boost-pricing",
      providesTags: ["BoostConfig"],
    }),
    changePlan: builder.mutation<Seller, PlanId>({
      query: (planId) => ({ url: "/seller/plan", method: "PATCH", body: { planId } }),
      invalidatesTags: ["Seller"],
    }),
    getSubscriptionStatus: builder.query<{
      planId: PlanId;
      subscriptionStatus: string;
      subscriptionEndsAt: string | null;
      autoRenew: boolean;
      daysRemaining: number;
      downgradeAt: string | null;
      hiddenProducts: number;
      downgradedFromPlanId: PlanId | null;
    }, void>({
      query: () => "/seller/subscription/status",
      providesTags: ["Seller"],
    }),
    cancelSubscription: builder.mutation<{ ok: boolean; subscriptionStatus: string; subscriptionEndsAt: string | null }, void>({
      query: () => ({ url: "/seller/subscription/cancel", method: "POST" }),
      invalidatesTags: ["Seller"],
    }),
    getMyPayments: builder.query<Payment[], void>({
      query: () => "/seller/payments",
      providesTags: ["Payment"],
    }),

    // ── Manual payments ───────────────────────────────────────────────────
    getManualPaymentSettings: builder.query<ManualPaymentSettings, void>({
      query: () => "/seller/manual-payment-settings",
    }),
    getAdminManualPaymentSettings: builder.query<ManualPaymentSettings, void>({
      query: () => "/admin/manual-payment-settings",
    }),
    createPaymentRequest: builder.mutation<PaymentRequest, { planId: PlanId; method: PaymentRequestMethod; reference: string; proofUrl?: string; currency: PaymentCurrency }>({
      query: (body) => ({ url: "/seller/subscription/manual-request", method: "POST", body }),
      invalidatesTags: ["PaymentRequest"],
    }),
    getMyPaymentRequests: builder.query<PaymentRequest[], void>({
      query: () => "/seller/subscription/manual-requests",
      providesTags: ["PaymentRequest"],
    }),
    getAllPaymentRequests: builder.query<PaymentRequest[], void>({
      query: () => "/admin/payment-requests",
      providesTags: ["PaymentRequest"],
    }),
    reviewPaymentRequest: builder.mutation<PaymentRequest, { id: string; status: PaymentRequestStatus; reviewNote?: string }>({
      query: ({ id, ...body }) => ({ url: `/admin/payment-requests/${id}`, method: "PATCH", body }),
      // Rejecting a boost payment removes the boost, so products change too.
      invalidatesTags: ["PaymentRequest", "Seller", "Payment", "Product"],
    }),
    updateManualPaymentSettings: builder.mutation<ManualPaymentSettings, ManualPaymentSettings>({
      query: (body) => ({ url: "/admin/manual-payment-settings", method: "PATCH", body }),
    }),

    // ── Admin ─────────────────────────────────────────────────────────────
    getAllSellers: builder.query<Seller[], void>({
      query: () => "/admin/sellers",
      providesTags: ["Seller"],
    }),
    getAdminOrders: builder.query<AdminOrdersPage, AdminOrderFilters & { page: number }>({
      query: (params) => ({ url: "/admin/orders", params }),
      providesTags: ["Order"],
    }),
    getBuyers: builder.query<AdminBuyer[], { q?: string }>({
      query: (params) => ({ url: "/admin/buyers", params }),
    }),
    getAllStores: builder.query<Store[], void>({
      query: () => "/admin/stores",
      providesTags: ["Store"],
    }),
    getAllProducts: builder.query<ProductWithStore[], void>({
      query: () => "/admin/products",
      providesTags: ["Product"],
    }),
    getActivityLogs: builder.query<ActivityLogPage, ActivityLogFilters & { page?: number }>({
      query: (params) => ({ url: "/admin/activity", params }),
      providesTags: ["Store", "Product"],
    }),
    getDataSummary: builder.query<DataSummary, void>({
      query: () => "/admin/data-summary",
      providesTags: ["Store", "Product"],
    }),
    getSearchLogs: builder.query<SearchLogPage, { days: "7" | "30" | "all"; q?: string; page: number }>({
      query: (params) => ({ url: "/admin/search-logs", params }),
    }),
    getSearchInsights: builder.query<SearchInsights, "7" | "30" | "all">({
      query: (days) => ({ url: "/admin/search-insights", params: { days } }),
    }),
    getAdminSocialClicks: builder.query<AdminSocialClickRow[], SocialClickPeriod>({
      query: (days) => ({ url: "/admin/social-clicks", params: { days } }),
    }),
    getStoreSocialClicks: builder.query<SocialClickReport, { storeId: string; days: SocialClickPeriod }>({
      query: ({ storeId, days }) => ({ url: `/admin/stores/${storeId}/social-clicks`, params: { days } }),
    }),
    getAnalytics: builder.query<AnalyticsData, { from?: string; to?: string }>({
      query: (params) => ({ url: "/admin/analytics", params }),
    }),
    getStorageUsage: builder.query<StorageUsage, "paid" | "all">({
      query: (scope) => ({ url: "/admin/storage", params: { scope } }),
    }),
    moderateProduct: builder.mutation<Product, { id: string; moderationStatus: ModerationStatus; reason?: string }>({
      query: ({ id, ...body }) => ({ url: `/admin/products/${id}/moderation`, method: "PATCH", body }),
      invalidatesTags: ["Product"],
    }),
    updateSeller: builder.mutation<Seller, { id: string; status?: SellerStatus; planId?: PlanId; subscriptionStatus?: SubscriptionStatus; kycRejectionReason?: string }>({
      query: ({ id, ...patch }) => ({ url: `/admin/sellers/${id}`, method: "PATCH", body: patch }),
      invalidatesTags: ["Seller"],
    }),
    updateStoreStatus: builder.mutation<Store, { id: string; status: StoreStatus }>({
      query: ({ id, status }) => ({ url: `/admin/stores/${id}`, method: "PATCH", body: { status } }),
      invalidatesTags: ["Store"],
    }),
    toggleStoreHideFromLanding: builder.mutation<Store, { id: string; hideFromLanding: boolean }>({
      query: ({ id, hideFromLanding }) => ({ url: `/admin/stores/${id}`, method: "PATCH", body: { hideFromLanding } }),
      invalidatesTags: ["Store"],
    }),
    getStoreReviews: builder.query<StoreReviewItem[], "pending" | "reviewed">({
      query: (status) => ({ url: "/admin/store-reviews", params: { status } }),
      providesTags: ["Store"],
    }),
    markStoreReviewed: builder.mutation<Store, string>({
      query: (id) => ({ url: `/admin/stores/${id}/review`, method: "PATCH" }),
      invalidatesTags: ["Store"],
    }),
    getSellerPayments: builder.query<Payment[], string>({
      query: (sellerId) => `/admin/sellers/${sellerId}/payments`,
      providesTags: ["Payment"],
    }),
    recordPayment: builder.mutation<{ payment: Payment; seller: Seller }, { sellerId: string; planId: PlanId; amount: number; method: string; paidAt?: string; notes?: string; applyToSeller?: boolean; subscriptionStatus?: SubscriptionStatus }>({
      query: ({ sellerId, ...body }) => ({ url: `/admin/sellers/${sellerId}/payments`, method: "POST", body }),
      invalidatesTags: ["Payment", "Seller"],
    }),
    getAllReviews: builder.query<AdminReview[], void>({
      query: () => "/admin/reviews",
      providesTags: ["Review"],
    }),
    moderateReview: builder.mutation<Review, { id: string; status: ReviewStatus }>({
      query: ({ id, status }) => ({ url: `/admin/reviews/${id}`, method: "PATCH", body: { status } }),
      invalidatesTags: ["Review"],
    }),

    // ── Admin Plan Config ─────────────────────────────────────────────────
    getPlanPaymentConfig: builder.query<PlanPaymentConfig, void>({
      query: () => "/public/plan-payment-config",
      providesTags: ["Seller"],
    }),
    updatePlanPaymentConfig: builder.mutation<PlanPaymentConfig, PlanPaymentConfig>({
      query: (body) => ({ url: "/admin/plan-payment-config", method: "PATCH", body }),
      invalidatesTags: ["Seller"],
    }),
    getPublicPlanConfig: builder.query<Plan[], void>({
      query: () => "/public/plans",
      providesTags: ["Seller"],
    }),
    getSubscriptionSettings: builder.query<SubscriptionSettings, void>({
      query: () => "/admin/subscription-settings",
      providesTags: ["Seller"],
    }),
    updateSubscriptionSettings: builder.mutation<SubscriptionSettings, SubscriptionSettings>({
      query: (body) => ({ url: "/admin/subscription-settings", method: "PATCH", body }),
      invalidatesTags: ["Seller"],
    }),
    getAdminPlanConfig: builder.query<Plan[], void>({
      query: () => "/admin/plan-config",
      providesTags: ["Seller"],
    }),
    updateAdminPlanConfig: builder.mutation<Plan, PlanConfigInput>({
      query: (body) => ({ url: "/admin/plan-config", method: "PATCH", body }),
      invalidatesTags: ["Seller"],
    }),

    // ── Admin Boost Config ────────────────────────────────────────────────
    getAdminBoostConfig: builder.query<BoostPricing, void>({
      query: () => "/admin/boost-config",
      providesTags: ["BoostConfig"],
    }),
    updateAdminBoostConfig: builder.mutation<BoostPricing, BoostPricing>({
      query: (body) => ({ url: "/admin/boost-config", method: "PATCH", body }),
      invalidatesTags: ["BoostConfig"],
    }),

    // ── Banners ───────────────────────────────────────────────────────────
    getActiveBanners: builder.query<Banner[], { category?: string; placement?: BannerPlacement }>({
      query: ({ category, placement }) => ({
        url: "/public/banners",
        params: { ...(category ? { category } : {}), ...(placement ? { placement } : {}) },
      }),
      providesTags: ["Banner"],
    }),
    getAllBanners: builder.query<Banner[], void>({
      query: () => "/admin/banners",
      providesTags: ["Banner"],
    }),
    createBanner: builder.mutation<Banner, Partial<Omit<Banner, "placement">> & { placement?: BannerPlacement | "" }>({
      query: (body) => ({ url: "/admin/banners", method: "POST", body }),
      invalidatesTags: ["Banner"],
    }),
    updateBanner: builder.mutation<Banner, { id: string; values: Partial<Omit<Banner, "placement">> & { placement?: BannerPlacement | "" } }>({
      query: ({ id, values }) => ({ url: `/admin/banners/${id}`, method: "PATCH", body: values }),
      invalidatesTags: ["Banner"],
    }),
    deleteBanner: builder.mutation<{ ok: boolean }, string>({
      query: (id) => ({ url: `/admin/banners/${id}`, method: "DELETE" }),
      invalidatesTags: ["Banner"],
    }),

    // ── Ad settings (manual banner vs Google AdSense, per slot) ────────────
    getAdSettings: builder.query<AdSettings, void>({
      query: () => "/public/ad-settings",
      providesTags: ["AdSettings"],
    }),
    getAdminAdSettings: builder.query<AdSettings, void>({
      query: () => "/admin/ad-settings",
      providesTags: ["AdSettings"],
    }),
    updateAdSettings: builder.mutation<AdSettings, Partial<AdSettings>>({
      query: (body) => ({ url: "/admin/ad-settings", method: "PATCH", body }),
      invalidatesTags: ["AdSettings"],
    }),

    // ── Home catalog settings (category rows) ───────────────────────────────
    getHomeSettings: builder.query<HomeSettings, void>({
      query: () => "/public/home-settings",
      providesTags: ["HomeSettings"],
    }),
    getAdminHomeSettings: builder.query<HomeSettings, void>({
      query: () => "/admin/home-settings",
      providesTags: ["HomeSettings"],
    }),
    updateHomeSettings: builder.mutation<HomeSettings, HomeSettings>({
      query: (body) => ({ url: "/admin/home-settings", method: "PATCH", body }),
      invalidatesTags: ["HomeSettings"],
    }),
  }),
});

/* ── C: Sync authSlice from RTK Query results ───────────────────────────── */
// Instead of manually dispatching setSellerSession in every component,
// we listen to RTK Query's matchFulfilled on auth endpoints and update
// authSlice automatically — single source of truth.

type AppStartListening = TypedStartListening<unknown, ThunkDispatch<unknown, unknown, UnknownAction>>;

export function setupAuthListeners(startListening: AppStartListening) {
  startListening({
    matcher: apiSlice.endpoints.loginSeller.matchFulfilled,
    effect: (action, api) => {
      setToken(action.payload.token);
      api.dispatch(setSellerSession(action.payload.seller));
    },
  });

  startListening({
    matcher: apiSlice.endpoints.loginAdmin.matchFulfilled,
    effect: (action, api) => {
      setToken(action.payload.token);
      api.dispatch(setAdminSession({ name: action.payload.admin.name }));
    },
  });

  startListening({
    matcher: apiSlice.endpoints.getSeller.matchFulfilled,
    effect: (action, api) => {
      api.dispatch(setSellerSession(action.payload));
    },
  });

  startListening({
    matcher: apiSlice.endpoints.loginCustomer.matchFulfilled,
    effect: (action, api) => {
      setToken(action.payload.token);
      api.dispatch(setCustomerSession(action.payload.customer));
    },
  });

  startListening({
    matcher: apiSlice.endpoints.signupCustomer.matchFulfilled,
    effect: (action, api) => {
      setToken(action.payload.token);
      api.dispatch(setCustomerSession(action.payload.customer));
    },
  });
}

/* ── Exports ────────────────────────────────────────────────────────────── */

export const {
  useLoginSellerMutation,
  useSignupSellerMutation,
  useVerifyEmailMutation,
  useResendVerificationMutation,
  useLoginAdminMutation,
  useLoginCustomerMutation,
  useSignupCustomerMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useGetMeQuery,
  useTrackWhatsappClickMutation,
  useTrackStoreWhatsappClickMutation,
  useTrackButtonClickMutation,
  useSendContactFormMutation,
  useGetPublicStoresQuery,
  useGetStoreBySlugQuery,
  useGetStoreProductsQuery,
  useGetProductQuery,
  useGetRelatedProductsQuery,
  useGetCitiesQuery,
  useSearchProductsQuery,
  useGetProductReviewsQuery,
  useCreateReviewMutation,
  useCreateOrderMutation,
  useGetOrdersByIdsQuery,
  useGetSellerOrdersQuery,
  useUpdateOrderStatusMutation,
  useGetMyOrdersCustomerQuery,
  useGetWishlistQuery,
  useAddToWishlistMutation,
  useRemoveFromWishlistMutation,
  useStartConversationMutation,
  useGetMyConversationsQuery,
  useGetCustomerMessagesQuery,
  useGetSellerConversationsQuery,
  useGetSellerMessagesQuery,
  useGetSellerQuery,
  useSubmitKycMutation,
  useGetMyStoreQuery,
  useGetMyProductsQuery,
  useGetDashboardMetricsQuery,
  useUpdateStoreLandingMutation,
  useUpdateStorePayoutMutation,
  useUpsertStoreMutation,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useAdminDeleteProductMutation,
  useAdminUpdateProductTagsMutation,
  useBoostProductMutation,
  useGetBoostPricingQuery,
  useChangePlanMutation,
  useGetSubscriptionStatusQuery,
  useCancelSubscriptionMutation,
  useGetMyPaymentsQuery,
  useGetManualPaymentSettingsQuery,
  useGetAdminManualPaymentSettingsQuery,
  useCreatePaymentRequestMutation,
  useGetMyPaymentRequestsQuery,
  useGetAllPaymentRequestsQuery,
  useReviewPaymentRequestMutation,
  useUpdateManualPaymentSettingsMutation,
  useGetAllSellersQuery,
  useGetBuyersQuery,
  useGetAdminOrdersQuery,
  useGetAllStoresQuery,
  useGetAllProductsQuery,
  useGetActivityLogsQuery,
  useGetDataSummaryQuery,
  useGetStorageUsageQuery,
  useGetSearchInsightsQuery,
  useGetSearchLogsQuery,
  useTrackSocialClickMutation,
  useGetMySocialClicksQuery,
  useGetAdminSocialClicksQuery,
  useGetStoreSocialClicksQuery,
  useModerateProductMutation,
  useUpdateSellerMutation,
  useUpdateStoreStatusMutation,
  useToggleStoreHideFromLandingMutation,
  useGetStoreReviewsQuery,
  useMarkStoreReviewedMutation,
  useGetSellerPaymentsQuery,
  useRecordPaymentMutation,
  useGetAllReviewsQuery,
  useModerateReviewMutation,
  useGetAdminPlanConfigQuery,
  useUpdateAdminPlanConfigMutation,
  useGetSubscriptionSettingsQuery,
  useGetPlanPaymentConfigQuery,
  useUpdatePlanPaymentConfigMutation,
  useUpdateSubscriptionSettingsMutation,
  useGetAdminBoostConfigQuery,
  useUpdateAdminBoostConfigMutation,
  useGetPublicPlanConfigQuery,
  useGetActiveBannersQuery,
  useGetAllBannersQuery,
  useCreateBannerMutation,
  useUpdateBannerMutation,
  useDeleteBannerMutation,
  useGetAdSettingsQuery,
  useGetAdminAdSettingsQuery,
  useUpdateAdSettingsMutation,
  useGetHomeSettingsQuery,
  useGetAdminHomeSettingsQuery,
  useUpdateHomeSettingsMutation,
  useGetAnalyticsQuery,
} = apiSlice;
