
import React from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { DashboardOverview } from '@/components/Dashboard/DashboardOverview';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';

// API function to fetch dashboard data
const fetchDashboardData = async () => {
  try {
    const response = await fetch('http://localhost:5000/api/dashboard/summary');
    if (!response.ok) {
      throw new Error(`Failed to fetch dashboard data: ${response.statusText}`);
    }
    return response.json();
  } catch (error) {
    console.error("Dashboard API error:", error);
    // Return empty data structure when API fails
    return {
      issuedMaterials: { value: 0, trend: { value: '0%', positive: false } },
      productsCreated: { value: 0, trend: { value: '0%', positive: false } },
      sales: { value: 0, count: 0, trend: { value: '0%', positive: false } },
      staff: { value: 0, onLeave: 0 },
      chartData: [],
      recentTransactions: [],
      staffActivity: []
    };
  }
};

const Dashboard = () => {
  // Fetch dashboard data with corrected useQuery implementation
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboardSummary'],
    queryFn: fetchDashboardData,
    retry: 1,
    meta: {
      onError: () => {
        toast.error("Couldn't load dashboard data. Using empty data instead.", {
          description: "Please check your server connection."
        });
      }
    }
  });

  return (
    <MainLayout>
      <DashboardOverview data={data} isLoading={isLoading} />
    </MainLayout>
  );
};

export default Dashboard;
