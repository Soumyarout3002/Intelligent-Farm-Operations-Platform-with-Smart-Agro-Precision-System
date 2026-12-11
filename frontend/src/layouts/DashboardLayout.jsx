
import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';

import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { FarmProvider } from '../context/FarmContext';

export default function DashboardLayout() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <FarmProvider>
      <div className="shell">
        <Sidebar
          role={user.role}
          open={open}
          onClose={() => setOpen(false)}
        />

        <div className="main">
          <Header onMenu={() => setOpen(true)} />

          <AnimatePresence mode="wait" initial={false}>
            <motion.main
              key={location.pathname}
              className="content"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{
                duration: 0.3,
                ease: 'easeInOut',
              }}
            >
              <Outlet />
            </motion.main>
          </AnimatePresence>
        </div>
      </div>
    </FarmProvider>
  );
}
