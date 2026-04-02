import { Navigate, Route, Routes } from "react-router-dom";
import { ThemeFromSettings } from "@/components/ThemeFromSettings";
import { BriefBuilderPage } from "@/pages/BriefBuilderPage";
import { BriefDetailPage } from "@/pages/BriefDetailPage";
import { BriefsPage } from "@/pages/BriefsPage";
import { CampaignFormPage } from "@/pages/CampaignFormPage";
import { ClientsPage } from "@/pages/ClientsPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { LoginPage } from "@/pages/LoginPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { AiToolsPage } from "@/pages/AiToolsPage";
import { AlertRulesPage } from "@/pages/AlertRulesPage";

export default function App() {
  return (
    <>
      <ThemeFromSettings />
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/clients" element={<ClientsPage />} />
        <Route path="/campaigns/new" element={<CampaignFormPage />} />
        <Route path="/campaigns/:id/edit" element={<CampaignFormPage />} />
        <Route path="/brief" element={<BriefBuilderPage />} />
        <Route path="/briefs" element={<BriefsPage />} />
        <Route path="/briefs/:id" element={<BriefDetailPage />} />
        <Route path="/tools" element={<AiToolsPage />} />
        <Route path="/alerts" element={<AlertRulesPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
