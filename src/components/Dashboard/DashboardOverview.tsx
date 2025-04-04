
import React from 'react';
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

// Mock data for the chart
const mockData = [
  { name: 'Jan', rawMaterials: 4, finishedProducts: 2.4, sales: 2.0 },
  { name: 'Feb', rawMaterials: 3, finishedProducts: 1.3, sales: 2.2 },
  { name: 'Mar', rawMaterials: 2, finishedProducts: 9.8, sales: 2.9 },
  { name: 'Apr', rawMaterials: 2.7, finishedProducts: 3.9, sales: 3.9 },
  { name: 'May', rawMaterials: 1.8, finishedProducts: 4.3, sales: 5.2 },
  { name: 'Jun', rawMaterials: 2.5, finishedProducts: 3.8, sales: 4.3 },
];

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

export function DashboardOverview() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your gold factory operations.</p>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Raw Materials" 
          value="64.52 grams" 
          icon={<ArrowDown />}
          trend={{
            value: "12%",
            positive: true
          }}
        />
        <StatCard 
          title="Products Created" 
          value="24.8 grams" 
          icon={<ArrowUp />}
          trend={{
            value: "8%",
            positive: true
          }}
        />
        <StatCard 
          title="Sales" 
          value="₹248,657" 
          icon={<ShoppingCart />}
          description="From 12 transactions"
          trend={{
            value: "4%",
            positive: false
          }}
        />
        <StatCard 
          title="Staff" 
          value="8 Active" 
          icon={<Users />}
          description="2 on leave"
        />
      </div>

      <Tabs defaultValue="operations">
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="operations">Operations</TabsTrigger>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="revenue">Revenue</TabsTrigger>
          </TabsList>
          
          <select className="px-2 py-1 text-sm border rounded-md">
            <option>Last 30 days</option>
            <option>This quarter</option>
            <option>This year</option>
          </select>
        </div>
        
        <TabsContent value="operations" className="pt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Operations Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={mockData}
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
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b pb-2">
                <div>
                  <p className="font-medium">Raw Material Issue #1047</p>
                  <p className="text-sm text-muted-foreground">Gold 24K - 15g to Amit</p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gold">15g</p>
                  <p className="text-sm text-muted-foreground">10 min ago</p>
                </div>
              </div>
              <div className="flex items-center justify-between border-b pb-2">
                <div>
                  <p className="font-medium">Product Received #1046</p>
                  <p className="text-sm text-muted-foreground">Gold Ring 22K from Rohit</p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gold">8.5g</p>
                  <p className="text-sm text-muted-foreground">2 hours ago</p>
                </div>
              </div>
              <div className="flex items-center justify-between border-b pb-2">
                <div>
                  <p className="font-medium">Sale #1045</p>
                  <p className="text-sm text-muted-foreground">Gold Chain 22K to Customer</p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-green-600">₹45,800</p>
                  <p className="text-sm text-muted-foreground">5 hours ago</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="card-hover">
          <CardHeader>
            <CardTitle className="text-lg">Staff Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b pb-2">
                <div>
                  <p className="font-medium">Amit Kumar</p>
                  <p className="text-sm text-muted-foreground">Working on order #248</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-green-600">Active</p>
                </div>
              </div>
              <div className="flex items-center justify-between border-b pb-2">
                <div>
                  <p className="font-medium">Rohit Sharma</p>
                  <p className="text-sm text-muted-foreground">Completed 3 items today</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-green-600">Active</p>
                </div>
              </div>
              <div className="flex items-center justify-between border-b pb-2">
                <div>
                  <p className="font-medium">Priya Singh</p>
                  <p className="text-sm text-muted-foreground">On leave until 08/04</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-amber-600">On Leave</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
