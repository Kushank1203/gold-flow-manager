
import React, { useState } from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowUpFromLine, Plus, Search, Printer } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { printReceipt, generateFinishedProductReceipt, showReceiptPreview } from '@/utils/printUtils';

const mockFinishedProducts = [
  { id: 1, name: 'Gold Ring 22K', weight: 8.5, unit: 'g', receivedDate: '2023-04-03', staff: 'Rohit Sharma' },
  { id: 2, name: 'Gold Chain 22K', weight: 12.3, unit: 'g', receivedDate: '2023-04-02', staff: 'Amit Kumar' },
  { id: 3, name: 'Gold Bracelet 22K', weight: 18.7, unit: 'g', receivedDate: '2023-04-01', staff: 'Priya Singh' },
  { id: 4, name: 'Silver Pendant', weight: 15.0, unit: 'g', receivedDate: '2023-03-30', staff: 'Rohit Sharma' },
];

const FinishedProducts = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStaff, setSelectedStaff] = useState('');
  const [productType, setProductType] = useState('');
  const [material, setMaterial] = useState('');
  const [weight, setWeight] = useState('');
  const [unit, setUnit] = useState('g');
  const [description, setDescription] = useState('');
  const [qualityNotes, setQualityNotes] = useState('');
  const { toast } = useToast();
  
  // Function to handle receipt generation
  const handleGenerateReceipt = () => {
    // Validate inputs
    if (!selectedStaff || !productType || !material || !weight) {
      toast({
        title: "Missing information",
        description: "Please fill all required fields before generating a receipt.",
        variant: "destructive"
      });
      return;
    }

    const staffName = selectedStaff === '1' ? 'Amit Kumar' : 
                      selectedStaff === '2' ? 'Rohit Sharma' : 'Priya Singh';
    
    const productTypeName = productType === 'ring' ? 'Ring' : 
                           productType === 'chain' ? 'Chain' : 
                           productType === 'bracelet' ? 'Bracelet' : 'Pendant';
    
    const materialName = material === 'gold24k' ? 'Gold 24K' : 
                        material === 'gold22k' ? 'Gold 22K' : 'Silver 999';
    
    // Prepare data for receipt
    const receiptData = {
      staff: staffName,
      product: `${materialName} ${productTypeName}`,
      material: materialName,
      weight: parseFloat(weight),
      unit: unit,
      date: new Date().toISOString().split('T')[0],
      notes: qualityNotes
    };

    // Generate receipt content
    const receiptContent = generateFinishedProductReceipt(receiptData);
    
    // Show preview of the receipt (for development/testing)
    showReceiptPreview(receiptContent);
    
    // Print the receipt
    printReceipt('finished-product', receiptData)
      .then(success => {
        if (success) {
          toast({
            title: "Receipt printed",
            description: "Finished product receipt has been sent to the printer.",
          });
        } else {
          toast({
            title: "Print failed",
            description: "Failed to print receipt. Check printer connection.",
            variant: "destructive"
          });
        }
      });
  };

  // Function to handle product reception
  const handleReceiveProduct = () => {
    // Validate inputs
    if (!selectedStaff || !productType || !material || !weight) {
      toast({
        title: "Missing information",
        description: "Please fill all required fields before receiving product.",
        variant: "destructive"
      });
      return;
    }

    // Here you would typically update your database
    // For now, just show success message
    toast({
      title: "Product received",
      description: "Finished product has been successfully received from staff.",
    });

    // Generate and print receipt
    handleGenerateReceipt();

    // Reset form
    setSelectedStaff('');
    setProductType('');
    setMaterial('');
    setWeight('');
    setDescription('');
    setQualityNotes('');
  };
  
  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Finished Products</h1>
            <p className="text-muted-foreground">Track completed items and manage product inventory.</p>
          </div>
          <Button className="gap-2">
            <Plus className="h-4 w-4" /> 
            Add Product
          </Button>
        </div>
        
        <div className="flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Select defaultValue="all">
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Product Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Products</SelectItem>
              <SelectItem value="ring">Rings</SelectItem>
              <SelectItem value="chain">Chains</SelectItem>
              <SelectItem value="bracelet">Bracelets</SelectItem>
              <SelectItem value="pendant">Pendants</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <Tabs defaultValue="inventory">
          <TabsList>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="receive">Receive from Staff</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>
          
          <TabsContent value="inventory" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Products Inventory</CardTitle>
                <CardDescription>Currently available finished products.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <table className="min-w-full divide-y divide-border">
                    <thead>
                      <tr className="bg-muted/50">
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Product</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Weight</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Received Date</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Staff</th>
                        <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-background">
                      {mockFinishedProducts.map((product) => (
                        <tr key={product.id}>
                          <td className="px-4 py-3 text-sm">{product.name}</td>
                          <td className="px-4 py-3 text-sm">{product.weight} {product.unit}</td>
                          <td className="px-4 py-3 text-sm">{product.receivedDate}</td>
                          <td className="px-4 py-3 text-sm">{product.staff}</td>
                          <td className="px-4 py-3 text-right">
                            <Button variant="ghost" size="sm" className="h-8 gap-1">
                              View Details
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
          
          <TabsContent value="receive" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Receive Finished Product</CardTitle>
                <CardDescription>Record finished products received from staff.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="staff">Staff Member</Label>
                      <Select value={selectedStaff} onValueChange={setSelectedStaff}>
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
                      <Label htmlFor="productType">Product Type</Label>
                      <Select value={productType} onValueChange={setProductType}>
                        <SelectTrigger id="productType">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ring">Ring</SelectItem>
                          <SelectItem value="chain">Chain</SelectItem>
                          <SelectItem value="bracelet">Bracelet</SelectItem>
                          <SelectItem value="pendant">Pendant</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="material">Material</Label>
                      <Select value={material} onValueChange={setMaterial}>
                        <SelectTrigger id="material">
                          <SelectValue placeholder="Select material" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="gold24k">Gold 24K</SelectItem>
                          <SelectItem value="gold22k">Gold 22K</SelectItem>
                          <SelectItem value="silver">Silver 999</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="weight">Weight</Label>
                      <div className="flex space-x-2">
                        <Input 
                          id="weight" 
                          type="number" 
                          placeholder="0.0" 
                          value={weight}
                          onChange={(e) => setWeight(e.target.value)}
                        />
                        <Select value={unit} onValueChange={setUnit}>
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
                  
                  <div className="space-y-2">
                    <Label htmlFor="description">Product Description</Label>
                    <Input 
                      id="description" 
                      placeholder="Brief description of the product" 
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Quality Notes</Label>
                    <Input 
                      id="notes" 
                      placeholder="Any quality comments or issues" 
                      value={qualityNotes}
                      onChange={(e) => setQualityNotes(e.target.value)}
                    />
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline">Cancel</Button>
                <div className="flex space-x-2">
                  <Button 
                    variant="outline" 
                    className="gap-1" 
                    onClick={handleGenerateReceipt}
                  >
                    <Printer className="h-4 w-4" /> Generate Receipt
                  </Button>
                  <Button onClick={handleReceiveProduct}>Receive Product</Button>
                </div>
              </CardFooter>
            </Card>
          </TabsContent>
          
          <TabsContent value="history" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Reception History</CardTitle>
                <CardDescription>Record of all products received from staff.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <table className="min-w-full divide-y divide-border">
                    <thead>
                      <tr className="bg-muted/50">
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Date</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Product</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Weight</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Staff</th>
                        <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-background">
                      <tr>
                        <td className="px-4 py-3 text-sm">2023-04-03</td>
                        <td className="px-4 py-3 text-sm">Gold Ring 22K</td>
                        <td className="px-4 py-3 text-sm">8.5 g</td>
                        <td className="px-4 py-3 text-sm">Rohit Sharma</td>
                        <td className="px-4 py-3 text-sm text-right">
                          <span className="inline-flex items-center rounded-full px-2 py-1 text-xs font-medium bg-green-100 text-green-800">
                            In Stock
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-sm">2023-04-02</td>
                        <td className="px-4 py-3 text-sm">Gold Chain 22K</td>
                        <td className="px-4 py-3 text-sm">12.3 g</td>
                        <td className="px-4 py-3 text-sm">Amit Kumar</td>
                        <td className="px-4 py-3 text-sm text-right">
                          <span className="inline-flex items-center rounded-full px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800">
                            Sold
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

export default FinishedProducts;
