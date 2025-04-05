
import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowUpFromLine, Plus, Search, Printer, Loader2 } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { printReceipt, generateFinishedProductReceipt } from '@/utils/printUtils';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

// API functions
const fetchFinishedProducts = async () => {
  const response = await fetch('http://localhost:5000/api/finished-products');
  if (!response.ok) throw new Error('Failed to fetch finished products');
  return response.json();
};

const fetchStaff = async () => {
  const response = await fetch('http://localhost:5000/api/staff');
  if (!response.ok) throw new Error('Failed to fetch staff');
  return response.json();
};

const addFinishedProduct = async (productData: any) => {
  const response = await fetch('http://localhost:5000/api/finished-products', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(productData),
  });
  
  if (!response.ok) throw new Error('Failed to add finished product');
  return response.json();
};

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
  const queryClient = useQueryClient();
  
  // Queries
  const { 
    data: products = [], 
    isLoading: productsLoading, 
    error: productsError 
  } = useQuery({
    queryKey: ['finishedProducts'],
    queryFn: fetchFinishedProducts
  });
  
  const { 
    data: staff = [], 
    isLoading: staffLoading, 
    error: staffError 
  } = useQuery({
    queryKey: ['staff'],
    queryFn: fetchStaff
  });

  // Filter products based on search term
  const filteredProducts = searchTerm 
    ? products.filter((product: any) => 
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        (product.staff_name && product.staff_name.toLowerCase().includes(searchTerm.toLowerCase()))
      )
    : products;

  // Add Product Mutation
  const addProductMutation = useMutation({
    mutationFn: addFinishedProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finishedProducts'] });
      toast({
        title: "Product added",
        description: "Finished product has been successfully added to inventory.",
      });
      // Reset form
      setProductType('');
      setMaterial('');
      setWeight('');
      setDescription('');
    },
    onError: (error: any) => {
      toast({
        title: "Error adding product",
        description: error.message || "Failed to add product. Please try again.",
        variant: "destructive"
      });
    }
  });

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

    const staffObj = staff.find((s: any) => s.id.toString() === selectedStaff);
    
    if (!staffObj) {
      toast({
        title: "Staff not found",
        description: "Selected staff could not be found.",
        variant: "destructive"
      });
      return;
    }
    
    const materialName = material === 'gold24k' ? 'Gold 24K' : 
                        material === 'gold22k' ? 'Gold 22K' : 'Silver 999';
    
    const productTypeName = productType === 'ring' ? 'Ring' : 
                           productType === 'chain' ? 'Chain' : 
                           productType === 'bracelet' ? 'Bracelet' : 'Pendant';
    
    // Prepare data for receipt
    const receiptData = {
      staff: staffObj.name,
      product: `${materialName} ${productTypeName}`,
      material: materialName,
      weight: parseFloat(weight),
      unit: unit,
      date: new Date().toISOString().split('T')[0],
      notes: qualityNotes
    };

    // Generate receipt content
    const receiptContent = generateFinishedProductReceipt(receiptData);
    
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

    const staffObj = staff.find((s: any) => s.id.toString() === selectedStaff);
    
    if (!staffObj) {
      toast({
        title: "Staff not found",
        description: "Selected staff could not be found.",
        variant: "destructive"
      });
      return;
    }
    
    const materialName = material === 'gold24k' ? 'Gold 24K' : 
                        material === 'gold22k' ? 'Gold 22K' : 'Silver 999';
    
    const productTypeName = productType === 'ring' ? 'Ring' : 
                           productType === 'chain' ? 'Chain' : 
                           productType === 'bracelet' ? 'Bracelet' : 'Pendant';
    
    // Create the product data
    const productData = {
      name: `${materialName} ${productTypeName}`,
      weight: parseFloat(weight),
      unit: unit,
      receivedDate: new Date().toISOString().split('T')[0],
      staffId: parseInt(selectedStaff)
    };

    // Add product to database
    addProductMutation.mutate(productData);
    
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

  // Function to handle add product button
  const handleAddProduct = () => {
    // Open the receive tab
    document.querySelector('[data-state="inactive"][value="receive"]')?.dispatchEvent(
      new MouseEvent('click', { bubbles: true })
    );
  };
  
  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Finished Products</h1>
            <p className="text-muted-foreground">Track completed items and manage product inventory.</p>
          </div>
          <Button className="gap-2" onClick={handleAddProduct}>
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
                {productsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : productsError ? (
                  <div className="py-8 text-center text-red-500">
                    Error loading products. Please try again.
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="py-8 text-center text-muted-foreground">
                    No products found. Add products by clicking the "Add Product" button.
                  </div>
                ) : (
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
                        {filteredProducts.map((product: any) => (
                          <tr key={product.id}>
                            <td className="px-4 py-3 text-sm">{product.name}</td>
                            <td className="px-4 py-3 text-sm">{product.weight} {product.unit}</td>
                            <td className="px-4 py-3 text-sm">{new Date(product.received_date).toLocaleDateString()}</td>
                            <td className="px-4 py-3 text-sm">{product.staff_name || "Unknown"}</td>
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
                )}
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
                          {staffLoading ? (
                            <SelectItem value="loading">Loading...</SelectItem>
                          ) : staffError ? (
                            <SelectItem value="error">Error loading staff</SelectItem>
                          ) : staff.length === 0 ? (
                            <SelectItem value="none">No staff available</SelectItem>
                          ) : (
                            staff.map((s: any) => (
                              <SelectItem key={s.id} value={s.id.toString()}>
                                {s.name}
                              </SelectItem>
                            ))
                          )}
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
                    disabled={addProductMutation.isPending}
                  >
                    <Printer className="h-4 w-4" /> Generate Receipt
                  </Button>
                  <Button 
                    onClick={handleReceiveProduct}
                    disabled={addProductMutation.isPending}
                  >
                    {addProductMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>Receive Product</>
                    )}
                  </Button>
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
                {productsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : productsError ? (
                  <div className="py-8 text-center text-red-500">
                    Error loading history. Please try again.
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="py-8 text-center text-muted-foreground">
                    No history found.
                  </div>
                ) : (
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
                        {filteredProducts.map((product: any) => (
                          <tr key={product.id}>
                            <td className="px-4 py-3 text-sm">{new Date(product.received_date).toLocaleDateString()}</td>
                            <td className="px-4 py-3 text-sm">{product.name}</td>
                            <td className="px-4 py-3 text-sm">{product.weight} {product.unit}</td>
                            <td className="px-4 py-3 text-sm">{product.staff_name || "Unknown"}</td>
                            <td className="px-4 py-3 text-sm text-right">
                              <span className="inline-flex items-center rounded-full px-2 py-1 text-xs font-medium bg-green-100 text-green-800">
                                In Stock
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default FinishedProducts;
