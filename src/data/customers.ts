import { city, type Zone } from "./dashboard";

export type CustomerStatus = "Active" | "Review Hold" | "Restricted";

export interface Customer {
  id: string;
  name: string;
  mobileSuffix: string;
  city: string;
  locality: string;
  zone: Exclude<Zone, "All Zones">;
  status: CustomerStatus;
  bookings: number;
  completed: number;
  lifetimeSpend: number;
}

type AhmedabadCustomer = Omit<Customer, "city">;

const records: AhmedabadCustomer[] = [
  { id: "CUS-10482", name: "Priya Mehta", mobileSuffix: "91024", locality: "Navrangpura", zone: "West Zone", status: "Active", bookings: 11, completed: 10, lifetimeSpend: 14650 },
  { id: "CUS-10911", name: "Devansh Trivedi", mobileSuffix: "33409", locality: "Satellite", zone: "West Zone", status: "Review Hold", bookings: 4, completed: 3, lifetimeSpend: 4120 },
  { id: "CUS-11002", name: "Niyati Shah", mobileSuffix: "68271", locality: "Maninagar", zone: "East Zone", status: "Active", bookings: 7, completed: 7, lifetimeSpend: 9350 },
  { id: "CUS-11046", name: "Kunal Desai", mobileSuffix: "56163", locality: "Vastral", zone: "East Zone", status: "Restricted", bookings: 2, completed: 1, lifetimeSpend: 850 },
  { id: "CUS-11073", name: "Mira Vora", mobileSuffix: "70418", locality: "Bodakdev", zone: "West Zone", status: "Active", bookings: 1, completed: 1, lifetimeSpend: 1250 },
  { id: "CUS-11122", name: "Rohan Parmar", mobileSuffix: "27063", locality: "Bapunagar", zone: "East Zone", status: "Active", bookings: 5, completed: 4, lifetimeSpend: 5780 },
  { id: "CUS-11149", name: "Aditi Joshi", mobileSuffix: "48057", locality: "Paldi", zone: "West Zone", status: "Active", bookings: 3, completed: 2, lifetimeSpend: 1920 },
  { id: "CUS-11208", name: "Ishaan Dave", mobileSuffix: "77816", locality: "Khokhra", zone: "East Zone", status: "Review Hold", bookings: 1, completed: 0, lifetimeSpend: 0 },
  { id: "CUS-11230", name: "Kavya Bhatt", mobileSuffix: "62837", locality: "Thaltej", zone: "West Zone", status: "Active", bookings: 8, completed: 7, lifetimeSpend: 11340 },
  { id: "CUS-11251", name: "Dhruv Soni", mobileSuffix: "39562", locality: "Nikol", zone: "East Zone", status: "Active", bookings: 2, completed: 2, lifetimeSpend: 1640 },
  { id: "CUS-11314", name: "Riya Kapadia", mobileSuffix: "83629", locality: "Ambawadi", zone: "West Zone", status: "Active", bookings: 1, completed: 1, lifetimeSpend: 690 },
  { id: "CUS-11329", name: "Vedant Raval", mobileSuffix: "17488", locality: "Odhav", zone: "East Zone", status: "Active", bookings: 6, completed: 6, lifetimeSpend: 7560 },
  { id: "CUS-11366", name: "Anvi Sheth", mobileSuffix: "99014", locality: "Vastrapur", zone: "West Zone", status: "Restricted", bookings: 0, completed: 0, lifetimeSpend: 0 },
  { id: "CUS-11413", name: "Yash Mistry", mobileSuffix: "50935", locality: "Amraiwadi", zone: "East Zone", status: "Active", bookings: 3, completed: 3, lifetimeSpend: 3650 },
];

export const customers: Customer[] = records.map(record => ({ ...record, city }));

export const maskedMobile = (customer: Customer) => `+91 ••••• ${customer.mobileSuffix}`;

const spendFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export const formatSpend = (spend: number) => spendFormatter.format(spend);
