import { useState } from "react";
import * as XLSX from "xlsx";
import Modal from "../../components/Modal";
import { emergencies } from "../../data/dummyData";

function Emergency() {
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);

  const filtered = emergencies.filter((item) =>
    Object.values(item)
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const exportExcel = () => {
    const data = filtered.map(
      (item, index) => ({
        No: index + 1,
        Nama: item.name,
        "Ext / HP": item.ext,
        Lokasi: item.lokasi,
      })
    );

    const worksheet =
      XLSX.utils.json_to_sheet(data);

    const workbook =
      XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Emergency"
    );

    XLSX.writeFile(
      workbook,
      "Data-Emergency.xlsx"
    );
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            PHONEBOOK
          </div>

          <h1>🚨 Emergency</h1>

          <p>
            Kontak penting untuk kondisi emergency.
          </p>
        </div>

        <div className="action-group">
          <button
            type="button"
            className="excel-button"
            onClick={exportExcel}
          >
            📊 Export Excel
          </button>

          <button
            type="button"
            className="primary-button"
            onClick={() => setShowModal(true)}
          >
            + Tambah Emergency
          </button>
        </div>
      </div>

      <section className="emergency-alert">
        <div className="emergency-alert-icon">
          🚨
        </div>

        <div>
          <strong>Emergency Contact</strong>

          <p>
            Gunakan data berikut untuk kebutuhan
            kontak darurat perusahaan.
          </p>
        </div>
      </section>

      <section className="content-card">
        <div className="search-box">
          🔎

          <input
            placeholder="Cari nama, ext atau lokasi..."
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
                <th>Ext / HP</th>
                <th>Lokasi</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((item, index) => (
                <tr key={item.id}>
                  <td>{index + 1}</td>

                  <td>
                    <strong>
                      {item.name}
                    </strong>
                  </td>

                  <td>
                    <span className="phone-highlight">
                      ☎ {item.ext}
                    </span>
                  </td>

                  <td>{item.lokasi}</td>

                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="edit-button"
                      >
                        ✏️
                      </button>

                      <button
                        type="button"
                        className="delete-button"
                      >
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
        title="🚨 Tambah Emergency"
        onClose={() => setShowModal(false)}
      >
        <div className="form-grid">
          <div className="form-group">
            <label>Nama</label>
            <input placeholder="Nama kontak" />
          </div>

          <div className="form-group">
            <label>Ext / HP</label>
            <input placeholder="Nomor telepon" />
          </div>

          <div className="form-group">
            <label>Lokasi</label>
            <input placeholder="Lokasi" />
          </div>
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
            💾 Simpan
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default Emergency;