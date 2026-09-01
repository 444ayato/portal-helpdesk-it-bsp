export const areas = [
  "Pekanbaru",
  "Jakarta",
  "Zamrud",
];

export const ticketAreas = [
  "Pekanbaru",
  "Jakarta",
  "Zamrud",
];

export const priorities = [
  "Low",
  "Medium",
  "High",
  "Critical",
];

export const ticketStatuses = [
  "Pending",
  "Open",
  "Assigned",
  "Progress",
  "Done",
  "Close",
];

export const technicians = [
  {
    id: 1,
    name: "Andi Saputra",
    username: "andi",
    jabatan: "IT Support",
    area: "Pekanbaru",
    email: "andi@bsp.co.id",
    hp: "081234567890",
    active: true,
    activeTickets: 3,
  },
  {
    id: 2,
    name: "Budi Santoso",
    username: "budi",
    jabatan: "IT Support",
    area: "Zamrud",
    email: "budi@bsp.co.id",
    hp: "081234567891",
    active: true,
    activeTickets: 5,
  },
  {
    id: 3,
    name: "Citra Lestari",
    username: "citra",
    jabatan: "IT Support",
    area: "Jakarta",
    email: "citra@bsp.co.id",
    hp: "081234567892",
    active: true,
    activeTickets: 1,
  },
  {
    id: 4,
    name: "Dedi Kurniawan",
    username: "dedi",
    jabatan: "IT Support",
    area: "Pekanbaru",
    email: "dedi@bsp.co.id",
    hp: "081234567893",
    active: false,
    activeTickets: 0,
  },
];

export const employees = [
  {
    id: 1,
    name: "Ahmad Fauzan",
    badge: "BSP001",
    ext: "101",
    hp: "081111111111",
    email: "ahmad@bsp.co.id",
    jabatan: "Manager",
    department: "IT",
    area: "Pekanbaru",
  },
  {
    id: 2,
    name: "Rina Marlina",
    badge: "BSP002",
    ext: "102",
    hp: "081111111112",
    email: "rina@bsp.co.id",
    jabatan: "Staff",
    department: "Finance",
    area: "Jakarta",
  },
  {
    id: 3,
    name: "Fajar Ramadhan",
    badge: "BSP003",
    ext: "103",
    hp: "081111111113",
    email: "fajar@bsp.co.id",
    jabatan: "Staff",
    department: "HR",
    area: "Zamrud",
  },
];

export const secretaries = [
  {
    id: 1,
    name: "Dewi Anggraini",
    ext: "201",
    hp: "082222222221",
    jabatan: "Sekretaris",
    department: "Direksi",
    area: "Pekanbaru",
  },
  {
    id: 2,
    name: "Sari Wulandari",
    ext: "202",
    hp: "082222222222",
    jabatan: "Sekretaris",
    department: "Operasional",
    area: "Jakarta",
  },
];

export const emergencies = [
  {
    id: 1,
    name: "Security Pos Utama",
    ext: "300",
    lokasi: "Pekanbaru",
  },
  {
    id: 2,
    name: "Emergency Room",
    ext: "301",
    lokasi: "Zamrud",
  },
];

export const tickets = [
  {
    id: 1,
    code: "TKT-2026-0001",
    title: "Komputer tidak bisa login",
    reporter: "Ahmad Fauzan",
    department: "IT",
    area: "Pekanbaru",
    technician: "Andi Saputra",
    priority: "High",
    status: "Progress",
    createdAt: "2026-08-18 08:30",
  },
  {
    id: 2,
    code: "TKT-2026-0002",
    title: "Printer tidak bisa digunakan",
    reporter: "Rina Marlina",
    department: "Finance",
    area: "Jakarta",
    technician: "Budi Santoso",
    priority: "Medium",
    status: "Assigned",
    createdAt: "2026-08-17 09:15",
  },
  {
    id: 3,
    code: "TKT-2026-0003",
    title: "Request instalasi aplikasi",
    reporter: "Fajar Ramadhan",
    department: "HR",
    area: "Zamrud",
    technician: "Citra Lestari",
    priority: "Low",
    status: "Open",
    createdAt: "2026-08-19 08:00",
  },
  {
    id: 4,
    code: "TKT-2026-0004",
    title: "Internet kantor bermasalah",
    reporter: "Dewi Anggraini",
    department: "Direksi",
    area: "Pekanbaru",
    technician: "Andi Saputra",
    priority: "Critical",
    status: "Progress",
    createdAt: "2026-08-15 10:00",
  },
  {
    id: 5,
    code: "TKT-2026-0005",
    title: "Laptop lambat",
    reporter: "Sari Wulandari",
    department: "Operasional",
    area: "Jakarta",
    technician: "Budi Santoso",
    priority: "Medium",
    status: "Pending",
    createdAt: "2026-08-13 11:00",
  },
];

export const phoneLogs = [
  {
    id: 1,
    date: "2026-08-19",
    time: "08:10",
    caller: "Ahmad Fauzan",
    callerNumber: "101",
    destination: "Helpdesk IT",
    destinationNumber: "500",
    description: "Komputer bermasalah",
    officer: "Helpdesk 01",
  },
  {
    id: 2,
    date: "2026-08-19",
    time: "09:25",
    caller: "Rina Marlina",
    callerNumber: "102",
    destination: "Helpdesk IT",
    destinationNumber: "500",
    description: "Request bantuan printer",
    officer: "Helpdesk 01",
  },
  {
    id: 3,
    date: "2026-08-18",
    time: "10:30",
    caller: "Fajar Ramadhan",
    callerNumber: "103",
    destination: "Helpdesk IT",
    destinationNumber: "500",
    description: "Request instalasi software",
    officer: "Helpdesk 02",
  },
];

export const phoneIncoming = [
  {
    id: 1,
    date: "2026-08-19",
    time: "08:10",
    caller: "Ahmad Fauzan",
    number: "101",
  },
  {
    id: 2,
    date: "2026-08-19",
    time: "09:25",
    caller: "Rina Marlina",
    number: "102",
  },
];

export const phoneOutgoing = [
  {
    id: 1,
    date: "2026-08-19",
    time: "10:10",
    destination: "Budi Santoso",
    number: "081234567891",
    description: "Konfirmasi tiket printer",
  },
  {
    id: 2,
    date: "2026-08-19",
    time: "11:00",
    destination: "Citra Lestari",
    number: "081234567892",
    description: "Update status tiket",
  },
];

export const loginLogs = [
  {
    id: 1,
    time: "19/08/2026 08:00",
    user: "admin",
    type: "Web Login",
    status: "Success",
    role: "Administrator",
    ip: "192.168.1.10",
  },
  {
    id: 2,
    time: "19/08/2026 08:12",
    user: "andi",
    type: "Web Login",
    status: "Success",
    role: "Petugas",
    ip: "192.168.1.21",
  },
  {
    id: 3,
    time: "19/08/2026 08:20",
    user: "unknown",
    type: "Web Login",
    status: "Failed",
    role: "-",
    ip: "192.168.1.99",
  },
];

export const inboxMessages = [
  {
    id: 1,
    title: "Tiket baru dibuat",
    message: "Tiket TKT-2026-0003 membutuhkan petugas.",
    time: "10 menit lalu",
    status: "Unread",
  },
  {
    id: 2,
    title: "Tiket hampir 3 hari",
    message: "TKT-2026-0004 sudah mendekati batas waktu.",
    time: "1 jam lalu",
    status: "Unread",
  },
  {
    id: 3,
    title: "Tiket selesai",
    message: "TKT-2026-0001 telah diselesaikan teknisi.",
    time: "2 jam lalu",
    status: "Read",
  },
];

export const reportEmail = {
  subject: "Laporan Tiket IT Helpdesk BSP",
  body: `Yth. Bapak/Ibu,

Berikut kami sampaikan laporan tiket IT Helpdesk PT Bumi Siak Pusako.

Periode:
Total Tiket:
Open:
Progress:
Done:
Close:

Demikian laporan ini kami sampaikan.

Terima kasih.

IT Helpdesk
PT Bumi Siak Pusako`,
};