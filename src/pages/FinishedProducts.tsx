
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

const fetchRawMaterials = async () => {
  const response = await fetch('http://localhost:5000/api/raw-materials');
  if (!response.ok) throw new Error('Failed to fetch raw materials');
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

// Helper function to group products by name and sum their weights
const groupProductsByName = (products: any[]) => {
  if (!Array.isArray(products)) return [];
  
  const groupedProducts = products.reduce((acc, product) => {
    const existingProduct = acc.find(p => p.name === product.name);
    
    if (existingProduct) {
      existingProduct.weight += product.weight;
      existingProduct.count += 1;
      // Add this product's id to the list of ids
      existingProduct.ids.push(product.id);
    } else {
      acc.push({
        ...product,
        count: 1,
        ids: [product.id]
      });
    }
    
    return acc;
  }, []);
  
  return groupedProducts;
};

const FinishedProducts = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStaff, setSelectedStaff] = useState('');
  const [productType, setProductType] = useState('');
  const [customProductType, setCustomProductType] = useState('');
  const [material, setMaterial] = useState('');
  const [weight, setWeight] = useState('');
  const [unit, setUnit] = useState('g');
  const [description, setDescription] = useState('');
  const [qualityNotes, setQualityNotes] = useState('');
  const [activeTab, setActiveTab] = useState('inventory');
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

  const {
    data: rawMaterials = [],
    isLoading: rawMaterialsLoading,
    error: rawMaterialsError
  } = useQuery({
    queryKey: ['rawMaterials'],
    queryFn: fetchRawMaterials
  });

  // Group products by name for the inventory view
  const groupedProducts = React.useMemo(() => {
    return groupProductsByName(products);
  }, [products]);

  // Extract unique product types from existing products
  const uniqueProductTypes = React.useMemo(() => {
    if (!Array.isArray(products)) return [];
    
    const types = new Set<string>();
    products.forEach((product: any) => {
      // Extract product type from name (assuming format like "Gold 24K Ring")
      const nameParts = product.name?.split(' ') || [];
      if (nameParts.length >= 3) {
        const productType = nameParts[nameParts.length - 1];
        if (productType) types.add(productType);
      }
    });
    
    return Array.from(types);
  }, [products]);

  // Filter products based on search term
  const filteredProducts = React.useMemo(() => {
    if (!Array.isArray(products)) return [];
    
    return searchTerm 
      ? products.filter((product: any) => 
          product.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
          (product.staff_name && product.staff_name.toLowerCase().includes(searchTerm.toLowerCase()))
        )
      : products;
  }, [products, searchTerm]);

  // Filter grouped products based on search term
  const filteredGroupedProducts = React.useMemo(() => {
    if (!Array.isArray(groupedProducts)) return [];
    
    return searchTerm 
      ? groupedProducts.filter((product: any) => 
          product.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
          (product.staff_name && product.staff_name.toLowerCase().includes(searchTerm.toLowerCase()))
        )
      : groupedProducts;
  }, [groupedProducts, searchTerm]);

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
      setCustomProductType('');
      setMaterial('');
      setWeight('');
      setDescription('');
      setQualityNotes('');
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
    if (!selectedStaff || (!productType && !customProductType) || !material || !weight) {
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
    
    // Find the selected raw material
    const selectedMaterial = rawMaterials.find((m: any) => m.id.toString() === material);
    if (!selectedMaterial) {
      toast({
        title: "Material not found",
        description: "Selected material could not be found.",
        variant: "destructive"
      });
      return;
    }
    
    const materialName = selectedMaterial.name;
    const finalProductType = customProductType || productType;
    
    // Prepare data for receipt
    const receiptData = {
      staff: staffObj.name,
      product: `${materialName} ${finalProductType}`,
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
    if (!selectedStaff || (!productType && !customProductType) || !material || !weight) {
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
    
    // Find the selected raw material
    const selectedMaterial = rawMaterials.find((m: any) => m.id.toString() === material);
    if (!selectedMaterial) {
      toast({
        title: "Material not found",
        description: "Selected material could not be found.",
        variant: "destructive"
      });
      return;
    }
    
    const materialName = selectedMaterial.name;
    const finalProductType = customProductType || productType;
    
    // Create the product data
    const productData = {
      name: `${materialName} ${finalProductType}`,
      weight: parseFloat(weight),
      unit: unit,
      receivedDate: new Date().toISOString().split('T')[0],
      staffId: parseInt(selectedStaff)
    };

    // Add product to database
    addProductMutation.mutate(productData);
    
    // Generate and print receipt
    handleGenerateReceipt();
  };

  // Function to handle add product button
  const handleAddProduct = () => {
    setActiveTab('receive');
  };

  // Handle tab change
  const handleTabChange = (value: string) => {
    setActiveTab(value);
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
        </div>
        
        <Tabs defaultValue="inventory" value={activeTab} onValueChange={handleTabChange}>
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
                ) : filteredGroupedProducts.length === 0 ? (
                  <div className="py-8 text-center text-muted-foreground">
                    No products found. Add products by clicking the "Add Product" button.
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <table className="min-w-full divide-y divide-border">
                      <thead>
                        <tr className="bg-muted/50">
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Product</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Total Weight</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Count</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border bg-background">
                        {filteredGroupedProducts.map((product: any) => (
                          <tr key={product.name}>
                            <td className="px-4 py-3 text-sm">{product.name}</td>
                            <td className="px-4 py-3 text-sm">{product.weight} {product.unit}</td>
                            <td className="px-4 py-3 text-sm">{product.count}</td>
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
                      {uniqueProductTypes.length > 0 ? (
                        <div className="grid grid-cols-2 gap-2">
                          <Select value={productType} onValueChange={setProductType}>
                            <SelectTrigger id="productType">
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                              {uniqueProductTypes.map((type) => (
                                <SelectItem key={type} value={type}>
                                  {type}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Input
                            placeholder="Or enter new type"
                            value={customProductType}
                            onChange={(e) => {
                              setCustomProductType(e.target.value);
                              if (e.target.value) setProductType('');
                            }}
                          />
                        </div>
                      ) : (
                        <Input
                          id="customProductType"
                          placeholder="Enter product type (e.g. Ring, Chain, etc.)"
                          value={customProductType}
                          onChange={(e) => setCustomProductType(e.target.value)}
                        />
                      )}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="material">Raw Material</Label>
                      <Select value={material} onValueChange={setMaterial}>
                        <SelectTrigger id="material">
                          <SelectValue placeholder="Select raw material" />
                        </SelectTrigger>
                        <SelectContent>
                          {rawMaterialsLoading ? (
                            <SelectItem value="loading">Loading...</SelectItem>
                          ) : rawMaterialsError ? (
                            <SelectItem value="error">Error loading materials</SelectItem>
                          ) : rawMaterials.length === 0 ? (
                            <SelectItem value="none">No materials available</SelectItem>
                          ) : (
                            rawMaterials.map((m: any) => (
                              <SelectItem key={m.id} value={m.id.toString()}>
                                {m.name} ({m.weight} {m.unit})
                              </SelectItem>
                            ))
                          )}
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
                <Button variant="outline" onClick={() => setActiveTab('inventory')}>Cancel</Button>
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
