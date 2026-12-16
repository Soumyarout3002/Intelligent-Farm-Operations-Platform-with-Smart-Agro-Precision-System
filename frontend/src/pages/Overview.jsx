
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';

import {
  Tractor,
  Ruler,
  Layers,
  Users,
  Plus,
  UserPlus,
  Wheat,
  Sprout,
  CloudSun,
  Droplets,
  Wind
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { useFarm } from '../context/FarmContext';
import { listFarms } from '../services/farmService';
import { getCurrentWeather } from '../services/weatherService';
import { listUsers } from '../services/userService';
import { getActivityLogs } from '../services/activityLogService';

import { can, cap } from '../config/permissions';
import SunriseScene from '../components/SunriseScene';

const sectionVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.45,
      ease: 'easeOut',
      staggerChildren: 0.1
    }
  }
};

const cardVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: 'easeOut'
    }
  }
};

const normalizeRole = (role) =>
  String(role || '')
    .trim()
    .toLowerCase()
    .replace(/^role_/, '')
    .replace(/-/g, '_');

const toHa = (farm) => {
  const area = Number(farm.area) || 0;
  const unit = String(farm.unit || '').toLowerCase();

  if (unit === 'hectares' || unit === 'hectare' || unit === 'ha') {
    return area;
  }

  if (unit === 'acres' || unit === 'acre' || unit === 'ac') {
    return area * 0.4047;
  }

  return area;
};

function Bars({ items = [], max = 0, cls = '', suffix = '' }) {
  if (!items.length) {
    return <p className="muted">No data yet.</p>;
  }

  return (
    <div className="bars">
      {items.map(([label, value], index) => (
        <div className="bar-row" key={label}>
          <span title={label}>
            {String(label).length > 14
              ? `${String(label).slice(0, 13)}…`
              : label}
          </span>

          <div className="bar-track">
            <motion.div
              className={`bar-fill ${cls}`}
              initial={{ width: 0 }}
              animate={{
                width: `${max ? Math.max(4, (value / max) * 100) : 0}%`
              }}
              transition={{
                duration: 0.9,
                delay: index * 0.08,
                ease: 'easeOut'
              }}
            />
          </div>

          <span>
            {value}
            {suffix}
          </span>
        </div>
      ))}
    </div>
  );
}

function AnimatedValue({ value, duration = 900 }) {
  const target = Number(value);

  const decimalPlaces = String(value).includes('.')
    ? String(value).split('.')[1].length
    : 0;

  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (!Number.isFinite(target)) return undefined;

    let frameId;
    const startTime = performance.now();

    const updateValue = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const easedProgress = 1 - Math.pow(1 - progress, 3);

      setDisplayValue(target * easedProgress);

      if (progress < 1) {
        frameId = requestAnimationFrame(updateValue);
      }
    };

    frameId = requestAnimationFrame(updateValue);

    return () => cancelAnimationFrame(frameId);
  }, [target, duration]);

  if (!Number.isFinite(target)) {
    return <strong>{value}</strong>;
  }

  return <strong>{displayValue.toFixed(decimalPlaces)}</strong>;
}

export default function Overview() {
  const { user } = useAuth();
  const { selectedFarm, status: farmStatus } = useFarm();

  const selectedFarmId = selectedFarm?.id;

  const [farms, setFarms] = useState([]);
  const [users, setUsers] = useState([]);
  const [farmError, setFarmError] = useState('');
  const [usersError, setUsersError] = useState('');

  const [wx, setWx] = useState({
    state: 'idle',
    data: null
  });

  const [activities, setActivities] = useState([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState('');

  const isAdmin = can(user?.role, 'users');

  useEffect(() => {
    let active = true;

    async function loadDashboardData() {
      try {
        const response = await listFarms();

        if (active) {
          setFarms(Array.isArray(response) ? response : []);
          setFarmError('');
        }
      } catch (error) {
        if (active) {
          setFarmError(error.message || 'Unable to load farms.');
        }
      }

      if (!isAdmin) return;

      try {
        const response = await listUsers();

        if (active) {
          setUsers(Array.isArray(response) ? response : []);
          setUsersError('');
        }
      } catch (error) {
        if (active) {
          setUsersError(error.message || 'Unable to load users.');
        }
      }

      if (!active) return;

      setActivityLoading(true);
      setActivityError('');

      try {
        const data = await getActivityLogs({ page: 0, size: 5 });

        if (active) {
          setActivities(
            Array.isArray(data?.content) ? data.content : []
          );
        }
      } catch (error) {
        if (active) {
          setActivityError(
            error.message || 'Unable to load recent activities.'
          );
        }
      } finally {
        if (active) {
          setActivityLoading(false);
        }
      }
    }

    loadDashboardData();

    return () => {
      active = false;
    };
  }, [isAdmin]);

  useEffect(() => {
    let ignore = false;

    setWx({
      state: selectedFarmId ? 'loading' : 'idle',
      data: null
    });

    if (!selectedFarmId || !selectedFarm) {
      return undefined;
    }

    getCurrentWeather(selectedFarm)
      .then((data) => {
        if (!ignore) {
          setWx({ state: 'ready', data });
        }
      })
      .catch(() => {
        if (!ignore) {
          setWx({ state: 'error', data: null });
        }
      });

    return () => {
      ignore = true;
    };
  }, [selectedFarmId]);

  const stats = useMemo(() => {
    const count = (key) => {
      const counts = farms.reduce((result, farm) => {
        const value = farm[key] || 'Not specified';
        result[value] = (result[value] || 0) + 1;
        return result;
      }, {});

      return Object.entries(counts).sort((a, b) => b[1] - a[1]);
    };

    const byArea = [...farms]
      .sort((a, b) => toHa(b) - toHa(a))
      .slice(0, 5)
      .map((farm) => [
        farm.name || 'Unnamed farm',
        Number(toHa(farm).toFixed(1))
      ]);

    const recent = [...farms]
      .sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      )
      .slice(0, 4);

    const distinctCrops = new Set(
      farms.map((farm) => farm.crop).filter(Boolean)
    ).size;

    return {
      status: count('status'),
      crops: count('crop').slice(0, 5),
      soil: count('soil'),
      byArea,
      recent,
      distinctCrops
    };
  }, [farms]);

  const hectares = farms.reduce((sum, farm) => sum + toHa(farm), 0);

  const plots = farms.reduce(
    (sum, farm) => sum + (Number(farm.plots) || 0),
    0
  );

  const cards = [
    { label: 'Total farms', value: farms.length, icon: Tractor },
    {
      label: 'Active farms',
      value: farms.filter(
        (farm) => String(farm.status || '').toLowerCase() === 'active'
      ).length,
      icon: Sprout
    },
    { label: 'Total area (ha)', value: hectares.toFixed(1), icon: Ruler },
    { label: 'Total plots', value: plots, icon: Layers },
    { label: 'Distinct crops', value: stats.distinctCrops, icon: Wheat },
    ...(isAdmin ? [{ label: 'Users', value: users.length, icon: Users }] : [])
  ];

  const roleCounts = ['farmer', 'field_worker', 'admin'].map((role) => [
    cap(role),
    users.filter((item) => normalizeRole(item.role) === role).length
  ]);

  const activeUsers = users.filter(
    (item) => String(item.status || '').toLowerCase() === 'active'
  ).length;

  return (
    <>
      <motion.div
        className="hero"
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <SunriseScene className="hero-scene" />

        <div className="hero-text">
          <h1>Welcome, {user?.name || 'User'}!</h1>
          <p>
            {cap(user?.role || '')} dashboard ·{' '}
            {new Date().toLocaleDateString(undefined, {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            })}
          </p>
        </div>
      </motion.div>

      <div
        className="card active-farm-card"
        style={{ marginBottom: 18, borderLeft: '5px solid #0f766e' }}
      >
        {farmStatus === 'loading' && (
          <p className="muted">Loading farms…</p>
        )}

        {farmStatus !== 'loading' && !selectedFarm && (
          <>
            <h3>Active farm</h3>
            <p className="muted">
              No farm selected. Add a farm in Farm Management to see farm details here.
            </p>
            <Link to="/farms" className="btn primary">
              <Plus size={16} />
              Add a farm
            </Link>
          </>
        )}

        {selectedFarm && (
          <>
            <h3 style={{ marginTop: 0 }}>
              Active farm: {selectedFarm.name}
            </h3>

            <p className="muted" style={{ marginTop: 0 }}>
              This farm is used across your farm operation modules. Change it using the selector in the top bar.
            </p>

            <div className="mini-grid">
              <div><b>{selectedFarm.status || '—'}</b>Status</div>
              <div><b>{selectedFarm.crop || '—'}</b>Primary crop</div>
              <div><b>{selectedFarm.soil || '—'}</b>Soil</div>
              <div><b>{selectedFarm.area ?? '—'} {selectedFarm.unit || ''}</b>Area</div>
              <div><b>{selectedFarm.plots ?? '—'}</b>Plots</div>
              <div><b>{selectedFarm.location || '—'}</b>Location</div>
            </div>

            <p style={{ marginBottom: 0 }}>
              <Link to={`/farms/${selectedFarm.id}`}>Open farm details →</Link>
            </p>
          </>
        )}
      </div>

      {farmError && <p className="alert error">{farmError}</p>}

      <motion.div
        className="cards"
        variants={sectionVariants}
        initial="hidden"
        animate="visible"
      >
        {cards.map((card) => (
          <motion.div
            className="card stat"
            key={card.label}
            variants={cardVariants}
            whileHover={{ y: -5, transition: { duration: 0.2 } }}
          >
            <card.icon size={22} />
            <div>
              <AnimatedValue value={card.value} />
              <span>{card.label}</span>
            </div>
          </motion.div>
        ))}
      </motion.div>

      <motion.div
        className="grid3 section"
        variants={sectionVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.div className="card" variants={cardVariants}>
          <h3>Farms by status</h3>
          <Bars items={stats.status} max={farms.length} cls="teal" />
        </motion.div>

        <motion.div className="card" variants={cardVariants}>
          <h3>Crop distribution</h3>
          <Bars items={stats.crops} max={stats.crops[0]?.[1]} />
        </motion.div>

        <motion.div className="card" variants={cardVariants}>
          <h3>Largest farms (ha)</h3>
          <Bars items={stats.byArea} max={stats.byArea[0]?.[1]} cls="amber" />
        </motion.div>
      </motion.div>

      <motion.div
        className="grid3 section"
        variants={sectionVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.div className="card" variants={cardVariants} whileHover={{ y: -4 }}>
          <h3>Weather{selectedFarm ? ` · ${selectedFarm.name}` : ''}</h3>

          {wx.state === 'loading' && <p className="muted">Loading weather…</p>}
          {wx.state === 'error' && <p className="muted">Weather is unavailable for this farm right now.</p>}
          {wx.state === 'idle' && <p className="muted">Select a farm to see its weather.</p>}

          {wx.state === 'ready' && wx.data && (
            <>
              <div className="weather">
                <CloudSun size={42} color="#e09a1f" />
                <div>
                  <div className="temp">
                    {wx.data.temperatureC != null
                      ? `${Math.round(wx.data.temperatureC)}°C`
                      : '—'}
                  </div>
                  <span className="muted">{wx.data.condition || '—'}</span>
                </div>
              </div>

              <div className="mini-grid">
                <div>
                  <Droplets size={16} />
                  <b>{wx.data.humidityPercent != null ? `${Math.round(wx.data.humidityPercent)}%` : '—'}</b>
                  Humidity
                </div>
                <div>
                  <Wind size={16} />
                  <b>{wx.data.windSpeedKmh != null ? `${Math.round(wx.data.windSpeedKmh)} km/h` : '—'}</b>
                  Wind
                </div>
                <div>
                  <Droplets size={16} />
                  <b>{wx.data.rainfallMm ?? '—'} mm</b>
                  Rainfall
                </div>
              </div>
            </>
          )}
        </motion.div>

        <motion.div className="card" variants={cardVariants} whileHover={{ y: -4 }}>
          <h3>Recently added farms</h3>

          {stats.recent.length === 0 ? (
            <p className="muted">No farms yet.</p>
          ) : (
            <ul className="plain">
              {stats.recent.map((farm, index) => (
                <motion.li
                  key={farm.id}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.08, duration: 0.3 }}
                >
                  <Link to={`/farms/${farm.id}`}>{farm.name}</Link>
                  <span className={`badge ${String(farm.status || '').toLowerCase()}`}>
                    {farm.status}
                  </span>
                </motion.li>
              ))}
            </ul>
          )}
        </motion.div>

        <motion.div className="card" variants={cardVariants} whileHover={{ y: -4 }}>
          <h3>Farm overview</h3>
          <p className="muted">Overall information about your registered farms.</p>

          <div className="mini-grid">
            <div><b>{farms.length}</b>Registered farms</div>
            <div><b>{plots}</b>Total plots</div>
            <div><b>{hectares.toFixed(1)} ha</b>Total area</div>
            <div><b>{stats.distinctCrops}</b>Crop categories</div>
          </div>

          <Link to="/farms" className="btn ghost">View all farms</Link>
        </motion.div>
      </motion.div>

      <motion.div
        className="two-col"
        variants={sectionVariants}
        initial="hidden"
        animate="visible"
      >
        {isAdmin ? (
          <motion.div className="card" variants={cardVariants}>
            <h3>Users by role</h3>
            <Bars
              items={roleCounts}
              max={Math.max(1, ...roleCounts.map((item) => item[1]))}
            />
            {usersError && <p className="alert error">{usersError}</p>}
            <p className="muted" style={{ marginTop: 12 }}>
              Active accounts: {activeUsers} of {users.length}
            </p>
          </motion.div>
        ) : (
          <motion.div className="card" variants={cardVariants}>
            <h3>Soil types</h3>
            <Bars items={stats.soil} max={stats.soil[0]?.[1]} />
          </motion.div>
        )}

        {isAdmin && (
          <motion.div
            className="card recent-activity-card"
            variants={cardVariants}
            style={{ padding: '22px 24px', minWidth: 0 }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                marginBottom: 16
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 19 }}>Recent Activities</h3>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: '#87968d' }}>
                  Latest system events
                </p>
              </div>

              <Link
                to="/activity-history"
                style={{
                  color: '#42b879',
                  textDecoration: 'none',
                  fontSize: 13,
                  fontWeight: 600,
                  whiteSpace: 'nowrap'
                }}
              >
                View all →
              </Link>
            </div>

            {activityLoading ? (
              <p className="muted">Loading activities...</p>
            ) : activityError ? (
              <p className="alert error">{activityError}</p>
            ) : activities.length === 0 ? (
              <p className="muted">No activities recorded yet.</p>
            ) : (
              <div>
                {activities.map((activity, index) => (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, x: 15 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.35, delay: index * 0.08 }}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(130px, 0.9fr) minmax(0, 2fr) 115px',
                      alignItems: 'center',
                      gap: 14,
                      padding: '12px 0',
                      borderBottom: index === activities.length - 1
                        ? 'none'
                        : '1px solid rgba(255,255,255,0.10)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                      <span style={{ width: 8, height: 8, minWidth: 8, borderRadius: '50%', background: '#42b879' }} />
                      <strong style={{ fontSize: 11, lineHeight: 1.5, overflowWrap: 'anywhere' }}>
                        {String(activity.actionType || '').replaceAll('_', ' ')}
                      </strong>
                    </div>

                    <span style={{ fontSize: 12, lineHeight: 1.5, color: '#bdcbc2', minWidth: 0 }}>
                      {activity.description || '—'}
                    </span>

                    <time style={{ fontSize: 11, color: '#87968d', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      {activity.createdAt
                        ? new Date(activity.createdAt).toLocaleDateString()
                        : '—'}
                      <br />
                      {activity.createdAt
                        ? new Date(activity.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })
                        : ''}
                    </time>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </motion.div>

      <motion.div
        className="card"
        variants={sectionVariants}
        initial="hidden"
        animate="visible"
      >
        <h3>Quick actions</h3>

        <motion.div className="actions-row" variants={sectionVariants}>
          <motion.div variants={cardVariants} whileHover={{ y: -3, scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Link className="btn primary" to="/farms">
              <Plus size={16} />
              Manage farms
            </Link>
          </motion.div>

          {isAdmin && (
            <motion.div variants={cardVariants} whileHover={{ y: -3, scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Link className="btn ghost" to="/users">
                <UserPlus size={16} />
                Manage users
              </Link>
            </motion.div>
          )}

          <motion.div variants={cardVariants} whileHover={{ y: -3, scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Link className="btn ghost" to="/profile">View profile</Link>
          </motion.div>
        </motion.div>
      </motion.div>
    </>
  );
}
