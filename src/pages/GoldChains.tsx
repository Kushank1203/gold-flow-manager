
import React, { useState } from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowUpFromLine, Plus, Search, Printer, Loader2 } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { printReceipt, generateMalaReceipt } from '@/utils/printUtils';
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

const fetchDesignedBalls = async () => {
  const response = await fetch('http://localhost:5000/api/designed-balls');
  if (!response.ok) throw new Error('Failed to fetch designed balls');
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

// Helper function to filter gold chains from finished products
const filterGoldChains = (products: any[]) => {
  if (!Array.isArray(products)) return [];
  
  return products.filter(product => 
    product.product_type === 'mala' || 
    (product.name && product.name.toLowerCase().includes('mala')) ||
    (product.name && product.name.toLowerCase().includes('chain'))
  );
};

// Helper function to group gold chains by name
const groupChainsByName = (chains: any[]) => {
  if (!Array.isArray(chains)) return [];
  
  const groupedChains = chains.reduce((acc, chain) => {
    const existingChain = acc.find(c => c.name === chain.name);
    
    if (existingChain) {
      existingChain.weight += chain.weight;
      existingChain.count += 1;
      existingChain.ids.push(chain.id);
    } else {
      acc.push({
        ...chain,
        count: 1,
        ids: [chain.id]
      });
    }
    
    return acc;
  }, []);
  
  return groupedChains;
};

const GoldChains = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStaff, setSelectedStaff] = useState('');
  const [selectedDesignedBalls, setSelectedDesignedBalls] = useState('');
  const [chainName, setChainName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [weight, setWeight] = useState('');
  const [unit, setUnit] = useState('g');
  const [notes, setNotes] = useState('');
  const [activeTab, setActiveTab] = useState('inventory');
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Queries
  const { 
    data: finishedProducts = [], 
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
    data: designedBalls = [],
    isLoading: designedBallsLoading,
    error: designedBallsError
  } = useQuery({
    queryKey: ['designedBalls'],
    queryFn: fetchDesignedBalls
  });

  // Filter gold chains
  const goldChains = React.useMemo(() => {
    return filterGoldChains(finishedProducts);
  }, [finishedProducts]);

  // Group chains by name
  const groupedChains = React.useMemo(() => {
    return groupChainsByName(goldChains);
  }, [goldChains]);

  // Filter chains based on search term
  const filteredChains = React.useMemo(() => {
    if (!Array.isArray(goldChains)) return [];
    
    return searchTerm 
      ? goldChains.filter((chain: any) => 
          (chain.name && chain.name.toLowerCase().includes(searchTerm.toLowerCase())) || 
          (chain.staff_name && chain.staff_name.toLowerCase().includes(searchTerm.toLowerCase()))
        )
      : goldChains;
  }, [goldChains, searchTerm]);

  // Filter grouped chains based on search term
  const filteredGroupedChains = React.useMemo(() => {
    if (!Array.isArray(groupedChains)) return [];
    
    return searchTerm 
      ? groupedChains.filter((chain: any) => 
          (chain.name && chain.name.toLowerCase().includes(searchTerm.toLowerCase())) || 
          (chain.staff_name && chain.staff_name.toLowerCase().includes(searchTerm.toLowerCase()))
        )
      : groupedChains;
  }, [groupedChains, searchTerm]);

  // Add Gold Chain Mutation
  const addChainMutation = useMutation({
    mutationFn: addFinishedProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finishedProducts'] });
      toast({
        title: "Gold chain added",
        description: "Gold chain has been successfully added to inventory.",
      });
      // Reset form
      setSelectedDesignedBalls('');
      setChainName('');
      setQuantity('');
      setWeight('');
      setNotes('');
    },
    onError: (error: any) => {
      toast({
        title: "Error adding gold chain",
        description: error.message || "Failed to add gold chain. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Function to handle receipt generation
  const handleGenerateReceipt = () => {
    // Validate inputs
    if (!selectedStaff || !selectedDesignedBalls || !chainName || !quantity || !weight) {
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
    
    // Find the selected designed balls
    const selectedBalls = designedBalls.find((b: any) => b.id.toString() === selectedDesignedBalls);
    if (!selectedBalls) {
      toast({
        title: "Designed balls not found",
        description: "Selected designed balls could not be found.",
        variant: "destructive"
      });
      return;
    }
    
    // Prepare data for receipt
    const receiptData = {
      staff: staffObj.name,
      designedBalls: `${selectedBalls.design_type || "Designed"} Balls`,
      quantity: parseInt(quantity),
      weight: parseFloat(weight),
      unit: unit,
      date: new Date().toISOString().split('T')[0],
      notes: notes
    };

    // Print the receipt
    printReceipt('mala', receiptData)
      .then(success => {
        if (success) {
          toast({
            title: "Receipt printed",
            description: "Gold chain (mala) receipt has been sent to the printer.",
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

  // Function to handle gold chain creation
  const handleCreateChain = () => {
    // Validate inputs
    if (!selectedStaff || !selectedDesignedBalls || !chainName || !quantity || !weight) {
      toast({
        title: "Missing information",
        description: "Please fill all required fields before creating gold chain.",
        variant: "destructive"
      });
      return;
    }

    // Create the gold chain data
    const chainData = {
      name: chainName,
      weight: parseFloat(weight),
      unit: unit,
      receivedDate: new Date().toISOString().split('T')[0],
      staffId: parseInt(selectedStaff),
      productType: 'mala',
      sourceId: parseInt(selectedDesignedBalls),
      sourceType: 'designed_balls'
    };

    // Add gold chain to database
    addChainMutation.mutate(chainData);
    
    // Generate and print receipt
    handleGenerateReceipt();
  };

  // Function to handle add chain button
  const handleAddChain = () => {
    setActiveTab('create');
  };

  // Handle tab change
  const handleTabChange = (value: string) => {
    setActiveTab(value);
  };
  
  // Filter staff to only show chain makers (if position is set)
  const chainMakers = staff.filter((s: any) => 
    !s.position || s.position.toLowerCase().includes('mala') || s.position.toLowerCase().includes('chain'));
  
  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Gold Chains (Mala)</h1>
            <p className="text-muted-foreground">Track production of gold chains from designed balls.</p>
          </div>
          <Button className="gap-2" onClick={handleAddChain}>
            <Plus className="h-4 w-4" /> 
            Add Gold Chain
          </Button>
        </div>
        
        <div className="flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by chain name or staff..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        <Tabs defaultValue="inventory" value={activeTab} onValueChange={handleTabChange}>
          <TabsList>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="create">Create Gold Chain</TabsTrigger>
            <TabsTrigger value="history">Production History</TabsTrigger>
          </TabsList>
          
          <TabsContent value="inventory" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Gold Chains Inventory</CardTitle>
                <CardDescription>Currently available gold chains grouped by type.</CardDescription>
              </CardHeader>
              <CardContent>
                {productsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : productsError ? (
                  <div className="py-8 text-center text-red-500">
                    Error loading gold chains. Please try again.
                  </div>
                ) : filteredGroupedChains.length === 0 ? (
                  <div className="py-8 text-center text-muted-foreground">
                    No gold chains found. Add gold chains by clicking the "Add Gold Chain" button.
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <table className="min-w-full divide-y divide-border">
                      <thead>
                        <tr className="bg-muted/50">
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Chain Name</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Staff</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Count</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Total Weight</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border bg-background">
                        {filteredGroupedChains.map((chain: any) => (
                          <tr key={chain.name}>
                            <td className="px-4 py-3 text-sm">{chain.name}</td>
                            <td className="px-4 py-3 text-sm">{chain.staff_name}</td>
                            <td className="px-4 py-3 text-sm">{chain.count}</td>
                            <td className="px-4 py-3 text-sm">{chain.weight} {chain.unit}</td>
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
          
          <TabsContent value="create" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Create Gold Chain</CardTitle>
                <CardDescription>Record production of gold chains (mala) from designed balls.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="staff">Staff Member (Chain Maker)</Label>
                      <Select value={selectedStaff} onValueChange={setSelectedStaff}>
                        <SelectTrigger id="staff">
                          <SelectValue placeholder="Select staff" />
                        </SelectTrigger>
                        <SelectContent>
                          {staffLoading ? (
                            <SelectItem value="loading">Loading...</SelectItem>
                          ) : staffError ? (
                            <SelectItem value="error">Error loading staff</SelectItem>
                          ) : chainMakers.length === 0 ? (
                            <SelectItem value="none">No chain makers available</SelectItem>
                          ) : (
                            chainMakers.map((s: any) => (
                              <SelectItem key={s.id} value={s.id.toString()}>
                                {s.name}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="designedBalls">Designed Balls</Label>
                      <Select value={selectedDesignedBalls} onValueChange={setSelectedDesignedBalls}>
                        <SelectTrigger id="designedBalls">
                          <SelectValue placeholder="Select designed balls" />
                        </SelectTrigger>
                        <SelectContent>
                          {designedBallsLoading ? (
                            <SelectItem value="loading">Loading...</SelectItem>
                          ) : designedBallsError ? (
                            <SelectItem value="error">Error loading designed balls</SelectItem>
                          ) : designedBalls.length === 0 ? (
                            <SelectItem value="none">No designed balls available</SelectItem>
                          ) : (
                            designedBalls.map((b: any) => (
                              <SelectItem key={b.id} value={b.id.toString()}>
                                {b.design_type || "Designed"} Balls - {b.quantity} balls ({b.weight} {b.unit})
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="chainName">Chain Name</Label>
                    <Input 
                      id="chainName" 
                      placeholder="Enter chain name (e.g. 'Gold Chain 24K')" 
                      value={chainName}
                      onChange={(e) => setChainName(e.target.value)}
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="quantity">Quantity (Chains)</Label>
                      <Input 
                        id="quantity" 
                        type="number" 
                        placeholder="0" 
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                      />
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
                    <Label htmlFor="notes">Notes</Label>
                    <Input 
                      id="notes" 
                      placeholder="Any additional notes about the gold chain" 
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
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
                    disabled={addChainMutation.isPending}
                  >
                    <Printer className="h-4 w-4" /> Generate Receipt
                  </Button>
                  <Button 
                    onClick={handleCreateChain}
                    disabled={addChainMutation.isPending}
                  >
                    {addChainMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>Create Gold Chain</>
                    )}
                  </Button>
                </div>
              </CardFooter>
            </Card>
          </TabsContent>
          
          <TabsContent value="history" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Production History</CardTitle>
                <CardDescription>Record of all gold chains produced.</CardDescription>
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
                ) : filteredChains.length === 0 ? (
                  <div className="py-8 text-center text-muted-foreground">
                    No production history found.
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <table className="min-w-full divide-y divide-border">
                      <thead>
                        <tr className="bg-muted/50">
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Date</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Chain Name</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Weight</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Staff</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border bg-background">
                        {filteredChains.map((chain: any) => (
                          <tr key={chain.id}>
                            <td className="px-4 py-3 text-sm">{new Date(chain.received_date).toLocaleDateString()}</td>
                            <td className="px-4 py-3 text-sm">{chain.name}</td>
                            <td className="px-4 py-3 text-sm">{chain.weight} {chain.unit}</td>
                            <td className="px-4 py-3 text-sm">{chain.staff_name || "Unknown"}</td>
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

export default GoldChains;
