import { useState } from "react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  tickets,
  technicians,
} from "../../data/dummyData";

function LogTicket() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [month, setMonth] =
    useState("Semua Bulan");
  const [technician, setTechnician] =
    useState("Semua Teknisi");

  const [filteredTickets, setFilteredTickets] =
    useState(tickets);

  const monthMap = {
    Januari: 0,
    Februari: 1,
    Maret: 2,
    April: 3,
    Mei: 4,
    Juni: 5,
    Juli: 6,
    Agustus: 7,
    September: 8,
    Oktober: 9,
    November: 10,
    Desember: 11,
  };

  const getTicketDate = (createdAt) => {
    if (!createdAt) {
      return null;
    }

    const dateString =
      createdAt.replace(" ", "T");

    const date = new Date(dateString);

    return Number.isNaN(date.getTime())
      ? null
      : date;
  };

  const applyFilter = () => {
    const result = tickets.filter((ticket) => {
      const date = getTicketDate(
        ticket.createdAt
      );

      if (date) {
        if (
          startDate &&
          ticket.createdAt.slice(0, 10) <
            startDate
        ) {
          return false;
        }

        if (
          endDate &&
          ticket.createdAt.slice(0, 10) >
            endDate
        ) {
          return false;
        }

        if (
          month !== "Semua Bulan" &&
          date.getMonth() !== monthMap[month]
        ) {
          return false;
        }
      }

      if (
        technician !== "Semua Teknisi" &&
        ticket.technician !== technician
      ) {
        return false;
      }

      return true;
    });

    setFilteredTickets(result);
  };

  const resetFilter = () => {
    setStartDate("");
    setEndDate("");
    setMonth("Semua Bulan");
    setTechnician("Semua Teknisi");
    setFilteredTickets(tickets);
  };

  const exportExcel = () => {
    const data = filteredTickets.map(
      (ticket, index) => ({
        No: index + 1,
        Kode: ticket.code,
        Judul: ticket.title,
        Teknisi: ticket.technician,
        Status: ticket.status,
        Tanggal: ticket.createdAt,
        Pelapor: ticket.reporter,
        Department: ticket.department,
        Area: ticket.area,
        Prioritas: ticket.priority,
      })
    );

    const worksheet =
      XLSX.utils.json_to_sheet(data);

    const workbook =
      XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Log Ticket"
    );

    XLSX.writeFile(
      workbook,
      "Log-Ticket.xlsx"
    );
  };

  const exportPDF = () => {
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    doc.setFontSize(16);

    doc.text(
      "Log Ticket - IT Helpdesk",
      14,
      15
    );

    doc.setFontSize(10);

    doc.text(
      `Total aktivitas: ${filteredTickets.length}`,
      14,
      22
    );

    autoTable(doc, {
      startY: 28,

      head: [[
        "No",
        "Kode",
        "Judul",
        "Teknisi",
        "Status",
        "Tanggal",
        "Pelapor",
        "Department",
      ]],

      body: filteredTickets.map(
        (ticket, index) => [
          index + 1,
          ticket.code,
          ticket.title,
          ticket.technician,
          ticket.status,
          ticket.createdAt,
          ticket.reporter,
          ticket.department,
        ]
      ),

      styles: {
        fontSize: 7,
      },
    });

    doc.save("Log-Ticket.pdf");
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            TICKETING
          </div>

          <h1>📝 Log Ticket</h1>

          <p>
            Riwayat aktivitas tiket helpdesk.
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
            className="pdf-button"
            onClick={exportPDF}
          >
            📄 Export PDF
          </button>
        </div>
      </div>

      <section className="content-card">
        <div className="filter-grid ticket-filter">
          <div className="form-group">
            <label>Dari Tanggal</label>

            <input
              type="date"
              value={startDate}
              onChange={(e) =>
                setStartDate(e.target.value)
              }
            />
          </div>

          <div className="form-group">
            <label>Sampai Tanggal</label>

            <input
              type="date"
              value={endDate}
              onChange={(e) =>
                setEndDate(e.target.value)
              }
            />
          </div>

          <div className="form-group">
            <label>Bulan</label>

            <select
              value={month}
              onChange={(e) =>
                setMonth(e.target.value)
              }
            >
              <option>Semua Bulan</option>
              <option>Januari</option>
              <option>Februari</option>
              <option>Maret</option>
              <option>April</option>
              <option>Mei</option>
              <option>Juni</option>
              <option>Juli</option>
              <option>Agustus</option>
              <option>September</option>
              <option>Oktober</option>
              <option>November</option>
              <option>Desember</option>
            </select>
          </div>

          <div className="form-group">
            <label>Teknisi</label>

            <select
              value={technician}
              onChange={(e) =>
                setTechnician(e.target.value)
              }
            >
              <option>
                Semua Teknisi
              </option>

              {technicians.map((tech) => (
                <option
                  key={tech.id}
                  value={tech.name}
                >
                  {tech.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="primary-button filter-button"
            onClick={applyFilter}
          >
            🔍 Filter
          </button>

          <button
            type="button"
            className="secondary-button filter-button"
            onClick={resetFilter}
          >
            ↻ Reset
          </button>
        </div>
      </section>

      <section className="content-card">
        <div className="card-heading">
          <div>
            <h2>📋 Riwayat Ticket</h2>

            <p>
              {filteredTickets.length} aktivitas tiket
            </p>
          </div>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Kode</th>
                <th>Judul</th>
                <th>Teknisi</th>
                <th>Status</th>
                <th>Tanggal</th>
              </tr>
            </thead>

            <tbody>
              {filteredTickets.length === 0 ? (
                <tr>
                  <td
                    colSpan="6"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Tidak ada aktivitas tiket
                    ditemukan.
                  </td>
                </tr>
              ) : (
                filteredTickets.map(
                  (ticket, index) => (
                    <tr key={ticket.id}>
                      <td>{index + 1}</td>

                      <td>
                        <strong className="code-text">
                          {ticket.code}
                        </strong>
                      </td>

                      <td>
                        {ticket.title}
                      </td>

                      <td>
                        {ticket.technician}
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
                        {ticket.createdAt}
                      </td>
                    </tr>
                  )
                )
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default LogTicket;