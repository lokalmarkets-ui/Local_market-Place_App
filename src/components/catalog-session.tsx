"use client";

import {createContext, useContext, useState, type ReactNode} from "react";
import {catalog} from "../data/categories";
import {definitions} from "../data/skills";
import {locations} from "../data/locations";
import {demoRules,demoServices} from "../data/booking";

function useCatalogState() {
  const [rows,setRows] = useState(catalog);
  const [items,setItems] = useState(definitions);
  const [places,setPlaces]=useState(locations);
  const [services,setServices]=useState(demoServices);
  const [rules,setRules]=useState(demoRules);
  return {rows,setRows,items,setItems,places,setPlaces,services,setServices,rules,setRules};
}

const Context = createContext<ReturnType<typeof useCatalogState> | null>(null);

export function useCatalog() {
  const data = useContext(Context);
  if (!data) throw new Error("Missing admin catalog");
  return data;
}

export default function CatalogSession({children}:{children:ReactNode}) {
  return <Context.Provider value={useCatalogState()}>{children}</Context.Provider>;
}
