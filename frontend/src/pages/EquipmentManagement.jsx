
<<<<<<< HEAD
import { useEffect, useMemo, useState } from 'react';
=======
import { useFarm } from '../context/FarmContext';
import { useMemo, useState } from 'react';
>>>>>>> origin/main
import {
  Tractor, Plus, Search, Wrench, CalendarDays, Trash2, X,
  Pencil, Eye, MapPin, Gauge, CheckCircle2, Clock3,
  LayoutGrid, List, ArrowLeft, Save
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { listFarms } from '../services/farmService';
import {
  getEquipment,
  addEquipment,
  updateEquipment as updateEquipmentAPI,
  deleteEquipment as deleteEquipmentAPI
} from '../services/equipmentService';
import '../styles/equipment.css';

const EQUIPMENT_IMAGES = {
  Tractor: '/equipment/tractor.jpg',
  Harvester: '/equipment/harvester.jpg',
  Irrigation: '/equipment/irrigation.jpg',
  Sprayer: '/equipment/sprayer.jpg',
  Other: '/equipment/other.jpg',
};

const emptyForm = {
  name: '',
  type: 'Tractor',
  farmId: '',
  maintenance: '',
  model: '',
  power: '',
  fuel: 'Diesel',
  year: '',
  condition: 'Good',
  description: '',
  image: ''
};

const statuses = ['Available', 'In Use', 'Maintenance'];

const types = [
  'Tractor',
  'Harvester',
  'Irrigation',
  'Sprayer',
  'Other'
];

function EquipmentImage({ item }) {
  const [failed, setFailed] = useState(false);

  const defaultImage =
    EQUIPMENT_IMAGES[item.type] || EQUIPMENT_IMAGES.Other;

  const customImage =
    item.image &&
    !item.image.includes('images.unsplash.com')
      ? item.image
      : '';

  const imageSource = customImage || defaultImage;

  return (
    <div className="equipment-image-wrap">
      {!failed ? (
        <img
          key={imageSource}
          src={imageSource}
          alt={`${item.name} machinery`}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="equipment-image-fallback">
          <Tractor size={48} />
          <span>{item.type}</span>
          <small>Image unavailable</small>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }) {
  const statusClass =
    status === 'Available'
      ? 'available'
      : status === 'In Use'
        ? 'in-use'
        : 'maintenance';

  return (
    <span className={`equipment-status ${statusClass}`}>
      {status || 'Unknown'}
    </span>
  );
}

export default function EquipmentManagement() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { selectedFarm } = useFarm();

  const role = String(user?.role || '').toLowerCase();

  // Backend permits farmers to manage their own farm equipment.
  // Admins and Field Workers can view equipment.
  const canManage = ['farmer', 'admin'].includes(role);
const isFieldWorker = role === 'field_worker';

  const [farms, setFarms] = useState([]);
  const [farmId, setFarmId] = useState('');
  const [equipment, setEquipment] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [viewMode, setViewMode] = useState('grid');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [selected, setSelected] = useState(null);

  // Load farms and then equipment belonging to the selected farm.
  async function loadEquipment(id) {
    if (!id) {
      setEquipment([]);
      return;
    }

    const rows = await getEquipment(id);
    setEquipment(Array.isArray(rows) ? rows : []);
  }

<<<<<<< HEAD
  useEffect(() => {
    let active = true;

    async function initialize() {
      setLoading(true);
      setError('');

      try {
        const rows = await listFarms();

        if (!active) return;

        const farmRows = Array.isArray(rows) ? rows : [];
        setFarms(farmRows);

        if (farmRows.length > 0) {
          const firstFarmId = String(farmRows[0].id);
          setFarmId(firstFarmId);

          const equipmentRows = await getEquipment(firstFarmId);

          if (active) {
            setEquipment(
              Array.isArray(equipmentRows) ? equipmentRows : []
            );
          }
        } else {
          setFarmId('');
          setEquipment([]);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load equipment.');
        }
      } finally {
        if (active) setLoading(false);
      }
=======
  // Field Workers only see equipment belonging
  // to their assigned farm.
  const roleVisibleEquipment = useMemo(() => {
    if (!isFieldWorker) {
      return equipment;
>>>>>>> origin/main
    }

    initialize();

    return () => {
      active = false;
    };
  }, []);

  async function handleFarmChange(event) {
    const id = event.target.value;

    setFarmId(id);
    setEquipment([]);
    setSelected(null);
    setError('');
    setSuccess('');

    if (!id) return;

    setLoading(true);

    try {
      await loadEquipment(id);
    } catch (err) {
      setError(err.message || 'Unable to load farm equipment.');
    } finally {
      setLoading(false);
    }
  }

  // Only equipment of the farm selected in the header is shown.
  const visibleEquipment = useMemo(() => {
    if (!selectedFarm) return [];
    const name = selectedFarm.name.trim().toLowerCase();
    return roleVisibleEquipment.filter(
      (item) => (item.farm || '').trim().toLowerCase() === name
    );
  }, [roleVisibleEquipment, selectedFarm]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return equipment.filter((item) => {
      const matchesSearch =
        `${item.name} ${item.type} ${item.farm || ''} ${item.model || ''}`
          .toLowerCase()
          .includes(query);

      const matchesStatus =
        filter === 'All' || item.status === filter;

      const matchesType =
        typeFilter === 'All' || item.type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [equipment, search, filter, typeFilter]);

  const stats = [
    {
      label: 'Total Equipment',
      value: equipment.length,
      Icon: Tractor,
      kind: 'total'
    },
    {
      label: 'Available',
      value: equipment.filter(
        (item) => item.status === 'Available'
      ).length,
      Icon: CheckCircle2,
      kind: 'available'
    },
    {
      label: 'In Use',
      value: equipment.filter(
        (item) => item.status === 'In Use'
      ).length,
      Icon: Clock3,
      kind: 'in-use'
    },
    {
      label: 'Under Maintenance',
      value: equipment.filter(
        (item) => item.status === 'Maintenance'
      ).length,
      Icon: Wrench,
      kind: 'maintenance'
    }
  ];

  function openAdd() {
    if (!canManage) return;

    if (!farmId) {
      setError('Please select a farm before adding equipment.');
      return;
    }

    setEditingId(null);
<<<<<<< HEAD
    setForm({
      ...emptyForm,
      farmId
    });
    setError('');
    setSuccess('');
=======
    setForm({ ...emptyForm, farm: selectedFarm?.name || '' });
>>>>>>> origin/main
    setShowForm(true);
  }

  function openEdit(item) {
    if (!canManage) return;

    setEditingId(item.id);
    setFarmId(String(item.farmId));

    setForm({
      ...emptyForm,
      name: item.name || '',
      type: item.type || 'Tractor',
      farmId: String(item.farmId),
      maintenance: item.maintenance || '',
      model: item.model || '',
      power: item.power || '',
      fuel: item.fuel || 'Diesel',
      year: item.year ?? '',
      condition: item.condition || 'Good',
      description: item.description || '',
      image: item.image || ''
    });

    setSelected(null);
    setError('');
    setSuccess('');
    setShowForm(true);
  }

  function updateForm(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  async function submitEquipment(event) {
    event.preventDefault();

    if (!canManage || saving) return;

    const selectedFarmId = editingId !== null
      ? form.farmId
      : farmId;

    if (!selectedFarmId) {
      setError('Please select a farm.');
      return;
    }

    if (!form.name.trim()) {
      setError('Equipment name is required.');
      return;
    }

    // These field names match EquipmentRequest.java.
    // Status is intentionally not sent.
    const data = {
      name: form.name.trim(),
      type: form.type,
      model: form.model.trim() || null,
      power: form.power.trim() || null,
      fuelType: form.fuel || null,
      manufacturingYear: form.year
        ? Number(form.year)
        : null,
      condition: form.condition || null,
      nextMaintenanceDate: form.maintenance || null,
      description: form.description.trim() || null,
      imageUrl: form.image.trim() || null
    };

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      if (editingId !== null) {
        await updateEquipmentAPI(
          selectedFarmId,
          editingId,
          data
        );

        setSuccess('Equipment updated successfully.');
      } else {
        await addEquipment(selectedFarmId, data);

        setSuccess('Equipment added successfully.');
      }

      await loadEquipment(selectedFarmId);

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
    } catch (err) {
      setError(err.message || 'Unable to save equipment.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item) {
    if (!canManage) return;

    if (
      !window.confirm(
        `Are you sure you want to delete "${item.name}"?`
      )
    ) {
      return;
    }

    setError('');
    setSuccess('');

    try {
      await deleteEquipmentAPI(item.farmId, item.id);

      setEquipment((previous) =>
        previous.filter((equipmentItem) => equipmentItem.id !== item.id)
      );

      setSelected(null);
      setSuccess('Equipment deleted successfully.');
    } catch (err) {
      setError(err.message || 'Unable to delete equipment.');
    }
  }

  function openBookings() {
    navigate('/equipment/bookings');
  }

  return (
    <div className="equipment-page">
      <div className="equipment-heading">
        <div>
          <div className="equipment-eyebrow">
            <Tractor size={16} />
            SMART FARM OPERATIONS
          </div>

          <h1>Equipment Management</h1>

          <p>
            Monitor farm machinery, track availability,
            and manage equipment maintenance.
          </p>
        </div>

        {canManage && (
          <button className="equipment-add" onClick={openAdd}>
            <Plus size={18} />
            Add Equipment
          </button>
        )}
      </div>

      {error && <div className="alert error">{error}</div>}
      {success && <div className="alert success">{success}</div>}

      <div className="field">
        <label htmlFor="equipment-farm">Select Farm</label>
        <select
          id="equipment-farm"
          value={farmId}
          onChange={handleFarmChange}
        >
          <option value="">Select farm</option>
          {farms.map((farm) => (
            <option key={farm.id} value={farm.id}>
              {farm.name}
            </option>
          ))}
        </select>
      </div>

      {isFieldWorker && (
        <div className="equipment-worker-notice">
          <MapPin size={18} />
          Viewing equipment for your assigned farm.
          <strong>
            {farms.find((farm) => String(farm.id) === farmId)?.name || 'Not assigned'}
          </strong>
        </div>
      )}

      <div className="equipment-stats">
        {stats.map(({ label, value, Icon, kind }) => (
          <div
            className={`equipment-stat equipment-stat-${kind}`}
            key={label}
          >
            <div className="equipment-stat-icon">
              <Icon size={25} />
            </div>

            <div>
              <h2>{value}</h2>
              <p>{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="equipment-section-heading">
        <div>
          <h2>Equipment Collection</h2>
          <p>{filtered.length} equipment record(s)</p>
        </div>

        <div className="equipment-view-switch">
          <button
            className={viewMode === 'grid' ? 'active' : ''}
            onClick={() => setViewMode('grid')}
            title="Grid view"
            aria-label="Grid view"
          >
            <LayoutGrid size={18} />
          </button>

          <button
            className={viewMode === 'list' ? 'active' : ''}
            onClick={() => setViewMode('list')}
            title="Table view"
            aria-label="Table view"
          >
            <List size={18} />
          </button>
        </div>
      </div>

      <div className="equipment-toolbar">
        <div className="equipment-search">
          <Search size={18} />

          <input
            placeholder="Search equipment, type or farm..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}
          aria-label="Filter by equipment type"
        >
          <option value="All">All Types</option>
          {types.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          aria-label="Filter by equipment status"
        >
          <option value="All">All Statuses</option>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="equipment-empty">
          <Tractor size={42} />
          <h3>Loading equipment...</h3>
        </div>
      ) : !farmId ? (
        <div className="equipment-empty">
          <Tractor size={42} />
          <h3>No farm selected</h3>
          <p>Please select a farm to view its equipment.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="equipment-empty">
          <Tractor size={42} />
          <h3>No equipment found</h3>
          <p>
            {equipment.length === 0
              ? 'No equipment has been added to this farm yet.'
              : 'Try changing your search or filters.'}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="equipment-grid">
          {filtered.map((item) => (
            <article className="equipment-card" key={item.id}>
              <EquipmentImage item={item} />

              <div className="equipment-card-content">
                <div className="equipment-card-top">
                  <span className="equipment-type">{item.type}</span>
                  <StatusBadge status={item.status} />
                </div>

                <h3>{item.name}</h3>

                <div className="equipment-meta">
                  <span>
                    <MapPin size={15} />
                    {item.farm}
                  </span>

                  <span>
                    <Gauge size={15} />
                    {item.power || 'Not specified'}
                  </span>

                  <span>
                    <CalendarDays size={15} />
                    Service: {item.maintenance || 'Not set'}
                  </span>
                </div>

                <div className="equipment-card-actions">
                  <button
                    className="equipment-outline-btn"
                    onClick={() => setSelected(item)}
                  >
                    <Eye size={15} />
                    View Details
                  </button>

                  {canManage && (
                    <>
                      <button
                        className="equipment-outline-btn"
                        onClick={() => openEdit(item)}
                      >
                        <Pencil size={15} />
                        Edit
                      </button>

                      <button
                        className="equipment-outline-btn"
                        onClick={() => handleDelete(item)}
                        title="Delete equipment"
                      >
                        <Trash2 size={15} />
                        Delete
                      </button>
                    </>
                  )}

                  {item.status === 'Available' && (
                    <button
                      className="equipment-book-btn"
                      onClick={openBookings}
                    >
                      <CalendarDays size={15} />
                      Book
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="equipment-table-wrap">
          <table className="equipment-table">
            <thead>
              <tr>
                <th>Equipment</th>
                <th>Type</th>
                <th>Farm</th>
                <th>Status</th>
                <th>Next Maintenance</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.name}</strong></td>
                  <td>{item.type}</td>
                  <td>{item.farm}</td>
                  <td><StatusBadge status={item.status} /></td>
                  <td>{item.maintenance || 'Not scheduled'}</td>

                  <td>
                    <div className="equipment-row-actions">
                      <button
                        onClick={() => setSelected(item)}
                        title="View details"
                      >
                        <Eye size={17} />
                      </button>

                      {canManage && (
                        <>
                          <button
                            onClick={() => openEdit(item)}
                            title="Edit equipment"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            onClick={() => handleDelete(item)}
                            title="Delete equipment"
                          >
                            <Trash2 size={17} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div
          className="equipment-overlay"
          onClick={() => setSelected(null)}
        >
          <div
            className="equipment-modal equipment-details-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Equipment details"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="equipment-modal-header">
              <button
                className="equipment-back-btn"
                onClick={() => setSelected(null)}
              >
                <ArrowLeft size={17} />
                Back
              </button>

              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close details"
              >
                <X size={20} />
              </button>
            </div>

            <EquipmentImage item={selected} />

            <div className="equipment-details-title">
              <div>
                <h2>{selected.name}</h2>
                <p>{selected.type}</p>
              </div>
              <StatusBadge status={selected.status} />
            </div>

            <div className="equipment-details-grid">
              <div>
                <span>Assigned Farm</span>
                <strong>{selected.farm}</strong>
              </div>

              <div>
                <span>Model</span>
                <strong>{selected.model || 'Not specified'}</strong>
              </div>

              <div>
                <span>Power</span>
                <strong>{selected.power || 'Not specified'}</strong>
              </div>

              <div>
                <span>Fuel Type</span>
                <strong>{selected.fuel || 'Not specified'}</strong>
              </div>

              <div>
                <span>Manufacturing Year</span>
                <strong>{selected.year || 'Not specified'}</strong>
              </div>

              <div>
                <span>Condition</span>
                <strong>{selected.condition || 'Not specified'}</strong>
              </div>

              <div>
                <span>Next Maintenance</span>
                <strong>{selected.maintenance || 'Not scheduled'}</strong>
              </div>
            </div>

            <div className="equipment-description">
              <h3>Description</h3>
              <p>
                {selected.description || 'No description available.'}
              </p>
            </div>

            <div className="equipment-detail-actions">
              {selected.status === 'Available' && (
                <button
                  className="equipment-book-btn"
                  onClick={openBookings}
                >
                  <CalendarDays size={17} />
                  Book Equipment
                </button>
              )}

              {canManage && (
                <>
                  <button
                    className="equipment-outline-btn"
                    onClick={() => openEdit(selected)}
                  >
                    <Pencil size={17} />
                    Edit Details
                  </button>

                  <button
                    className="equipment-delete"
                    onClick={() => handleDelete(selected)}
                  >
                    <Trash2 size={17} />
                    Delete
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {showForm && canManage && (
        <div
          className="equipment-overlay"
          onClick={() => !saving && setShowForm(false)}
        >
          <form
            className="equipment-modal equipment-form-modal"
            onSubmit={submitEquipment}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="equipment-modal-header">
              <h2>
                {editingId !== null
                  ? 'Edit Equipment'
                  : 'Add New Equipment'}
              </h2>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                disabled={saving}
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <div className="equipment-form-grid">
              <div>
                <label>Equipment Name</label>
                <input
                  required
                  maxLength={150}
                  value={form.name}
                  onChange={(event) =>
                    updateForm('name', event.target.value)
                  }
                  placeholder="Enter equipment name"
                />
              </div>

              <div>
                <label>Equipment Type</label>
                <select
                  value={form.type}
                  onChange={(event) =>
                    updateForm('type', event.target.value)
                  }
                >
                  {types.map((type) => (
                    <option key={type}>{type}</option>
                  ))}
                </select>
              </div>

<<<<<<< HEAD
              <div className="equipment-full-field">
                <label>Farm</label>
=======
              <div>
                <label>Farm Name</label>
                <input
                  required
                  value={form.farm}
                  onChange={(event) =>
                    updateForm(
                      'farm',
                      event.target.value
                    )
                  }
                  placeholder="Enter farm name"
                  readOnly={editingId === null}
                />
              </div>

              <div>
                <label>Status</label>
>>>>>>> origin/main
                <select
                  required
                  value={form.farmId}
                  disabled={editingId !== null}
                  onChange={(event) =>
                    updateForm('farmId', event.target.value)
                  }
                >
                  <option value="">Select farm</option>
                  {farms.map((farm) => (
                    <option key={farm.id} value={farm.id}>
                      {farm.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label>Model</label>
                <input
                  maxLength={100}
                  value={form.model}
                  onChange={(event) =>
                    updateForm('model', event.target.value)
                  }
                  placeholder="e.g. Mahindra 575 DI"
                />
              </div>

              <div>
                <label>Power</label>
                <input
                  maxLength={50}
                  value={form.power}
                  onChange={(event) =>
                    updateForm('power', event.target.value)
                  }
                  placeholder="e.g. 45 HP"
                />
              </div>

              <div>
                <label>Fuel Type</label>
                <select
                  value={form.fuel}
                  onChange={(event) =>
                    updateForm('fuel', event.target.value)
                  }
                >
                  <option>Diesel</option>
                  <option>Petrol</option>
                  <option>Electric</option>
                  <option>Manual</option>
                  <option>Other</option>
                </select>
              </div>

              <div>
                <label>Manufacturing Year</label>
                <input
                  type="number"
                  min="1950"
                  max="2100"
                  value={form.year}
                  onChange={(event) =>
                    updateForm('year', event.target.value)
                  }
                  placeholder="2024"
                />
              </div>

              <div>
                <label>Condition</label>
                <select
                  value={form.condition}
                  onChange={(event) =>
                    updateForm('condition', event.target.value)
                  }
                >
                  <option>Excellent</option>
                  <option>Good</option>
                  <option>Needs Repair</option>
                  <option>Under Service</option>
                </select>
              </div>

              <div>
                <label>Next Maintenance Date</label>
                <input
                  type="date"
                  value={form.maintenance}
                  onChange={(event) =>
                    updateForm('maintenance', event.target.value)
                  }
                />
              </div>

              <div className="equipment-full-field">
                <label>Equipment Image URL</label>
                <input
                  type="url"
                  maxLength={1000}
                  value={form.image}
                  onChange={(event) =>
                    updateForm('image', event.target.value)
                  }
                  placeholder="Optional custom image URL"
                />
              </div>

              <div className="equipment-full-field">
                <label>Description</label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={form.description}
                  onChange={(event) =>
                    updateForm('description', event.target.value)
                  }
                  placeholder="Describe this equipment..."
                />
              </div>
            </div>

            <button
              type="submit"
              className="equipment-add equipment-save-btn"
              disabled={saving}
            >
              <Save size={18} />
              {saving
                ? 'Saving...'
                : editingId !== null
                  ? 'Save Changes'
                  : 'Save Equipment'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
