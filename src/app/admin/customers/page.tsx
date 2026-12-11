import type { Metadata } from "next";
import { CustomerManagement } from "../../../components/customer-management";
import "./customers.css";

export const metadata: Metadata = { title: "Customer Management | Lokal Market" };

export default function CustomersPage() {
  return <CustomerManagement />;
}
