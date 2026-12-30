// src/main.tsx

import { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { Provider } from "react-redux";
import store, { persistor } from "./app/store.ts";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { PersistGate } from "redux-persist/integration/react";
import AuthLayout from "./components/AuthLayout";
import PrivateRoutes from "./components/PrivateRoutes";

const LoginForm = lazy(() => import("./components/LoginForm"));
const RegisterForm = lazy(() => import("./components/RegisterForm"));
const HomeScreen = lazy(() => import("./screens/HomeScreen"));
const ShortsScreen = lazy(() => import("./screens/ShortsScreen"));
const VideoPlayerScreen = lazy(() => import("./screens/VideoPlayerScreen"));
const History = lazy(() => import("./screens/History"));
const Channel = lazy(() => import("./screens/Channel"));
const ForgetPassword = lazy(() => import("./screens/ForgetPassword.tsx"));
const ResetPassword = lazy(() => import("./screens/ResetPassword.tsx"));
const EmailVerificationConfirmation = lazy(
  () => import("./screens/EmailVerificationConfirmation.tsx")
);
const VerifyEmailScreen = lazy(() => import("./screens/VerifyEmailScreen.tsx"));
const PlayListScreen = lazy(() => import("./screens/PlayListScreen.tsx"));
const SubscriptionsScreen = lazy(
  () => import("./screens/SubscriptionsScreen.tsx")
);
const PlaylistsScreen = lazy(() => import("./screens/PlaylistsScreen.tsx"));
const UpdateUserProfile = lazy(
  () => import("./components/UpdateUserProfile.tsx")
);
const ChannelContent = lazy(() => import("./screens/ChannelContent.tsx"));
const SearchScreen = lazy(() => import("./screens/SearchScreen.tsx"));
const SettingsScreen = lazy(() => import("./screens/SettingsScreen.tsx"));

const RouteFallback = () => (
  <div className="flex items-center justify-center min-h-screen text-sm text-muted-foreground">
    Loading...
  </div>
);

const withSuspense = (element: React.ReactNode) => (
  <Suspense fallback={<RouteFallback />}>{element}</Suspense>
);

const router = createBrowserRouter([
  {
    element: <AuthLayout />,
    children: [
      {
        path: "/register",
        element: withSuspense(<RegisterForm />),
      },
      {
        path: "/login",
        element: withSuspense(<LoginForm />),
      },
    ],
  },
  {
    path: "/forgot-password",
    element: withSuspense(<ForgetPassword />),
  },
  {
    path: "/reset-password/:token",
    element: withSuspense(<ResetPassword />),
  },
  {
    path: "/verify-email/:token",
    element: withSuspense(<EmailVerificationConfirmation />),
  },
  {
    path: "/verify-email",
    element: withSuspense(<VerifyEmailScreen />),
  },
  {
    path: "/update-profile",
    element: withSuspense(<UpdateUserProfile />),
  },
  {
    path: "",
    element: <PrivateRoutes />,
    children: [
      {
        path: "/",
        element: withSuspense(<HomeScreen />),
      },
      {
        path: "/shorts",
        element: withSuspense(<ShortsScreen />),
      },
      {
        path: "/results",
        element: withSuspense(<SearchScreen />),
      },
      {
        path: "/subscriptions",
        element: withSuspense(<SubscriptionsScreen />),
      },
      {
        path: "/playlists",
        element: withSuspense(<PlaylistsScreen />),
      },
      {
        path: "/user/:username",
        element: withSuspense(<Channel />),
      },
      {
        path: "/your-videos",
        element: withSuspense(<ChannelContent />),
      },
      {
        path: "/watch",
        element: withSuspense(<VideoPlayerScreen />),
      },
      {
        path: "/history",
        element: withSuspense(<History />),
      },
      {
        path: "/playlist",
        element: withSuspense(<PlayListScreen />),
      },
      {
        path: "/settings",
        element: withSuspense(<SettingsScreen />),
      },
    ],
  },
]);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <Provider store={store}>
    <PersistGate loading={null} persistor={persistor}>
      <App>
        <RouterProvider router={router} />
      </App>
    </PersistGate>
  </Provider>
);
