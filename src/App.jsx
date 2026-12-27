import React, { lazy, Suspense } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

// Layout & shared UI loaded with the home bundle
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute";
import ContactButton from "./components/ContactButton/ContactButton.jsx";
import FooterMenu from "./components/FooterMenu/FooterMenu.jsx";
import ScrollToTop from "./utils/ScrollToTop.jsx";
import Collections from "./components/Collections/Collections.jsx";
import Home from "./pages/Home.jsx";

// Public pages (code-split)
const Login = lazy(() => import("./pages/Login/Login"));
const Blog = lazy(() => import("./pages/Blog/Blog"));
const BlogDetail = lazy(() => import("./pages/BlogDetail/BlogDetail.jsx"));
const Faq = lazy(() => import("./pages/Faq/Faq"));
const HighlightMedia = lazy(() =>
  import("./components/HighlightMedia/HighlightMedia")
);
const CollectionDetail = lazy(() =>
  import("./pages/CollectionDetail/CollectionDetail")
);
const ProductDetails = lazy(() =>
  import("./pages/ProductDetails/ProductDetails")
);
const BestsellersPage = lazy(() =>
  import("./pages/BestsellersPage/BestsellersPage")
);
const Shop = lazy(() => import("./pages/Shop/Shop.jsx"));
const GiftSelector = lazy(() =>
  import("./pages/GiftSelector/GiftSelector.jsx")
);
const CollectionProducts = lazy(() =>
  import("./pages/CollectionProducts/CollectionProducts.jsx")
);
const Nojavan = lazy(() => import("./pages/CollectionProducts/Nojavan.jsx"));
const Bozorgsal = lazy(() =>
  import("./pages/CollectionProducts/Bozorgsal.jsx")
);
const MadarKodak = lazy(() =>
  import("./pages/CollectionProducts/MadarKodak.jsx")
);
const Ebadat = lazy(() => import("./pages/CollectionProducts/Ebadat.jsx"));

// User panel pages (code-split)
const UserPanel = lazy(() => import("./pages/UserPanel/UserPanel.jsx"));
const AccountInfo = lazy(() => import("./pages/AccountInfo/AccountInfo"));
const ShoppingCart = lazy(() =>
  import("./pages/ShoppingCart/ShoppingCart")
);
const UserOrders = lazy(() => import("./pages/UserOrders/UserOrders"));
const Wishlist = lazy(() => import("./pages/WishList/WishList"));
const UserReviews = lazy(() => import("./pages/UserReviews/UserReviews"));
const UserAddresses = lazy(() =>
  import("./pages/UserAddresses/UserAddresses")
);
const CheckoutPage = lazy(() =>
  import("./pages/CheckoutPage/CheckoutPage.jsx")
);
const PaymentResult = lazy(() =>
  import("./pages/PaymentResult/PaymentResult.jsx")
);

const routeFallback = (
  <div className="route-loading" role="status" aria-live="polite">
    در حال بارگذاری...
  </div>
);

const App = () => {
  return (
    <Router>
      <ScrollToTop />
      <Suspense fallback={routeFallback}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:id" element={<BlogDetail />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/highlight/:id" element={<HighlightMedia />} />
          <Route path="/collection/:id" element={<CollectionDetail />} />
          <Route
            path="/productDetails/:slugAndId"
            element={<ProductDetails />}
          />
          <Route path="/bestsellersPage" element={<BestsellersPage />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/gift-selector" element={<GiftSelector />} />
          <Route path="/payment/result" element={<PaymentResult />} />
          <Route
            path="/collections/:collectionId"
            element={<CollectionProducts />}
          />
          <Route path="/collections" element={<Collections />} />
          <Route path="/nojavan" element={<Nojavan />} />
          <Route path="/bozorgsal" element={<Bozorgsal />} />
          <Route path="/madarkodak" element={<MadarKodak />} />
          <Route path="/ebadat" element={<Ebadat />} />
          <Route
            path="/kifkafsh"
            element={<Navigate to="/collections" replace />}
          />

          {/* Protected UserPanel Routes */}
          <Route
            path="/user-panel/*"
            element={
              <ProtectedRoute>
                <UserPanel />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="account-info" replace />} />
            <Route path="account-info" element={<AccountInfo />} />
            <Route path="cart" element={<ShoppingCart />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="orders" element={<UserOrders />} />
            <Route path="wishlist" element={<Wishlist />} />
            <Route path="reviews" element={<UserReviews />} />
            <Route path="addresses" element={<UserAddresses />} />
          </Route>

          {/* Fallback Route */}
          <Route path="*" element={<Home />} />
        </Routes>
      </Suspense>
      <ContactButton />
      <FooterMenu />
    </Router>
  );
};

export default App;
