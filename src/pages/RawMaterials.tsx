
import React, { useState } from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowDownToLine, Plus, Search, FileText } from 'lucide-react';

const mockRawMaterials = [
  { id: 1, name: 'Gold 24K', quantity: 120.5, unit: 'g', purchaseDate: '2023-04-01' },
  { id: 2, name: 'Gold 22K', quantity: 85.2, unit: 'g', purchaseDate: '2023-03-15' },
  { id: 3, name: 'Silver 999', quantity: 500.0, unit: 'g', purchaseDate: '2023-03-28' },
  { id: 4, name: 'Copper', quantity: 750.0, unit: 'g', purchaseDate: '2023-03-10' },
];

const RawMaterials = () => {
  const [searchTerm, setSearchTerm] = useState('');
  
  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Raw Materials</h1>
            <p className="text-muted-foreground">Manage your raw material inventory and staff assignments.</p>
          </div>
          <Button className="gap-2">
            <Plus className="h-4 w-4" /> 
            Add Material
          </Button>
        </div>
        
        <div className="flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search raw materials..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Select defaultValue="all">
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Material Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="gold">Gold</SelectItem>
              <SelectItem value="silver">Silver</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <Tabs defaultValue="inventory">
          <TabsList>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="issue">Issue to Staff</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>
          
          <TabsContent value="inventory" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Raw Materials Inventory</CardTitle>
                <CardDescription>Current stock of raw materials in your inventory.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <table className="min-w-full divide-y divide-border">
                    <thead>
                      <tr className="bg-muted/50">
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Material</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Quantity</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Purchase Date</th>
                        <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-background">
                      {mockRawMaterials.map((material) => (
                        <tr key={material.id}>
                          <td className="px-4 py-3 text-sm">{material.name}</td>
                          <td className="px-4 py-3 text-sm">{material.quantity} {material.unit}</td>
                          <td className="px-4 py-3 text-sm">{material.purchaseDate}</td>
                          <td className="px-4 py-3 text-right">
                            <Button variant="ghost" size="sm" className="h-8 gap-1">
                              <ArrowDownToLine className="h-4 w-4" /> Issue
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="issue" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Issue Raw Materials</CardTitle>
                <CardDescription>Assign raw materials to staff members for processing.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="material">Material</Label>
                      <Select>
                        <SelectTrigger id="material">
                          <SelectValue placeholder="Select material" />
                        </SelectTrigger>
                        <SelectContent>
                          {mockRawMaterials.map((material) => (
                            <SelectItem key={material.id} value={material.id.toString()}>
                              {material.name} ({material.quantity}{material.unit})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="quantity">Quantity</Label>
                      <div className="flex space-x-2">
                        <Input id="quantity" type="number" placeholder="0.0" />
                        <Select defaultValue="g">
                          <SelectTrigger className="w-20">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="g">g</SelectItem>
                            <SelectItem value="kg">kg</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="staff">Staff Member</Label>
                      <Select>
                        <SelectTrigger id="staff">
                          <SelectValue placeholder="Select staff" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">Amit Kumar</SelectItem>
                          <SelectItem value="2">Rohit Sharma</SelectItem>
                          <SelectItem value="3">Priya Singh</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="expectedReturn">Expected Return Date</Label>
                      <Input id="expectedReturn" type="date" />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes</Label>
                    <Input id="notes" placeholder="Add any special instructions or notes" />
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline">Cancel</Button>
                <div className="flex space-x-2">
                  <Button variant="outline" className="gap-1">
                    <FileText className="h-4 w-4" /> Generate Receipt
                  </Button>
                  <Button>Issue Material</Button>
                </div>
              </CardFooter>
            </Card>
          </TabsContent>
          
          <TabsContent value="history" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Issue History</CardTitle>
                <CardDescription>Record of all raw materials issued to staff.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <table className="min-w-full divide-y divide-border">
                    <thead>
                      <tr className="bg-muted/50">
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Date</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Material</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Quantity</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Staff</th>
                        <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-background">
                      <tr>
                        <td className="px-4 py-3 text-sm">2023-04-03</td>
                        <td className="px-4 py-3 text-sm">Gold 24K</td>
                        <td className="px-4 py-3 text-sm">15 g</td>
                        <td className="px-4 py-3 text-sm">Amit Kumar</td>
                        <td className="px-4 py-3 text-sm text-right">
                          <span className="inline-flex items-center rounded-full px-2 py-1 text-xs font-medium bg-amber-100 text-amber-800">
                            In Progress
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-sm">2023-04-02</td>
                        <td className="px-4 py-3 text-sm">Gold 22K</td>
                        <td className="px-4 py-3 text-sm">12 g</td>
                        <td className="px-4 py-3 text-sm">Rohit Sharma</td>
                        <td className="px-4 py-3 text-sm text-right">
                          <span className="inline-flex items-center rounded-full px-2 py-1 text-xs font-medium bg-green-100 text-green-800">
                            Completed
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-sm">2023-04-01</td>
                        <td className="px-4 py-3 text-sm">Silver 999</td>
                        <td className="px-4 py-3 text-sm">100 g</td>
                        <td className="px-4 py-3 text-sm">Priya Singh</td>
                        <td className="px-4 py-3 text-sm text-right">
                          <span className="inline-flex items-center rounded-full px-2 py-1 text-xs font-medium bg-green-100 text-green-800">
                            Completed
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default RawMaterials;
