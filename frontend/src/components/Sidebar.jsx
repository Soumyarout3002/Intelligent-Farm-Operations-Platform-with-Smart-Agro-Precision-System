
import { NavLink } from 'react-router-dom';
import { Sprout } from 'lucide-react';
import { NAV_ITEMS, can } from '../config/permissions';

export default function Sidebar({ role, open, onClose }) {
  const visibleItems = NAV_ITEMS.filter((item) =>
    can(role, item.key)
  );

  const sections = [...new Set(
    visibleItems.map((item) => item.section)
  )];

  return (
    <>
      {open && <div className="scrim" onClick={onClose} />}

      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <Sprout size={26} />
          <div>
            <strong>FarmVerse</strong>
            <span>Nexus</span>
          </div>
        </div>

        <nav>
          {sections.map((section) => {
            const sectionItems = visibleItems.filter(
              (item) => item.section === section
            );

            return (
              <div className="sidebar-section" key={section}>
                <div className="sidebar-section-title">
                  {section}
                </div>

                {sectionItems.map(
                  ({ key, label, path, icon: Icon }) => (
                    <NavLink
                      key={key}
                      to={path}
                      end
                      onClick={onClose}
                      className={({ isActive }) =>
                        `nav-link ${isActive ? 'active' : ''}`
                      }
                    >
                      <Icon size={18} />
                      <span>{label}</span>
                    </NavLink>
                  )
                )}
              </div>
            );
          })}
        </nav>

        <p className="side-note">
          Farm operations workspace
        </p>
      </aside>
    </>
  );
}
