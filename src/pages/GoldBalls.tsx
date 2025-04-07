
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
import { printReceipt, generateGoldBallsReceipt } from '@/utils/printUtils';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

// API functions
const fetchGoldBalls = async () => {
  const response = await fetch('http://localhost:5000/api/gold-balls');
  if (!response.ok) throw new Error('Failed to fetch gold balls');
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

const addGoldBalls = async (ballsData: any) => {
  const response = await fetch('http://localhost:5000/api/gold-balls', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(ballsData),
  });
  
  if (!response.ok) throw new Error('Failed to add gold balls');
  return response.json();
};

// Helper function to group gold balls by raw material and staff
const groupGoldBallsByMaterial = (goldBalls: any[]) => {
  if (!Array.isArray(goldBalls)) return [];
  
  const groupedBalls = goldBalls.reduce((acc, ball) => {
    const key = `${ball.raw_material_name}-${ball.staff_name}`;
    const existingGroup = acc.find(g => g.key === key);
    
    if (existingGroup) {
      existingGroup.quantity += ball.quantity;
      existingGroup.weight += ball.weight;
      existingGroup.count += 1;
      existingGroup.ids.push(ball.id);
    } else {
      acc.push({
        key,
        raw_material_name: ball.raw_material_name,
        staff_name: ball.staff_name,
        quantity: ball.quantity,
        weight: ball.weight,
        unit: ball.unit,
        count: 1,
        ids: [ball.id],
        staff_id: ball.staff_id,
        raw_material_id: ball.raw_material_id
      });
    }
    
    return acc;
  }, []);
  
  return groupedBalls;
};

const GoldBalls = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStaff, setSelectedStaff] = useState('');
  const [selectedRawMaterial, setSelectedRawMaterial] = useState('');
  const [quantity, setQuantity] = useState('');
  const [weight, setWeight] = useState('');
  const [unit, setUnit] = useState('g');
  const [notes, setNotes] = useState('');
  const [activeTab, setActiveTab] = useState('inventory');
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Queries
  const { 
    data: goldBalls = [], 
    isLoading: goldBallsLoading, 
    error: goldBallsError 
  } = useQuery({
    queryKey: ['goldBalls'],
    queryFn: fetchGoldBalls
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

  // Group gold balls for the inventory view
  const groupedGoldBalls = React.useMemo(() => {
    return groupGoldBallsByMaterial(goldBalls);
  }, [goldBalls]);

  // Filter gold balls based on search term
  const filteredGoldBalls = React.useMemo(() => {
    if (!Array.isArray(goldBalls)) return [];
    
    return searchTerm 
      ? goldBalls.filter((ball: any) => 
          (ball.raw_material_name && ball.raw_material_name.toLowerCase().includes(searchTerm.toLowerCase())) || 
          (ball.staff_name && ball.staff_name.toLowerCase().includes(searchTerm.toLowerCase()))
        )
      : goldBalls;
  }, [goldBalls, searchTerm]);

  // Filter grouped gold balls based on search term
  const filteredGroupedGoldBalls = React.useMemo(() => {
    if (!Array.isArray(groupedGoldBalls)) return [];
    
    return searchTerm 
      ? groupedGoldBalls.filter((ball: any) => 
          (ball.raw_material_name && ball.raw_material_name.toLowerCase().includes(searchTerm.toLowerCase())) || 
          (ball.staff_name && ball.staff_name.toLowerCase().includes(searchTerm.toLowerCase()))
        )
      : groupedGoldBalls;
  }, [groupedGoldBalls, searchTerm]);

  // Add Gold Balls Mutation
  const addGoldBallsMutation = useMutation({
    mutationFn: addGoldBalls,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goldBalls'] });
      toast({
        title: "Gold balls added",
        description: "Gold balls have been successfully added to inventory.",
      });
      // Reset form
      setSelectedRawMaterial('');
      setQuantity('');
      setWeight('');
      setNotes('');
    },
    onError: (error: any) => {
      toast({
        title: "Error adding gold balls",
        description: error.message || "Failed to add gold balls. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Function to handle receipt generation
  const handleGenerateReceipt = () => {
    // Validate inputs
    if (!selectedStaff || !selectedRawMaterial || !quantity || !weight) {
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
    const material = rawMaterials.find((m: any) => m.id.toString() === selectedRawMaterial);
    if (!material) {
      toast({
        title: "Material not found",
        description: "Selected material could not be found.",
        variant: "destructive"
      });
      return;
    }
    
    // Prepare data for receipt
    const receiptData = {
      staff: staffObj.name,
      rawMaterial: material.name,
      quantity: parseInt(quantity),
      weight: parseFloat(weight),
      unit: unit,
      date: new Date().toISOString().split('T')[0],
      notes: notes
    };

    // Print the receipt
    printReceipt('gold-balls', receiptData)
      .then(success => {
        if (success) {
          toast({
            title: "Receipt printed",
            description: "Gold balls receipt has been sent to the printer.",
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

  // Function to handle gold balls production
  const handleProduceGoldBalls = () => {
    // Validate inputs
    if (!selectedStaff || !selectedRawMaterial || !quantity || !weight) {
      toast({
        title: "Missing information",
        description: "Please fill all required fields before receiving product.",
        variant: "destructive"
      });
      return;
    }

    // Create the gold balls data
    const goldBallsData = {
      rawMaterialId: parseInt(selectedRawMaterial),
      quantity: parseInt(quantity),
      weight: parseFloat(weight),
      unit: unit,
      producedDate: new Date().toISOString().split('T')[0],
      staffId: parseInt(selectedStaff),
      notes: notes
    };

    // Add gold balls to database
    addGoldBallsMutation.mutate(goldBallsData);
    
    // Generate and print receipt
    handleGenerateReceipt();
  };

  // Function to handle add gold balls button
  const handleAddGoldBalls = () => {
    setActiveTab('produce');
  };

  // Handle tab change
  const handleTabChange = (value: string) => {
    setActiveTab(value);
  };
  
  // Filter raw materials to only show langdi type
  const langdiMaterials = rawMaterials.filter((material: any) => 
    material.material_type === 'langdi' || !material.material_type);
  
  // Filter staff to only show gold ball makers (if position is set)
  const goldBallsMakers = staff.filter((s: any) => 
    !s.position || s.position.toLowerCase().includes('ball'));
  
  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Gold Balls Production</h1>
            <p className="text-muted-foreground">Track production of gold balls from raw materials.</p>
          </div>
          <Button className="gap-2" onClick={handleAddGoldBalls}>
            <Plus className="h-4 w-4" /> 
            Add Gold Balls
          </Button>
        </div>
        
        <div className="flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by material or staff..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        <Tabs defaultValue="inventory" value={activeTab} onValueChange={handleTabChange}>
          <TabsList>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="produce">Produce Balls</TabsTrigger>
            <TabsTrigger value="history">Production History</TabsTrigger>
          </TabsList>
          
          <TabsContent value="inventory" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Gold Balls Inventory</CardTitle>
                <CardDescription>Currently available gold balls grouped by material and staff.</CardDescription>
              </CardHeader>
              <CardContent>
                {goldBallsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : goldBallsError ? (
                  <div className="py-8 text-center text-red-500">
                    Error loading gold balls. Please try again.
                  </div>
                ) : filteredGroupedGoldBalls.length === 0 ? (
                  <div className="py-8 text-center text-muted-foreground">
                    No gold balls found. Add gold balls by clicking the "Add Gold Balls" button.
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <table className="min-w-full divide-y divide-border">
                      <thead>
                        <tr className="bg-muted/50">
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Raw Material</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Staff</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Quantity</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Total Weight</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border bg-background">
                        {filteredGroupedGoldBalls.map((ball: any) => (
                          <tr key={ball.key}>
                            <td className="px-4 py-3 text-sm">{ball.raw_material_name}</td>
                            <td className="px-4 py-3 text-sm">{ball.staff_name}</td>
                            <td className="px-4 py-3 text-sm">{ball.quantity} balls</td>
                            <td className="px-4 py-3 text-sm">{ball.weight} {ball.unit}</td>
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
          
          <TabsContent value="produce" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Produce Gold Balls</CardTitle>
                <CardDescription>Record production of gold balls from raw materials.</CardDescription>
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
                          ) : goldBallsMakers.length === 0 ? (
                            <SelectItem value="none">No ball makers available</SelectItem>
                          ) : (
                            goldBallsMakers.map((s: any) => (
                              <SelectItem key={s.id} value={s.id.toString()}>
                                {s.name}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="rawMaterial">Raw Material (Langdi)</Label>
                      <Select value={selectedRawMaterial} onValueChange={setSelectedRawMaterial}>
                        <SelectTrigger id="rawMaterial">
                          <SelectValue placeholder="Select material" />
                        </SelectTrigger>
                        <SelectContent>
                          {rawMaterialsLoading ? (
                            <SelectItem value="loading">Loading...</SelectItem>
                          ) : rawMaterialsError ? (
                            <SelectItem value="error">Error loading materials</SelectItem>
                          ) : langdiMaterials.length === 0 ? (
                            <SelectItem value="none">No materials available</SelectItem>
                          ) : (
                            langdiMaterials.map((m: any) => (
                              <SelectItem key={m.id} value={m.id.toString()}>
                                {m.name} ({m.weight} {m.unit})
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="quantity">Quantity (Balls)</Label>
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
                      placeholder="Any additional notes about the produced gold balls" 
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
                    disabled={addGoldBallsMutation.isPending}
                  >
                    <Printer className="h-4 w-4" /> Generate Receipt
                  </Button>
                  <Button 
                    onClick={handleProduceGoldBalls}
                    disabled={addGoldBallsMutation.isPending}
                  >
                    {addGoldBallsMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>Record Production</>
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
                <CardDescription>Record of all gold balls produced.</CardDescription>
              </CardHeader>
              <CardContent>
                {goldBallsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : goldBallsError ? (
                  <div className="py-8 text-center text-red-500">
                    Error loading history. Please try again.
                  </div>
                ) : filteredGoldBalls.length === 0 ? (
                  <div className="py-8 text-center text-muted-foreground">
                    No production history found.
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <table className="min-w-full divide-y divide-border">
                      <thead>
                        <tr className="bg-muted/50">
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Date</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Material</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Quantity</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Weight</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Staff</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border bg-background">
                        {filteredGoldBalls.map((ball: any) => (
                          <tr key={ball.id}>
                            <td className="px-4 py-3 text-sm">{new Date(ball.produced_date).toLocaleDateString()}</td>
                            <td className="px-4 py-3 text-sm">{ball.raw_material_name || "Unknown"}</td>
                            <td className="px-4 py-3 text-sm">{ball.quantity} balls</td>
                            <td className="px-4 py-3 text-sm">{ball.weight} {ball.unit}</td>
                            <td className="px-4 py-3 text-sm">{ball.staff_name || "Unknown"}</td>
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

export default GoldBalls;
