"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { Zone } from "../data/dashboard";
import { requests, type Status } from "../data/verification";

function useSessionState() {
  const [rows, setRows] = useState(requests);
  const [zone, setZone] = useState<Zone>("All Zones");
  const [status, setStatus] = useState<Status | "Total">("Pending");
  const [group, setGroup] = useState("");
  const [query, setQuery] = useState("");
  const [date, setDate] = useState("");
  const [sort, setSort] = useState("Priority & SLA Age");
  const [page, setPage] = useState(1);
  return {rows, setRows, zone, setZone, status, setStatus, group, setGroup,
    query, setQuery, date, setDate, sort, setSort, page, setPage};
}

const Session = createContext<ReturnType<typeof useSessionState> | null>(null);
export function useVerification() {
  const state = useContext(Session);
  if (!state) throw new Error("Missing verification session");
  return state;
}

export default function VerificationLayout({children}: {children: ReactNode}) {
  const state = useSessionState();
  return <Session.Provider value={state}>{children}</Session.Provider>;
}
