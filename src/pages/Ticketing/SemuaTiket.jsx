import { useState } from "react";
import Modal from "../../components/Modal";
import {
  tickets,
  technicians,
  ticketAreas,
  priorities,
  ticketStatuses,
} from "../../data/dummyData";

function SemuaTiket() {
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [search, setSearch] = useState("");

  const getAge = (createdAt) => {
    const created = new Date(createdAt.replace(" ", "T"));

    const now = new Date("2026-08-19T15:00:00");

    return Math.max(
      0,
      Math.floor(
        (now - created) / (1000 * 60 * 60 * 24)
      )
    );
  };

  const filtered = tickets.filter((ticket) =>
    Object.values(ticket)
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const statusCount = (status) =>
    tickets.filter(
      (ticket) => ticket.status === status
    ).length;

  const cardData = [
    {
      label: "Total",
      value: tickets.length,
      icon: "🎫",
      color: "blue",
    },
    {
      label: "Pending",
      value: statusCount("Pending"),
      icon: "⏳",
      color: "gray",
    },
    {
      label: "Open",
      value: statusCount("Open"),
      icon: "🔵",
      color: "blue",
    },
    {
      label: "Assigned",
      value: statusCount("Assigned"),
      icon: "👤",
      color: "purple",
    },
    {
      label: "Progress",
      value: statusCount("Progress"),
      icon: "⚙️",
      color: "orange",
    },
    {
      label: "Done",
      value: statusCount("Done"),
      icon: "✅",
      color: "green",
    },
    {
      label: "Close",
      value: statusCount("Close"),
      icon: "🔒",
      color: "dark",
    },
  ];

  const handleDetail = (ticket) => {
    setSelectedTicket(ticket);
    setShowDetailModal(true);
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">TICKETING</div>

          <h1>🎫 Semua Tiket</h1>

          <p>
            Kelola seluruh tiket IT Helpdesk.
          </p>
        </div>

        <button
          className="primary-button large"
          onClick={() => setShowModal(true)}
        >
          + Buat Tiket
        </button>
      </div>

      <div className="ticket-summary-grid">
        {cardData.map((card) => (
          <div
            className={`ticket-summary-card ${card.color}`}
            key={card.label}
          >
            <div className="summary-icon">
              {card.icon}
            </div>

            <div>
              <strong>{card.value}</strong>
              <span>{card.label}</span>
            </div>
          </div>
        ))}
      </div>

      <section className="content-card">
        <div className="search-toolbar">
          <div className="search-box">
            🔎

            <input
              placeholder="Cari kode, judul, pelapor, teknisi..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
            />
          </div>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Kode</th>
                <th>Judul</th>
                <th>Pelapor</th>
                <th>Department</th>
                <th>Area</th>
                <th>Teknisi</th>
                <th>Prioritas</th>
                <th>Status</th>
                <th>Umur Tiket</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan="11"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Tidak ada tiket ditemukan.
                  </td>
                </tr>
              ) : (
                filtered.map((ticket, index) => {
                  const age = getAge(
                    ticket.createdAt
                  );

                  return (
                    <tr key={ticket.id}>
                      <td>{index + 1}</td>

                      <td>
                        <strong className="code-text">
                          {ticket.code}
                        </strong>
                      </td>

                      <td>
                        <strong>
                          {ticket.title}
                        </strong>
                      </td>

                      <td>{ticket.reporter}</td>

                      <td>{ticket.department}</td>

                      <td>{ticket.area}</td>

                      <td>{ticket.technician}</td>

                      <td>
                        <span
                          className={`priority ${ticket.priority.toLowerCase()}`}
                        >
                          {ticket.priority}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`ticket-status status-${ticket.status
                            .toLowerCase()
                            .replace(" ", "-")}`}
                        >
                          {ticket.status}
                        </span>
                      </td>

                      <td>
                        <div
                          className={
                            age >= 3
                              ? "ticket-age danger"
                              : "ticket-age"
                          }
                        >
                          {age >= 3 && "⚠️ "}
                          {age} hari
                        </div>
                      </td>

                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="detail-button"
                            title="Lihat Detail"
                            onClick={() =>
                              handleDetail(ticket)
                            }
                          >
                            👁️
                          </button>

                          <button
                            type="button"
                            className="edit-button"
                            title="Edit"
                          >
                            ✏️
                          </button>

                          <button
                            type="button"
                            className="delete-button"
                            title="Hapus"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* =========================================
          MODAL DETAIL TIKET
      ========================================= */}

      <Modal
        isOpen={showDetailModal}
        title="🎫 Detail Tiket"
        onClose={() => {
          setShowDetailModal(false);
          setSelectedTicket(null);
        }}
        width="850px"
      >
        {selectedTicket && (
          <>
            <div className="form-grid two-column">
              <div className="form-group">
                <label>Kode Tiket</label>

                <input
                  value={selectedTicket.code || "-"}
                  readOnly
                />
              </div>

              <div className="form-group">
                <label>Status</label>

                <input
                  value={selectedTicket.status || "-"}
                  readOnly
                />
              </div>

              <div className="form-group full">
                <label>Judul Tiket</label>

                <input
                  value={selectedTicket.title || "-"}
                  readOnly
                />
              </div>

              <div className="form-group">
                <label>Pelapor</label>

                <input
                  value={selectedTicket.reporter || "-"}
                  readOnly
                />
              </div>

              <div className="form-group">
                <label>Department</label>

                <input
                  value={
                    selectedTicket.department || "-"
                  }
                  readOnly
                />
              </div>

              <div className="form-group">
                <label>Area</label>

                <input
                  value={selectedTicket.area || "-"}
                  readOnly
                />
              </div>

              <div className="form-group">
                <label>Teknisi</label>

                <input
                  value={
                    selectedTicket.technician || "-"
                  }
                  readOnly
                />
              </div>

              <div className="form-group">
                <label>Prioritas</label>

                <input
                  value={
                    selectedTicket.priority || "-"
                  }
                  readOnly
                />
              </div>

              <div className="form-group">
                <label>Tanggal Dibuat</label>

                <input
                  value={
                    selectedTicket.createdAt || "-"
                  }
                  readOnly
                />
              </div>

              <div className="form-group full">
                <label>Deskripsi / Keluhan</label>

                <textarea
                  rows="5"
                  value={
                    selectedTicket.description ||
                    selectedTicket.complaint ||
                    "Tidak ada deskripsi."
                  }
                  readOnly
                />
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setShowDetailModal(false);
                  setSelectedTicket(null);
                }}
              >
                Kembali
              </button>
            </div>
          </>
        )}
      </Modal>

      {/* =========================================
          MODAL BUAT TIKET
      ========================================= */}

      <Modal
        isOpen={showModal}
        title="🎫 Buat Tiket Baru"
        onClose={() => setShowModal(false)}
        width="900px"
      >
        <div className="form-grid two-column">
          <div className="form-group">
            <label>No</label>

            <input
              value="AUTO"
              readOnly
            />
          </div>

          <div className="form-group">
            <label>Kode</label>

            <input
              value="AUTO"
              readOnly
            />
          </div>

          <div className="form-group full">
            <label>Judul Tiket</label>

            <input
              placeholder="Masukkan judul tiket"
            />
          </div>

          <div className="form-group">
            <label>Pelapor</label>

            <input
              placeholder="Nama pelapor"
            />
          </div>

          <div className="form-group">
            <label>Department</label>

            <input
              placeholder="Department"
            />
          </div>

          <div className="form-group">
            <label>Area</label>

            <select>
              {ticketAreas.map((area) => (
                <option key={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Teknisi</label>

            <select>
              <option value="">
                Pilih teknisi
              </option>

              {technicians
                .filter(
                  (tech) =>
                    tech.active &&
                    tech.activeTickets < 5
                )
                .map((tech) => (
                  <option key={tech.id}>
                    {tech.name} —{" "}
                    {tech.activeTickets}/5
                  </option>
                ))}
            </select>
          </div>

          <div className="form-group">
            <label>Prioritas</label>

            <select>
              {priorities.map((priority) => (
                <option key={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Status</label>

            <select>
              {ticketStatuses.map((status) => (
                <option key={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group full">
            <label>Deskripsi / Keluhan</label>

            <textarea
              rows="5"
              placeholder="Tuliskan detail permasalahan..."
            ></textarea>
          </div>
        </div>

        <div className="modal-info">
          💡 <strong>Aturan teknisi:</strong>{" "}
          satu teknisi maksimal menangani 5 tiket aktif.
        </div>

        <div className="modal-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() => setShowModal(false)}
          >
            Kembali
          </button>

          <button
            type="button"
            className="primary-button"
            onClick={() => setShowModal(false)}
          >
            🎫 Simpan Tiket
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default SemuaTiket;