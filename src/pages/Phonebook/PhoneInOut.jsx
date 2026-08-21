import { useState } from "react";
import Modal from "../../components/Modal";
import {
  phoneIncoming,
  phoneOutgoing,
} from "../../data/dummyData";

function PhoneInOut() {
  const [tab, setTab] = useState("incoming");
  const [showModal, setShowModal] = useState(false);

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">PHONEBOOK</div>
          <h1>📞 Phone In / Out</h1>
          <p>
            Pencatatan telepon masuk dan telepon keluar.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={() => setShowModal(true)}
        >
          + Catat Telepon
        </button>
      </div>

      <div className="stat-grid small">
        <div className="mini-stat incoming">
          <span>📥</span>
          <div>
            <strong>{phoneIncoming.length}</strong>
            <small>Telepon Masuk Hari Ini</small>
          </div>
        </div>

        <div className="mini-stat outgoing">
          <span>📤</span>
          <div>
            <strong>{phoneOutgoing.length}</strong>
            <small>Telepon Keluar Hari Ini</small>
          </div>
        </div>

        <div className="mini-stat total">
          <span>📞</span>
          <div>
            <strong>
              {phoneIncoming.length +
                phoneOutgoing.length}
            </strong>
            <small>Total Telepon Hari Ini</small>
          </div>
        </div>
      </div>

      <section className="content-card">
        <div className="tabs">
          <button
            className={tab === "incoming" ? "active" : ""}
            onClick={() => setTab("incoming")}
          >
            📥 Telepon Masuk
          </button>

          <button
            className={tab === "outgoing" ? "active" : ""}
            onClick={() => setTab("outgoing")}
          >
            📤 Telepon Keluar
          </button>
        </div>

        {tab === "incoming" ? (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>No</th>
                  <th>Tanggal</th>
                  <th>Jam</th>
                  <th>Nama Penelepon</th>
                  <th>No Telp / Ext</th>
                </tr>
              </thead>

              <tbody>
                {phoneIncoming.map((phone, index) => (
                  <tr key={phone.id}>
                    <td>{index + 1}</td>
                    <td>{phone.date}</td>
                    <td>{phone.time}</td>
                    <td>
                      <strong>{phone.caller}</strong>
                    </td>
                    <td>{phone.number}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>No</th>
                  <th>Tanggal</th>
                  <th>Jam</th>
                  <th>Nama Tujuan</th>
                  <th>No Telp / Ext</th>
                  <th>Keterangan</th>
                </tr>
              </thead>

              <tbody>
                {phoneOutgoing.map((phone, index) => (
                  <tr key={phone.id}>
                    <td>{index + 1}</td>
                    <td>{phone.date}</td>
                    <td>{phone.time}</td>
                    <td>
                      <strong>
                        {phone.destination}
                      </strong>
                    </td>
                    <td>{phone.number}</td>
                    <td>{phone.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        isOpen={showModal}
        title="📞 Catat Telepon"
        onClose={() => setShowModal(false)}
      >
        <div className="form-grid">
          <div className="form-group">
            <label>Jenis Telepon</label>
            <select>
              <option>Telepon Masuk</option>
              <option>Telepon Keluar</option>
            </select>
          </div>

          <div className="form-group">
            <label>Tanggal</label>
            <input type="date" />
          </div>

          <div className="form-group">
            <label>Jam</label>
            <input type="time" />
          </div>

          <div className="form-group">
            <label>Nama</label>
            <input placeholder="Nama penelepon/tujuan" />
          </div>

          <div className="form-group">
            <label>No Telp / Ext</label>
            <input placeholder="Nomor telepon" />
          </div>

          <div className="form-group full">
            <label>Keterangan</label>
            <textarea placeholder="Keterangan"></textarea>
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
            💾 Simpan
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default PhoneInOut;