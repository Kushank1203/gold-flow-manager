
import React from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  ArrowDown, 
  ArrowUp, 
  ShoppingCart, 
  Users, 
  TrendingUp,
  Loader2 
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useQuery } from '@tanstack/react-query';

// API function to fetch dashboard data
const fetchDashboardData = async () => {
  const response = await fetch('http://localhost:5000/api/dashboard/summary');
  if (!response.ok) throw new Error('Failed to fetch dashboard data');
  return response.json();
};

const StatCard = ({ 
  title, 
  value, 
  icon, 
  description, 
  trend,
  loading = false
}: { 
  title: string; 
  value: string; 
  icon: React.ReactNode;
  description?: string;
  trend?: {
    value: string;
    positive: boolean;
  };
  loading?: boolean;
}) => {
  return (
    <Card className="card-hover">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        {React.cloneElement(icon as React.ReactElement, { 
          className: "h-4 w-4 text-muted-foreground",
          strokeWidth: 2
        })}
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="h-9 w-28 bg-muted rounded animate-pulse" />
        ) : (
          <div className="text-2xl font-bold">{value}</div>
        )}
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
        {trend && (
          <div className="flex items-center gap-1 mt-2">
            {trend.positive ? (
              <TrendingUp className="h-3 w-3 text-green-500" />
            ) : (
              <TrendingUp className="h-3 w-3 text-red-500 rotate-180" />
            )}
            <span className={`text-xs ${trend.positive ? 'text-green-500' : 'text-red-500'}`}>
              {trend.value} {trend.positive ? 'increase' : 'decrease'}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const Dashboard = () => {
  // Fetch dashboard data
  const { data, isLoading } = useQuery({
    queryKey: ['dashboardSummary'],
    queryFn: fetchDashboardData
  });

  const handleDateRangeChange = (range: string) => {
    // In a real application, we would fetch data for the selected range
    console.log(`Selected date range: ${range}`);
  };
  
  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Overview of your gold factory operations.</p>
        </div>
        
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard 
            title="Raw Materials" 
            value={isLoading ? "Loading..." : `${data?.rawMaterials?.value.toFixed(2)} grams`} 
            icon={<ArrowDown />}
            trend={isLoading ? undefined : data?.rawMaterials?.trend}
            loading={isLoading}
          />
          <StatCard 
            title="Products Created" 
            value={isLoading ? "Loading..." : `${data?.finishedProducts?.value.toFixed(2)} grams`} 
            icon={<ArrowUp />}
            trend={isLoading ? undefined : data?.finishedProducts?.trend}
            loading={isLoading}
          />
          <StatCard 
            title="Sales" 
            value={isLoading ? "Loading..." : `₹${data?.sales?.value.toLocaleString(undefined, { minimumFractionDigits: 2 })}`} 
            icon={<ShoppingCart />}
            description={isLoading ? undefined : `From ${data?.sales?.count} transactions`}
            trend={isLoading ? undefined : data?.sales?.trend}
            loading={isLoading}
          />
          <StatCard 
            title="Staff" 
            value={isLoading ? "Loading..." : `${data?.staff?.value} Active`} 
            icon={<Users />}
            description={isLoading ? undefined : data?.staff?.onLeave > 0 ? `${data?.staff?.onLeave} on leave` : "All staff active"}
            loading={isLoading}
          />
        </div>

        <Tabs defaultValue="operations">
          <div className="flex items-center justify-between">
            <TabsList>
              <TabsTrigger value="operations">Operations</TabsTrigger>
              <TabsTrigger value="inventory">Inventory</TabsTrigger>
              <TabsTrigger value="revenue">Revenue</TabsTrigger>
            </TabsList>
            
            <Select defaultValue="30days" onValueChange={handleDateRangeChange}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Time period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="30days">Last 30 days</SelectItem>
                <SelectItem value="quarter">This quarter</SelectItem>
                <SelectItem value="year">This year</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <TabsContent value="operations" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Operations Summary</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center h-[350px]">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : (
                  <div className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={data?.chartData || []}
                        margin={{ top: 5, right: 30, left: 0, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Line 
                          type="monotone" 
                          dataKey="rawMaterials" 
                          name="Raw Materials (kg)"
                          stroke="#1E40AF" 
                          activeDot={{ r: 8 }} 
                        />
                        <Line 
                          type="monotone" 
                          dataKey="finishedProducts" 
                          name="Finished Products (kg)"
                          stroke="#D4AF37" 
                        />
                        <Line 
                          type="monotone" 
                          dataKey="sales" 
                          name="Sales (₹10k)"
                          stroke="#16A34A" 
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="inventory" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Inventory Status</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-center h-[350px]">
                <div className="flex flex-col items-center text-muted-foreground gap-2">
                  <Loader2 className="h-8 w-8 animate-spin" />
                  <p>Loading inventory data...</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="revenue" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Revenue Analysis</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-center h-[350px]">
                <div className="flex flex-col items-center text-muted-foreground gap-2">
                  <Loader2 className="h-8 w-8 animate-spin" />
                  <p>Loading revenue data...</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="card-hover">
            <CardHeader>
              <CardTitle className="text-lg">Recent Transactions</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center p-4">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : data?.recentTransactions?.length ? (
                <div className="space-y-4">
                  {data.recentTransactions.map((transaction: any, index: number) => (
                    <div key={index} className="flex items-center justify-between border-b pb-2">
                      <div>
                        <p className="font-medium">
                          {transaction.type === 'raw_material' ? 'Raw Material Receipt' : 
                           transaction.type === 'finished_product' ? 'Product Received' : 'Sale'} #{transaction.id || index + 1}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {transaction.name} - {transaction.weight.toFixed(2)}g
                          {transaction.type === 'raw_material' ? ` from ${transaction.related_entity || 'Supplier'}` : 
                           transaction.type === 'finished_product' ? ` by ${transaction.related_entity || 'Staff'}` : 
                           ` to ${transaction.related_entity || 'Customer'}`}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`font-medium ${transaction.type === 'sale' ? 'text-green-600' : 'text-gold'}`}>
                          {transaction.type === 'sale' ? `₹${transaction.amount || '0.00'}` : `${transaction.weight.toFixed(2)}g`}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(transaction.date).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center py-4 text-muted-foreground">No recent transactions found.</p>
              )}
            </CardContent>
          </Card>
          
          <Card className="card-hover">
            <CardHeader>
              <CardTitle className="text-lg">Staff Activity</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center p-4">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : data?.staffActivity?.length ? (
                <div className="space-y-4">
                  {data.staffActivity.map((staff: any) => (
                    <div key={staff.id} className="flex items-center justify-between border-b pb-2">
                      <div>
                        <p className="font-medium">{staff.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {staff.products_created > 0 
                            ? `Created ${staff.products_created} product${staff.products_created > 1 ? 's' : ''}` 
                            : 'No recent activity'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-green-600">Active</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center py-4 text-muted-foreground">No staff activity found.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
};

export default Dashboard;
