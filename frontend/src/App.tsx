import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import AdminPage from "./pages/AdminPage";
import CampaignDetailPage from "./pages/CampaignDetailPage";
import CampaignListPage from "./pages/CampaignListPage";
import EditCampaignPage from "./pages/EditCampaignPage";
import LoginPage from "./pages/LoginPage";
import MyBetsPage from "./pages/MyBetsPage";
import MyCampaignsPage from "./pages/MyCampaignsPage";
import NewCampaignPage from "./pages/NewCampaignPage";
import ProfilePage from "./pages/ProfilePage";
import RegisterPage from "./pages/RegisterPage";
import AdminRoute from "./routes/AdminRoute";
import OwnerRoute from "./routes/OwnerRoute";
import ProtectedRoute from "./routes/ProtectedRoute";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<CampaignListPage />} />
        <Route path="/campaigns" element={<CampaignListPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/campaigns/:id" element={<CampaignDetailPage />} />
          <Route path="/my-bets" element={<MyBetsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/my-campaigns" element={<MyCampaignsPage />} />
          <Route path="/my-campaigns/new" element={<NewCampaignPage />} />

          <Route path="/my-campaigns/:id/edit" element={<OwnerRoute />}>
            <Route index element={<EditCampaignPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminPage />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}
