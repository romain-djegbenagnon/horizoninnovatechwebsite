import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const metadata: Metadata = {
  title: "Administration",
  description:
    "Tableau de bord d'administration Horizon Innovatech : gestion des services, réalisations, actualités, demandes de contact, utilisateurs et paramètres.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminDashboard />;
}
