
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ArrowDown, 
  ArrowUp, 
  ShoppingCart, 
  Users, 
  TrendingUp,
  Loader2 
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

// Types for dashboard data
interface DashboardData {
  issuedMaterials?: {
    value: number;
    trend?: { value: string; positive: boolean };
  };
  productsCreated?: {
    value: number;
    trend?: { value: string; positive: boolean };
  };
  sales?: {
    value: number;
    count: number;
    trend?: { value: string; positive: boolean };
  };
  staff?: {
    value: number;
    onLeave: number;
  };
  chartData?: Array<{
    name: string;
    issuedMaterials?: number;
    productsCreated?: number;
    sales?: number;
  }>;
  recentTransactions?: Array<{
    id: number;
    type: 'raw_material' | 'finished_product' | 'sale';
    name: string;
    weight: number;
    amount?: number;
    related_entity?: string;
    date: string;
  }>;
  staffActivity?: Array<{
    id: number;
    name: string;
    products_created: number;
    status: string;
  }>;
}

interface DashboardOverviewProps {
  data?: DashboardData;
  isLoading: boolean;
}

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

export function DashboardOverview({ data, isLoading }: DashboardOverviewProps) {
  const [timeRange, setTimeRange] = useState<string>('30days');
  
  const handleTimeRangeChange = (value: string) => {
    setTimeRange(value);
    console.log(`Selected time range: ${value}`);
    // In a real application, we would fetch data for the selected range
  };

  // Check if we have data or fall back to empty display
  const hasData = data && 
    ((data.chartData && data.chartData.length > 0) || 
     (data.recentTransactions && data.recentTransactions.length > 0) || 
     (data.staffActivity && data.staffActivity.length > 0));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your gold factory operations.</p>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Issued Materials" 
          value={isLoading ? "Loading..." : `${data?.issuedMaterials?.value?.toFixed(2) || '0'} grams`} 
          icon={<ArrowDown />}
          trend={isLoading || !data?.issuedMaterials?.trend ? undefined : data.issuedMaterials.trend}
          loading={isLoading}
        />
        <StatCard 
          title="Products Created" 
          value={isLoading ? "Loading..." : `${data?.productsCreated?.value?.toFixed(2) || '0'} grams`} 
          icon={<ArrowUp />}
          trend={isLoading || !data?.productsCreated?.trend ? undefined : data.productsCreated.trend}
          loading={isLoading}
        />
        <StatCard 
          title="Sales" 
          value={isLoading ? "Loading..." : `₹${data?.sales?.value?.toLocaleString() || '0'}`} 
          icon={<ShoppingCart />}
          description={isLoading ? undefined : `From ${data?.sales?.count || 0} transactions`}
          trend={isLoading || !data?.sales?.trend ? undefined : data.sales.trend}
          loading={isLoading}
        />
        <StatCard 
          title="Staff" 
          value={isLoading ? "Loading..." : `${data?.staff?.value || 0} Active`} 
          icon={<Users />}
          description={isLoading ? undefined : data?.staff?.onLeave && data.staff.onLeave > 0 ? `${data.staff.onLeave} on leave` : "All staff active"}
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
          
          <select 
            className="px-2 py-1 text-sm border rounded-md" 
            value={timeRange}
            onChange={(e) => handleTimeRangeChange(e.target.value)}
          >
            <option value="30days">Last 30 days</option>
            <option value="quarter">This quarter</option>
            <option value="year">This year</option>
          </select>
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
              ) : data?.chartData && data.chartData.length > 0 ? (
                <div className="h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={data.chartData}
                      margin={{ top: 5, right: 30, left: 0, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Line 
                        type="monotone" 
                        dataKey="issuedMaterials" 
                        name="Issued Materials (g)"
                        stroke="#1E40AF" 
                        activeDot={{ r: 8 }} 
                      />
                      <Line 
                        type="monotone" 
                        dataKey="productsCreated" 
                        name="Products Created (g)"
                        stroke="#D4AF37" 
                      />
                      <Line 
                        type="monotone" 
                        dataKey="sales" 
                        name="Sales (₹1000)"
                        stroke="#16A34A" 
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex items-center justify-center h-[350px] flex-col gap-2 text-muted-foreground">
                  <p>No operations data available</p>
                  <p className="text-sm">Recent transactions will appear here</p>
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
                {!hasData ? (
                  <>
                    <p>No inventory data available</p>
                    <p className="text-sm">Start adding materials to see data here</p>
                  </>
                ) : (
                  <>
                    <p>Inventory information coming soon</p>
                    <p className="text-sm">Check back later for detailed inventory insights</p>
                  </>
                )}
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
                {!hasData ? (
                  <>
                    <p>No revenue data available</p>
                    <p className="text-sm">Process sales to see revenue analytics</p>
                  </>
                ) : (
                  <>
                    <p>Revenue analytics coming soon</p>
                    <p className="text-sm">Check back later for detailed revenue insights</p>
                  </>
                )}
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
            ) : data?.recentTransactions && data.recentTransactions.length > 0 ? (
              <div className="space-y-4">
                {data.recentTransactions.map((transaction, index) => (
                  <div key={transaction.id || index} className="flex items-center justify-between border-b pb-2">
                    <div>
                      <p className="font-medium">
                        {transaction.type === 'raw_material' ? 'Material Issue' : 
                         transaction.type === 'finished_product' ? 'Product Created' : 'Sale'} #{transaction.id}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {transaction.name} - {transaction.weight.toFixed(2)}g
                        {transaction.type === 'raw_material' ? ` to ${transaction.related_entity || 'Staff'}` : 
                         transaction.type === 'finished_product' ? ` from ${transaction.related_entity || 'Staff'}` : 
                         ` to ${transaction.related_entity || 'Customer'}`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`font-medium ${transaction.type === 'sale' ? 'text-green-600' : 'text-amber-500'}`}>
                        {transaction.type === 'sale' ? `₹${transaction.amount?.toLocaleString() || '0'}` : `${transaction.weight.toFixed(2)}g`}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(transaction.date).toLocaleString('en-IN', { 
                          day: 'numeric', 
                          month: 'short',
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                <p>No recent transactions found</p>
                <p className="text-sm mt-1">Create materials, products, or sales to see them here</p>
              </div>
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
            ) : data?.staffActivity && data.staffActivity.length > 0 ? (
              <div className="space-y-4">
                {data.staffActivity.map((staff) => (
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
                      <p className={`text-sm font-medium ${staff.status === 'on_leave' ? 'text-amber-600' : 'text-green-600'}`}>
                        {staff.status === 'on_leave' ? 'On Leave' : 'Active'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                <p>No staff activity found</p>
                <p className="text-sm mt-1">Add staff members to see activity here</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
