import { Router } from "express";
import {
  getStores,
  getCities,
  getStoreBySlug,
  getStoreProducts,
  getProduct,
  getRelatedProducts,
  searchProducts,
  trackWhatsappClick,
  trackStoreWhatsappClick,
  trackButtonClick,
  trackSocialClick,
  submitContactForm,
  reportProduct,
  getExchangeRates,
} from "../controllers/publicController";
import { createOrder, getOrdersByIds } from "../controllers/orderController";
import { getProductReviews, createReview } from "../controllers/reviewController";
import { getPlanConfig, getPaymentConfigHandler, getHomeSettingsHandler } from "../controllers/adminController";
import { getActiveBanners } from "../controllers/bannerController";
import { getAdSettings } from "../controllers/adSettingsController";
import { optionalAuthenticate } from "../middleware/auth";

const router = Router();

router.get("/plans", getPlanConfig);
router.get("/plan-payment-config", getPaymentConfigHandler);
router.get("/banners", getActiveBanners);
router.get("/ad-settings", getAdSettings);
router.get("/home-settings", getHomeSettingsHandler);
router.get("/search", searchProducts);
router.get("/stores", getStores);
router.get("/cities", getCities);
router.get("/stores/:slug", optionalAuthenticate, getStoreBySlug);
router.get("/stores/:storeId/products", getStoreProducts);
router.get("/products/:id", optionalAuthenticate, getProduct);
router.get("/products/:id/related", getRelatedProducts);
router.post("/products/:id/whatsapp-click", optionalAuthenticate, trackWhatsappClick);
router.post("/stores/:id/whatsapp-click", optionalAuthenticate, trackStoreWhatsappClick);
router.post("/stores/:id/social-click", optionalAuthenticate, trackSocialClick);
router.post("/products/:id/button-click", optionalAuthenticate, trackButtonClick);
router.get("/products/:id/reviews", getProductReviews);
router.post("/products/:id/reviews", createReview);
router.post("/orders", optionalAuthenticate, createOrder);
router.get("/orders/by-ids", getOrdersByIds);
router.post("/contact", submitContactForm);
router.post("/products/:id/report", reportProduct);
router.get("/exchange-rates", getExchangeRates);

export default router;
