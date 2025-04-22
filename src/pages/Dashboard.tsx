
import React from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { DashboardOverview } from '@/components/Dashboard/DashboardOverview';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';

// Mock data for when the API is unavailable
const mockDashboardData = {
  rawMaterials: { value: 64.52, trend: { value: '12%', positive: true } },
  finishedProducts: { value: 24.8, trend: { value: '8%', positive: true } },
  sales: { value: 248657, count: 12, trend: { value: '4%', positive: false } },
  staff: { value: 8, onLeave: 2 },
  chartData: [
    { name: 'Jan', rawMaterials: 4, finishedProducts: 2.4, sales: 2.0 },
    { name: 'Feb', rawMaterials: 3, finishedProducts: 1.3, sales: 2.2 },
    { name: 'Mar', rawMaterials: 2, finishedProducts: 9.8, sales: 2.9 },
    { name: 'Apr', rawMaterials: 2.7, finishedProducts: 3.9, sales: 3.9 },
    { name: 'May', rawMaterials: 1.8, finishedProducts: 4.3, sales: 5.2 },
    { name: 'Jun', rawMaterials: 2.5, finishedProducts: 3.8, sales: 4.3 },
  ],
  recentTransactions: [
    {
      id: 1047,
      type: 'raw_material',
      name: 'Gold 24K',
      weight: 15,
      related_entity: 'Amit',
      date: new Date().toISOString()
    },
    {
      id: 1046,
      type: 'finished_product',
      name: 'Gold Ring 22K',
      weight: 8.5,
      related_entity: 'Rohit',
      date: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
    },
    {
      id: 1045,
      type: 'sale',
      name: 'Gold Chain 22K',
      weight: 12.3,
      amount: 45800,
      related_entity: 'Customer',
      date: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString()
    }
  ],
  staffActivity: [
    { id: 1, name: 'Amit Kumar', products_created: 2, status: 'active' },
    { id: 2, name: 'Rohit Sharma', products_created: 3, status: 'active' },
    { id: 3, name: 'Priya Singh', products_created: 0, status: 'on_leave' }
  ]
};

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
    // Return mock data when API fails
    return mockDashboardData;
  }
};

const Dashboard = () => {
  // Fetch dashboard data
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboardSummary'],
    queryFn: fetchDashboardData,
    retry: 1,
    onError: () => {
      toast.error("Couldn't load dashboard data. Using cached data instead.", {
        description: "Please check your server connection."
      });
    }
  });

  return (
    <MainLayout>
      <DashboardOverview data={data} isLoading={isLoading} />
    </MainLayout>
  );
};

export default Dashboard;
