import { useState } from "react";
import * as XLSX from "xlsx";
import Modal from "../../components/Modal";
import { employees, areas } from "../../data/dummyData";

function Pegawai() {
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);

  const filtered = employees.filter((employee) =>
    Object.values(employee)
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const exportExcel = () => {
    const data = filtered.map(
      (employee, index) => ({
        No: index + 1,
        Nama: employee.name,
        Badge: employee.badge,
        Ext: employee.ext,
        HP: employee.hp,
        Email: employee.email,
        Jabatan: employee.jabatan,
        Department: employee.department,
        Area: employee.area,
      })
    );

    const worksheet =
      XLSX.utils.json_to_sheet(data);

    const workbook =
      XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Pegawai"
    );

    XLSX.writeFile(
      workbook,
      "Data-Pegawai.xlsx"
    );
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            PHONEBOOK
          </div>

          <h1>👨‍💼 Pegawai</h1>

          <p>
            Data direktori pegawai PT Bumi Siak Pusako.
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
            + Tambah Pegawai
          </button>
        </div>
      </div>

      <section className="content-card">
        <div className="search-row">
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
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Nama</th>
                <th>Badge</th>
                <th>Ext</th>
                <th>HP</th>
                <th>Email</th>
                <th>Jabatan</th>
                <th>Department</th>
                <th>Area</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map(
                (employee, index) => (
                  <tr key={employee.id}>
                    <td>{index + 1}</td>

                    <td>
                      <strong>
                        {employee.name}
                      </strong>
                    </td>

                    <td>
                      <span className="code-badge">
                        {employee.badge}
                      </span>
                    </td>

                    <td>{employee.ext}</td>

                    <td>{employee.hp}</td>

                    <td>{employee.email}</td>

                    <td>{employee.jabatan}</td>

                    <td>
                      {employee.department}
                    </td>

                    <td>
                      <span className="area-badge">
                        {employee.area}
                      </span>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        isOpen={showModal}
        title="👨‍💼 Tambah Pegawai"
        onClose={() => setShowModal(false)}
        width="800px"
      >
        <div className="form-grid two-column">
          <div className="form-group">
            <label>Nama</label>
            <input placeholder="Nama lengkap" />
          </div>

          <div className="form-group">
            <label>Badge</label>
            <input placeholder="Nomor badge" />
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
            <label>Email</label>
            <input
              type="email"
              placeholder="Email"
            />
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
            💾 Simpan Pegawai
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default Pegawai;