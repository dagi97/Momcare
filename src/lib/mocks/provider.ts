export type AppointmentStatus = "Requested" | "Confirmed" | "Completed" | "Declined";
export type Appointment = { id: number; name: string; service: string; date: string; time: string; kind: string; status: AppointmentStatus };
export type Service = { id: number; name: string; category: string; price: string; status: "Active" | "Paused"; description?: string };

export const initialAppointments: Appointment[] = [
  { id: 1, name: "Hana T.", service: "Postnatal check-in", date: "Today · 11 Jun", time: "10:30 AM", kind: "In person", status: "Requested" },
  { id: 2, name: "Sara M.", service: "Lactation consultation", date: "Today · 11 Jun", time: "1:00 PM", kind: "Video call", status: "Requested" },
  { id: 3, name: "Mimi A.", service: "Pregnancy wellness visit", date: "Tomorrow · 12 Jun", time: "9:00 AM", kind: "In person", status: "Confirmed" },
  { id: 4, name: "Liya T.", service: "New-parent support", date: "Fri · 14 Jun", time: "2:30 PM", kind: "In person", status: "Confirmed" },
];

export const initialServices: Service[] = [
  { id: 1, name: "Postnatal home visit", category: "Maternal care", price: "ETB 850", status: "Active" },
  { id: 2, name: "New-parent support session", category: "Family support", price: "ETB 500", status: "Active" },
  { id: 3, name: "Lactation consultation", category: "Infant feeding", price: "ETB 650", status: "Paused" },
];

export const dayOptions = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const timeOptions = ["08:00 AM", "09:00 AM", "10:00 AM", "11:00 AM", "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM"];
