
import React, { useState } from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowUpFromLine, Plus, Search, Printer, Loader2, ArrowDownToLine } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { printReceipt, generateGoldBallsReceipt } from '@/utils/printUtils';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { CalendarIcon } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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

const issueGoldBalls = async (issueData: any) => {
  const response = await fetch('http://localhost:5000/api/gold-balls/issue', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(issueData),
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to issue gold balls');
  }
  return response.json();
};

// Helper function to group gold balls by raw material and staff
const groupGoldBallsByMaterial = (goldBalls: any[]) => {
  if (!Array.isArray(goldBalls)) return [];
  
  const groupedBalls = goldBalls.reduce((acc, ball) => {
    if (ball.is_issued) return acc; // Skip issued balls
    
    const key = `${ball.raw_material_name}-${ball.staff_name}`;
    const existingGroup = acc.find(g => g.key === key);
    
    if (existingGroup) {
      existingGroup.weight += ball.weight;
      existingGroup.count += 1;
      existingGroup.ids.push(ball.id);
    } else {
      acc.push({
        key,
        raw_material_name: ball.raw_material_name,
        staff_name: ball.staff_name,
        name: ball.name || "Unnamed",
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
  const [ballName, setBallName] = useState('');
  const [receiveDate, setReceiveDate] = useState<Date>(new Date());
  const [weight, setWeight] = useState('');
  const [unit, setUnit] = useState('g');
  const [notes, setNotes] = useState('');
  const [activeTab, setActiveTab] = useState('inventory');
  
  // Issue form states
  const [selectedBallsToIssue, setSelectedBallsToIssue] = useState('');
  const [selectedDesignerStaff, setSelectedDesignerStaff] = useState('');
  const [issueName, setIssueName] = useState('');
  const [issueDate, setIssueDate] = useState<Date>(new Date());
  const [issueNotes, setIssueNotes] = useState('');
  const [issueWeight, setIssueWeight] = useState('');
  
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
          (ball.staff_name && ball.staff_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
          (ball.name && ball.name.toLowerCase().includes(searchTerm.toLowerCase()))
        )
      : goldBalls;
  }, [goldBalls, searchTerm]);

  // Filter grouped gold balls based on search term
  const filteredGroupedGoldBalls = React.useMemo(() => {
    if (!Array.isArray(groupedGoldBalls)) return [];
    
    return searchTerm 
      ? groupedGoldBalls.filter((ball: any) => 
          (ball.raw_material_name && ball.raw_material_name.toLowerCase().includes(searchTerm.toLowerCase())) || 
          (ball.staff_name && ball.staff_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
          (ball.name && ball.name.toLowerCase().includes(searchTerm.toLowerCase()))
        )
      : groupedGoldBalls;
  }, [groupedGoldBalls, searchTerm]);

  // Add Gold Balls Mutation
  const addGoldBallsMutation = useMutation({
    mutationFn: addGoldBalls,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goldBalls'] });
      toast({
        title: "Gold balls received",
        description: "Gold balls have been successfully added to inventory.",
      });
      // Reset form
      setSelectedRawMaterial('');
      setBallName('');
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

  // Issue Gold Balls Mutation
  const issueGoldBallsMutation = useMutation({
    mutationFn: issueGoldBalls,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goldBalls'] });
      toast({
        title: "Gold balls issued",
        description: "Gold balls have been successfully issued to the staff.",
      });
      // Reset form
      setSelectedBallsToIssue('');
      setSelectedDesignerStaff('');
      setIssueName('');
      setIssueNotes('');
      setIssueWeight('');
    },
    onError: (error: any) => {
      toast({
        title: "Error issuing gold balls",
        description: error.message || "Failed to issue gold balls. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Function to handle receipt generation
  const handleGenerateReceipt = () => {
    // Validate inputs
    if (!selectedStaff || !selectedRawMaterial || !ballName || !weight) {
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
      name: ballName,
      weight: parseFloat(weight),
      unit: unit,
      date: format(receiveDate, 'yyyy-MM-dd'),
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
  const handleReceiveGoldBalls = () => {
    // Validate inputs
    if (!selectedStaff || !selectedRawMaterial || !ballName || !weight) {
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
      name: ballName,
      quantity: 1, // Fixed to 1 as per requirement
      weight: parseFloat(weight),
      unit: unit,
      producedDate: format(receiveDate, 'yyyy-MM-dd'),
      staffId: parseInt(selectedStaff),
      notes: notes
    };

    // Add gold balls to database
    addGoldBallsMutation.mutate(goldBallsData);
    
    // Generate and print receipt
    handleGenerateReceipt();
  };

  // Function to handle issue receipt generation
  const handleGenerateIssueReceipt = () => {
    // Validate inputs
    if (!selectedDesignerStaff || !selectedBallsToIssue || !issueName) {
      toast({
        title: "Missing information",
        description: "Please fill all required fields before generating a receipt.",
        variant: "destructive"
      });
      return;
    }

    const designerObj = staff.find((s: any) => s.id.toString() === selectedDesignerStaff);
    
    if (!designerObj) {
      toast({
        title: "Staff not found",
        description: "Selected staff could not be found.",
        variant: "destructive"
      });
      return;
    }
    
    const selectedBall = goldBalls.find((b: any) => b.id.toString() === selectedBallsToIssue);
    if (!selectedBall) {
      toast({
        title: "Gold balls not found",
        description: "Selected gold balls could not be found.",
        variant: "destructive"
      });
      return;
    }

    const weightToIssue = issueWeight ? parseFloat(issueWeight) : selectedBall.weight;
    if (weightToIssue > selectedBall.weight) {
      toast({
        title: "Invalid weight",
        description: "Cannot issue more weight than available.",
        variant: "destructive"
      });
      return;
    }
    
    // Prepare data for receipt
    const receiptData = {
      receivingStaff: designerObj.name,
      issuingStaff: selectedBall.staff_name,
      goldBalls: selectedBall.name,
      weight: weightToIssue,
      unit: selectedBall.unit,
      date: format(issueDate, 'yyyy-MM-dd'),
      notes: issueNotes
    };

    // Print the receipt
    printReceipt('gold-balls-issue', receiptData)
      .then(success => {
        if (success) {
          toast({
            title: "Receipt printed",
            description: "Gold balls issue receipt has been sent to the printer.",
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

  // Function to handle issue gold balls
  const handleIssueGoldBalls = () => {
    // Validate inputs
    if (!selectedDesignerStaff || !selectedBallsToIssue || !issueName) {
      toast({
        title: "Missing information",
        description: "Please fill all required fields before issuing gold balls.",
        variant: "destructive"
      });
      return;
    }

    const selectedBall = goldBalls.find((b: any) => b.id.toString() === selectedBallsToIssue);
    if (!selectedBall) {
      toast({
        title: "Gold ball not found",
        description: "Selected gold ball could not be found.",
        variant: "destructive"
      });
      return;
    }

    const weightToIssue = issueWeight ? parseFloat(issueWeight) : selectedBall.weight;
    if (weightToIssue > selectedBall.weight) {
      toast({
        title: "Invalid weight",
        description: "Cannot issue more weight than available.",
        variant: "destructive"
      });
      return;
    }

    // Create the issue data
    const issueData = {
      goldBallsId: parseInt(selectedBallsToIssue),
      receivingStaffId: parseInt(selectedDesignerStaff),
      name: issueName,
      weight: weightToIssue,
      issueDate: format(issueDate, 'yyyy-MM-dd'),
      notes: issueNotes
    };

    // Issue gold balls
    issueGoldBallsMutation.mutate(issueData);
    
    // Generate and print receipt
    handleGenerateIssueReceipt();
  };

  // Function to handle add gold balls button
  const handleAddGoldBalls = () => {
    setActiveTab('receive');
  };

  // Handle tab change
  const handleTabChange = (value: string) => {
    setActiveTab(value);
  };
  
  // Selected gold ball for issue
  const selectedGoldBall = selectedBallsToIssue ? 
    goldBalls.find((b: any) => b.id.toString() === selectedBallsToIssue) : null;
  
  // Filter raw materials to only show langdi type
  const langdiMaterials = rawMaterials.filter((material: any) => 
    material.material_type === 'langdi' || !material.material_type);
  
  // Filter staff to only show gold ball makers (if position is set)
  const goldBallsMakers = staff.filter((s: any) => 
    !s.position || s.position.toLowerCase().includes('ball'));
  
  // Filter staff to only show designers (if position is set)
  const designers = staff.filter((s: any) => 
    !s.position || s.position.toLowerCase().includes('design'));
  
  // Create a unique list of raw materials without duplicates for the dropdown
  const uniqueRawMaterials = React.useMemo(() => {
    const uniqueMaterialsMap = new Map();
    rawMaterials.forEach((material: any) => {
      if (!uniqueMaterialsMap.has(material.name)) {
        uniqueMaterialsMap.set(material.name, material);
      }
    });
    return Array.from(uniqueMaterialsMap.values());
  }, [rawMaterials]);
  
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
              placeholder="Search by material, staff or ball name..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        <Tabs defaultValue="inventory" value={activeTab} onValueChange={handleTabChange}>
          <TabsList>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="receive">Receive Balls</TabsTrigger>
            <TabsTrigger value="issue">Issue Balls</TabsTrigger>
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
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Ball Name</TableHead>
                        <TableHead>Raw Material</TableHead>
                        <TableHead>Staff</TableHead>
                        <TableHead>Total Weight</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredGroupedGoldBalls.map((ball: any) => (
                        <TableRow key={ball.key}>
                          <TableCell>{ball.name}</TableCell>
                          <TableCell>{ball.raw_material_name}</TableCell>
                          <TableCell>{ball.staff_name}</TableCell>
                          <TableCell>{ball.weight} {ball.unit}</TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="sm" className="h-8 gap-1">
                              View Details
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="receive" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Receive Gold Balls</CardTitle>
                <CardDescription>Record reception of gold balls from raw materials.</CardDescription>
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
                          ) : uniqueRawMaterials.length === 0 ? (
                            <SelectItem value="none">No materials available</SelectItem>
                          ) : (
                            uniqueRawMaterials.map((m: any) => (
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
                      <Label htmlFor="ballName">Ball Name</Label>
                      <Input 
                        id="ballName" 
                        placeholder="Enter ball name" 
                        value={ballName}
                        onChange={(e) => setBallName(e.target.value)}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="receiveDate">Receive Date</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            id="receiveDate"
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal",
                              !receiveDate && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {receiveDate ? format(receiveDate, "PPP") : <span>Pick a date</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={receiveDate}
                            onSelect={(date) => date && setReceiveDate(date)}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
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
                    onClick={handleReceiveGoldBalls}
                    disabled={addGoldBallsMutation.isPending}
                  >
                    {addGoldBallsMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>Record Reception</>
                    )}
                  </Button>
                </div>
              </CardFooter>
            </Card>
          </TabsContent>
          
          <TabsContent value="issue" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Issue Gold Balls</CardTitle>
                <CardDescription>Issue gold balls to another staff for design creation.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="goldBallsToIssue">Gold Balls</Label>
                      <Select value={selectedBallsToIssue} onValueChange={setSelectedBallsToIssue}>
                        <SelectTrigger id="goldBallsToIssue">
                          <SelectValue placeholder="Select gold balls" />
                        </SelectTrigger>
                        <SelectContent>
                          {goldBallsLoading ? (
                            <SelectItem value="loading">Loading...</SelectItem>
                          ) : goldBallsError ? (
                            <SelectItem value="error">Error loading gold balls</SelectItem>
                          ) : goldBalls.filter(b => !b.is_issued).length === 0 ? (
                            <SelectItem value="none">No gold balls available</SelectItem>
                          ) : (
                            goldBalls
                              .filter(b => !b.is_issued)
                              .map((ball: any) => (
                                <SelectItem key={ball.id} value={ball.id.toString()}>
                                  {ball.name || "Gold"} Balls - ({ball.weight} {ball.unit})
                                </SelectItem>
                              ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="designerStaff">Designer Staff</Label>
                      <Select value={selectedDesignerStaff} onValueChange={setSelectedDesignerStaff}>
                        <SelectTrigger id="designerStaff">
                          <SelectValue placeholder="Select designer" />
                        </SelectTrigger>
                        <SelectContent>
                          {staffLoading ? (
                            <SelectItem value="loading">Loading...</SelectItem>
                          ) : staffError ? (
                            <SelectItem value="error">Error loading staff</SelectItem>
                          ) : designers.length === 0 ? (
                            <SelectItem value="none">No designers available</SelectItem>
                          ) : (
                            designers.map((s: any) => (
                              <SelectItem key={s.id} value={s.id.toString()}>
                                {s.name}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="issueName">Reference Name</Label>
                      <Input 
                        id="issueName" 
                        placeholder="Enter reference name" 
                        value={issueName}
                        onChange={(e) => setIssueName(e.target.value)}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="issueDate">Issue Date</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            id="issueDate"
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal",
                              !issueDate && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {issueDate ? format(issueDate, "PPP") : <span>Pick a date</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={issueDate}
                            onSelect={(date) => date && setIssueDate(date)}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="issueWeight">Weight to Issue</Label>
                    <div className="flex space-x-2">
                      <Input 
                        id="issueWeight" 
                        type="number" 
                        placeholder={selectedGoldBall ? `Max: ${selectedGoldBall.weight}` : '0.0'}
                        value={issueWeight}
                        onChange={(e) => setIssueWeight(e.target.value)}
                      />
                      <div className="w-20 flex items-center justify-center text-sm text-muted-foreground">
                        {selectedGoldBall?.unit || 'g'}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Leave blank to issue the full weight ({selectedGoldBall?.weight || 0} {selectedGoldBall?.unit || 'g'})
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="issueNotes">Notes</Label>
                    <Input 
                      id="issueNotes" 
                      placeholder="Any additional notes about this issuance" 
                      value={issueNotes}
                      onChange={(e) => setIssueNotes(e.target.value)}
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
                    onClick={handleGenerateIssueReceipt}
                    disabled={issueGoldBallsMutation.isPending}
                  >
                    <Printer className="h-4 w-4" /> Generate Receipt
                  </Button>
                  <Button 
                    onClick={handleIssueGoldBalls}
                    disabled={issueGoldBallsMutation.isPending}
                  >
                    {issueGoldBallsMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <ArrowDownToLine className="mr-2 h-4 w-4" />
                        Issue to Designer
                      </>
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
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Ball Name</TableHead>
                        <TableHead>Material</TableHead>
                        <TableHead>Weight</TableHead>
                        <TableHead>Staff</TableHead>
                        <TableHead>Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredGoldBalls.map((ball: any) => (
                        <TableRow key={ball.id}>
                          <TableCell>{new Date(ball.produced_date).toLocaleDateString()}</TableCell>
                          <TableCell>{ball.name || "Unnamed"}</TableCell>
                          <TableCell>{ball.raw_material_name || "Unknown"}</TableCell>
                          <TableCell>{ball.weight} {ball.unit}</TableCell>
                          <TableCell>{ball.staff_name || "Unknown"}</TableCell>
                          <TableCell>
                            <Button variant="ghost" size="sm">
                              {ball.is_issued ? "Issue" : "Receive"}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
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
