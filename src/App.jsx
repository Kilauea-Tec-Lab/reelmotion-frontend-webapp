import { RouterProvider, createBrowserRouter, Navigate } from "react-router-dom";
import { useEffect, lazy, Suspense } from "react";
import Cookies from "js-cookie";
import "./App.css";
import ErrorBoundary from "./components/error-boundary";
import { userInfoLoader } from "./auth/functions";
import { getInfoToEdit } from "./editor/functions";
import { getDiscoverPosts } from "./discover/functions";
import { getChatInfo, getChatDetails, getLibrary } from "./chat/functions";
import { listProjects, projectWorkspaceLoader } from "./studio/functions";
import { listBrands } from "./brands/functions";
import { usersLoader, userDetailLoader, agentTurnsLoader } from "./admin/functions";

// ChatLayout es el shell de /app y se necesita para pintar el sidebar cuanto antes.
import ChatLayout from "./chat/chat-layout";

// Chat y ChatView arrastran chat-main (4.6k lineas) y Stripe. Diferidos, no los
// descarga quien solo abre la landing, y en /app se bajan en paralelo con el loader.
const Chat = lazy(() => import("./chat/chat"));
const ChatView = lazy(() => import("./chat/chat-view"));

// Todo lo demas entra bajo demanda. El editor solo son 8k lineas, y la landing
// arrastra three.js: no tienen por que estar en el bundle de quien abre /app.
const Editor = lazy(() => import("./editor/editor"));
const ResetPassword = lazy(() => import("./auth/reset-password"));
const VerifyEmail = lazy(() => import("./auth/verify-email"));
const Profile = lazy(() => import("./profile/profile"));
const Discover = lazy(() => import("./discover/discover"));
const PostDetail = lazy(() => import("./discover/post-detail"));
const Library = lazy(() => import("./chat/library"));
const AiLab = lazy(() => import("./chat/ai-lab"));
const Brands = lazy(() => import("./brands/brands-page"));
const ProjectsList = lazy(() => import("./studio/projects-list"));
const ProjectWorkspace = lazy(() => import("./studio/project-workspace"));
const LandingPage = lazy(() => import("./landing/landing-page"));
const TermsPage = lazy(() => import("./legal/terms"));
const PrivacyPage = lazy(() => import("./legal/privacy"));
const ContactPage = lazy(() => import("./landing/contact-page"));
const DevelopersPage = lazy(() => import("./developers/developers-page"));
const DeveloperConsole = lazy(() => import("./developers/console-page"));
const ConsentPage = lazy(() => import("./oauth/consent-page"));
const BuyTokensPage = lazy(() => import("./billing/buy-tokens-page"));
const UsersAdmin = lazy(() => import("./admin/users-admin"));
const UserDetail = lazy(() => import("./admin/user-detail"));
const AgentTurns = lazy(() => import("./admin/agent-turns"));

function RouteFallback() {
  return (
    <div className="flex items-center justify-center h-screen bg-primarioDark">
      <div className="w-12 h-12 border-4 border-primarioLogo border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

/** Envuelve una ruta diferida en su propio limite de Suspense. */
function page(element) {
  return <Suspense fallback={<RouteFallback />}>{element}</Suspense>;
}

// Component to handle editor redirection
function EditorRedirect() {
  useEffect(() => {
    // Get token from cookies using js-cookie
    const token = Cookies.get("token");

    // Create URL with token as path parameter
    const editorUrl = new URL(import.meta.env.VITE_EDITOR_URL);
    if (token) {
      // Add token directly to path: /editor/{token}
      editorUrl.pathname = `/${token}`;
    }
    // Archivos a precargar en el timeline ("Ir al editor" con archivos desde el chat).
    const params = new URLSearchParams(window.location.search);
    params.getAll("media").forEach((m) => editorUrl.searchParams.append("media", m));
    // Viene de una guia del chat: el editor abre su propia guia al cargar.
    if (params.get("tour")) editorUrl.searchParams.set("tour", params.get("tour"));

    // Small delay to ensure logs are visible
    setTimeout(() => {
      window.location.href = editorUrl.toString();
    }, 100);
  }, []);

  // Show loading while redirecting
  return (
    <div className="flex items-center justify-center h-screen bg-primarioDark">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-primarioLogo border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
      </div>
    </div>
  );
}

// Redirect /login to landing page (preserving query params for referral codes)
function LoginRedirect() {
  const search = window.location.search;
  return <Navigate to={`/${search}`} replace />;
}

const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginRedirect />,
    errorElement: <ErrorBoundary />,
  },
  {
    path: "/reset-password/:token",
    element: page(<ResetPassword />),
    errorElement: <ErrorBoundary />,
  },
  {
    path: "/verify-email",
    element: page(<VerifyEmail />),
    errorElement: <ErrorBoundary />,
  },
  {
    path: "discover/post/:id",
    element: page(<PostDetail />),
  },
  {
    path: "/",
    element: page(<LandingPage />),
  },
  {
    path: "/terms",
    element: page(<TermsPage />),
  },
  {
    path: "/privacy",
    element: page(<PrivacyPage />),
  },
  {
    path: "/contact",
    element: page(<ContactPage />),
  },
  {
    path: "/developers",
    element: page(<DevelopersPage />),
  },
  {
    // OAuth consent screen (backend GET /oauth/authorize redirects here)
    path: "/oauth/authorize",
    element: page(<ConsentPage />),
    errorElement: <ErrorBoundary />,
  },
  {
    // Embeddable token checkout opened from GET /v1/billing/checkout-url
    path: "/buy-tokens",
    element: page(<BuyTokensPage />),
    errorElement: <ErrorBoundary />,
  },
  {
    path: "/app",
    element: <ChatLayout />,
    loader: getChatInfo,
    errorElement: <ErrorBoundary />,
    children: [
      {
        index: true,
        element: page(<Chat />),
      },
      {
        path: "library",
        element: page(<Library />),
        loader: () => getLibrary(),
      },
      {
        path: "dashboard",
        element: page(<AiLab />),
      },
      {
        path: "developers",
        element: page(<DeveloperConsole />),
      },
      {
        path: "brands",
        element: page(<Brands />),
        loader: () => listBrands(),
      },
      {
        path: "projects",
        element: page(<ProjectsList />),
        loader: () => listProjects(),
      },
      {
        path: "projects/:projectId",
        element: page(<ProjectWorkspace />),
        loader: projectWorkspaceLoader,
      },
      // Admin (solo ADMIN_EMAILS del backend); el backend devuelve 403 y el loader redirige a /app.
      { path: "users", element: page(<UsersAdmin />), loader: usersLoader },
      { path: "users/:userId", element: page(<UserDetail />), loader: userDetailLoader },
      { path: "agent-turns", element: page(<AgentTurns />), loader: agentTurnsLoader },
      // Subscriptions are gone: everything is pay-as-you-go now.
      { path: "pro", element: <Navigate to="/buy-tokens" replace /> },
      { path: "my-subscription", element: <Navigate to="/buy-tokens" replace /> },
      {
        path: ":chatId",
        element: page(<ChatView />),
        loader: async ({ params }) => {
          const { chatId } = params;
          return await getChatDetails(chatId);
        },
      },
      {
        path: "profile",
        element: page(<Profile />),
        loader: userInfoLoader,
      },
      {
        path: "discover",
        element: page(<Discover />),
        loader: () => getDiscoverPosts(1, 10),
      },
    ],
  },
  {
    path: "editor-2",
    element: page(<Editor />),
    loader: getInfoToEdit,
  },
  {
    path: "editor",
    element: <EditorRedirect />,
    loader: getInfoToEdit,
  },
]);

// Track SPA page views in Google Analytics and TikTok Pixel
router.subscribe((state) => {
  if (state.navigation.state !== "idle") return;

  if (window.gtag) {
    window.gtag("event", "page_view", {
      page_path: state.location.pathname + state.location.search,
      page_title: document.title,
    });
  }

  if (window.ttq) {
    window.ttq.page();
  }
});

function App() {
  return (
    <>
      <RouterProvider router={router} />
    </>
  );
}

export default App;
