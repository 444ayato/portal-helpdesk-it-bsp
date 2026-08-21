import { useState } from "react";
import * as XLSX from "xlsx";
import Modal from "../../components/Modal";
import {
  secretaries,
  areas,
} from "../../data/dummyData";

function Sekretaris() {
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);

  const filtered = secretaries.filter((item) =>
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
        Ext: item.ext,
        HP: item.hp,
        Jabatan: item.jabatan,
        Department: item.department,
        Area: item.area,
      })
    );

    const worksheet =
      XLSX.utils.json_to_sheet(data);

    const workbook =
      XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Sekretaris"
    );

    XLSX.writeFile(
      workbook,
      "Data-Sekretaris.xlsx"
    );
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            PHONEBOOK
          </div>

          <h1>👩‍💼 Sekretaris</h1>

          <p>
            Data sekretaris dan kontak internal.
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
            + Tambah Sekretaris
          </button>
        </div>
      </div>

      <section className="content-card">
        <div className="search-box">
          🔎

          <input
            placeholder="Cari nama, badge, jabatan, department, ext atau HP..."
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
                <th>Ext</th>
                <th>HP</th>
                <th>Jabatan</th>
                <th>Department</th>
                <th>Area</th>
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

                  <td>{item.ext}</td>

                  <td>{item.hp}</td>

                  <td>{item.jabatan}</td>

                  <td>{item.department}</td>

                  <td>
                    <span className="area-badge">
                      {item.area}
                    </span>
                  </td>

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
        title="👩‍💼 Tambah Sekretaris"
        onClose={() => setShowModal(false)}
        width="750px"
      >
        <div className="form-grid two-column">
          <div className="form-group">
            <label>Nama</label>
            <input placeholder="Nama lengkap" />
          </div>

          <div className="form-group">
            <label>Ext</label>
            <input placeholder="Extension" />
          </div>

          <div className="form-group">
            <label>HP</label>
            <input placeholder="Nomor HP" />
          </div>

          <div className="form-group">
            <label>Jabatan</label>
            <input placeholder="Jabatan" />
          </div>

          <div className="form-group">
            <label>Department</label>
            <input placeholder="Department" />
          </div>

          <div className="form-group">
            <label>Area</label>

            <select>
              {areas.map((area) => (
                <option key={area}>
                  {area}
                </option>
              ))}
            </select>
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

export default Sekretaris;