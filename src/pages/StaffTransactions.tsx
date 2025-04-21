import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  ArrowDownToLine, 
  Plus, 
  Search, 
  Printer, 
  Loader2, 
  ArrowUpFromLine,
  Trash2
} from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { printReceipt } from '@/utils/printUtils';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

// Interface definitions
interface RawMaterial {
  id: number;
  name: string;
  weight: number;
  unit: string;
  received_date: string;
}

interface Staff {
  id: number;
  name: string;
  position: string;
  phone: string;
  join_date: string;
}

interface FinishedProduct {
  id: number;
  name: string;
  weight: number;
  unit: string;
  receivedDate: string;
  staffId: number;
  staff_name?: string;
}

// API Functions
const fetchRawMaterials = async (): Promise<RawMaterial[]> => {
  const response = await fetch('http://localhost:5000/api/raw-materials');
  if (!response.ok) throw new Error('Failed to fetch raw materials');
  return response.json();
};

const fetchStaff = async (): Promise<Staff[]> => {
  const response = await fetch('http://localhost:5000/api/staff');
  if (!response.ok) throw new Error('Failed to fetch staff data');
  return response.json();
};

const fetchFinishedProducts = async () => {
  const response = await fetch('http://localhost:5000/api/finished-products');
  if (!response.ok) throw new Error('Failed to fetch finished products');
  return response.json();
};

const addRawMaterial = async (materialData: any) => {
  const response = await fetch('http://localhost:5000/api/raw-materials', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(materialData),
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to add raw material');
  }
  
  return response.json();
};

const issueMaterial = async (issueData: any) => {
  const response = await fetch('http://localhost:5000/api/raw-materials/issue', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(issueData),
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to issue material');
  }
  
  return response.json();
};

const addFinishedProduct = async (productData: any) => {
  const response = await fetch('http://localhost:5000/api/finished-products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(productData),
  });
  
  if (!response.ok) throw new Error('Failed to add finished product');
  return response.json();
};

// Add delete function for transaction
const deleteTransaction = async (type: "issue" | "receive", id: number) => {
  const endpoint =
    type === "issue"
      ? `http://localhost:5000/api/raw-materials/issue/${id}`
      : `http://localhost:5000/api/finished-products/${id}`;
  const response = await fetch(endpoint, { method: "DELETE" });
  if (!response.ok) throw new Error('Failed to delete transaction');
  return response.json();
};

// Utility function to group products by name
const groupProductsByName = (products: any[]) => {
  if (!Array.isArray(products)) return [];
  
  const groupedProducts = products.reduce((acc, product) => {
    const existingProduct = acc.find(p => p.name === product.name);
    
    if (existingProduct) {
      existingProduct.weight += product.weight;
      existingProduct.count += 1;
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

const StaffTransactions = () => {
  // Shared state
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('raw-materials');
  const [selectedStaff, setSelectedStaff] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Raw Materials state
  const [selectedMaterial, setSelectedMaterial] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('g');
  const [issueDate, setIssueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [newMaterialName, setNewMaterialName] = useState('');
  const [newMaterialQuantity, setNewMaterialQuantity] = useState('');
  const [newMaterialUnit, setNewMaterialUnit] = useState('g');
  const [newMaterialReceivedDate, setNewMaterialReceivedDate] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  // Finished Products state
  const [productType, setProductType] = useState('');
  const [customProductType, setCustomProductType] = useState('');
  const [material, setMaterial] = useState('');
  const [weight, setWeight] = useState('');
  const [productUnit, setProductUnit] = useState('g');
  const [description, setDescription] = useState('');
  const [qualityNotes, setQualityNotes] = useState('');
  
  // Query hooks
  const { 
    data: materials = [], 
    isLoading: materialsLoading, 
    error: materialsError 
  } = useQuery({
    queryKey: ['raw-materials'],
    queryFn: fetchRawMaterials,
    meta: {
      onSettled: (data, error) => {
        if (error) {
          toast({
            title: "Error",
            description: "Failed to load raw materials data. Server might be offline.",
            variant: "destructive"
          });
          console.error("Error fetching raw materials:", error);
        }
      }
    }
  });

  const { 
    data: staff = [], 
    isLoading: staffLoading, 
    error: staffError 
  } = useQuery({
    queryKey: ['staff'],
    queryFn: fetchStaff,
    meta: {
      onSettled: (data, error) => {
        if (error) {
          toast({
            title: "Error",
            description: "Failed to load staff data. Server might be offline.",
            variant: "destructive"
          });
          console.error("Error fetching staff:", error);
        }
      }
    }
  });
  
  const { 
    data: products = [], 
    isLoading: productsLoading, 
    error: productsError 
  } = useQuery({
    queryKey: ['finishedProducts'],
    queryFn: fetchFinishedProducts
  });

  // Function to get unique materials by name for the dropdown
  const getUniqueMaterials = () => {
    const uniqueNames = new Map();
    materials.forEach(material => {
      if (!uniqueNames.has(material.name)) {
        uniqueNames.set(material.name, material);
      } else {
        // If we have multiple of the same name, update the one in the map to have the total weight
        const existing = uniqueNames.get(material.name);
        existing.weight += material.weight;
      }
    });
    return Array.from(uniqueNames.values());
  };

  const uniqueMaterials = getUniqueMaterials();

  // Memoized products
  const groupedProducts = React.useMemo(() => {
    return groupProductsByName(products);
  }, [products]);

  const uniqueProductTypes = React.useMemo(() => {
    if (!Array.isArray(products)) return [];
    
    const types = new Set<string>();
    products.forEach((product: any) => {
      const nameParts = product.name?.split(' ') || [];
      if (nameParts.length >= 3) {
        const productType = nameParts[nameParts.length - 1];
        if (productType) types.add(productType);
      }
    });
    
    return Array.from(types);
  }, [products]);

  // Mutation hooks
  const addMaterialMutation = useMutation({
    mutationFn: async (materialData: any) => {
      const apiData = {
        name: materialData.name,
        weight: parseFloat(materialData.weight),
        unit: materialData.unit,
        receivedDate: materialData.receivedDate
      };
      
      return addRawMaterial(apiData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['raw-materials'] });
      toast({
        title: "Success",
        description: "New raw material added successfully.",
      });
      setNewMaterialName('');
      setNewMaterialQuantity('');
      setNewMaterialReceivedDate('');
      setIsAddDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: `Failed to add new material: ${error.message}`,
        variant: "destructive"
      });
      console.error("Add material error:", error);
    }
  });

  const issueMaterialMutation = useMutation({
    mutationFn: issueMaterial,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['raw-materials'] });
      toast({
        title: "Success",
        description: "Material issued successfully to staff.",
      });
      handleGenerateIssueReceipt();
      resetIssueForm();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to issue material to staff.",
        variant: "destructive"
      });
      console.error("Issue material error:", error);
    }
  });

  const addProductMutation = useMutation({
    mutationFn: addFinishedProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finishedProducts'] });
      toast({
        title: "Product added",
        description: "Finished product has been successfully added to inventory.",
      });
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

  // New: Mutation for deleting transaction (works for both issue and receive)
  const deleteTransactionMutation = useMutation({
    mutationFn: ({ type, id }: { type: "issue" | "receive"; id: number }) =>
      deleteTransaction(type, id),
    onSuccess: () => {
      queryClient.invalidateQueries();
      toast({
        title: "Deleted",
        description: "Transaction deleted successfully"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting transaction",
        description: error.message || "Failed to delete transaction.",
        variant: "destructive"
      });
    }
  });

  // Filter functions
  const filteredMaterials = searchTerm 
    ? materials.filter(material => 
        material.name.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : materials;
    
  const filteredProducts = React.useMemo(() => {
    if (!Array.isArray(products)) return [];
    
    return searchTerm 
      ? products.filter((product: any) => 
          product.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
          (product.staff_name && product.staff_name.toLowerCase().includes(searchTerm.toLowerCase()))
        )
      : products;
  }, [products, searchTerm]);

  const filteredGroupedProducts = React.useMemo(() => {
    if (!Array.isArray(groupedProducts)) return [];
    
    return searchTerm 
      ? groupedProducts.filter((product: any) => 
          product.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
          (product.staff_name && product.staff_name.toLowerCase().includes(searchTerm.toLowerCase()))
        )
      : groupedProducts;
  }, [groupedProducts, searchTerm]);

  // Handler functions - Raw Materials
  const handleAddMaterial = () => {
    if (!newMaterialName || !newMaterialQuantity || !newMaterialReceivedDate) {
      toast({
        title: "Missing information",
        description: "Please fill all required fields before adding a material.",
        variant: "destructive"
      });
      return;
    }

    addMaterialMutation.mutate({
      name: newMaterialName,
      weight: parseFloat(newMaterialQuantity),
      unit: newMaterialUnit,
      receivedDate: newMaterialReceivedDate
    });
  };

  const resetIssueForm = () => {
    setSelectedMaterial('');
    setSelectedStaff('');
    setQuantity('');
    setIssueDate('');
    setNotes('');
  };
  
  const handleGenerateIssueReceipt = () => {
    if (!selectedMaterial || !selectedStaff || !quantity) {
      toast({
        title: "Missing information",
        description: "Please fill all required fields before generating a receipt.",
        variant: "destructive"
      });
      return;
    }

    const materialObj = materials.find(m => m.id.toString() === selectedMaterial);
    const staffObj = staff.find(s => s.id.toString() === selectedStaff);
    
    if (!materialObj) {
      toast({
        title: "Material not found",
        description: "Selected material not found in inventory.",
        variant: "destructive"
      });
      return;
    }

    if (!staffObj) {
      toast({
        title: "Staff not found",
        description: "Selected staff not found.",
        variant: "destructive"
      });
      return;
    }

    const receiptData = {
      staff: staffObj.name,
      material: materialObj.name,
      quantity: parseFloat(quantity),
      unit: unit,
      date: new Date().toISOString().split('T')[0],
      notes: notes
    };
    
    printReceipt('raw-materials', receiptData)
      .then(success => {
        if (success) {
          toast({
            title: "Receipt printed",
            description: "Raw material issue receipt has been sent to the printer.",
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

  const handleIssueMaterial = () => {
    if (!selectedMaterial || !selectedStaff || !quantity) {
      toast({
        title: "Missing information",
        description: "Please fill all required fields before issuing material.",
        variant: "destructive"
      });
      return;
    }

    // Check if requested quantity exceeds available quantity
    const materialObj = materials.find(m => m.id.toString() === selectedMaterial);
    if (materialObj && parseFloat(quantity) > materialObj.weight) {
      toast({
        title: "Insufficient Quantity",
        description: `Cannot issue ${quantity}${unit} of ${materialObj.name}. Only ${materialObj.weight}${materialObj.unit} available in inventory.`,
        variant: "destructive"
      });
      return;
    }

    issueMaterialMutation.mutate({
      materialId: parseInt(selectedMaterial),
      staffId: parseInt(selectedStaff),
      quantity: parseFloat(quantity),
      unit: unit,
      issueDate: issueDate || new Date().toISOString().split('T')[0],
      notes: notes || undefined
    });
  };

  // Handler functions - Finished Products
  const handleGenerateProductReceipt = () => {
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
    
    const selectedMaterial = materials.find((m: any) => m.id.toString() === material);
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
    
    const receiptData = {
      staff: staffObj.name,
      product: `${materialName} ${finalProductType}`,
      material: materialName,
      weight: parseFloat(weight),
      unit: productUnit,
      date: new Date().toISOString().split('T')[0],
      notes: qualityNotes
    };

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

  const handleReceiveProduct = () => {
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
    
    const selectedMaterial = materials.find((m: any) => m.id.toString() === material);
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
    
    const productData = {
      name: `${materialName} ${finalProductType}`,
      weight: parseFloat(weight),
      unit: productUnit,
      receivedDate: new Date().toISOString().split('T')[0],
      staffId: parseInt(selectedStaff)
    };

    addProductMutation.mutate(productData);
    
    handleGenerateProductReceipt();
  };

  // Initialize dates
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setIssueDate(today);
    setNewMaterialReceivedDate(today);
  }, []);

  // Handle tab change
  const handleTabChange = (value: string) => {
    setActiveTab(value);
  };

  // Overwrite select material list to exclude weight
  const materialNames = Array.from(
    new Set((Array.isArray(materials) ? materials : []).map(m => m.name))
  );
  const staffNames = Array.isArray(staff) ? staff.map(s => ({ name: s.name, id: s.id })) : [];
  
  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Staff Transactions</h1>
            <p className="text-muted-foreground">Issue raw materials or receive finished products from staff.</p>
          </div>
          <div className="flex space-x-2">
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" /> 
                  Add Material
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Raw Material</DialogTitle>
                  <DialogDescription>
                    Add details about the new raw material to your inventory.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="name" className="text-right">
                      Name
                    </Label>
                    <Input
                      id="name"
                      value={newMaterialName}
                      onChange={(e) => setNewMaterialName(e.target.value)}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="quantity" className="text-right">
                      Quantity
                    </Label>
                    <div className="col-span-3 flex space-x-2">
                      <Input
                        id="quantity"
                        value={newMaterialQuantity}
                        onChange={(e) => setNewMaterialQuantity(e.target.value)}
                        type="number"
                        className="flex-1"
                      />
                      <Select
                        value={newMaterialUnit}
                        onValueChange={setNewMaterialUnit}
                      >
                        <SelectTrigger className="w-24">
                          <SelectValue placeholder="Unit" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="g">grams</SelectItem>
                          <SelectItem value="kg">kg</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="receivedDate" className="text-right">
                      Received Date
                    </Label>
                    <Input
                      id="receivedDate"
                      type="date"
                      value={newMaterialReceivedDate}
                      onChange={(e) => setNewMaterialReceivedDate(e.target.value)}
                      className="col-span-3"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleAddMaterial} disabled={addMaterialMutation.isPending}>
                    {addMaterialMutation.isPending ? "Adding..." : "Add Material"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search materials or products..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        <Tabs defaultValue="raw-materials" value={activeTab} onValueChange={handleTabChange}>
          <TabsList>
            <TabsTrigger value="raw-materials">Raw Materials Inventory</TabsTrigger>
            <TabsTrigger value="issue-material">Issue to Staff</TabsTrigger>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="receive-products">Receive from Staff</TabsTrigger>
            <TabsTrigger value="history">Transaction History</TabsTrigger>
          </TabsList>
          
          {/* Raw Materials Inventory Tab */}
          <TabsContent value="raw-materials" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Raw Materials Inventory</CardTitle>
                <CardDescription>Current stock of raw materials in your inventory.</CardDescription>
              </CardHeader>
              <CardContent>
                {materialsLoading ? (
                  <div className="text-center py-4">Loading inventory data...</div>
                ) : materialsError ? (
                  <div className="text-center py-4 text-red-500">
                    Error loading inventory data. The server might be offline.
                  </div>
                ) : materials.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground mb-4">No raw materials in inventory</p>
                    <Button 
                      variant="outline" 
                      onClick={() => setIsAddDialogOpen(true)}
                      className="gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      Add Your First Material
                    </Button>
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <table className="min-w-full divide-y divide-border">
                      <thead>
                        <tr className="bg-muted/50">
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Material</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Quantity</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Received Date</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border bg-background">
                        {filteredMaterials.map((material) => (
                          <tr key={material.id}>
                            <td className="px-4 py-3 text-sm">{material.name}</td>
                            <td className="px-4 py-3 text-sm">{material.weight} {material.unit}</td>
                            <td className="px-4 py-3 text-sm">{material.received_date}</td>
                            <td className="px-4 py-3 text-sm">Added</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Issue Materials Tab */}
          <TabsContent value="issue-material" className="pt-4">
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
                      <Select value={selectedMaterial} onValueChange={setSelectedMaterial}>
                        <SelectTrigger id="material">
                          <SelectValue placeholder="Select material" />
                        </SelectTrigger>
                        <SelectContent>
                          {materialsLoading ? (
                            <SelectItem value="loading" disabled>Loading materials...</SelectItem>
                          ) : materialNames.length === 0 ? (
                            <SelectItem value="none" disabled>No materials available</SelectItem>
                          ) : (
                            materialNames.map((name) => (
                              <SelectItem key={name} value={name}>{name}</SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="quantity">Quantity</Label>
                      <div className="flex space-x-2">
                        <Input 
                          id="quantity" 
                          type="number" 
                          placeholder="0.0" 
                          value={quantity}
                          onChange={(e) => setQuantity(e.target.value)}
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
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="issue-staff">Staff Member</Label>
                      <Select value={selectedStaff} onValueChange={setSelectedStaff}>
                        <SelectTrigger id="issue-staff">
                          <SelectValue placeholder="Select staff" />
                        </SelectTrigger>
                        <SelectContent>
                          {staffLoading ? (
                            <SelectItem value="loading" disabled>Loading staff...</SelectItem>
                          ) : staff.length === 0 ? (
                            <SelectItem value="none" disabled>No staff available</SelectItem>
                          ) : (
                            staff.map((member) => (
                              <SelectItem key={member.id} value={member.id.toString()}>
                                {member.name}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="issueDate">Date of Issue</Label>
                      <Input 
                        id="issueDate" 
                        type="date" 
                        value={issueDate}
                        onChange={(e) => setIssueDate(e.target.value)}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes</Label>
                    <Input 
                      id="notes" 
                      placeholder="Add any special instructions or notes" 
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline" onClick={resetIssueForm}>Cancel</Button>
                <div className="flex space-x-2">
                  <Button 
                    variant="outline" 
                    className="gap-1" 
                    onClick={handleGenerateIssueReceipt}
                  >
                    <Printer className="h-4 w-4" /> Generate Receipt
                  </Button>
                  <Button 
                    onClick={handleIssueMaterial}
                    disabled={issueMaterialMutation.isPending}
                  >
                    {issueMaterialMutation.isPending ? "Processing..." : "Issue Material"}
                  </Button>
                </div>
              </CardFooter>
            </Card>
          </TabsContent>
          
          {/* Inventory Tab */}
          <TabsContent value="inventory" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Inventory</CardTitle>
                <CardDescription>
                  All material/batch transactions (issue to staff / receive from staff).
                </CardDescription>
              </CardHeader>
              <CardContent>
                {productsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : productsError ? (
                  <div className="py-8 text-center text-red-500">
                    Error loading inventory. Please try again.
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="py-8 text-center text-muted-foreground">
                    No inventory transactions found.
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <table className="min-w-full divide-y divide-border">
                      <thead>
                        <tr className="bg-muted/50">
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Product/Ball Name</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Weight</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Staff Name</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border bg-background">
                        {filteredProducts.map((product: any) => (
                          <tr key={product.id}>
                            <td className="px-4 py-3 text-sm">{product.name || product.ball_name || '-'}</td>
                            <td className="px-4 py-3 text-sm">{product.weight} {product.unit}</td>
                            <td className="px-4 py-3 text-sm">{product.staff_name ?? 'N/A'}</td>
                            <td className="px-4 py-3 text-sm">
                              {product.transaction_type === "issue"
                                ? "Issue"
                                : "Received"
                              }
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
          
          {/* Receive from Staff Tab */}
          <TabsContent value="receive-products" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Receive Finished Product</CardTitle>
                <CardDescription>Record finished products received from staff.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="receive-staff">Staff Member</Label>
                      <Select value={selectedStaff} onValueChange={setSelectedStaff}>
                        <SelectTrigger id="receive-staff">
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
                      <Label htmlFor="material-used">Raw Material Used</Label>
                      <Select value={material} onValueChange={setMaterial}>
                        <SelectTrigger id="material-used">
                          <SelectValue placeholder="Select raw material" />
                        </SelectTrigger>
                        <SelectContent>
                          {materialsLoading ? (
                            <SelectItem value="loading">Loading...</SelectItem>
                          ) : materialsError ? (
                            <SelectItem value="error">Error loading materials</SelectItem>
                          ) : uniqueMaterials.length === 0 ? (
                            <SelectItem value="none">No materials available</SelectItem>
                          ) : (
                            uniqueMaterials.map((m: any) => (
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
                        <Select value={productUnit} onValueChange={setProductUnit}>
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
                    <Label htmlFor="quality-notes">Quality Notes</Label>
                    <Input 
                      id="quality-notes" 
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
                    onClick={handleGenerateProductReceipt}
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
          
          {/* Transaction History Tab */}
          <TabsContent value="history" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Transaction History</CardTitle>
                <CardDescription>Complete record of all material and finished product transactions.</CardDescription>
              </CardHeader>
              <CardContent>
                {/* Combine history from issue and receive */}
                {productsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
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
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Product/Ball Name</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Weight</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Staff Name</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Action</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Delete</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border bg-background">
                        {filteredProducts.map((txn: any) => (
                          <tr key={txn.id}>
                            <td className="px-4 py-3 text-sm">{txn.receivedDate ? new Date(txn.receivedDate).toLocaleDateString() : '-'}</td>
                            <td className="px-4 py-3 text-sm">{txn.name || txn.ball_name || '-'}</td>
                            <td className="px-4 py-3 text-sm">{txn.weight} {txn.unit}</td>
                            <td className="px-4 py-3 text-sm">{txn.staff_name ?? "N/A"}</td>
                            <td className="px-4 py-3 text-sm">
                              {txn.transaction_type === "issue"
                                ? "Issue"
                                : "Received"}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => deleteTransactionMutation.mutate({
                                  type: txn.transaction_type === "issue" ? "issue" : "receive",
                                  id: txn.id
                                })}
                                disabled={deleteTransactionMutation.isPending}
                                title="Delete Transaction"
                              >
                                <Trash2 className="h-4 w-4" />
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
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default StaffTransactions;
