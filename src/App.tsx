import { WorkspaceToolLayout } from './pages/SeoAgent/WorkspaceLayout';
import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Toaster } from "react-hot-toast";
import { overrideGlobalAlert } from "./utils/globalAlert";

// Layouts
import AdminLayout from "./layouts/AdminLayout";

// Pages
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import ProductList from "./pages/Products/ProductList";
import ProductDetail from "./pages/Products/ProductDetail";
import ProductCreate from "./pages/Products/ProductCreate";
import ProductEdit from "./pages/Products/ProductEdit";
import PackagingList from "./pages/Packaging/PackagingList";
import OrderList from "./pages/Orders/OrderList";
import OrderDetail from "./pages/Orders/OrderDetail/index";
import CreateShipment from "./pages/Orders/CreateShipment";
import ManualShipment from "./pages/Orders/ManualShipment";
import UserList from "./pages/Users/UserList";
import CustomerDetail from "./pages/Customers/CustomerDetail";
import CustomerCreate from "./pages/Customers/CustomerCreate";
import CustomerEdit from "./pages/Customers/CustomerEdit";
import Settings from "./pages/Settings";
import SiteSettings from "./pages/Settings/SiteSettings";
import GrowthDashboard from "./pages/Growth/Dashboard";
import GrowthFindings from "./pages/Growth/Findings";
import GrowthExperiments from "./pages/Growth/Experiments";
import SeoAgentDashboard from "./pages/SeoAgent/Dashboard";
import SeoManagerTasks from "./pages/SeoAgent/Tasks";
import SeoManagerReview from "./pages/SeoAgent/Review";
import SeoManagerResults from "./pages/SeoAgent/Results";
import SeoManagerAdvanced from "./pages/SeoAgent/Advanced";
import SeoTaskDetails from "./pages/SeoAgent/TaskDetails";
import SeoAgentIssues from "./pages/SeoAgent/Issues";
import SeoAgentStrategy from "./pages/SeoAgent/Strategy";
import SeoAgentStrategyReview from "./pages/SeoAgent/StrategyReview";
import SeoAgentDocs from "./pages/SeoAgent/Docs";
import SeoAgentMerchant from "./pages/SeoAgent/Merchant";
import SeoAgentProposals from "./pages/SeoAgent/Proposals";
import SeoAgentChanges from "./pages/SeoAgent/Changes";
import SeoAgentCohorts from "./pages/SeoAgent/Cohorts";
import SeoAgentIntegrations from "./pages/SeoAgent/Integrations";
import SeoAgentSettings from "./pages/SeoAgent/Settings";
import Categories from "./pages/Categories";
import PublishersList from "./pages/Publishers/PublishersList";
import AuthorsList from "./pages/Authors/AuthorsList";
import Reviews from "./pages/Reviews";
import Coupons from "./pages/Coupons";
import AffiliateList from "./pages/Affiliates/AffiliateList";
import AffiliateOverview from "./pages/Affiliates/AffiliateOverview";
import AffiliateDetail from "./pages/Affiliates/AffiliateDetail";
import CommissionRules from "./pages/Affiliates/CommissionRules";
import Commissions from "./pages/Affiliates/Commissions";
import Payouts from "./pages/Affiliates/Payouts";
import AffiliateReports from "./pages/Affiliates/AffiliateReports";
import CommissionHolds from "./pages/Affiliates/CommissionHolds";
import Clawbacks from "./pages/Affiliates/Clawbacks";
import AffiliateAnalytics from "./pages/Affiliates/AffiliateAnalytics";
import AffiliateLinks from "./pages/Affiliates/AffiliateLinks";
import AffiliateAuditLog from "./pages/Affiliates/AffiliateAuditLog";
import ScheduledJobs from "./pages/Affiliates/ScheduledJobs";
import ProductAffiliateSettings from "./pages/Affiliates/ProductAffiliateSettings";
import AffiliateSettings from "./pages/Affiliates/AffiliateSettings";
import AffiliateOrders from "./pages/Affiliates/AffiliateOrders";
import AdminUsers from "./pages/AdminUsers";
import AdminUserDetail from "./pages/AdminUsers/AdminUserDetail";
import Profile from "./pages/Profile";
import Shipping from "./pages/Shipping";
import ProductAssociations from "./pages/FrequentlyBoughtTogether/ProductAssociations";
import BundleDiscountRules from "./pages/FrequentlyBoughtTogether/BundleDiscountRules";
import BundleAnalytics from "./pages/FrequentlyBoughtTogether/BundleAnalytics";
import BundleManagerLayout from "./pages/FrequentlyBoughtTogether/Layout";
import HeroConfig from "./pages/HeroConfig";
import ContentPages from "./pages/ContentPages";
import NavigationMenu from "./pages/NavigationMenu";
import HomepageLayout from "./pages/HomepageLayout";
import MediaLibrary from "./pages/MediaLibrary";
import PromotionalBanners from "./pages/PromotionalBanners";
import Newsletter from "./pages/Newsletter";
import ContentBlocks from "./pages/Content/ContentBlocks";
import EmailTemplates from "./pages/Content/EmailTemplates";
import InvoiceTemplates from "./pages/Content/InvoiceTemplates";
import AbandonedCarts from "./pages/Marketing/AbandonedCarts";
import MessagingChannels from "./pages/Settings/MessagingChannels";
import MessageTemplates from "./pages/Settings/MessageTemplates";
import NotificationEvents from "./pages/Settings/NotificationEvents";
import AiProvidersPage from "./pages/Settings/AiProvidersPage";
import MaintenanceMode from "./pages/Settings/MaintenanceMode";
import PreordersList from "./pages/Preorders";

// Documentation Pages
import DynamicDocumentationPage from "./pages/Documentation/DynamicDocumentationPage";


import MarketingSettings from "./pages/Marketing/MarketingSettings";
import RolesPermissions from "./pages/Settings/RolesPermissions";
import MarketingAnalytics from "./pages/Marketing/MarketingAnalytics";
import FeedManagement from "./pages/Marketing/FeedManagement";
import ProductCollections from "./pages/Marketing/ProductCollections";
import AnalyticsHub from "./pages/Analytics";
import ActiveCarts from "./pages/ActiveCarts";
import ActiveCartDetail from "./pages/ActiveCarts/Detail";

// Blog Pages
import BlogPosts from "./pages/Blog/BlogPosts";
import BlogCategories from "./pages/Blog/BlogCategories";
import BlogComments from "./pages/Blog/BlogComments";
import BlogCreate from "./pages/Blog/BlogCreate";
import BlogEdit from "./pages/Blog/BlogEdit";
import CategoryCreate from "./pages/Blog/CategoryCreate";
import CategoryEdit from "./pages/Blog/CategoryEdit";

// Migration Pages
import MigrationDashboard from "./pages/Migration/Dashboard";
import MigrationSettings from "./pages/Migration/Settings";
import MigrationConflicts from "./pages/Migration/Conflicts";
import MigrationLogs from "./pages/Migration/Logs";
import { ProductBrowser } from "./pages/Migration/components/ProductBrowser";
import { CategoryBrowser } from "./pages/Migration/components/CategoryBrowser";
import MigrationDocumentation from "./pages/Migration/Documentation";

// System Pages
import ErrorLogs from "./pages/System/ErrorLogs";

// Payment Pages
import Refunds from "./pages/Payments/Refunds";
import TransactionLog from "./pages/Payments/TransactionLog";
import WebhookLog from "./pages/Payments/WebhookLog";

// Settings Pages
import PaymentSettings from "./pages/Settings/PaymentSettings";
import TaxConfigurations from "./pages/Settings/TaxConfigurations";
import OrderSettings from "./pages/Orders/OrderSettings";

// Components
import { ProtectedRoute } from "./components";
import RequireSeoAgentAccess from "./components/RequireSeoAgentAccess";

// Create query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

const App: React.FC = () => {
  // Override native alert() to use toast system (optional)
  React.useEffect(() => {
    if (process.env.NODE_ENV === "production") {
      // Only override alerts in production
      return overrideGlobalAlert();
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <div className="App">
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
{/* Protected routes */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              {/* Redirect root to dashboard */}
              <Route index element={<Navigate to="/dashboard" replace />} />

              {/* Dashboard */}
              <Route path="dashboard" element={<Dashboard />} />

              {/* Products */}
              <Route path="products" element={<ProductList />} />
              <Route path="products/create" element={<ProductCreate />} />
              <Route path="products/:id" element={<ProductDetail />} />
              <Route path="products/:id/edit" element={<ProductEdit />} />
              <Route path="packaging" element={<PackagingList />} />
              <Route path="preorders" element={<PreordersList />} />

              {/* Orders */}
              <Route path="orders" element={<OrderList />} />
              <Route path="orders/settings" element={<OrderSettings />} />
              <Route path="orders/create-shipment" element={<ManualShipment />} />
              <Route path="orders/:id" element={<OrderDetail />} />
              <Route
                path="orders/:orderId/create-shipment"
                element={<CreateShipment />}
              />

              {/* Customers */}
              <Route path="customers" element={<UserList />} />
              <Route path="customers/create" element={<CustomerCreate />} />
              <Route path="customers/:id" element={<CustomerDetail />} />
              <Route path="customers/:id/edit" element={<CustomerEdit />} />

              {/* Categories */}
              <Route path="categories" element={<Categories />} />
              <Route path="publishers" element={<PublishersList />} />
              <Route path="authors" element={<AuthorsList />} />

              {/* Reviews */}
              <Route path="reviews" element={<Reviews />} />

              {/* Coupons */}
              <Route path="coupons" element={<Coupons />} />

{/* Affiliates */}
      <Route path="affiliates" element={<AffiliateList />} />
      <Route path="affiliates/overview" element={<AffiliateOverview />} />
      <Route path="affiliates/commission-rules" element={<CommissionRules />} />
              <Route path="affiliates/commissions" element={<Commissions />} />
              <Route path="affiliates/commission-holds" element={<CommissionHolds />} />
              <Route path="affiliates/payouts" element={<Payouts />} />
              <Route path="affiliates/clawbacks" element={<Clawbacks />} />
              <Route path="affiliates/links" element={<AffiliateLinks />} />
              <Route path="affiliates/analytics" element={<AffiliateAnalytics />} />
              <Route path="affiliates/reports" element={<AffiliateReports />} />
              <Route path="affiliates/audit-log" element={<AffiliateAuditLog />} />
              <Route path="affiliates/scheduled-jobs" element={<ScheduledJobs />} />
              <Route path="affiliates/product-settings" element={<ProductAffiliateSettings />} />
              <Route path="affiliates/settings" element={<AffiliateSettings />} />
              <Route path="affiliates/orders" element={<AffiliateOrders />} />
              <Route path="affiliates/:id" element={<AffiliateDetail />} />

              {/* Admin Users */}
              <Route path="users" element={<AdminUsers />} />
              <Route path="users/:id" element={<AdminUserDetail />} />

              {/* Shipping */}
              <Route path="shipping" element={<Shipping />} />

              {/* Payment Management */}
              <Route path="payments/transactions" element={<TransactionLog />} />
              <Route path="payments/refunds" element={<Refunds />} />
              <Route path="payments/webhooks" element={<WebhookLog />} />

              {/* Bundle Manager (Frequently Bought Together) */}
              <Route path="bundle-manager" element={<BundleManagerLayout />}>
                <Route
                  index
                  element={
                    <Navigate to="/bundle-manager/associations" replace />
                  }
                />
                <Route path="associations" element={<ProductAssociations />} />
                <Route
                  path="discount-rules"
                  element={<BundleDiscountRules />}
                />
                <Route path="analytics" element={<BundleAnalytics />} />
              </Route>

              {/* Hero Configuration */}
              <Route path="hero-config" element={<HeroConfig />} />

              {/* Homepage Layout */}
              <Route path="homepage-layout" element={<HomepageLayout />} />

              {/* Media Library */}
              <Route path="media-library" element={<MediaLibrary />} />

              {/* Promotional Banners */}
              <Route
                path="promotional-banners"
                element={<PromotionalBanners />}
              />

              {/* Newsletter */}
              <Route path="newsletter" element={<Newsletter />} />

              {/* Active Carts */}
              <Route path="active-carts" element={<ActiveCarts />} />
              <Route path="active-carts/:id" element={<ActiveCartDetail />} />

              {/* Content Pages */}
              <Route path="content-pages" element={<ContentPages />} />

              {/* Navigation Menu */}
              <Route path="navigation-menu" element={<NavigationMenu />} />

              {/* Content Blocks */}
              <Route path="content-blocks" element={<ContentBlocks />} />

              {/* Invoice Templates */}
              <Route path="invoice-templates" element={<InvoiceTemplates />} />

              {/* Email Templates */}
              <Route path="email-templates" element={<EmailTemplates />} />

              {/* Settings - single catch-all route (dynamic) */}
              <Route path="settings" element={<Settings />} />
              <Route path="settings/roles" element={<RolesPermissions />} />
              <Route path="settings/:settingsType" element={<Settings />} />

              {/* Growth Center */}
              <Route path="growth" element={<RequireSeoAgentAccess><GrowthDashboard /></RequireSeoAgentAccess>} />
              <Route path="growth/findings" element={<RequireSeoAgentAccess><GrowthFindings /></RequireSeoAgentAccess>} />
              <Route path="growth/experiments" element={<RequireSeoAgentAccess><GrowthExperiments /></RequireSeoAgentAccess>} />

              {/* AI SEO Agent control plane */}
              <Route path="seo-agent" element={<RequireSeoAgentAccess><SeoManagerTasks /></RequireSeoAgentAccess>} />
              <Route path="seo-agent/review" element={<RequireSeoAgentAccess><SeoManagerReview /></RequireSeoAgentAccess>} />
              <Route path="seo-agent/tasks/:id" element={<RequireSeoAgentAccess><SeoTaskDetails /></RequireSeoAgentAccess>} />
              <Route path="seo-agent/results" element={<RequireSeoAgentAccess><SeoManagerResults /></RequireSeoAgentAccess>} />
              <Route path="seo-agent/advanced" element={<RequireSeoAgentAccess><SeoManagerAdvanced /></RequireSeoAgentAccess>} />
              <Route element={<RequireSeoAgentAccess><WorkspaceToolLayout /></RequireSeoAgentAccess>}>
                <Route path="seo-agent/advanced/dashboard" element={<SeoAgentDashboard />} />
                <Route path="seo-agent/issues" element={<SeoAgentIssues />} />
                <Route path="seo-agent/strategy" element={<SeoAgentStrategy />} />
                <Route path="seo-agent/strategy-review" element={<SeoAgentStrategyReview />} />
                <Route path="seo-agent/docs" element={<SeoAgentDocs />} />
                <Route path="seo-agent/merchant" element={<SeoAgentMerchant />} />
                <Route path="seo-agent/proposals" element={<SeoAgentProposals />} />
                <Route path="seo-agent/changes" element={<SeoAgentChanges />} />
                <Route path="seo-agent/cohorts" element={<SeoAgentCohorts />} />
                <Route path="seo-agent/integrations" element={<SeoAgentIntegrations />} />
                <Route path="seo-agent/settings" element={<SeoAgentSettings />} />
              </Route>

              {/* Legacy Settings Pages */}
              <Route path="settings/site" element={<SiteSettings />} />
              <Route path="settings/payment" element={<PaymentSettings />} />
              <Route path="settings/taxes" element={<TaxConfigurations />} />
              <Route path="settings/charges" element={<Navigate to="/orders/settings?tab=charges" replace />} />
              <Route path="settings/messaging-channels" element={<MessagingChannels />} />
              {/* Old WhatsApp Templates route — superseded by Message Templates */}
              <Route path="settings/whatsapp-templates" element={<Navigate to="/settings/message-templates" replace />} />
              <Route path="settings/message-templates" element={<MessageTemplates />} />
              <Route path="settings/notification-events" element={<NotificationEvents />} />
              <Route path="settings/ai-providers" element={<AiProvidersPage />} />
              <Route path="settings/maintenance" element={<MaintenanceMode />} />

              {/* Marketing Management */}
              <Route
                path="marketing/settings"
                element={<MarketingSettings />}
              />
              <Route
                path="marketing/analytics"
                element={<MarketingAnalytics />}
              />
              <Route path="marketing/feeds" element={<FeedManagement />} />
              <Route path="marketing/collections" element={<ProductCollections />} />
              <Route path="marketing/abandoned-carts" element={<AbandonedCarts />} />

              {/* Analytics — the hub owns the whole /analytics/* URL space
                  (its internal router renders the tile grid and sub-pages) */}
              <Route path="analytics/*" element={<AnalyticsHub />} />

              {/* Blog Management */}
              <Route path="blog/posts" element={<BlogPosts />} />
              <Route path="blog/posts/create" element={<BlogCreate />} />
              <Route path="blog/posts/:id/edit" element={<BlogEdit />} />
              <Route path="blog/categories" element={<BlogCategories />} />
              <Route
                path="blog/categories/create"
                element={<CategoryCreate />}
              />
              <Route
                path="blog/categories/:id/edit"
                element={<CategoryEdit />}
              />
              <Route path="blog/comments" element={<BlogComments />} />

              {/* Migration */}
              <Route path="migration" element={<MigrationDashboard />} />
              <Route
                path="migration/settings"
                element={<MigrationSettings />}
              />
              <Route
                path="migration/conflicts"
                element={<MigrationConflicts />}
              />
              <Route path="migration/logs" element={<MigrationLogs />} />
              <Route path="migration/products" element={<ProductBrowser />} />
              <Route
                path="migration/categories"
                element={<CategoryBrowser />}
              />
              <Route
                path="migration/documentation"
                element={<MigrationDocumentation />}
              />

              {/* Documentation */}
              <Route path="docs" element={<DynamicDocumentationPage />} />
              <Route path="docs/:slug" element={<DynamicDocumentationPage />} />

              {/* System - Error Logs */}
              <Route path="system/error-logs" element={<ErrorLogs />} />

              {/* Profile */}
              <Route path="profile" element={<Profile />} />

              {/* Catch all - 404 */}
              <Route
                path="*"
                element={
                  <div className="text-center py-12">
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">
                      Page Not Found
                    </h1>
                    <p className="text-gray-600">
                      The page you're looking for doesn't exist.
                    </p>
                  </div>
                }
              />
            </Route>

            {/* Catch all for non-authenticated routes */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </div>
      </Router>

      {/* React Query Devtools (only in development) */}
      {process.env.NODE_ENV === "development" && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}

      {/* Toast Notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            maxWidth: '500px',
          },
        }}
        containerStyle={{
          top: 20,
        }}
        gutter={8}
      />
    </QueryClientProvider>
  );
};

export default App;
