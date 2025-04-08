
import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ArrowDownToLine, Plus, Search, Printer } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { printReceipt } from '@/utils/printUtils';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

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

const fetchRawMaterials = async (): Promise<RawMaterial[]> => {
  const response = await fetch('http://localhost:5000/api/raw-materials');
  if (!response.ok) {
    throw new Error('Failed to fetch raw materials');
  }
  return response.json();
};

const fetchStaff = async (): Promise<Staff[]> => {
  const response = await fetch('http://localhost:5000/api/staff');
  if (!response.ok) {
    throw new Error('Failed to fetch staff data');
  }
  return response.json();
};

const addRawMaterial = async (materialData: Omit<RawMaterial, 'id'>): Promise<RawMaterial> => {
  const response = await fetch('http://localhost:5000/api/raw-materials', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(materialData),
  });
  
  if (!response.ok) {
    throw new Error('Failed to add raw material');
  }
  
  return response.json();
};

const issueMaterial = async (issueData: {
  materialId: number;
  staffId: number;
  quantity: number;
  unit: string;
  issueDate?: string;
  notes?: string;
}): Promise<any> => {
  const response = await fetch('http://localhost:5000/api/raw-materials/issue', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(issueData),
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to issue material');
  }
  
  return response.json();
};

const RawMaterials = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState('');
  const [selectedStaff, setSelectedStaff] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('g');
  const [issueDate, setIssueDate] = useState('');
  const [notes, setNotes] = useState('');
  
  const [newMaterialName, setNewMaterialName] = useState('');
  const [newMaterialQuantity, setNewMaterialQuantity] = useState('');
  const [newMaterialUnit, setNewMaterialUnit] = useState('g');
  const [newMaterialReceivedDate, setNewMaterialReceivedDate] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();
  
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

  const addMaterialMutation = useMutation({
    mutationFn: async (materialData: Omit<RawMaterial, 'id'>) => {
      const apiData = {
        name: materialData.name,
        weight: parseFloat(materialData.weight as unknown as string),
        unit: materialData.unit,
        receivedDate: materialData.received_date
      };
      
      const response = await fetch('http://localhost:5000/api/raw-materials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(apiData),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to add raw material');
      }
      
      return response.json();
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
    onError: (error) => {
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
      handleGenerateReceipt();
      resetIssueForm();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to issue material to staff.",
        variant: "destructive"
      });
      console.error("Issue material error:", error);
    }
  });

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
      received_date: newMaterialReceivedDate
    });
  };

  const resetIssueForm = () => {
    setSelectedMaterial('');
    setSelectedStaff('');
    setQuantity('');
    setIssueDate('');
    setNotes('');
  };
  
  const handleGenerateReceipt = () => {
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

  const filteredMaterials = searchTerm 
    ? materials.filter(material => 
        material.name.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : materials;
  
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setIssueDate(today);
    setNewMaterialReceivedDate(today);
  }, []);

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Raw Materials</h1>
            <p className="text-muted-foreground">Manage your raw material inventory and staff assignments.</p>
          </div>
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
                          <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border bg-background">
                        {filteredMaterials.map((material) => (
                          <tr key={material.id}>
                            <td className="px-4 py-3 text-sm">{material.name}</td>
                            <td className="px-4 py-3 text-sm">{material.weight} {material.unit}</td>
                            <td className="px-4 py-3 text-sm">{material.received_date}</td>
                            <td className="px-4 py-3 text-right">
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-8 gap-1"
                                onClick={() => {
                                  setSelectedMaterial(material.id.toString());
                                  document.getElementById('issue-tab')?.click();
                                }}
                              >
                                <ArrowDownToLine className="h-4 w-4" /> Issue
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
          
          <TabsContent value="issue" className="pt-4" id="issue-tab">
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
                          ) : materials.length === 0 ? (
                            <SelectItem value="none" disabled>No materials available</SelectItem>
                          ) : (
                            materials.map((material) => (
                              <SelectItem key={material.id} value={material.id.toString()}>
                                {material.name} ({material.weight}{material.unit})
                              </SelectItem>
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
                      <Label htmlFor="staff">Staff Member</Label>
                      <Select value={selectedStaff} onValueChange={setSelectedStaff}>
                        <SelectTrigger id="staff">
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
                    onClick={handleGenerateReceipt}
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
          
          <TabsContent value="history" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Issue History</CardTitle>
                <CardDescription>Record of all raw materials issued to staff.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Issue history will appear here when available.</p>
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
