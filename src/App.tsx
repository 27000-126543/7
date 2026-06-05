import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ConfigProvider, theme as antdTheme } from "antd";
import zhCN from "antd/locale/zh_CN";
import Layout from "@/components/layout/Layout";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import TaskSubmit from "@/pages/TaskSubmit";
import TaskList from "@/pages/TaskList";
import TaskDetail from "@/pages/TaskDetail";
import ApprovalPending from "@/pages/ApprovalPending";
import ApprovalHistory from "@/pages/ApprovalHistory";
import DataExport from "@/pages/DataExport";
import UserManagement from "@/pages/UserManagement";
import SystemMonitor from "@/pages/SystemMonitor";
import { useAppStore } from "./store";

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 }
};

const pageTransition = {
  type: "tween",
  ease: "anticipate",
  duration: 0.4
};

const AnimatedPage = ({ children }: { children: React.ReactNode }) => (
  <motion.div
    variants={pageVariants}
    initial="initial"
    animate="animate"
    exit="exit"
    transition={pageTransition}
  >
    {children}
  </motion.div>
);

const AppRoutes = () => {
  const location = useLocation();
  const currentUser = useAppStore(state => state.currentUser);

  const isLoginPage = location.pathname === '/login';

  if (!currentUser && !isLoginPage) {
    return <Navigate to="/login" replace />;
  }

  if (currentUser && isLoginPage) {
    return <Navigate to="/dashboard" replace />;
  }

  if (isLoginPage) {
    return (
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/login" element={<AnimatedPage><Login /></AnimatedPage>} />
        </Routes>
      </AnimatePresence>
    );
  }

  return (
    <Layout>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<AnimatedPage><Dashboard /></AnimatedPage>} />
          <Route path="/tasks/submit" element={<AnimatedPage><TaskSubmit /></AnimatedPage>} />
          <Route path="/tasks/list" element={<AnimatedPage><TaskList /></AnimatedPage>} />
          <Route path="/tasks" element={<Navigate to="/tasks/list" replace />} />
          <Route path="/tasks/:id" element={<AnimatedPage><TaskDetail /></AnimatedPage>} />
          <Route path="/approval/pending" element={<AnimatedPage><ApprovalPending /></AnimatedPage>} />
          <Route path="/approval/history" element={<AnimatedPage><ApprovalHistory /></AnimatedPage>} />
          <Route path="/approvals" element={<Navigate to="/approval/pending" replace />} />
          <Route path="/approval-history" element={<Navigate to="/approval/history" replace />} />
          <Route path="/data/export" element={<AnimatedPage><DataExport /></AnimatedPage>} />
          <Route path="/export" element={<Navigate to="/data/export" replace />} />
          <Route path="/admin/users" element={<AnimatedPage><UserManagement /></AnimatedPage>} />
          <Route path="/users" element={<Navigate to="/admin/users" replace />} />
          <Route path="/admin/monitor" element={<AnimatedPage><SystemMonitor /></AnimatedPage>} />
          <Route path="/monitor" element={<Navigate to="/admin/monitor" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AnimatePresence>
    </Layout>
  );
};

export default function App() {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm: antdTheme.darkAlgorithm,
        token: {
          colorPrimary: '#2563EB',
          colorInfo: '#2563EB',
          colorSuccess: '#10B981',
          colorWarning: '#F59E0B',
          colorError: '#EF4444',
          colorBgBase: '#0A1628',
          colorBgContainer: '#0F172A',
          colorBgElevated: '#1E293B',
          colorBgLayout: '#0A1628',
          colorBorder: '#1E3A5F',
          colorBorderSecondary: '#1E293B',
          colorText: '#E2E8F0',
          colorTextSecondary: '#94A3B8',
          colorTextTertiary: '#64748B',
          borderRadius: 8,
          fontFamily: 'JetBrains Mono, monospace',
          fontFamilyCode: 'JetBrains Mono, monospace',
        },
        components: {
          Button: {
            colorPrimary: '#2563EB',
            colorPrimaryHover: '#3B82F6',
            colorPrimaryActive: '#1D4ED8',
            algorithm: true,
          },
          Input: {
            colorBgContainer: '#1E293B',
            colorBorder: '#1E3A5F',
            colorPrimary: '#2563EB',
          },
          Select: {
            colorBgContainer: '#1E293B',
            colorBorder: '#1E3A5F',
            colorPrimary: '#2563EB',
          },
          Modal: {
            colorBgElevated: '#0F172A',
            colorBorder: '#1E3A5F',
          },
          Table: {
            colorBgContainer: '#0F172A',
            colorBgElevated: '#1E293B',
            colorBorderSecondary: '#1E3A5F',
            rowHoverBg: 'rgba(37, 99, 235, 0.1)',
            headerBg: '#1E293B',
          },
          Card: {
            colorBgContainer: '#0F172A',
            colorBorder: '#1E3A5F',
          },
          Slider: {
            colorPrimary: '#2563EB',
            colorFillSecondary: 'rgba(37, 99, 235, 0.3)',
          },
          DatePicker: {
            colorBgContainer: '#1E293B',
            colorBorder: '#1E3A5F',
            colorPrimary: '#2563EB',
          },
          Badge: {
            colorPrimary: '#2563EB',
            colorSuccess: '#10B981',
            colorWarning: '#F59E0B',
            colorError: '#EF4444',
          },
          Tag: {
            colorPrimary: '#2563EB',
            colorSuccess: '#10B981',
            colorWarning: '#F59E0B',
            colorError: '#EF4444',
          },
        }
      }}
    >
      <Router>
        <AppRoutes />
      </Router>
    </ConfigProvider>
  );
}
