import { useState } from "react";
import { reportEmail } from "../../data/dummyData";

function LaporanTiket() {
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(
        `Subject: ${reportEmail.subject}\n\n${reportEmail.body}`
      );

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      alert("Gagal menyalin email.");
    }
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">TICKETING</div>
          <h1>📨 Laporan Tiket</h1>
          <p>
            Template laporan tiket untuk kebutuhan email.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={copyEmail}
        >
          {copied ? "✓ Berhasil Disalin" : "📋 Copy Email"}
        </button>
      </div>

      <section className="email-layout">
        <div className="content-card email-card">
          <div className="email-header">
            <div className="email-icon">📧</div>

            <div>
              <h2>Template Email Laporan</h2>
              <p>
                Template siap digunakan untuk laporan
                kepada manajemen.
              </p>
            </div>
          </div>

          <div className="email-field">
            <label>Subject</label>
            <div className="email-input">
              {reportEmail.subject}
            </div>
          </div>

          <div className="email-field">
            <label>Isi Email</label>
            <textarea
              value={reportEmail.body}
              readOnly
              rows="16"
            ></textarea>
          </div>

          <div className="email-actions">
            <button
              className="secondary-button"
              onClick={copyEmail}
            >
              📋 Copy Email
            </button>

            <button className="primary-button">
              📤 Kirim Email
            </button>
          </div>
        </div>

        <div className="content-card">
          <h3>💡 Informasi</h3>

          <div className="info-list">
            <div>
              <span>📊</span>
              <p>
                Laporan dapat dibuat berdasarkan periode
                tertentu.
              </p>
            </div>

            <div>
              <span>📨</span>
              <p>
                Gunakan tombol Copy Email untuk
                menyalin template.
              </p>
            </div>

            <div>
              <span>🚀</span>
              <p>
                Fitur pengiriman email dapat dihubungkan
                dengan SMTP perusahaan.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default LaporanTiket;