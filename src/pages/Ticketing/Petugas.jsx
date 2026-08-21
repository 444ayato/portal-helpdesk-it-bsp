import { useState } from "react";
import Modal from "../../components/Modal";
import {
  technicians,
  ticketAreas,
} from "../../data/dummyData";

function Petugas() {
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = technicians.filter((tech) =>
    Object.values(tech)
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">TICKETING</div>
          <h1>🧑‍🔧 Petugas</h1>
          <p>Kelola akun dan petugas IT Helpdesk.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => setShowModal(true)}
        >
          + Tambah Petugas
        </button>
      </div>

      <section className="content-card">
        <div className="search-box">
          🔎
          <input
            placeholder="Cari nama, username, jabatan, area..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
          />
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Nama</th>
                <th>Username</th>
                <th>Jabatan</th>
                <th>Area</th>
                <th>Email</th>
                <th>HP</th>
                <th>Tiket Aktif</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((tech, index) => (
                <tr key={tech.id}>
                  <td>{index + 1}</td>

                  <td>
                    <div className="person-cell">
                      <div className="small-avatar">
                        {tech.name.charAt(0)}
                      </div>

                      <strong>{tech.name}</strong>
                    </div>
                  </td>

                  <td>{tech.username}</td>

                  <td>{tech.jabatan}</td>

                  <td>{tech.area}</td>

                  <td>{tech.email}</td>

                  <td>{tech.hp}</td>

                  <td>
                    <span
                      className={
                        tech.activeTickets >= 5
                          ? "load-badge danger"
                          : "load-badge normal"
                      }
                    >
                      {tech.activeTickets}/5
                    </span>
                  </td>

                  <td>
                    <span
                      className={`status-pill ${
                        tech.active
                          ? "success"
                          : "danger"
                      }`}
                    >
                      {tech.active
                        ? "● Aktif"
                        : "● Nonaktif"}
                    </span>
                  </td>

                  <td>
                    <div className="table-actions">
                      <button className="edit-button">
                        ✏️
                      </button>

                      <button className="delete-button">
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        isOpen={showModal}
        title="🧑‍🔧 Tambah Petugas"
        onClose={() => setShowModal(false)}
        width="800px"
      >
        <div className="form-grid two-column">
          <div className="form-group">
            <label>Nama</label>
            <input placeholder="Nama lengkap" />
          </div>

          <div className="form-group">
            <label>Jabatan</label>
            <input placeholder="Jabatan" />
          </div>

          <div className="form-group">
            <label>Area</label>
            <select>
              {ticketAreas.map((area) => (
                <option key={area}>{area}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              placeholder="Email"
            />
          </div>

          <div className="form-group">
            <label>No. HP</label>
            <input placeholder="Nomor HP" />
          </div>

          <div className="form-group">
            <label>Username</label>
            <input placeholder="Username login" />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="Password"
            />
          </div>

          <div className="form-group">
            <label>Status</label>
            <select>
              <option>Aktif</option>
              <option>Nonaktif</option>
            </select>
          </div>
        </div>

        <div className="modal-actions">
          <button
            className="secondary-button"
            onClick={() => setShowModal(false)}
          >
            Kembali
          </button>

          <button
            className="primary-button"
            onClick={() => setShowModal(false)}
          >
            💾 Simpan Petugas
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default Petugas;