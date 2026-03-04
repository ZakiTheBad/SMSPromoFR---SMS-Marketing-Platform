import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { ContactsManager } from "./ContactsManager";
import { TemplatesManager } from "./TemplatesManager";
import { CampaignsManager } from "./CampaignsManager";
import { StatsOverview } from "./StatsOverview";

type TabType = "overview" | "contacts" | "templates" | "campaigns";

interface DashboardProps {
  business: any;
}

export function Dashboard({ business }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<TabType>("overview");

  const tabs = [
    { id: "overview" as const, label: "Aperçu", icon: "📊" },
    { id: "contacts" as const, label: "Contacts", icon: "👥" },
    { id: "templates" as const, label: "Templates", icon: "📝" },
    { id: "campaigns" as const, label: "Campagnes", icon: "📢" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{business.name}</h1>
          <p className="text-gray-600 capitalize">{business.type}</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-blue-600">{business.smsCredits}</div>
          <div className="text-sm text-gray-500">SMS restants</div>
        </div>
      </div>

      {/* Navigation */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      <div className="min-h-[400px]">
        {activeTab === "overview" && <StatsOverview business={business} />}
        {activeTab === "contacts" && <ContactsManager businessId={business._id} />}
        {activeTab === "templates" && <TemplatesManager businessId={business._id} />}
        {activeTab === "campaigns" && <CampaignsManager businessId={business._id} />}
      </div>
    </div>
  );
}
