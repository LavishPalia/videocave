// src/App.tsx

import { Slide, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import { ThemeProvider } from "./components/theme-provider";
import { SidebarContextProvider } from "./contexts/SidebarContext";
import { UploadManagerProvider } from "./contexts/UploadManagerContext";
import UploadManagerTray from "./components/upload/UploadManagerTray";

const App = ({ children }: { children: React.ReactNode }) => {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <SidebarContextProvider>
        <UploadManagerProvider>
          {children}
          <UploadManagerTray />

          <ToastContainer
            position="bottom-left"
            autoClose={2000}
            hideProgressBar
            newestOnTop
            closeOnClick
            pauseOnHover
            theme="dark"
            transition={Slide}
          />
        </UploadManagerProvider>
      </SidebarContextProvider>
    </ThemeProvider>
  );
};

export default App;
