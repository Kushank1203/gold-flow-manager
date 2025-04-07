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
import { printReceipt, generateDesignedBallsReceipt } from '@/utils/printUtils';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { CalendarIcon } from "lucide-react";

// API functions
const fetchDesignedBalls = async () => {
  const response = await fetch('http://localhost:5000/api/designed-balls');
  if (!response.ok) throw new Error('Failed to fetch designed balls');
  return response.json();
};

const fetchStaff = async () => {
  const response = await fetch('http://localhost:5000/api/staff');
  if (!response.ok) throw new Error('Failed to fetch staff');
  return response.json();
};

const fetchGoldBalls = async () => {
  const response = await fetch('http://localhost:5000/api/gold-balls');
  if (!response.ok) throw new Error('Failed to fetch gold balls');
  return response.json();
};

const addDesignedBalls = async (ballsData: any) => {
  const response = await fetch('http://localhost:5000/api/designed-balls', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(ballsData),
  });
  
  if (!response.ok) throw new Error('Failed to add designed balls');
  return response.json();
};

const issueDesignedBalls = async (issueData: any) => {
  const response = await fetch('http://localhost:5000/api/designed-balls/issue', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(issueData),
  });
  
  if (!response.ok) throw new Error('Failed to issue designed balls');
  return response.json();
};

// Helper function to group designed balls by design type and staff
const groupDesignedBallsByDesign = (designedBalls: any[]) => {
  if (!Array.isArray(designedBalls)) return [];
  
  const groupedBalls = designedBalls.reduce((acc, ball) => {
    const key = `${ball.design_type}-${ball.staff_name}`;
    const existingGroup = acc.find(g => g.key === key);
    
    if (existingGroup) {
      existingGroup.quantity += ball.quantity;
      existingGroup.weight += ball.weight;
      existingGroup.count += 1;
      existingGroup.ids.push(ball.id);
    } else {
      acc.push({
        key,
        design_type: ball.design_type,
        staff_name: ball.staff_name,
        quantity: ball.quantity,
        weight: ball.weight,
        unit: ball.unit,
        count: 1,
        ids: [ball.id],
        staff_id: ball.staff_id,
        gold_balls_id: ball.gold_balls_id
      });
    }
    
    return acc;
  }, []);
  
  return groupedBalls;
};

const DesignedBalls = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStaff, setSelectedStaff] = useState('');
  const [selectedGoldBalls, setSelectedGoldBalls] = useState('');
  const [designType, setDesignType] = useState('');
  const [receiveDate, setReceiveDate] = useState<Date>(new Date());
  const [quantity, setQuantity] = useState('1');
  const [weight, setWeight] = useState('');
  const [unit, setUnit] = useState('g');
  const [notes, setNotes] = useState('');
  const [activeTab, setActiveTab] = useState('inventory');
  
  // Issue form states
  const [selectedBallsToIssue, setSelectedBallsToIssue] = useState('');
  const [selectedChainMakerStaff, setSelectedChainMakerStaff] = useState('');
  const [issueName, setIssueName] = useState('');
  const [issueDate, setIssueDate] = useState<Date>(new Date());
  const [issueNotes, setIssueNotes] = useState('');
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Queries
  const { 
    data: designedBalls = [], 
    isLoading: designedBallsLoading, 
    error: designedBallsError 
  } = useQuery({
    queryKey: ['designedBalls'],
    queryFn: fetchDesignedBalls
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
    data: goldBalls = [],
    isLoading: goldBallsLoading,
    error: goldBallsError
  } = useQuery({
    queryKey: ['goldBalls'],
    queryFn: fetchGoldBalls
  });

  // Group designed balls for the inventory view
  const groupedDesignedBalls = React.useMemo(() => {
    return groupDesignedBallsByDesign(designedBalls);
  }, [designedBalls]);

  // Filter designed balls based on search term
  const filteredDesignedBalls = React.useMemo(() => {
    if (!Array.isArray(designedBalls)) return [];
    
    return searchTerm 
      ? designedBalls.filter((ball: any) => 
          (ball.design_type && ball.design_type.toLowerCase().includes(searchTerm.toLowerCase())) || 
          (ball.staff_name && ball.staff_name.toLowerCase().includes(searchTerm.toLowerCase()))
        )
      : designedBalls;
  }, [designedBalls, searchTerm]);

  // Filter grouped designed balls based on search term
  const filteredGroupedDesignedBalls = React.useMemo(() => {
    if (!Array.isArray(groupedDesignedBalls)) return [];
    
    return searchTerm 
      ? groupedDesignedBalls.filter((ball: any) => 
          (ball.design_type && ball.design_type.toLowerCase().includes(searchTerm.toLowerCase())) || 
          (ball.staff_name && ball.staff_name.toLowerCase().includes(searchTerm.toLowerCase()))
        )
      : groupedDesignedBalls;
  }, [groupedDesignedBalls, searchTerm]);

  // Add Designed Balls Mutation
  const addDesignedBallsMutation = useMutation({
    mutationFn: addDesignedBalls,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['designedBalls'] });
      toast({
        title: "Designed balls added",
        description: "Designed balls have been successfully added to inventory.",
      });
      // Reset form
      setSelectedGoldBalls('');
      setDesignType('');
      setQuantity('1');
      setWeight('');
      setNotes('');
    },
    onError: (error: any) => {
      toast({
        title: "Error adding designed balls",
        description: error.message || "Failed to add designed balls. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Issue Designed Balls Mutation
  const issueDesignedBallsMutation = useMutation({
    mutationFn: issueDesignedBalls,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['designedBalls'] });
      toast({
        title: "Designed balls issued",
        description: "Designed balls have been successfully issued to the chain maker.",
      });
      // Reset form
      setSelectedBallsToIssue('');
      setSelectedChainMakerStaff('');
      setIssueName('');
      setIssueNotes('');
    },
    onError: (error: any) => {
      toast({
        title: "Error issuing designed balls",
        description: error.message || "Failed to issue designed balls. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Function to handle receipt generation
  const handleGenerateReceipt = () => {
    // Validate inputs
    if (!selectedStaff || !selectedGoldBalls || !designType || !weight) {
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
    
    // Find the selected gold balls
    const selectedBalls = goldBalls.find((b: any) => b.id.toString() === selectedGoldBalls);
    if (!selectedBalls) {
      toast({
        title: "Gold balls not found",
        description: "Selected gold balls could not be found.",
        variant: "destructive"
      });
      return;
    }
    
    // Prepare data for receipt
    const receiptData = {
      staff: staffObj.name,
      goldBalls: `${selectedBalls.raw_material_name || "Gold"} Balls`,
      designType: designType,
      quantity: parseInt(quantity),
      weight: parseFloat(weight),
      unit: unit,
      date: format(receiveDate, 'yyyy-MM-dd'),
      notes: notes
    };

    // Print the receipt
    printReceipt('designed-balls', receiptData)
      .then(success => {
        if (success) {
          toast({
            title: "Receipt printed",
            description: "Designed balls receipt has been sent to the printer.",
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

  // Function to handle designed balls creation
  const handleCreateDesignedBalls = () => {
    // Validate inputs
    if (!selectedStaff || !selectedGoldBalls || !designType || !weight) {
      toast({
        title: "Missing information",
        description: "Please fill all required fields before creating designed balls.",
        variant: "destructive"
      });
      return;
    }

    // Create the designed balls data
    const designedBallsData = {
      goldBallsId: parseInt(selectedGoldBalls),
      designType: designType,
      quantity: parseInt(quantity),
      weight: parseFloat(weight),
      unit: unit,
      producedDate: format(receiveDate, 'yyyy-MM-dd'),
      staffId: parseInt(selectedStaff),
      notes: notes
    };

    // Add designed balls to database
    addDesignedBallsMutation.mutate(designedBallsData);
    
    // Generate and print receipt
    handleGenerateReceipt();
  };

  // Function to handle issue receipt generation
  const handleGenerateIssueReceipt = () => {
    // Validate inputs
    if (!selectedChainMakerStaff || !selectedBallsToIssue || !issueName) {
      toast({
        title: "Missing information",
        description: "Please fill all required fields before generating a receipt.",
        variant: "destructive"
      });
      return;
    }

    const chainMakerObj = staff.find((s: any) => s.id.toString() === selectedChainMakerStaff);
    
    if (!chainMakerObj) {
      toast({
        title: "Staff not found",
        description: "Selected staff could not be found.",
        variant: "destructive"
      });
      return;
    }
    
    const selectedBalls = designedBalls.find((b: any) => b.id.toString() === selectedBallsToIssue);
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
      receivingStaff: chainMakerObj.name,
      issuingStaff: selectedBalls.staff_name,
      designedBalls: selectedBalls.design_type,
      weight: selectedBalls.weight,
      unit: selectedBalls.unit,
      date: format(issueDate, 'yyyy-MM-dd'),
      notes: issueNotes
    };

    // Print the receipt
    printReceipt('designed-balls-issue', receiptData)
      .then(success => {
        if (success) {
          toast({
            title: "Receipt printed",
            description: "Designed balls issue receipt has been sent to the printer.",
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

  // Function to handle issue designed balls
  const handleIssueDesignedBalls = () => {
    // Validate inputs
    if (!selectedChainMakerStaff || !selectedBallsToIssue || !issueName) {
      toast({
        title: "Missing information",
        description: "Please fill all required fields before issuing designed balls.",
        variant: "destructive"
      });
      return;
    }

    // Create the issue data
    const issueData = {
      designedBallsId: parseInt(selectedBallsToIssue),
      receivingStaffId: parseInt(selectedChainMakerStaff),
      name: issueName,
      issueDate: format(issueDate, 'yyyy-MM-dd'),
      notes: issueNotes
    };

    // Issue designed balls
    issueDesignedBallsMutation.mutate(issueData);
    
    // Generate and print receipt
    handleGenerateIssueReceipt();
  };

  // Function to handle add designed balls button
  const handleAddDesignedBalls = () => {
    setActiveTab('create');
  };

  // Handle tab change
  const handleTabChange = (value: string) => {
    setActiveTab(value);
  };
  
  // Filter staff to only show designers (if position is set)
  const designers = staff.filter((s: any) => 
    !s.position || s.position.toLowerCase().includes('design'));
  
  // Filter staff to only show chain makers (if position is set)
  const chainMakers = staff.filter((s: any) => 
    !s.position || s.position.toLowerCase().includes('chain'));
  
  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Designed Balls</h1>
            <p className="text-muted-foreground">Track production of designed gold balls.</p>
          </div>
          <Button className="gap-2" onClick={handleAddDesignedBalls}>
            <Plus className="h-4 w-4" /> 
            Add Designed Balls
          </Button>
        </div>
        
        <div className="flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by design or staff..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        <Tabs defaultValue="inventory" value={activeTab} onValueChange={handleTabChange}>
          <TabsList>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="create">Create Designed Balls</TabsTrigger>
            <TabsTrigger value="issue">Issue To Chain Maker</TabsTrigger>
            <TabsTrigger value="history">Production History</TabsTrigger>
          </TabsList>
          
          <TabsContent value="inventory" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Designed Balls Inventory</CardTitle>
                <CardDescription>Currently available designed gold balls grouped by design and staff.</CardDescription>
              </CardHeader>
              <CardContent>
                {designedBallsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : designedBallsError ? (
                  <div className="py-8 text-center text-red-500">
                    Error loading designed balls. Please try again.
                  </div>
                ) : filteredGroupedDesignedBalls.length === 0 ? (
                  <div className="py-8 text-center text-muted-foreground">
                    No designed balls found. Add designed balls by clicking the "Add Designed Balls" button.
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <table className="min-w-full divide-y divide-border">
                      <thead>
                        <tr className="bg-muted/50">
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Design Type</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Staff</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Quantity</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Total Weight</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border bg-background">
                        {filteredGroupedDesignedBalls.map((ball: any) => (
                          <tr key={ball.key}>
                            <td className="px-4 py-3 text-sm">{ball.design_type}</td>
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
          
          <TabsContent value="create" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Create Designed Balls</CardTitle>
                <CardDescription>Record production of designed balls from gold balls.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="staff">Staff Member (Designer)</Label>
                      <Select value={selectedStaff} onValueChange={setSelectedStaff}>
                        <SelectTrigger id="staff">
                          <SelectValue placeholder="Select staff" />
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
                    
                    <div className="space-y-2">
                      <Label htmlFor="goldBalls">Gold Balls</Label>
                      <Select value={selectedGoldBalls} onValueChange={setSelectedGoldBalls}>
                        <SelectTrigger id="goldBalls">
                          <SelectValue placeholder="Select gold balls" />
                        </SelectTrigger>
                        <SelectContent>
                          {goldBallsLoading ? (
                            <SelectItem value="loading">Loading...</SelectItem>
                          ) : goldBallsError ? (
                            <SelectItem value="error">Error loading gold balls</SelectItem>
                          ) : goldBalls.length === 0 ? (
                            <SelectItem value="none">No gold balls available</SelectItem>
                          ) : (
                            goldBalls.map((b: any) => (
                              <SelectItem key={b.id} value={b.id.toString()}>
                                {b.name || "Gold"} Balls - ({b.weight} {b.unit})
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="designType">Design Type</Label>
                      <Input
                        id="designType"
                        placeholder="Enter design type"
                        value={designType}
                        onChange={(e) => setDesignType(e.target.value)}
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
                  
                  <div className="grid grid-cols-1 gap-4">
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
                      placeholder="Any additional notes about the designed balls" 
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
                    disabled={addDesignedBallsMutation.isPending}
                  >
                    <Printer className="h-4 w-4" /> Generate Receipt
                  </Button>
                  <Button 
                    onClick={handleCreateDesignedBalls}
                    disabled={addDesignedBallsMutation.isPending}
                  >
                    {addDesignedBallsMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>Create Designed Balls</>
                    )}
                  </Button>
                </div>
              </CardFooter>
            </Card>
          </TabsContent>
          
          <TabsContent value="issue" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Issue Designed Balls</CardTitle>
                <CardDescription>Issue designed balls to chain makers for gold chain production.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="designedBallsToIssue">Designed Balls</Label>
                      <Select value={selectedBallsToIssue} onValueChange={setSelectedBallsToIssue}>
                        <SelectTrigger id="designedBallsToIssue">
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
                            designedBalls.map((ball: any) => (
                              <SelectItem key={ball.id} value={ball.id.toString()}>
                                {ball.design_type} - ({ball.weight} {ball.unit})
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="chainMakerStaff">Chain Maker Staff</Label>
                      <Select value={selectedChainMakerStaff} onValueChange={setSelectedChainMakerStaff}>
                        <SelectTrigger id="chainMakerStaff">
                          <SelectValue placeholder="Select chain maker" />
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
                    disabled={issueDesignedBallsMutation.isPending}
                  >
                    <Printer className="h-4 w-4" /> Generate Receipt
                  </Button>
                  <Button 
                    onClick={handleIssueDesignedBalls}
                    disabled={issueDesignedBallsMutation.isPending}
                  >
                    {issueDesignedBallsMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <ArrowDownToLine className="mr-2 h-4 w-4" />
                        Issue to Chain Maker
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
                <CardDescription>Record of all designed balls produced.</CardDescription>
              </CardHeader>
              <CardContent>
                {designedBallsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : designedBallsError ? (
                  <div className="py-8 text-center text-red-500">
                    Error loading history. Please try again.
                  </div>
                ) : filteredDesignedBalls.length === 0 ? (
                  <div className="py-8 text-center text-muted-foreground">
                    No production history found.
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <table className="min-w-full divide-y divide-border">
                      <thead>
                        <tr className="bg-muted/50">
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Date</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Design</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Quantity</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Weight</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Staff</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border bg-background">
                        {filteredDesignedBalls.map((ball: any) => (
                          <tr key={ball.id}>
                            <td className="px-4 py-3 text-sm">{new Date(ball.produced_date).toLocaleDateString()}</td>
                            <td className="px-4 py-3 text-sm">{ball.design_type}</td>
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

export default DesignedBalls;
