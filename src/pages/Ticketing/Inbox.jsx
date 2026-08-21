import { useState } from "react";
import { inboxMessages } from "../../data/dummyData";

function Inbox() {
  const [messages, setMessages] =
    useState(inboxMessages);

  const markRead = (id) => {
    setMessages((prev) =>
      prev.map((message) =>
        message.id === id
          ? {
              ...message,
              status: "Read",
            }
          : message
      )
    );
  };

  const unread = messages.filter(
    (message) => message.status === "Unread"
  ).length;

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">TICKETING</div>
          <h1>📥 Inbox</h1>
          <p>Notifikasi dan pesan sistem helpdesk.</p>
        </div>

        <div className="inbox-count">
          🔔 {unread} belum dibaca
        </div>
      </div>

      <section className="content-card">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Judul</th>
                <th>Pesan</th>
                <th>Waktu</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {messages.map((message, index) => (
                <tr
                  key={message.id}
                  className={
                    message.status === "Unread"
                      ? "unread-row"
                      : ""
                  }
                >
                  <td>{index + 1}</td>

                  <td>
                    <strong>{message.title}</strong>
                  </td>

                  <td>{message.message}</td>

                  <td>{message.time}</td>

                  <td>
                    <span
                      className={`status-pill ${
                        message.status === "Read"
                          ? "success"
                          : "unread"
                      }`}
                    >
                      {message.status === "Read"
                        ? "✓ Read"
                        : "● Belum Dibaca"}
                    </span>
                  </td>

                  <td>
                    {message.status === "Unread" && (
                      <button
                        className="detail-button"
                        onClick={() =>
                          markRead(message.id)
                        }
                      >
                        ✓ Tandai Dibaca
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default Inbox;