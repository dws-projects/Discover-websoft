import { lazy, Suspense, useLayoutEffect } from "react";
import { Routes, Route, useLocation, useParams } from "react-router-dom";
import Header from "./components/Header";
import Home from "./pages/Home";
import Footer from "./components/Footer";
import AdminRoute from "./components/AdminRoute";
import CartWishlistSync from "./components/system/CartWishlistSync";

const About = lazy(() => import("./pages/About"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const Contact = lazy(() => import("./pages/Contact"));
const Shop = lazy(() => import("./pages/Shop"));
const ServicePage = lazy(() => import("./pages/ServicePage"));
const PlanPage = lazy(() => import("./pages/PlanPage"));
const SubServicePage = lazy(() => import("./pages/SubServicePage"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Account = lazy(() => import("./pages/Account"));
const Cart = lazy(() => import("./pages/Cart"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const Checkout = lazy(() => import("./pages/Checkout"));
const AdminLogin = lazy(() => import("./pages/AdminLogin"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminContentDashboard = lazy(() => import("./pages/AdminContentDashboard"));
function ScrollToTopOnNavigation() {
  const location = useLocation();

  useLayoutEffect(() => {
    if (location.hash) return;

    // Browser history may restore the old scroll position after navigation.
    // Disable that restoration and reset before and after the next paint.
    window.history.scrollRestoration = "manual";
    const resetScroll = () => {
      const root = document.documentElement;
      const previousBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo(0, 0);
      document.body.scrollTop = 0;
      root.scrollTop = 0;
      root.style.scrollBehavior = previousBehavior;
    };

    resetScroll();
    const frame = window.requestAnimationFrame(resetScroll);
    return () => window.cancelAnimationFrame(frame);
  }, [location.key, location.hash]);

  return null;
}

function RoutedPlanPage() {
  const { serviceSlug, subServiceSlug, planSlug } = useParams();
  const pageKey = `${serviceSlug}:${subServiceSlug || ""}:${planSlug}`;

  // PlanPage owns route-specific state; remount it when its route params change.
  return <PlanPage key={pageKey} />;
}

function App() {
  const location = useLocation();
  const isAdminPage = location.pathname.startsWith("/admin");
  return (
    <>
      <ScrollToTopOnNavigation />
      {!isAdminPage && <CartWishlistSync />}
      {!isAdminPage && <Header />}
      <Suspense fallback={<div className="min-h-[60vh] bg-[#FDF6E8]" />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/shop" element={<Shop />} />

        <Route path="/shop/:serviceSlug" element={<ServicePage />}/>
        <Route
  path="/shop/:serviceSlug/:subServiceSlug"
  element={<SubServicePage />}
/>
        <Route
  path="/service/:serviceSlug/:planSlug"
  element={<RoutedPlanPage />}
/>

<Route
  path="/service/:serviceSlug/:subServiceSlug/:planSlug"
  element={<RoutedPlanPage />}
/>

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/account" element={<Account />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route path="/checkout" element={<Checkout />} />

        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin/dashboard"
          element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          }
        />
        <Route
          path="/admin/content"
          element={<AdminRoute><AdminContentDashboard /></AdminRoute>}
        />

        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:slug" element={<BlogPost />} />
        <Route path="/contact" element={<Contact />} />
      </Routes>
      </Suspense>
      {!isAdminPage && <Footer />}
    </>
  );
}

export default App;


